import env from '../config/env.js';
import { getDatabaseStatus } from '../config/db.js';

export const getHealthStatus = (req, res) => {
  const database = getDatabaseStatus();

  res.status(200).json({
    success: true,
    status: 'ok',
    service: 'RK MART API',
    tagline: 'EVERYDAY NEEDS, JUST A CLICK AWAY',
    environment: env.nodeEnv,
    timestamp: new Date().toISOString(),
    uptimeSeconds: Math.floor(process.uptime()),
    store: {
      currency: env.store.currency,
      deliveryCharge: env.store.deliveryCharge,
      freeDeliveryThreshold: env.store.freeDeliveryThreshold,
      taxRate: env.store.taxRate,
    },
    integrations: {
      cloudinaryConfigured: env.cloudinary.isConfigured,
      payments: {
        cod: true,
        jazzcash: false,
        easypaisa: false,
      },
    },
    database,
  });
};
