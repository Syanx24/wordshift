import { useState } from 'react';
import { useParams, Navigate, Link } from 'react-router-dom';
import { Copy, Link2, Share2, WifiOff } from 'lucide-react';
import { useGame } from '../context/GameContext';
import { useRoom } from '../services/useRoom';
import Setup, { Notice, Back } from '../components/Setup';
import GamePlayScreen from '../components/GamePlayScreen';
import CountdownOverlay from '../components/CountdownOverlay';
import { playSound } from '../utils/sound';

function Invite({ room }) {
  const [info, setInfo] = useState('');
  const url = window.location.origin + '/join/' + room.roomId;
  const text = 'Play Wordshift with me! Join room ' + room.roomId;
  async function copy(value, share = false) {
    try {
      if (share && navigator.share) {
        await navigator.share({ title: 'Wordshift', text, url });
        setInfo('Invite shared.');
      } else {
        await navigator.clipboard.writeText(value);
        setInfo(value === url ? 'Invite link copied!' : 'Room code copied!');
      }
      playSound('tap');
    } catch (err) {
      if (err.name !== 'AbortError') setInfo('Select and copy your invite link below.');
    }
  }
  return <section className="panel center">
    <Back/>
    <div><h1>Invite a friend</h1><p>You picked <strong>{room.startingWord}</strong>. Your friend picks the target.</p></div>
    <div className="codeBox">
      <span>Room code</span>
      <button onClick={() => copy(room.roomId)} title="Copy room code">{room.roomId} <Copy/></button>
      <input readOnly value={url} aria-label="Invite link" onFocus={e => e.target.select()}/>
    </div>
    <div className="row">
      <button className="back" onClick={() => copy(url)}><Link2 size={19}/>Copy link</button>
      <a className="back" href={'https://api.whatsapp.com/send?text=' + encodeURIComponent(text + ' ' + url)} target="_blank" rel="noreferrer">WhatsApp ↗</a>
    </div>
    <button className="btn violet" onClick={() => copy(url, true)}><Share2/> Share invite</button>
    <p role="status">{info || 'Waiting for your friend…'}</p>
  </section>;
}

export default function WaitingRoom() {
  const roomId = useParams().roomId.toUpperCase();
  const { getSavedSessionForRoom, clearSession } = useGame();
  const session = getSavedSessionForRoom(roomId);
  const game = useRoom(roomId, session?.playerId, session?.playerName);
  const { room, link, fatal, send, pending, error, offset } = game;
  if (!session?.playerId) return <Navigate to={'/join/' + encodeURIComponent(roomId)} replace/>;
  if (fatal) return <section className="panel"><h1>Room unavailable</h1><Notice>{fatal}</Notice>
    <Link className="btn gold" to="/join" onClick={() => clearSession(roomId)}>Join another room</Link>
    <Back/></section>;
  if (!room) return <section className="panel center"><Back/><h2>{link === 'offline' ? 'Reconnecting…' : 'Opening room…'}</h2>
    {link === 'offline' && <button className="btn gold" onClick={game.refresh}>Retry now</button>}</section>;
  const role = room.player1.name === session.playerName ? 'player1' : 'player2';
  return <>
    {link !== 'live' && <button className="connection" onClick={game.refresh}><WifiOff size={17}/>
      {link === 'polling' ? 'Syncing periodically' : 'Reconnecting…'} · Refresh</button>}
    {room.status === 'waiting_for_player2' && <Invite room={room}/>}
    {room.status === 'waiting_for_target_word' && (role === 'player2'
      ? <Setup rematch room={room} onSubmit={data => send('submit-target-word', data)} pending={pending} serverError={error}/>
      : <section className="panel center"><Back/><h1>New round</h1><p>Starting with <strong>{room.startingWord}</strong></p>
        <p>{room.player2.name} is choosing the target…</p></section>)}
    {room.status === 'ready_to_start' && <CountdownOverlay room={room} offset={offset}/>}
    {['playing','completed'].includes(room.status) && <GamePlayScreen game={game} role={role}/>}
  </>;
}
