import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { Plus, LogIn, Users, ChevronDown } from 'lucide-react';
import { playSound } from '../utils/sound';
import { useGame } from '../context/GameContext';
import Buddy from '../components/Buddy';
import { Demo } from '../components/LandingDemo';
import { HowItWorks, Questions, TeamPlay } from '../components/LandingSections';

function RoomActions() {
  return <div className="actions">
    <Link to="/create" className="btn violet" onClick={() => playSound('tap')}><Plus/>Create room</Link>
    <Link to="/join" className="btn gold" onClick={() => playSound('tap')}><LogIn/>Join room</Link>
  </div>;
}

// Keep the room controls within thumb reach only between the two sets of links.
function MobileActions({ hero, closing }) {
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    const observer = new IntersectionObserver(() => {
      setVisible(hero.current?.getBoundingClientRect().bottom < 12 &&
        closing.current?.getBoundingClientRect().top >= window.innerHeight - 8);
    }, { threshold: [0, 0.01] });
    observer.observe(hero.current);
    observer.observe(closing.current);
    return () => observer.disconnect();
  }, [hero, closing]);
  return visible && <div className="mobilePlay"><RoomActions /></div>;
}

function Doodles() {
  return <div className="doodles" aria-hidden="true">
    {['spark1','spark2','spark3','spark4'].map(c => <svg className={c} key={c} viewBox="0 0 50 56">
      <path d="M25 2Q27 25 48 27Q29 30 25 54Q21 31 2 28Q23 25 25 2Z" stroke="currentColor" strokeWidth="3.6" strokeLinejoin="round"/>
    </svg>)}
    <svg className="spring" viewBox="0 0 125 80"><path d="M3 68C62 71 80 2 48 7C17 13 45 78 119 28" fill="none" stroke="currentColor" strokeLinecap="round" strokeDasharray="6 9" strokeWidth="3.5"/></svg>
    <svg className="bolt" viewBox="0 0 55 77"><path d="M29 3L3 43L23 41L14 74L52 25L32 30L48 4Z" fill="var(--yellow)" stroke="currentColor" strokeLinejoin="round" strokeWidth="4"/></svg>
  </div>;
}

export default function Home() {
  const { session } = useGame();
  const hero = useRef(null);
  const closing = useRef(null);
  return <div className="landing">
    <div className="heroWrap" ref={hero}>
      <section className="hero">
        <Doodles />
        <div className="eyebrow"><Users size={17}/>2-PLAYER GAME</div>
        <h1 aria-label="Wordshift"><span>WORD</span><span>SHIFT</span></h1>
        <p className="tagline">Change one letter at a time.<br className="mobile"/> Reach the target together.</p>
        <div className="stage">
          <Buddy /><Demo /><Buddy star />
        </div>
        <RoomActions />
        {session?.roomId && <Link className="resume" to={'/room/' + session.roomId}>Return to room {session.roomId} →</Link>}
      </section>
      <a className="peek" href="#how-to-play">See how it works <ChevronDown size={18}/></a>
    </div>
    <HowItWorks />
    <Questions />
    <div ref={closing}><TeamPlay><RoomActions /></TeamPlay></div>
    <MobileActions hero={hero} closing={closing}/>
  </div>;
}
