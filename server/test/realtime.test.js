import test from 'node:test';
import assert from 'node:assert/strict';
import { once } from 'node:events';
import { io as client } from 'socket.io-client';

process.env.PORT = '0';
process.env.NODE_ENV = 'test';
process.env.WORDSHIFT_MEMORY = 'true';
const { server, io } = await import('../src/server.js');
const { disconnectDB } = await import('../src/config/db.js');

test('two clients, simultaneous joins, stale sockets and conflicting turns', {timeout: 45000}, async t => {
  const clients = [];
  t.after(async () => {
    clients.forEach(s => s.disconnect());
    await io.close();
    await disconnectDB();
  });
  if (!server.listening) await once(server, 'listening');
  const base = 'http://127.0.0.1:' + server.address().port;
  const api = async (path, data) => {
    const res = await fetch(base + '/api/rooms' + path, data && {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data)
    });
    return { ...await res.json(), status: res.status };
  };
  const connect = async () => {
    const s = client(base, { transports: ['websocket'], forceNew: true });
    clients.push(s);
    await once(s, 'connect');
    return s;
  };
  const send = (s, event, data) => s.timeout(5500).emitWithAck(event, data);
  const host = await api('', { name: 'Ada', startingWord: 'COLD' });
  assert.equal(host.status, 201);
  const { roomId, playerId } = host;
  const path = '/' + roomId;
  const a = await connect();
  assert.equal((await send(a, 'join-room', { roomId, playerId })).role, 'player1');
  assert.equal((await send(a, 'sync-time', {})).success, true);

  const attempts = await Promise.all(['Ben','Cam'].map((name, i) => api(path + '/join', {
    name, targetWord: 'CARD', playerId: String(i).repeat(32)
  })));
  assert.deepEqual(attempts.map(r => r.status).sort(), [200,409]);
  const guest = attempts.find(r => r.success);
  assert.equal((await api(path + '/join', { playerId: guest.playerId })).playerId, guest.playerId);
  const b = await connect();
  const join = await send(b, 'join-room', { roomId, playerId: guest.playerId });
  assert.equal(join.role, 'player2');
  assert.equal(join.room.player1.playerId, undefined);
  assert.equal(join.room.player2.socketId, undefined);
  assert.equal((await api(path + '/start', {})).status, 409);
  const start = new Promise(resolve => b.on('game-state-updated', data => {
    if (data.room.status === 'playing') resolve(data.room);
  }));
  const playing = await start;
  assert.equal(playing.startedAt, join.room.startsAt);
  assert.equal(playing.wordHistory.length, 1);

  // Both players can react during the same turn. The server supplies the sender.
  function receivePair(socket) {
    return new Promise(resolve => {
      const messages = [];
      function onReaction({ emoji, senderName }) {
        messages.push([emoji, senderName]);
        if (messages.length === 2) {
          socket.off('player-reaction', onReaction);
          resolve(Object.fromEntries(messages));
        }
      }
      socket.on('player-reaction', onReaction);
    });
  }
  const echoes = [receivePair(a), receivePair(b)];
  a.emit('send-reaction', { emoji: '💡', senderName: 'Wrong name' });
  b.emit('send-reaction', { emoji: '👏' });
  for (const pair of await Promise.all(echoes)) {
    assert.deepEqual(pair, { '💡': 'Ada', '👏': playing.player2.name });
  }
  assert.equal((await api(path)).room.revision, playing.revision);

  const replacement = await connect();
  await send(replacement, 'join-room', {roomId, playerId});
  a.disconnect();
  const move = { word: 'CORD', revision: playing.revision, compact: true };
  const now = performance.now();
  const outcomes = await Promise.all([send(replacement, 'submit-word', move), api(path + '/move', { ...move, playerId })]);
  assert.equal(outcomes.filter(r => r.success).length, 1);
  t.diagnostic('Concurrent local submissions settled in ' + Math.round(performance.now() - now) + ' ms');

  const latest = (await api(path)).room;
  assert.equal(latest.totalMoves, 1);
  assert.equal(latest.wordHistory.length, 2);
  assert.equal(latest.player1.connectionStatus, 'connected');
  assert.equal(latest.currentTurn, 'player2');
  assert.equal((await send(b, 'submit-word', {word: 'CARD', revision: playing.revision})).status, 409);
  const result = await send(b, 'submit-word', {word: 'CARD', revision: latest.revision});
  assert.equal(result.room.winner, 'both');
  assert.equal(result.room.totalMoves, 2);
  const req = await send(replacement, 'request-rematch', {swapRoles:true});
  assert.equal(req.room.rematchRequest.requestedBy, 'player1');
  const swapped = await send(b, 'respond-rematch', {accept:true});
  assert.equal(swapped.room.player2.name, 'Ada');
  assert.equal(swapped.room.status, 'waiting_for_target_word');
  assert.equal((await send(replacement, 'submit-target-word', {targetWord:'WARM'})).success, true);
  const offline = once(b, 'player-disconnected');
  replacement.disconnect();
  assert.equal((await offline)[0].role, 'player2');
  const invalid = await fetch(base + '/api/rooms', {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{'
  });
  assert.equal(invalid.status, 400);
  assert.equal((await invalid.json()).success, false);
  assert.equal((await api(path)).status, 200);
});
