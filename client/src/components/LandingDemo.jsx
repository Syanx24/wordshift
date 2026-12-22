import { useEffect, useRef, useState } from 'react';
import { ArrowRight, Check, Pause, Play, RotateCcw } from 'lucide-react';
import { playSound } from '../utils/sound';
import { vibrate } from '../utils/haptics';

const heroPath = ['COLD', 'CORD', 'CARD', 'WARD', 'WARM'];
function useDemo(path, delay) {
  const ref = useRef(null);
  const [step, setStep] = useState(0);
  const [auto, setAuto] = useState(() => !window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  const [visible, setVisible] = useState(false);
  const word = path[step];
  const next = path[step + 1];

  useEffect(() => {
    let inView = false;
    const update = () => setVisible(inView && !document.hidden);
    const observer = new IntersectionObserver(([entry]) => {
      inView = entry.intersectionRatio >= 0.35;
      update();
    }, { threshold: 0.35 });
    observer.observe(ref.current);
    document.addEventListener('visibilitychange', update);
    return () => {
      observer.disconnect();
      document.removeEventListener('visibilitychange', update);
    };
  }, []);

  useEffect(() => {
    if (!auto || !visible) return;
    const timer = setTimeout(() => setStep(next ? step + 1 : 0), next ? delay : 2600);
    return () => clearTimeout(timer);
  }, [auto, visible, step, next, delay]);

  function advance() {
    setAuto(false);
    setStep(next ? step + 1 : 0);
    const cue = next === path.at(-1) ? 'win' : next ? 'move' : 'tap';
    playSound(cue);
    vibrate(cue);
  }
  function switchMode() {
    if (!next) setStep(0);
    setAuto(!auto);
  }
  return { ref, word, next, auto, setAuto, switchMode, advance, running: auto && visible };
}

function Tiles({ word, highlight, gold }) {
  return <span className="tiles" aria-label={word}>
    {[...word].map((letter, i) => <span key={i + letter}
      className={'tile ' + (gold ? 'gold' : i === highlight ? 'lilac' : '')}>{letter}</span>)}
  </span>;
}

function Cursor() {
  return <svg className="demoCursor" viewBox="0 0 40 46" aria-hidden="true">
    <g stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
      <path className="clickRays" d="M9 8L5 3M6 14L1 13M16 6L17 1" />
      <path d="M12 11L37 23L26 26L33 37L26 41L19 30L12 38Z" fill="white"/>
    </g>
  </svg>;
}

export function Demo() {
  const { ref, auto, setAuto, switchMode, advance, word, next, running } = useDemo(heroPath, 2350);
  const changed = next && [...word].findIndex((c, i) => c !== next[i]);

  return <div ref={ref} className="demo">
    <button className="shiftExample" onClick={advance} onPointerDown={() => setAuto(false)}
      aria-label={next ? 'Try a shift from ' + word + ' to ' + next : 'Solved! Replay the example'}>
      <span className="example">
        <Tiles word={word} highlight={changed} gold={!next}/>
        {next ? <svg aria-hidden="true" className="curved" viewBox="0 0 86 42" fill="none">
          <path d="M4 29Q35 -4 78 23M60 26L80 24L73 6" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="5"/>
        </svg> : <Check aria-hidden="true" className="curved" color="#16815c"/>}
        <Tiles word="WARM" gold/>
      </span>
      <span className="demoStep">
        {next ? <>Try a shift <span>{word[changed]} <ArrowRight size={15}/> {next[changed]}</span></>
          : <>Solved! <span>Replay <RotateCcw size={15}/></span></>}
        {running && <Cursor/>}
      </span>
    </button>
    <button className="playToggle" aria-label={auto ? 'Pause example' : 'Resume automatic example'}
      title={auto ? 'Pause example' : 'Resume automatic example'} onClick={switchMode}>
      {auto ? <Pause/> : <Play/>}
    </button>
  </div>;
}
