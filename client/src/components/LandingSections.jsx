import { Plus } from 'lucide-react';
import { useState } from 'react';
import Buddy from './Buddy';
import { playSound } from '../utils/sound';
import { vibrate } from '../utils/haptics';

const steps = [
  ['Pair up', 'Pick a four-letter word and share your room code. Your friend picks the target.'],
  ['Take turns', 'Swap one letter to make a new English word. No repeats!'],
  ['Win together', 'Reach the target to win as a team. How few moves can you make?']
];

function StepArt({ step }) {
  return <svg aria-hidden="true" className="stepArt" viewBox="0 0 180 124" stroke="currentColor"
    fill="none" strokeWidth="3.6" strokeLinecap="round" strokeLinejoin="round">
    <ellipse cx="90" cy="113" rx="48" ry="6" fill="#211c2d" opacity=".12" stroke="none"/>
    {step === 0 && <g transform="rotate(-8 90 60)">
      <path d="M38 49L81 16Q90 9 99 16L142 49V99H38Z" fill="#ec6994"/>
      <rect x="51" y="21" width="78" height="70" rx="9" fill="white"/>
      <path d="M90 38C79 21 57 43 90 60C123 43 101 21 90 38Z" fill="#ff8db1"/>
      <path d="M38 49L90 79L142 49V98Q142 105 135 105H45Q38 105 38 98Z" fill="#ff9abd"/>
      <path d="M40 102L80 73Q90 66 100 73L140 102" fill="#ffbad4"/>
      <path d="M20 61H29M11 75H27M20 89H29M145 20L155 11M150 31H164"/>
    </g>}
    {step === 1 && <>
      <path d="M51 29Q81 -4 125 24M123 10L128 26L111 28"/>
      {['C', 'W'].map((letter, i) => <g key={letter} transform={i ? 'translate(97 34) rotate(9 31 31)' : 'translate(21 34) rotate(-9 31 31)'}>
        <rect y="5" width="62" height="64" rx="12" fill="currentColor"/>
        <rect width="62" height="64" rx="12" fill={i ? '#ffdd5b' : '#bc9dff'}/>
        <text x="31" y="48" fill="currentColor" stroke="none" textAnchor="middle">{letter}</text>
      </g>)}
      <path d="M10 33L19 39M23 18L29 29M160 35L172 29M153 24L158 14"/>
    </>}
    {step === 2 && <g transform="rotate(7 90 60)">
      <path d="M62 32H33Q32 71 76 67M118 32H147Q148 71 104 67" strokeWidth="12"/>
      <path d="M62 32H33Q32 71 76 67M118 32H147Q148 71 104 67" stroke="#ffdb4b" strokeWidth="5"/>
      <path d="M82 65V77Q82 90 66 91V97H114V91Q98 90 98 77V65" fill="#ffb639"/>
      <path d="M52 23H128Q128 78 90 78T52 23Z" fill="#ffdc4b"/>
      <rect x="47" y="13" width="86" height="13" rx="6" fill="#ffe785"/>
      <path d="M76 41V48M104 41V48M83 55Q90 63 97 55" strokeWidth="5"/>
      <path d="M63 33L66 48" stroke="white" strokeWidth="5"/>
      <rect x="60" y="92" width="60" height="15" rx="5" fill="#6ae6b6"/>
      <path d="M22 64Q24 76 35 77Q23 79 22 90Q19 79 9 77Q20 75 22 64ZM145 1Q146 11 157 13Q146 14 145 25Q143 14 133 13Q144 11 145 1Z" fill="#fff"/>
    </g>}
  </svg>;
}

export function HowItWorks() {
  return <section id="how-to-play" className="howBand" aria-labelledby="how-heading">
    <div className="landingWidth">
      <h2 id="how-heading">How to play</h2>
      <ol className="steps">
        {steps.map(([title, text], i) => <li key={title}>
          <StepArt step={i}/>
          <div>
            <h3><span>{i + 1}</span>{title}</h3>
            <p>{text}</p>
          </div>
          {i < 2 && <svg className="stepTrail" aria-hidden="true" viewBox="0 0 120 48" fill="none"
            stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
            <path d="M4 38Q52 -10 109 26" strokeDasharray="5 8"/>
            <path d="M96 32L113 29L106 14"/>
          </svg>}
        </li>)}
      </ol>
    </div>
  </section>;
}

function WifiSteps() {
  const { hostname, origin } = window.location;
  const localOnly = /^(localhost|127\..*|0\.0\.0\.0|\[::1\])$/.test(hostname);
  return <ol>
    <li>Connect both devices to the same Wi-Fi. {localOnly
      ? 'On both devices, open Wordshift using the host computer’s Wi-Fi IP address and port instead of localhost.'
      : <>Open <strong>{origin}</strong> on both devices.</>}</li>
    <li><strong>Player 1</strong> taps <strong>Create room</strong>, picks a starting word and shares the six-character room code.</li>
    <li><strong>Player 2</strong> taps <strong>Join room</strong>, enters the code, then picks a target word and taps <strong>Start round</strong>.</li>
  </ol>;
}

const questions = [
  ['Do we need an account?', 'No sign-up or download needed. Create a room in your browser, then send your friend the link or six-character code.'],
  ['How do we play on the same Wi-Fi?', <WifiSteps />],
  ['What if I lose connection?', 'The game tries to reconnect automatically. You can also reopen the room link in the same browser on the same device to return to your seat.'],
  ['Can I turn off sounds or vibration?', 'Use the speaker button at the top of the page. On supported devices, the vibration button lets you switch haptics off separately.']
];

export function Questions() {
  return <section className="questionBand" aria-labelledby="questions-heading">
    <div className="landingWidth">
      <h2 id="questions-heading">Quick answers</h2>
      {questions.map(([title, answer]) => <details key={title} name="faq">
        <summary>{title}<Plus size={22} aria-hidden="true"/></summary>
        {typeof answer === 'string' ? <p>{answer}</p> : answer}
      </details>)}
    </div>
  </section>;
}

export function TeamPlay({ children }) {
  const [reaction, setReaction] = useState(null);
  function cheer(emoji) {
    playSound('reaction');
    vibrate('reaction');
    setReaction({ emoji, id: Date.now() });
  }
  return <section className="teamPlay" aria-labelledby="team-heading">
    <div className="teamArt">
      <Buddy/><Buddy star/>
      <div className="cheers" role="group" aria-label="Try a reaction">
        {['👏','❤️','🔥'].map(emoji => <button key={emoji} onClick={() => cheer(emoji)}>{emoji}</button>)}
      </div>
      {reaction && <span className="cheerEmoji" key={reaction.id} aria-hidden="true"
        onAnimationEnd={() => setReaction(null)}>{reaction.emoji}</span>}
    </div>
    <h2 id="team-heading">Better together</h2>
    <p>Pick a friend, trade words and cheer each other on with live reactions.</p>
    {children}
  </section>;
}
