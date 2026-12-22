import { useState, useEffect, useRef } from 'react';
import { roomSocket } from './socket';
import { roomApi } from './api';
import { playSound } from '../utils/sound';
import { vibrate } from '../utils/haptics';
import { reactionNames } from '../utils/reactions';

const fallback = {
  'submit-word': roomApi.submitMove, 'submit-target-word': roomApi.submitTargetWord,
  'terminate-game': roomApi.terminateGame, 'request-rematch': roomApi.requestRematch,
  'respond-rematch': roomApi.respondRematch
};

export function useRoom(roomId, playerId, playerName) {
  const [room, setRoom] = useState(null);
  const [link, setLink] = useState('connecting');
  const [pending, setPending] = useState(false);
  const [error, setError] = useState('');
  const [fatal, setFatal] = useState('');
  const [reactions, setReactions] = useState({});
  const [offset, setOffset] = useState(0);
  const current = useRef(null);
  const actions = useRef({});
  const busy = useRef(false);

  useEffect(() => {
    if (!playerId) return;
    const socket = roomSocket();
    const reactionTimers = {};
    let disposed = false, joined = false, fetching = false, unavailable = false, retry, sampleTime = Infinity;

    function sync(serverNow, sent) {
      const now = Date.now();
      // Prefer a low round-trip sample over a join that includes database work.
      if (!serverNow || now - sent > sampleTime + 10) return;
      sampleTime = now - sent;
      setOffset(serverNow - (sent + now) / 2);
    }

    function apply({ room: next }) {
      const last = current.current;
      if (disposed || !next || next.roomId !== roomId || (last && next.version <= last.version)) return;
      if (last && last.revision !== next.revision) {
        setError('');
        if (next.status === 'completed' && last.status !== 'completed') {
          playSound(next.winner === 'both' ? 'win' : 'end');
          if (next.winner === 'both') vibrate('win');
        } else if (next.status === 'playing') {
          const myTurn = next[next.currentTurn].name === playerName;
          const cue = myTurn ? 'turn' : 'move';
          playSound(last.status === 'playing' ? cue : 'go');
          if (myTurn || last.status === 'playing') vibrate(cue);
        }
        else if (!last.player2 && next.player2) playSound('joined');
        else if (next.rematchRequest) playSound('reaction');
        else if (last.rematchRequest && next.status === 'completed') setError('Rematch declined.');
      }
      current.current = next;
      setRoom(next);
    }

    function terminal(result) {
      if ([400, 403, 404, 410].includes(result?.status)) {
        setFatal(result.error);
        disposed = true;
        socket.disconnect();
        return true;
      }
      return false;
    }

    async function refresh() {
      if (disposed || fetching) return;
      fetching = true;
      const sent = Date.now();
      try {
        const result = await roomApi.getRoom(roomId);
        if (disposed) return;
        sync(result.serverNow, sent);
        apply(result);
        unavailable = false;
        setLink(joined ? 'live' : 'polling');
      } catch (err) {
        if (!disposed && !terminal(err.response?.data)) {
          unavailable = true;
          setLink('offline');
        }
      } finally {
        fetching = false;
      }
    }

    function sample() {
      if (!socket.connected) return;
      const sent = Date.now();
      socket.volatile.timeout(3000).emit('sync-time', {}, (err, result) => {
        if (!disposed && !err) sync(result?.serverNow, sent);
      });
    }

    function join() {
      if (!socket.connected || disposed) return;
      const sent = Date.now();
      socket.timeout(5500).emit('join-room', { roomId, playerId }, (err, result) => {
        if (disposed || !socket.connected) return;
        if (err || !result?.success) {
          if (terminal(result)) return;
          setLink('offline');
          retry = setTimeout(join, 2000);
          return;
        }
        joined = true;
        unavailable = false;
        apply(result);
        sync(result.serverNow, sent);
        setLink('live');
        sample();
      });
    }

    function lost() {
      clearTimeout(retry);
      joined = false;
      if (!disposed) { setLink('offline'); refresh(); }
    }

    function resume() {
      if (document.hidden || disposed) return;
      sampleTime = Infinity;
      if (!socket.connected) socket.connect();
      sample();
      refresh();
    }

    socket.on('connect', join);
    socket.on('disconnect', lost);
    socket.on('connect_error', lost);
    socket.on('game-state-updated', apply);
    // Use the room echo for both players so a sender sees each reaction only once.
    socket.on('player-reaction', data => {
      const state = current.current;
      if (disposed || document.hidden || state?.status !== 'playing' || !reactionNames.has(data?.emoji)) return;
      const role = ['player1', 'player2'].find(p => state[p]?.name === data.senderName);
      if (!role) return;
      clearTimeout(reactionTimers[role]);
      setReactions(previous => ({ ...previous, [role]: data }));
      reactionTimers[role] = setTimeout(() => {
        setReactions(previous => ({ ...previous, [role]: null }));
      }, 2400);
      playSound('reaction');
      if (data.senderName !== playerName) vibrate('reaction');
    });
    socket.connect();
    document.addEventListener('visibilitychange', resume);
    window.addEventListener('online', resume);
    const clock = setInterval(sample, 20000);
    const backup = setInterval(() => {
      if (!document.hidden && (!joined || unavailable)) refresh();
    }, 2500);
    actions.current = { socket, refresh, apply, live: () => joined && socket.connected };
    return () => {
      disposed = true;
      clearInterval(clock);
      clearInterval(backup);
      Object.values(reactionTimers).forEach(clearTimeout);
      clearTimeout(retry);
      document.removeEventListener('visibilitychange', resume);
      window.removeEventListener('online', resume);
      socket.removeAllListeners();
      socket.disconnect();
    };
  }, [roomId, playerId, playerName]);

  // If the start event was lost or the server restarted, recover using the persisted deadline.
  useEffect(() => {
    if (room?.status !== 'ready_to_start') return;
    let repeat;
    const timer = setTimeout(() => {
      actions.current.refresh();
      repeat = setInterval(actions.current.refresh, 2000);
    }, Math.max(0, Date.parse(room.startsAt) - Date.now() - offset + 450));
    return () => { clearTimeout(timer); clearInterval(repeat); };
  }, [room?.status, room?.startsAt, offset]);

  async function send(event, payload = {}) {
    if (busy.current || !room) return;
    busy.current = true;
    setPending(true);
    setError('');
    const { socket, live, apply, refresh } = actions.current;
    const data = { ...payload, playerId, revision: room.revision ?? 0 };
    try {
      const result = live()
        ? await socket.timeout(5500).emitWithAck(event, { ...data, compact: true })
        : await fallback[event](roomId, data);
      if (!result?.success) throw Object.assign(new Error(), { result });
      if (result.room) apply(result);
      else if (result.version > current.current.version) await refresh();
    } catch (err) {
      const result = err.result || err.response?.data;
      // Never replay a timed-out move blindly. It may already be committed.
      if (!result || result.status === 409 || result.status === 503) await refresh();
      if (current.current.revision === room.revision) {
        setError(result?.error || 'No confirmation received. Check the board and try again.');
        playSound('invalid');
        if (event === 'submit-word') vibrate('invalid');
      }
    } finally {
      busy.current = false;
      setPending(false);
    }
  }

  return { room, link, fatal, pending, error, offset, send, reactions,
    clearError: () => setError(''),
    refresh: () => actions.current.refresh?.(),
    react: emoji => {
      if (!actions.current.live?.() || !reactionNames.has(emoji)) return;
      actions.current.socket.volatile.emit('send-reaction', { emoji });
      vibrate('tap');
    }
  };
}
