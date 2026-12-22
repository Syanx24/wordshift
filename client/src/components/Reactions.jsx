import { useState } from 'react';
import { SmilePlus } from 'lucide-react';
import { Dialog } from './HowToPlayModal';
import { quickReactions, extraReactions, reactionNames } from '../utils/reactions';

export function ReactionBadge({ reaction, player }) {
  return <span className="reactionSlot" role="status" aria-atomic="true">
    {reaction && <span key={reaction.timestamp} className="reactionBadge">
      <span aria-hidden="true" className="reactionFace">{reaction.emoji}</span>
      <svg aria-hidden="true" className="reactionStars" viewBox="0 0 100 100"
        stroke="currentColor" strokeWidth="3" strokeLinejoin="round" strokeLinecap="round">
        <path fill="#ffdd52" d="M11 0 Q13 12 24 13 Q13 15 11 27 Q9 15 -2 13 Q9 11 11 0Z"/>
        <path fill="#ff8bb7" d="M88 70 Q90 80 99 82 Q90 83 88 94 Q86 84 77 82 Q86 80 88 70Z"/>
        <path className="reactionRays" strokeWidth="5" d="M75 6l4-10 M86 14l10-10 M94 25l11-3"/>
      </svg>
      <span className="visuallyHidden">{player} reacted with {reactionNames.get(reaction.emoji)}</span>
    </span>}
  </span>;
}

export default function Reactions({ react, live }) {
  const [more, setMore] = useState(false);

  function button([emoji, label]) {
    return <button key={emoji} disabled={!live} aria-label={label} title={label}
      onClick={() => { setMore(false); react(emoji); }}>{emoji}</button>;
  }

  return <div className="reactions" role="group" aria-label="Send a reaction">
    {quickReactions.map(button)}
    <button aria-label="More reactions" title="More reactions" aria-haspopup="dialog"
      className="moreReactions" disabled={!live} onClick={() => setMore(true)}><SmilePlus size={22}/></button>
    {more && <Dialog title="More reactions" onClose={() => setMore(false)}>
      <div className="emojiGrid">{extraReactions.map(button)}</div>
    </Dialog>}
  </div>;
}
