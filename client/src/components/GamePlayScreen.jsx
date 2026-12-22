import { useState } from 'react';
import { Flag, Timer } from 'lucide-react';
import { Dialog } from './HowToPlayModal';
import { formatTime, useTime } from './CountdownOverlay';
import WordInput from './WordInput';
import WordHistoryLadder from './WordHistoryLadder';
import VictoryModal from './VictoryModal';
import Reactions, { ReactionBadge } from './Reactions';

function Clock({ room, offset }) {
  const elapsed = useTime(room.startedAt, offset);
  return <span className="clock"><Timer size={18}/>{formatTime(elapsed)}</span>;
}

export default function GamePlayScreen({ game, role }) {
  const [ending, setEnding] = useState(false);
  const { room, send, pending, reactions, react, link, offset } = game;
  if (room.status === 'completed') return <VictoryModal game={game} role={role}/>;
  const partner = room[role === 'player1' ? 'player2' : 'player1'];
  return <section className="panel match">
    <div className="row stats">
      <Clock room={room} offset={offset}/>
      <span>{room.totalMoves} {room.totalMoves === 1 ? 'move' : 'moves'}</span>
      <button className="back" onClick={() => setEnding(true)}><Flag size={16}/> End round</button>
    </div>
    <div className="players">
      {[role, role === 'player1' ? 'player2' : 'player1'].map(p =>
        <div key={p} className={room.currentTurn === p ? 'active' : ''}>
          <span className="mascot">{room[p].mascot}</span><strong>{p === role ? 'You' : room[p].name}</strong>
          <i className={room[p].connectionStatus}/>
          <ReactionBadge reaction={reactions[p]} player={p === role ? 'You' : room[p].name}/>
        </div>)}
    </div>
    {partner.connectionStatus !== 'connected' && <p className="notice" role="status">{partner.name} is offline. They can rejoin.</p>}
    <WordInput game={game} mine={room.currentTurn === role} partner={partner}/>
    <Reactions live={link === 'live'} react={react}/>
    <WordHistoryLadder room={room}/>
    {ending && <Dialog title="End this round?" onClose={() => setEnding(false)}>
      <p>You’ll forfeit the round to {partner.name}.</p>
      <button className="btn gold" disabled={pending} onClick={() => { setEnding(false); send('terminate-game'); }}>End round</button>
      <button className="back" onClick={() => setEnding(false)}>Keep playing</button>
    </Dialog>}
  </section>;
}
