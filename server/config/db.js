import mongoose from 'mongoose';
import env from './env.js';

const READY_STATES = {
  0: 'disconnected',
  1: 'connected',
  2: 'connecting',
  3: 'disconnecting',
};

export const getDatabaseStatus = () => {
  const conn = mongoose.connection;
  return {
    status: READY_STATES[conn.readyState] || 'unknown',
    connected: conn.readyState === 1,
    name: conn.name || null,
    host: conn.host || null,
  };
};

export const connectDatabase = async () => {
  mongoose.set('strictQuery', true);

  try {
    const conn = await mongoose.connect(env.mongoUri, {
      serverSelectionTimeoutMS: 5000,
    });
    console.log(
      `[MongoDB] Connected: ${conn.connection.host}/${conn.connection.name}`
    );
    return true;
  } catch (error) {
    console.error(`[MongoDB] Connection failed: ${error.message}`);
    if (env.isProduction) {
      process.exit(1);
    }
    console.warn(
      '[MongoDB] Continuing in development mode so the API can report health status. Start MongoDB or configure MONGODB_URI in server/.env.'
    );
    return false;
  }
};
