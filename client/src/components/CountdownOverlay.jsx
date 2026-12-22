import { useEffect, useState, useRef } from 'react';
import { playSound } from '../utils/sound';

export function useTime(timestamp, offset, countdown = false) {
  const [now, setNow] = useState(Date.now);
  useEffect(() => {
    if (!timestamp) return;
    const timer = setInterval(() => setNow(Date.now()), countdown ? 50 : 250);
    return () => clearInterval(timer);
  }, [timestamp, countdown]);
  const delta = now + offset - Date.parse(timestamp);
  return countdown ? Math.max(0, Math.min(3, Math.ceil(-delta / 1000))) : Math.max(0, Math.floor(delta / 1000));
}

export function formatTime(value) {
  return [Math.floor(value / 60), value % 60].map(n => String(n).padStart(2, '0')).join(':');
}

export default function CountdownOverlay({ room, offset }) {
  const count = useTime(room.startsAt, offset, true);
  const played = useRef(4);
  useEffect(() => {
    if (count && count < played.current) {
      played.current = count;
      playSound('tick');
    }
  }, [count]);
  return <section className="panel center">
    <h1>Get ready!</h1>
    <p className="chain">{room.startingWord} → {room.targetWord}</p>
    <strong className="count" key={count}>{count || 'Go!'}</strong>
    <p>{room.player1.name} goes first</p>
  </section>;
}
