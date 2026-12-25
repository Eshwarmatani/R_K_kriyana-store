import app from '../app.js';
import env from '../config/env.js';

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

  // Express handles CORS first, /api/health fast-path, and single DB connection check
  return app(req, res);
}
