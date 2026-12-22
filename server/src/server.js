import 'dotenv/config';
import express from 'express';
import http from 'node:http';
import mongoose from 'mongoose';
import { Server as SocketIOServer } from 'socket.io';
import cors from 'cors';
import { connectDB } from './config/db.js';
import roomRoutes from './routes/roomRoutes.js';
import { initializeSocket } from './sockets/roomSocket.js';

const app = express();
const server = http.createServer(app);
const port = process.env.PORT || 5000;
const corsOptions = { origin: true, methods: ['GET', 'POST', 'OPTIONS'] };
const io = new SocketIOServer(server, {
  cors: corsOptions, maxHttpBufferSize: 16384, pingInterval: 10000, pingTimeout: 10000
});

app.use(cors(corsOptions));
app.use(express.json({ limit: '16kb' }));
app.use(express.urlencoded({ extended: false, limit: '16kb' }));
app.use('/api', (req, res, next) => {
  res.set('Cache-Control', 'no-store');
  if (mongoose.connection.readyState !== 1 && !req.path.startsWith('/words/')) {
    return res.status(503).json({ success: false, status: 'offline', error: 'Reconnecting to game storage. Please try again shortly.' });
  }
  next();
});
app.get('/api/health', (req, res) => res.json({ status: 'ok', timestamp: new Date(), service: 'wordshift-backend' }));
app.use('/api', roomRoutes);
app.use((err, req, res, next) => {
  if (res.headersSent) return next(err);
  res.status(err.status || 500).json({ success: false, error: err.status === 413 ? 'Request too large.' : 'Unable to process this request.' });
});

initializeSocket(io);

server.on('error', err => {
  if (err.code === 'EADDRINUSE') {
    console.error('Port %s in use. Retrying in 5 seconds.', port);
    setTimeout(listen, 5000);
  } else {
    console.error('Unable to start HTTP server', err.code);
    process.exit(1);
  }
});
function listen() {
  if (!server.listening) server.listen(port);
}
server.on('listening', () => console.log('WORDSHIFT listening on port', server.address().port));

// Mongoose retries runtime outages automatically. Initial connection failures need a retry loop.
async function startServer() {
  try {
    await connectDB();
  } catch (err) {
    console.warn('[MongoDB] Initial connection failed, retrying', err.name);
    setTimeout(startServer, 5000);
  }
  listen();
}
startServer();

export { app, server, io };
