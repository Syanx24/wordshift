import { act, createRoom, failure, joinRoom, readRoom, snapshot } from '../services/game.js';

function endpoint(action) {
  return async (req, res) => {
    try {
      const code = req.params?.roomId;
      const body = req.body || {};
      let room;
      let owner;
      if (action === 'create') {
        room = await createRoom(body);
        owner = room.player1;
      } else if (action === 'join') {
        room = await joinRoom(code, body);
        owner = room.player2;
      } else if (action === 'get') {
        room = await readRoom(code);
      } else {
        room = await act(action, code, body);
      }
      return res.status(action === 'create' ? 201 : 200).json({
        success: true, roomId: room.roomId, playerId: owner?.playerId,
        isWinner: action === 'submit-word' ? room.winner === 'both' : undefined,
        room: snapshot(room), serverNow: Date.now()
      });
    } catch (err) {
      const response = failure(err);
      return res.status(response.status).json(response);
    }
  };
}

export const roomController = {
  createRoom: endpoint('create'),
  getRoom: endpoint('get'),
  joinRoom: endpoint('join'),
  submitTargetWord: endpoint('submit-target-word'),
  startGame: endpoint('start-game'),
  submitMove: endpoint('submit-word'),
  terminateRoom: endpoint('terminate-game'),
  rematch: endpoint('request-rematch'),
  requestRematch: endpoint('request-rematch'),
  respondRematch: endpoint('respond-rematch')
};
