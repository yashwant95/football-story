const mongoose = require('mongoose');
const dns = require('dns');

let memoryServer = null;

async function connectDB() {
  const uri = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/episode_football';
  const allowFallback = process.env.ALLOW_IN_MEMORY_FALLBACK !== 'false';

  if (uri.startsWith('mongodb+srv://')) {
    try {
      dns.setServers(['8.8.8.8', '1.1.1.1']);
    } catch (_) {
      // Ignore if custom DNS servers cannot be applied in restricted environments
    }
  }

  try {
    await mongoose.connect(uri, {
      serverSelectionTimeoutMS: 8000,
    });
    console.log('[DB] Connected to MongoDB successfully.');
    return { mode: 'external', uri };
  } catch (err) {
    if (!allowFallback) {
      throw err;
    }
    console.warn(`[DB] External MongoDB unreachable (${err.message}). Starting embedded mongodb-memory-server...`);
    const { MongoMemoryServer } = require('mongodb-memory-server');
    memoryServer = await MongoMemoryServer.create();
    const memUri = memoryServer.getUri();
    await mongoose.connect(memUri);
    console.log(`[DB] Connected to embedded MongoDB Memory Server: ${memUri}`);
    return { mode: 'memory', uri: memUri };
  }
}

async function disconnectDB() {
  await mongoose.disconnect();
  if (memoryServer) {
    await memoryServer.stop();
    memoryServer = null;
  }
}

module.exports = { connectDB, disconnectDB };
