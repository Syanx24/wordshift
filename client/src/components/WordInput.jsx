import { useState, useEffect, useLayoutEffect, useRef } from 'react';
import { ArrowRight, Delete, LockKeyhole } from 'lucide-react';
import { playSound } from '../utils/sound';
import { vibrate } from '../utils/haptics';

export default function WordInput({ game, mine, partner }) {
  const { room, pending, error, send, clearError, link } = game;
  const word = room.currentWord;
  const board = useRef(null);
  const [selected, select] = useState(null);
  const [draft, setDraft] = useState(word);
  const [typing, setTyping] = useState('');
  const [local, setLocal] = useState('');
  const changed = [...draft].filter((c, i) => c !== word[i]).length;
  const enabled = mine && !pending && link !== 'offline';

  function resetDraft() {
    setLocal('');
    setTyping('');
    setDraft(word);
    select(null);
  }

  // Keep the keyboard mounted as turns change. Only discard edits after a new word arrives.
  useLayoutEffect(resetDraft, [word]);

  // Animate the committed letter only, even if two turns change the same position.
  const initialMove = useRef(room.totalMoves);
  const lastIndex = room.wordHistory.at(-1)?.changedIndex;
  useLayoutEffect(() => {
    if (room.totalMoves === initialMove.current) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const flip = board.current.children[lastIndex]?.animate?.([
      { transform: 'perspective(240px) rotateX(-65deg)', backgroundColor: '#ffda4b' },
      { transform: 'translateY(-5px) scale(1.09)', backgroundColor: '#6ae6b6', offset: 0.38 },
      { transform: 'scale(1)', backgroundColor: '#6ae6b6', offset: 0.68 },
      { transform: 'scale(1)', backgroundColor: 'white' }
    ], { duration: 510, easing: 'ease-out' });
    return () => flip?.cancel();
  }, [room.totalMoves, lastIndex]);

  function reset() {
    clearError();
    resetDraft();
  }

  function type(key) {
    if (!enabled) return;
    if (key === 'Backspace' || key === 'Escape') return reset();
    if (!/^[A-Za-z]$/.test(key)) return;
    clearError();
    if (selected === null) {
      setLocal('Select the letter you want to change first.');
      return;
    }
    setLocal('');
    setDraft(word.slice(0, selected) + key.toUpperCase() + word.slice(selected + 1));
    playSound('tap');
    vibrate('tap');
  }

  function confirm() {
    if (!enabled) return;
    if (draft.includes(' ') || changed > 1) {
      setLocal(draft.includes(' ') ? 'Enter four letters.' : 'Change exactly one letter.');
      playSound('invalid');
      vibrate('invalid');
      return;
    }
    if (!changed || room.wordHistory.some(entry => entry.word === draft)) {
      setLocal(changed ? draft + ' has already been used.' : 'Change one letter first.');
      playSound('invalid');
      vibrate('invalid');
      return;
    }
    send('submit-word', { word: draft });
  }

  useEffect(() => {
    function press(e) {
      if (!enabled || e.metaKey || e.altKey || e.ctrlKey || e.repeat || document.querySelector('dialog[open]')) return;
      if (e.key === 'Enter' && (typing || e.target.closest('.board,.keyboard') || e.target === document.body)) {
        e.preventDefault();
        confirm();
      }
      else if (/^[1-4]$/.test(e.key)) { reset(); select(Number(e.key) - 1); }
      else if (selected === null && (/^[a-z]$/i.test(e.key) || (typing && e.key === 'Backspace'))) {
        const value = e.key === 'Backspace' ? typing.slice(0, -1) : (typing.length === 4 ? '' : typing) + e.key.toUpperCase();
        setTyping(value);
        setDraft(value ? value.padEnd(4, ' ') : word);
        clearError();
        setLocal(value.length === 4 && [...value].filter((c, i) => c !== word[i]).length !== 1
          ? 'Change exactly one letter.' : '');
        playSound('tap');
      } else type(e.key);
    }
    window.addEventListener('keydown', press);
    return () => window.removeEventListener('keydown', press);
  });

  return <div className="playArea">
    <div className="row goal"><span>Current <strong>{word}</strong></span><ArrowRight size={20}/><span>Target <strong className="gold">{room.targetWord}</strong></span></div>
    <h2 aria-live="polite" className="turnHeading">
      <span key={room.currentTurn} className={mine ? 'turnIn' : 'turnOut'}>
        {mine ? 'Your turn' : partner.name + '’s turn'}
      </span>
    </h2>
    <div ref={board} className={'tiles board' + (local || error ? ' rejected' : '')}>
      {[...draft].map((c, i) => <button key={i} disabled={!enabled}
        aria-label={'Letter ' + (i + 1) + ', ' + c} aria-pressed={i === selected}
        className={'tile ' + (word[i] !== c ? 'mint' : i === selected ? 'lilac' : '')}
        onClick={() => { reset(); select(i); playSound('tap'); vibrate('tap'); }}>{c}</button>)}
    </div>
    <p className={'hint ' + (error || local ? 'bad' : '')} role="status">
      {error || local || (!mine ? 'Waiting for your friend’s move…' :
        typing ? 'Type a four-letter word and press Enter.' :
        selected === null ? 'Select a tile, then choose a new letter.' : changed ? word + ' → ' + draft : 'Choose a letter to replace ' + word[selected] + '.')}
    </p>
    <div className="keyboard" role="group" aria-label="Letter keyboard" aria-disabled={!enabled}>
      {['QWERTYUIOP','ASDFGHJKL','ZXCVBNM'].map((row, i) =>
        <div key={row}>
          {[...row].map(c => <button disabled={!enabled} key={c} onClick={() => type(c)}>{c}</button>)}
          {i === 2 && <button disabled={!enabled} aria-label="Undo change" onClick={reset}><Delete size={22}/></button>}
        </div>)}
      <button className="btn violet" disabled={!enabled || changed !== 1 || draft.includes(' ')} onClick={confirm}>
        {!mine ? <><LockKeyhole size={20}/> Keyboard locked</> :
          <>{pending ? 'Checking…' : draft === room.targetWord ? 'Finish together!' : 'Confirm shift'} <ArrowRight/></>}
      </button>
    </div>
  </div>;
}
