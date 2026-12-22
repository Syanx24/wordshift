import { Room } from '../models/Room.js';
import { act, failure, GameError, publish, readRoom, rememberRound, roleOf, setBroadcaster, snapshot } from '../services/game.js';

async function markOffline(socket) {
  const { roomId, playerId } = socket.data;
  if (!roomId) return;
  // An older connection can disconnect after a new one has already taken over.
  for (const role of ['player1', 'player2']) {
    const room = await Room.findOneAndUpdate(
      { roomId, [role + '.playerId']: playerId, [role + '.socketId']: socket.id },
      { $set: { [role + '.connectionStatus']: 'disconnected', [role + '.socketId']: null }, $inc: { version: 1 } },
      { new: true }
    ).lean();
    if (room) {
      publish(room, 'player-disconnected', { role, name: room[role].name });
      break;
    }
  }
}

export function initializeSocket(io) {
  setBroadcaster(io);
  io.on('connection', socket => {
    function listen(event, handler) {
      socket.on(event, async (data, ack) => {
        const reply = typeof ack === 'function' ? ack : () => {};
        try {
          const result = await handler(data || {});
          reply({ success: true, ...result, serverNow: Date.now() });
        } catch (err) {
          const result = failure(err);
          if (event.startsWith('submit-') && typeof ack !== 'function') socket.emit('word-rejected', result);
          reply(result);
        }
      });
    }

    listen('sync-time', () => ({}));
    async function join({ roomId, playerId }) {
      if (socket.data.joining || (socket.data.roomId &&
        (socket.data.roomId !== roomId || socket.data.playerId !== playerId))) {
        throw new GameError(409, 'Already joining a room.');
      }
      socket.data.joining = true;
      try {
        const room = await readRoom(roomId);
        const role = roleOf(room, playerId);
        if (!socket.connected) return;
        socket.data.roomId = room.roomId;
        socket.data.playerId = playerId;
        socket.data.name = room[role].name;
        await socket.join(room.roomId);
        const latest = await Room.findOneAndUpdate(
          { _id: room._id, [role + '.playerId']: playerId },
          { $set: { [role + '.connectionStatus']: 'connected', [role + '.socketId']: socket.id }, $inc: { version: 1 } },
          { new: true }
        ).lean();
        if (!latest) throw new GameError(409, 'Room changed. Reconnect to continue.');
        if (!socket.connected) return markOffline(socket);
        rememberRound(latest);
        socket.to(room.roomId).emit('game-state-updated', { room: snapshot(latest), serverNow: Date.now() });
        return { room: snapshot(latest), role };
      } finally {
        socket.data.joining = false;
      }
    }
    listen('create-room', join);
    listen('join-room', join);

    for (const event of ['submit-target-word', 'start-game', 'submit-word', 'request-rematch', 'respond-rematch', 'terminate-game']) {
      listen(event, async data => {
        const { roomId, playerId } = socket.data;
        if (!roomId || socket.data.joining || (data.playerId && data.playerId !== playerId) ||
          (data.roomId && data.roomId !== roomId)) {
          throw new GameError(403, 'Reconnect to this room first.');
        }
        const room = await act(event, roomId, { ...data, playerId });
        // The ordered room broadcast precedes this acknowledgement. Avoid sending the history twice.
        return { version: room.version, isWinner: room.winner === 'both', ...(!data.compact && { room: snapshot(room) }) };
      });
    }

    socket.on('send-reaction', data => {
      const { roomId, name, reactedAt } = socket.data;
      const emoji = data?.emoji;
      const now = Date.now();
      if (!roomId || typeof emoji !== 'string' || emoji.length > 12 || now - reactedAt < 300) return;
      socket.data.reactedAt = now;
      io.to(roomId).emit('player-reaction', { emoji, senderName: name, timestamp: now });
    });
    socket.on('disconnect', () => markOffline(socket).catch(failure));
  });
}
