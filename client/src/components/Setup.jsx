import { useEffect, useState } from 'react';
import { ArrowLeft, ArrowRight, Dices } from 'lucide-react';
import { Link } from 'react-router-dom';
import { playSound } from '../utils/sound';

const presets = ['COLD', 'WARM', 'LOVE', 'BARK', 'FIRE', 'GOLD', 'GAME', 'PLAY', 'MOON', 'TAIL', 'STAR', 'WIRE'];
const avatars = ['😎','🐻','🐸','🐵','🐼','🦊','👩‍🦰','🧑‍🦱'];

export function Back({ to = '/' }) {
  return <Link to={to} className="back"><ArrowLeft size={18}/> {to === '/' ? 'Home' : 'Change code'}</Link>;
}

export function Notice({ children }) {
  return children ? <p className="notice" role="alert">{children}</p> : null;
}

export function ServerWait() {
  const [slow, setSlow] = useState(false);
  useEffect(() => {
    const timer = setTimeout(() => setSlow(true), 5000);
    return () => clearTimeout(timer);
  }, []);
  return slow && <p role="status">Still connecting. The game server can take a minute to wake up.</p>;
}

export function message(err) {
  return err.response?.data?.error || 'Can’t reach the server. Check your connection and try again.';
}

export default function Setup({ room, onSubmit, rematch, pending, serverError }) {
  const guest = !!room;
  const [name, setName] = useState(guest ? 'Player 2' : 'Player 1');
  const [mascot, setMascot] = useState(guest ? '🐻' : '😎');
  const [word, setWord] = useState(guest && room.startingWord !== 'WARM' ? 'WARM' : 'COLD');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const choices = presets.filter(w => w !== word && w !== room?.startingWord);

  function choose(value) {
    setError('');
    setWord(value.toUpperCase().replace(/[^A-Z]/g, '').slice(0, 4));
    playSound('tap');
  }

  async function submit(e) {
    e.preventDefault();
    if (busy || pending) return;
    const issue = !name.trim() ? 'Enter a player name.' : word.length !== 4 ? 'Enter a four-letter word.' :
      word === room?.startingWord ? 'Pick a different word from the start.' : '';
    if (issue) {
      setError(issue);
      playSound('invalid');
      return;
    }
    setError('');
    setBusy(true);
    try {
      await onSubmit({ name: name.trim(), mascot, [guest ? 'targetWord' : 'startingWord']: word });
    } catch (err) {
      setError(message(err));
      playSound('invalid');
    } finally {
      setBusy(false);
    }
  }

  return <form className="panel" onSubmit={submit}>
    {!rematch && <Back to={guest ? '/join' : '/'}/>}
    <div>
      <h1>{rematch ? 'New round' : guest ? 'Join room' : 'Create room'}</h1>
      <p>{guest ? <><strong>{room.player1.name}</strong> picked <b>{room.startingWord}</b>. Choose the target.</> : 'Choose your starting word, then invite a friend.'}</p>
    </div>
    {!rematch && <>
      <label>Your name
        <input value={name} maxLength={30} autoComplete="nickname" onFocus={e => e.target.select()}
          onChange={e => { setName(e.target.value); setError(''); }}/>
      </label>
      <div role="group" aria-label="Choose an avatar" className="avatars">
        {avatars.map(a => <button type="button" key={a} aria-pressed={a === mascot} onClick={() => { setMascot(a); playSound('tap'); }}>{a}</button>)}
      </div>
    </>}
    <div>
      <div className="row">
        <label htmlFor="word">{guest ? 'Target' : 'Starting'} word</label>
        <button type="button" className="back" onClick={() => choose(choices[Math.floor(Math.random() * choices.length)])}><Dices size={20}/>Random</button>
      </div>
      <input id="word" className="wordField" value={word} autoComplete="off" spellCheck={false} autoCapitalize="characters"
        onFocus={e => e.target.select()} onChange={e => choose(e.target.value)} />
      <div className="presets">
        {presets.filter(w => w !== room?.startingWord).slice(0,4).map(w => <button type="button" key={w} aria-pressed={word === w} onClick={() => choose(w)}>{w}</button>)}
      </div>
    </div>
    <Notice>{error || serverError}</Notice>
    {busy && !guest && !rematch && <ServerWait/>}
    <button className={'btn ' + (guest ? 'gold' : 'violet')} disabled={busy || pending}>
      {busy || pending ? 'Connecting…' : guest ? 'Start round' : 'Create room'} <ArrowRight />
    </button>
  </form>;
}
