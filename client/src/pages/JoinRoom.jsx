import { useEffect, useRef, useState } from 'react';
import { Navigate, useNavigate, useParams } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { useGame } from '../context/GameContext';
import { roomApi } from '../services/api';
import Setup, { Back, Notice, ServerWait, message } from '../components/Setup';
import { playSound } from '../utils/sound';

export default function JoinRoom() {
  const id = useParams().roomId?.toUpperCase();
  const [code, setCode] = useState(id || '');
  const [room, setRoom] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(!!id);
  const joiningId = useRef(null);
  const navigate = useNavigate();
  const { saveSession, getSavedSessionForRoom } = useGame();
  const valid = /^[A-Z0-9]{6}$/.test(code);
  const saved = id && getSavedSessionForRoom(id)?.playerId;

  async function lookup(value, signal) {
    setLoading(true);
    try {
      const { room } = await roomApi.getRoom(value, { signal, initialLookup: true });
      if (signal?.aborted) return;
      if (room.player2 || room.status !== 'waiting_for_player2') setError('This room already has two players. Try another code.');
      else setRoom(room);
    } catch (err) {
      if (!signal?.aborted) setError(message(err));
    } finally {
      if (!signal?.aborted) setLoading(false);
    }
  }

  useEffect(() => {
    if (!id || saved) return;
    const abort = new AbortController();
    if (/^[A-Z0-9]{6}$/.test(id)) lookup(id, abort.signal);
    else { setLoading(false); setError('Check the six-character invite code.'); }
    return () => abort.abort();
  }, [id, saved]);

  if (saved) return <Navigate to={'/room/' + id} replace />;
  if (room) return <Setup room={room} onSubmit={async data => {
    // A dropped response after assigning the last seat must be safe to retry.
    joiningId.current ??= Array.from(crypto.getRandomValues(new Uint8Array(16)), b => b.toString(16).padStart(2, '0')).join('');
    const { roomId, playerId, room: joined } = await roomApi.joinRoom(id, { ...data, playerId: joiningId.current });
    saveSession(roomId, playerId, 'player2', joined.player2.name, joined.player2.mascot);
    playSound('joined');
    navigate('/room/' + roomId, { replace: true });
  }}/>;

  return <form className="panel" onSubmit={e => {
    e.preventDefault();
    if (loading) return;
    if (!valid) { setError('Enter all six characters.'); return; }
    setError('');
    if (code === id) lookup(code);
    else navigate('/join/' + code);
  }}>
    <Back/>
    <div><h1>Join room</h1><p>Enter your friend’s room code or paste an invite link.</p></div>
    <label>Room code
      <input className="wordField" placeholder="ABC123" autoComplete="off" autoCapitalize="characters"
        spellCheck={false} value={code} disabled={loading} onChange={e => {
          setError('');
          setCode(e.target.value.split(/[?#]/)[0].split('/').filter(Boolean).pop()?.toUpperCase().replace(/[^A-Z0-9]/g,'').slice(0,6) || '');
        }}/>
    </label>
    <Notice>{error}</Notice>
    {loading && <ServerWait/>}
    <button className="btn gold" disabled={loading}>{loading ? 'Finding room…' : 'Continue'} <ArrowRight/></button>
  </form>;
}
