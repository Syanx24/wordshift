import { randomInt, randomUUID } from 'node:crypto';
import { Room } from '../models/Room.js';
import { wordValidationService as rules } from './wordValidationService.js';

export class GameError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

export function failure(err) {
  if (err instanceof GameError) return { success: false, status: err.status, error: err.message };
  console.error('[Game]', err.name, err.code);
  return { success: false, status: 503, error: 'The game server is temporarily unavailable. Please try again.' };
}

function requireThat(value, message, status = 400) {
  if (!value) throw new GameError(status, message);
}

export function roleOf(room, id) {
  if (id && room.player1.playerId === id) return 'player1';
  if (id && room.player2?.playerId === id) return 'player2';
  throw new GameError(403, 'This player session is no longer valid.');
}

// A player ID authorizes moves. Only return it to its owner, outside the shared snapshot.
export function snapshot(room) {
  const player = p => p && ({ name: p.name, mascot: p.mascot, connectionStatus: p.connectionStatus });
  const { _id, __v, player1, player2, ...state } = room;
  return { ...state, player1: player(player1), player2: player(player2) };
}

function makePlayer({ name, mascot }, fallback) {
  requireThat(typeof name === 'string' && name.trim() && name.trim().length <= 30, 'Enter a name of 1 to 30 characters.');
  requireThat(!mascot || (typeof mascot === 'string' && mascot.length <= 16), 'Choose a valid avatar.');
  return { name: name.trim(), mascot: mascot || fallback, playerId: randomUUID(), connectionStatus: 'disconnected' };
}

function validWord(word, start) {
  const result = rules.isDictionaryWord(word);
  requireThat(result.valid, result.error);
  requireThat(result.sanitized !== start, 'Starting word and target word must be different.');
  return result.sanitized;
}

export async function createRoom(data) {
  const player1 = makePlayer(data, '😎');
  const startingWord = validWord(data.startingWord);
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  for (let i = 0; i < 5; i++) {
    const roomId = Array.from({length: 6}, () => chars[randomInt(chars.length)]).join('');
    try {
      return (await Room.create({roomId, player1, startingWord, currentWord: startingWord, status: 'waiting_for_player2'})).toObject();
    } catch (err) {
      if (err.code !== 11000) throw err;
    }
  }
  throw new GameError(503, 'Could not reserve a code. Please try again.');
}

let io;
const timers = new Map();
// Keep only the current round of occupied rooms. A matching revision lets a live
// move skip the database read. The conditional MongoDB write still decides the turn.
const activeRounds = new Map();

export function setBroadcaster(server) {
  io = server;
  server.of('/').adapter.on('delete-room', code => activeRounds.delete(code));
}

export function rememberRound(room) {
  if (room.status !== 'playing') {
    activeRounds.delete(room.roomId);
  } else if (io?.of('/').adapter.rooms.has(room.roomId) &&
    (activeRounds.get(room.roomId)?.version ?? -1) < room.version) {
    activeRounds.set(room.roomId, room);
  }
}

export function publish(room, event, extra = {}) {
  rememberRound(room);
  const channel = io?.to(room.roomId);
  if (!channel) return;
  if (event) channel.emit(event, extra);
  channel.emit('game-state-updated', { room: snapshot(room), serverNow: Date.now() });
}

// One persisted deadline per round. Re-reading a room also recovers missed timers after a restart.
function schedule(room, delay = 0) {
  if (room.status !== 'ready_to_start' || timers.has(room.roomId)) return;
  const timer = setTimeout(async () => {
    timers.delete(room.roomId);
    try {
      await readRoom(room.roomId);
    } catch (err) {
      if (!(err instanceof GameError)) {
        failure(err);
        schedule(room, 2000);
      }
    }
  }, Math.max(delay, room.startsAt - Date.now()));
  timers.set(room.roomId, timer);
  timer.unref();
}

export async function readRoom(code) {
  requireThat(typeof code === 'string' && /^[a-z0-9]{6}$/i.test(code), 'Enter a six-character room code.');
  const room = await Room.findOne({ roomId: code.toUpperCase() }).lean();
  requireThat(room, 'Room not found. Check your invite or code.', 404);
  requireThat(room.status !== 'expired' && (room.status === 'completed' || Date.now() - room.createdAt < 86400000), 'This room has expired.', 410);
  if (room.status !== 'ready_to_start') return room;
  if (room.startsAt > Date.now()) {
    schedule(room);
    return room;
  }
  const startedAt = room.startsAt || new Date();
  const started = await Room.findOneAndUpdate(
    { _id: room._id, status: 'ready_to_start', startsAt: room.startsAt ?? null },
    { $set: { status: 'playing', currentWord: room.startingWord, currentTurn: 'player1', startedAt,
      lastActivityAt: new Date(), wordHistory: [{ player: 'player1', playerName: room.player1.name,
        word: room.startingWord, timestamp: startedAt, changedIndex: -1, previousWord: null }] },
      $inc: { version: 1, revision: 1 } },
    { new: true }
  ).lean();
  if (!started) return readRoom(code);
  publish(started, 'game-start', { startedAt });
  return started;
}

// Presence changes advance version (snapshot ordering) but never invalidate an in-flight turn.
// Game actions compare and increment revision atomically, including across HTTP and Socket.IO.
async function commit(room, changes, move) {
  const updated = await Room.findOneAndUpdate(
    { _id: room._id, revision: room.revision ?? { $exists: false }, status: room.status },
    { $set: { ...changes, lastActivityAt: new Date() }, $inc: { version: 1, revision: 1 },
      ...(move && { $push: { wordHistory: move } }) },
    { new: true, runValidators: true }
  ).lean();
  requireThat(updated, 'The board changed. Check the latest turn.', 409);
  return updated;
}

