import { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { CircleHelp, Vibrate, VibrateOff, Volume2, VolumeX } from 'lucide-react';
import HowToPlayModal from './HowToPlayModal';
import { isSoundEnabled, setSoundEnabled, playSound } from '../utils/sound';
import { supportsHaptics, isHapticsEnabled, setHapticsEnabled } from '../utils/haptics';

export default function Navbar() {
  const { pathname } = useLocation();
  const [rules, setRules] = useState(false);
  const [sound, setSound] = useState(isSoundEnabled);
  const [haptics, setHaptics] = useState(isHapticsEnabled);
  return <header>
    <Link className="brand" to="/"><img src="/mark.svg" width="44" height="44" alt="" />Wordshift</Link>
    <nav>
      <button className="control" aria-label="Sound" aria-pressed={sound} title={sound ? 'Mute sounds' : 'Enable sounds'}
        onClick={() => { setSoundEnabled(!sound); setSound(!sound); }}>
        {sound ? <Volume2 /> : <VolumeX />}
      </button>
      {supportsHaptics() && <button className="control haptics" aria-label="Vibration" aria-pressed={haptics}
        title={haptics ? 'Disable vibration' : 'Enable vibration'}
        onClick={() => { setHapticsEnabled(!haptics); setHaptics(!haptics); }}>
        {haptics ? <Vibrate/> : <VibrateOff/>}
      </button>}
      {pathname === '/' ? <a href="#how-to-play" className="control" aria-label="How to play">
        <CircleHelp /><span>How to play</span>
      </a> : <button className="control" aria-label="How to play" onClick={() => { playSound('tap'); setRules(true); }}>
        <CircleHelp /><span>How to play</span>
      </button>}
    </nav>
    {rules && <HowToPlayModal onClose={() => setRules(false)} />}
  </header>;
}
