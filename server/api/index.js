import app from '../app.js';
import env from '../config/env.js';
import { connectDatabase } from '../config/db.js';

export default async function handler(req, res) {
  if (
    env.isProduction &&
    (!env.jwtSecret ||
      env.jwtSecret.length < 16 ||
      env.jwtSecret.includes('replace_with') ||
      env.jwtSecret.includes('CHANGE_ME'))
  ) {
    return res.status(500).json({
      success: false,
      message: 'Server security configuration error: strong JWT_SECRET is required.',
    });
  }

  const connected = await connectDatabase({ exitOnError: false });
  if (!connected) {
    return res.status(503).json({
      success: false,
      message:
        'Database connection unavailable. Verify MONGODB_URI and Atlas Network Access.',
    });
  }

  return app(req, res);
}
