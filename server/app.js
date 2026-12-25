import express from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import mongoose from 'mongoose';
import env from './config/env.js';
import { connectDatabase } from './config/db.js';
import healthRoutes from './routes/healthRoutes.js';
import authRoutes from './routes/authRoutes.js';
import addressRoutes from './routes/addressRoutes.js';
import categoryRoutes from './routes/categoryRoutes.js';
import productRoutes from './routes/productRoutes.js';
import cartRoutes from './routes/cartRoutes.js';
import couponRoutes from './routes/couponRoutes.js';
import orderRoutes from './routes/orderRoutes.js';
import inventoryRoutes from './routes/inventoryRoutes.js';
import supplierRoutes from './routes/supplierRoutes.js';
import purchaseRoutes from './routes/purchaseRoutes.js';
import posRoutes from './routes/posRoutes.js';
import userRoutes from './routes/userRoutes.js';
import adminRoutes from './routes/adminRoutes.js';
import reportRoutes from './routes/reportRoutes.js';
import { errorHandler, notFoundHandler } from './middleware/errorMiddleware.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const clientDistPath = path.resolve(__dirname, '..', 'client', 'dist');
const clientIndexPath = path.join(clientDistPath, 'index.html');
const shouldServeClient = env.serveClient && fs.existsSync(clientIndexPath);

const app = express();

if (env.isProduction) {
  app.set('trust proxy', 1);
}

// Security headers
app.use(
  helmet(
    shouldServeClient
      ? {
          contentSecurityPolicy: {
            directives: {
              defaultSrc: ["'self'"],
              scriptSrc: ["'self'"],
              styleSrc: ["'self'", "'unsafe-inline'", 'https://fonts.googleapis.com'],
              fontSrc: ["'self'", 'https://fonts.gstatic.com', 'data:'],
              imgSrc: ["'self'", 'data:', 'https:'],
              connectSrc: ["'self'"],
            },
          },
        }
      : undefined
  )
);

// CORS configuration (strip trailing slashes from configured origins)
const allowedOrigins = env.clientUrl
  .split(',')
  .map((origin) => origin.trim().replace(/\/+$/, ''))
  .filter(Boolean);

app.use(
  cors({
    origin: (origin, callback) => {
      if (!origin || allowedOrigins.includes(origin)) {
        return callback(null, true);
      }
      return callback(new Error(`CORS policy blocked origin: ${origin}`));
    },
    credentials: true,
  })
);

// Body parsing
app.use(express.json({ limit: '2mb' }));
app.use(express.urlencoded({ extended: true, limit: '2mb' }));

// Request logging
if (!env.isProduction) {
  app.use(morgan('dev'));
}

// Root welcome endpoint (when serving API separately)
if (!shouldServeClient) {
  app.get('/', (_req, res) => {
    res.status(200).json({
      success: true,
      name: 'RK MART API',
      tagline: 'EVERYDAY NEEDS, JUST A CLICK AWAY',
      health: '/api/health',
      version: '1.0.0',
    });
  });
}

// API Routes
app.use('/api/health', healthRoutes);

// Ensure DB connection for API routes (runs after CORS so browser receives clean errors instead of Network Error)
app.use('/api', async (req, res, next) => {
  if (mongoose.connection.readyState === 1) {
    return next();
  }
  const connected = await connectDatabase({ exitOnError: false });
  if (!connected) {
    return res.status(503).json({
      success: false,
      message:
        'Database is not connected yet. Set MONGODB_URI (MongoDB Atlas) in backend environment variables.',
    });
  }
  return next();
});

app.use('/api/auth', authRoutes);
app.use('/api/addresses', addressRoutes);
app.use('/api/categories', categoryRoutes);
app.use('/api/products', productRoutes);
app.use('/api/cart', cartRoutes);
app.use('/api/coupons', couponRoutes);
app.use('/api/orders', orderRoutes);
app.use('/api/inventory', inventoryRoutes);
app.use('/api/suppliers', supplierRoutes);
app.use('/api/purchases', purchaseRoutes);
app.use('/api/pos', posRoutes);
app.use('/api/users', userRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/reports', reportRoutes);

// Optional unified production SPA serving (when SERVE_CLIENT=true & client/dist exists)
if (shouldServeClient) {
  app.use(express.static(clientDistPath));
  app.get(/^\/(?!api(?:\/|$)).*/, (_req, res) => {
    res.sendFile(clientIndexPath);
  });
}

// 404 & Centralized Error Handling
app.use(notFoundHandler);
app.use(errorHandler);

export default app;
