import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Trophy, Flag, RotateCcw } from 'lucide-react';
import { Notice } from './Setup';
import { formatTime } from './CountdownOverlay';
import WordHistoryLadder from './WordHistoryLadder';

export default function VictoryModal({ game, role }) {
  const [swapRoles, setSwap] = useState(false);
  const { room, error, send, pending } = game;
  const won = room.winner === 'both';
  const request = room.rematchRequest;
  return <section className="panel center result">
    <div className="medal gold">{won ? <Trophy size={40}/> : <Flag size={36}/>}</div>
    <div><h1>{won ? 'You did it!' : 'Round ended'}</h1>
      <p>{won ? room.winnerName + ' reached the target together.' : room.winnerName + ' won by forfeit.'}</p>
    </div>
    <div className="chain">{room.startingWord} → {room.currentWord} · {formatTime(room.duration)}</div>
    <WordHistoryLadder room={room}/>
    <Notice>{error}</Notice>
    {!request ? <>
      <label className="swap"><input type="checkbox" checked={swapRoles} onChange={e => setSwap(e.target.checked)}/>Switch roles and start with {room.targetWord}</label>
      <button className="btn violet" disabled={pending} onClick={() => send('request-rematch', { swapRoles })}><RotateCcw/>Play again</button>
    </> : request.requestedBy === role ? <p role="status">Waiting for your friend to accept…</p> : <>
      <p>{request.requesterName} wants to play again{request.swapRoles ? ' and switch roles' : ''}.</p>
      <div className="row">
        <button className="btn" disabled={pending} onClick={() => send('respond-rematch', { accept: false })}>Decline</button>
        <button className="btn mint" disabled={pending} onClick={() => send('respond-rematch', { accept: true })}>Accept</button>
      </div>
    </>}
    <Link className="back" to="/">Back home</Link>
  </section>;
}
