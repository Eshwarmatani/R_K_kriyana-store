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

let pendingConnection = null;

export const connectDatabase = async ({ exitOnError = env.isProduction } = {}) => {
  mongoose.set('strictQuery', true);

  if (mongoose.connection.readyState === 1) {
    return true;
  }

  if (pendingConnection) {
    return pendingConnection;
  }

  pendingConnection = (async () => {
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
      if (exitOnError) {
        process.exit(1);
      }
      console.warn(
        '[MongoDB] Continuing without active DB connection. Verify MONGODB_URI and Atlas Network Access.'
      );
      return false;
    } finally {
      pendingConnection = null;
    }
  })();

  return pendingConnection;
};
