export default function WordHistoryLadder({ room }) {
  return <details className="history">
    <summary>Word history · {room.totalMoves} {room.totalMoves === 1 ? 'move' : 'moves'}</summary>
    <ol>
      {room.wordHistory.slice().reverse().map(({word, playerName, changedIndex, player}, i) =>
        <li key={word}>
          <span>{room.totalMoves - i || 'Start'}</span>
          <strong>{[...word].map((c, j) => <span className={j === changedIndex ? 'lilac' : ''} key={j}>{c}</span>)}</strong>
          <span>{room[player].mascot} {playerName}</span>
        </li>)}
    </ol>
  </details>;
}
