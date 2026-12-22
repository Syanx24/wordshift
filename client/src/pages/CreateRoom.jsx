import { useNavigate } from 'react-router-dom';
import { roomApi } from '../services/api';
import { useGame } from '../context/GameContext';
import Setup from '../components/Setup';
import { playSound } from '../utils/sound';

export default function CreateRoom() {
  const navigate = useNavigate();
  const { saveSession } = useGame();
  return <Setup onSubmit={async data => {
    const { roomId, playerId } = await roomApi.createRoom(data);
    saveSession(roomId, playerId, 'player1', data.name, data.mascot);
    playSound('joined');
    navigate('/room/' + roomId, { replace: true });
  }}/>;
}
