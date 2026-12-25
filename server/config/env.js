import dotenv from 'dotenv';

dotenv.config();

const parseNumber = (value, fallback) => {
  const num = Number(value);
  return Number.isFinite(num) ? num : fallback;
};

const env = {
  nodeEnv: process.env.NODE_ENV || 'development',
  isProduction: process.env.NODE_ENV === 'production',
  serveClient: process.env.SERVE_CLIENT === 'true',
  port: parseNumber(process.env.PORT, 5000),
  mongoUri: process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/rkmart',
  clientUrl: process.env.CLIENT_URL || 'http://localhost:5173',
  jwtSecret: process.env.JWT_SECRET || '',
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '7d',
  store: {
    currency: process.env.DEFAULT_CURRENCY || 'PKR',
    deliveryCharge: parseNumber(process.env.DEFAULT_DELIVERY_CHARGE, 150),
    freeDeliveryThreshold: parseNumber(process.env.FREE_DELIVERY_THRESHOLD, 3000),
    taxRate: parseNumber(process.env.DEFAULT_TAX_RATE, 0),
    cashierMaxDiscountPercent: parseNumber(process.env.POS_CASHIER_MAX_DISCOUNT_PERCENT, 10),
  },
  cloudinary: {
    cloudName: process.env.CLOUDINARY_CLOUD_NAME || '',
    apiKey: process.env.CLOUDINARY_API_KEY || '',
    apiSecret: process.env.CLOUDINARY_API_SECRET || '',
    isConfigured: Boolean(
      process.env.CLOUDINARY_CLOUD_NAME &&
        process.env.CLOUDINARY_API_KEY &&
        process.env.CLOUDINARY_API_SECRET
    ),
  },
};

export default env;
