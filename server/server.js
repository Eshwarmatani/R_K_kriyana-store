import app from './app.js';
import env from './config/env.js';
import { connectDatabase } from './config/db.js';

const startServer = async () => {
  if (
    env.isProduction &&
    (!env.jwtSecret ||
      env.jwtSecret.length < 16 ||
      env.jwtSecret.includes('replace_with') ||
      env.jwtSecret.includes('CHANGE_ME'))
  ) {
    console.error(
      '[Security] Refusing to start in production without a strong JWT_SECRET (>= 16 chars).'
    );
    process.exit(1);
  }

  await connectDatabase();

  const server = app.listen(env.port, () => {
    console.log('--------------------------------------------------');
    console.log('  RK MART Backend Server Running');
    console.log(`  Environment : ${env.nodeEnv}`);
    console.log(`  URL         : http://localhost:${env.port}`);
    console.log(`  Health Check: http://localhost:${env.port}/api/health`);
    console.log('--------------------------------------------------');
  });

  const gracefulShutdown = (signal) => {
    console.log(`\n[Server] Received ${signal}. Closing server...`);
    server.close(() => {
      console.log('[Server] Closed cleanly.');
      process.exit(0);
    });
  };

  process.on('SIGINT', () => gracefulShutdown('SIGINT'));
  process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));
};

startServer();
