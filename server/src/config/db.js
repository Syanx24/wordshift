import mongoose from 'mongoose';

mongoose.set('bufferCommands', false);
let memoryServer;

mongoose.connection.on('error', err => console.warn('[MongoDB]', err.name, err.code));
mongoose.connection.on('disconnected', () => console.warn('[MongoDB] Offline, waiting for reconnection'));
mongoose.connection.on('connected', () => console.log('[MongoDB] Connected'));

export async function connectDB() {
  const uri = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/wordshift';

  // Never silently replace an unavailable production database with empty, transient rooms.
  if (process.env.NODE_ENV !== 'production' && (process.env.WORDSHIFT_MEMORY === 'true' ||
      (!process.env.MONGODB_URI && process.env.WORDSHIFT_MEMORY !== 'false'))) {
    console.log('[MongoDB] Using temporary development storage');
    const { MongoMemoryServer } = await import('mongodb-memory-server');
    memoryServer = await MongoMemoryServer.create({ instance: { launchTimeout: 30000 } });
    return mongoose.connect(memoryServer.getUri());
  }
  return mongoose.connect(uri, {
    serverSelectionTimeoutMS: 3500, connectTimeoutMS: 3500, socketTimeoutMS: 5000,
    heartbeatFrequencyMS: 3000, waitQueueTimeoutMS: 3000
  });
}

export async function disconnectDB() {
  await mongoose.disconnect();
  await memoryServer?.stop();
}
