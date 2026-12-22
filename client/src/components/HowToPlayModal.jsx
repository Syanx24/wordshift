import { useEffect, useRef } from 'react';
import { X } from 'lucide-react';

export function Dialog({ onClose, children, title }) {
  const ref = useRef(null);
  useEffect(() => {
    const dialog = ref.current;
    dialog.showModal();
    return () => dialog.close();
  }, []);
  return <dialog className="panel" ref={ref} onCancel={onClose} aria-label={title}>
    <div className="row"><h2>{title}</h2><button aria-label="Close" className="icon" onClick={onClose}><X /></button></div>
    {children}
  </dialog>;
}

export default function HowToPlayModal({ onClose }) {
  return <Dialog title="How to play" onClose={onClose}>
    <ol className="rules">
      <li><strong>Pair up</strong>Create a room and pick a four-letter word. Share the code with a friend who picks the target.</li>
      <li><strong>Take turns</strong>The host goes first. Change exactly one letter to make a new English word. No repeats.</li>
      <li><strong>Win together</strong>Either player can reach the target. Try to finish in as few moves as possible.</li>
    </ol>
    <div className="chain" aria-label="Example word path">COLD → <b>G</b>OLD → GO<b>A</b>D → GOA<b>L</b></div>
    <button className="btn violet" onClick={onClose}>Got it!</button>
  </Dialog>;
}
