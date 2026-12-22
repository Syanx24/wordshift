# Wordshift

Wordshift is a cooperative two-player word game. The host chooses a starting word and sends a room code or link to a friend. The friend sets the target. Both players win when either one reaches it.

## Play

Start with four letters. On your turn, select a tile, tap a replacement letter and confirm. With a physical keyboard, type the full word and press Enter, or press 1–4 to select a tile. Every move must change exactly one letter, make an English word and avoid all previous words.

For example, COLD → CORD → CARD → WARD → WARM.

## Local development

Install dependencies with `npm ci` in both `server` and `client`. Run `npm run dev` from each folder in separate terminals. The default client runs at http://localhost:5173 and proxies API and Socket.IO traffic to port 5000. To test on a phone on the same trusted network, open the LAN address printed by Vite and share a room from that address.

- The server reads `MONGODB_URI` and `PORT` from the environment or `server/.env`.
- For an isolated local game, set `WORDSHIFT_MEMORY=true` in development. Unconfigured development servers also use temporary MongoDB unless explicitly disabled. These rooms disappear on restart.
- For persistent rooms, configure `MONGODB_URI` and unset `WORDSHIFT_MEMORY`. For production, set `NODE_ENV=production`. A database outage returns HTTP 503 until MongoDB reconnects. Health is available at `/api/health`.
- The client uses `VITE_API_URL` (including `/api`) and `VITE_SOCKET_URL` (server origin). Set these before `npm run build` for separate hosting. Without them, production expects same-origin routes. Both servers should be updated together.
- Socket.IO delivery and the active-round cache use one Node process. Multiple replicas require a shared Socket.IO adapter and suitable session routing. MongoDB checks turn revisions on write.

## Verification

From `server`, run `node --test test/realtime.test.js ../client/src/utils/sound.test.js`. The integration tests start a temporary MongoDB and a local HTTP server on a free port. For the older scenario runners, use `NODE_ENV=test`, `PORT=0` and `WORDSHIFT_MEMORY=true`, then run `node test/runner.js`, `node test/phase2-runner.js` and `node test/phase3-runner.js` individually.

From `client`, run `npm run build` to check the production bundle.
