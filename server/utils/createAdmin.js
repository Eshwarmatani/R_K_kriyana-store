/**
 * Production-safe Admin Bootstrap Utility
 * Creates or promotes an admin user using environment variables without hardcoding credentials.
 *
 * Usage:
 *   $env:ADMIN_NAME="Store Owner"
 *   $env:ADMIN_EMAIL="owner@rkmart.pk"
 *   $env:ADMIN_PHONE="03001234567"
 *   $env:ADMIN_PASSWORD="StrongPassword123!"
 *   npm run create-admin
 */
import mongoose from 'mongoose';
import env from '../config/env.js';
import User from '../models/User.js';

const run = async () => {
  const name = process.env.ADMIN_NAME?.trim() || 'RK MART Admin';
  const email = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  const phone = process.env.ADMIN_PHONE?.trim();
  const password = process.env.ADMIN_PASSWORD;

  if (!email || !phone || !password || password.length < 8) {
    console.error(
      '[create-admin] ADMIN_EMAIL, ADMIN_PHONE, and ADMIN_PASSWORD (>= 8 chars) environment variables are required.'
    );
    process.exit(1);
  }

  await mongoose.connect(env.mongoUri, { serverSelectionTimeoutMS: 8000 });
  try {
    let user = await User.findOne({ email }).select('+passwordHash');
    if (user) {
      user.name = name;
      user.phone = phone;
      user.passwordHash = password;
      user.role = 'admin';
      user.isActive = true;
      await user.save();
      console.log(`[create-admin] Updated existing user "${email}" as active admin.`);
    } else {
      user = await User.create({
        name,
        email,
        phone,
        passwordHash: password,
        role: 'admin',
        isActive: true,
      });
      console.log(`[create-admin] Created new admin user "${email}".`);
    }
  } finally {
    await mongoose.disconnect();
  }
};

run().catch((err) => {
  console.error('[create-admin] Error:', err.message);
  process.exit(1);
});