function ready(word, start) {
  return { targetWord: validWord(word, start), status: 'ready_to_start', startsAt: new Date(Date.now() + 3000) };
}

function notifyReady(room) {
  if (room.status !== 'ready_to_start') return;
  schedule(room);
  io?.to(room.roomId).emit('target-word-submitted', { targetWord: room.targetWord });
  io?.to(room.roomId).emit('game-ready', { startsAt: room.startsAt, countdown: 3 });
}

export async function joinRoom(code, data) {
  const room = await readRoom(code);
  if (data.playerId && data.playerId === room.player2?.playerId) return room;
  requireThat(data.playerId !== room.player1.playerId, 'You are already in this room.');
  requireThat(!room.player2 && room.status === 'waiting_for_player2', 'This room already has two players.', 409);
  const player2 = makePlayer(data, '🐻');
  if (typeof data.playerId === 'string' && /^[a-f0-9]{32}$/.test(data.playerId)) player2.playerId = data.playerId;
  requireThat(player2.name.toLowerCase() !== room.player1.name.toLowerCase(), 'Your partner already has this name. Choose another.');
  const updated = await commit(room, { player2, ...(data.targetWord ? ready(data.targetWord, room.startingWord) : { status: 'waiting_for_target_word' }) });
  notifyReady(updated);
  publish(updated, 'player-joined', { role: 'player2', name: player2.name });
  return updated;
}

function finish(room, winner, winnerName) {
  const completedAt = new Date();
  return { status: 'completed', completedAt, winner, winnerName,
    duration: room.startedAt ? Math.max(1, Math.round((completedAt - room.startedAt) / 1000)) : 0 };
}

export async function act(action, code, data) {
  const cached = action === 'submit-word' && activeRounds.get(code);
  const room = cached && cached.revision === data.revision && Date.now() - cached.createdAt < 86400000
    ? cached : await readRoom(code);
  if (action === 'start-game') {
    requireThat(room.status === 'playing', 'Waiting for the countdown.', 409);
    return room;
  }
  const role = roleOf(room, data.playerId);
  const other = role === 'player1' ? 'player2' : 'player1';
  const name = room[role].name;
  requireThat(data.revision == null || data.revision === (room.revision ?? 0), 'The board changed. Check the latest turn.', 409);
  switch (action) {
    case 'submit-target-word': {
      requireThat(role === 'player2' && room.status === 'waiting_for_target_word', 'The target is locked.', 403);
      const updated = await commit(room, ready(data.targetWord, room.startingWord));
      notifyReady(updated);
      publish(updated);
      return updated;
    }
    case 'submit-word': {
      const result = rules.validateMove({ room, playerId: data.playerId, word: data.word });
      requireThat(result.valid, result.error);
      const { cleanWord: word, isWinner, changedIndex } = result;
      const move = { player: role, playerName: name, word, changedIndex, previousWord: room.currentWord, timestamp: new Date() };
      const updated = await commit(room, {
        currentWord: word, totalMoves: room.totalMoves + 1,
        ...(isWinner ? finish(room, 'both', room.player1.name + ' & ' + room.player2.name) : { currentTurn: other })
      }, move);
      io?.to(code.toUpperCase()).emit('word-accepted', { ...move, currentWord: word, totalMoves: updated.totalMoves, isWinningMove: isWinner });
      if (isWinner) publish(updated, 'game-over', { winner: 'both', winnerName: updated.winnerName, totalMoves: updated.totalMoves, duration: updated.duration });
      else publish(updated, 'turn-changed', { currentTurn: other, activePlayerName: room[other].name });
      return updated;
    }
    case 'terminate-game': {
      if (room.status === 'completed') return room;
      requireThat(room.status === 'playing', 'There is no active round.');
      const updated = await commit(room, finish(room, other, room[other].name));
      publish(updated, 'game-over', { winner: other, terminatedBy: name });
      return updated;
    }
    case 'request-rematch': {
      requireThat(room.status === 'completed' && !room.rematchRequest, 'A new round cannot be requested yet.', 409);
      const rematchRequest = { requestedBy: role, requesterName: name, swapRoles: data.swapRoles === true, timestamp: new Date() };
      const updated = await commit(room, { rematchRequest });
      publish(updated, 'rematch-requested', rematchRequest);
      return updated;
    }
    case 'respond-rematch': {
      requireThat(room.status === 'completed' && room.rematchRequest?.requestedBy === other && typeof data.accept === 'boolean', 'There is no invitation to answer.');
      if (!data.accept) {
        const updated = await commit(room, { rematchRequest: null });
        publish(updated, 'rematch-declined', { declinerName: name });
        return updated;
      }
      const swapped = room.rematchRequest.swapRoles;
      const reset = { status: 'waiting_for_target_word', currentTurn: 'player1', rematchRequest: null,
        currentWord: null, targetWord: null, wordHistory: [], totalMoves: 0, duration: 0,
        winner: null, winnerName: null, startedAt: null, startsAt: null, completedAt: null };
      // Swap the latest player records in Mongo so concurrent presence updates are retained.
      const updated = await Room.findOneAndUpdate(
        { _id: room._id, revision: room.revision, status: 'completed' },
        [{ $set: { ...reset, lastActivityAt: '$$NOW', revision: { $add: ['$revision', 1] }, version: { $add: ['$version', 1] },
          ...(swapped && { player1: '$player2', player2: '$player1', startingWord: '$targetWord' }) } }],
        { new: true }
      ).lean();
      requireThat(updated, 'This invitation has already been answered.', 409);
      publish(updated, 'rematch-started', { swapped });
      return updated;
    }
    default: throw new GameError(400, 'Unknown action.');
  }
}
