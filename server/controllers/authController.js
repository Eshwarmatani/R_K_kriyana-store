import User from '../models/User.js';
import { ApiError, asyncHandler } from '../utils/apiError.js';
import { signToken } from '../middleware/authMiddleware.js';

export const register = asyncHandler(async (req, res) => {
  const { name, email, phone, password } = req.body;

  const existing = await User.findOne({ email: String(email).toLowerCase().trim() });
  if (existing) {
    throw new ApiError(409, 'An account with this email already exists.');
  }

  // Always force role to 'customer' on public registration to prevent privilege escalation
  const user = await User.create({
    name,
    email,
    phone,
    passwordHash: password,
    role: 'customer',
  });

  const token = signToken(user);

  res.status(201).json({
    success: true,
    message: 'Account created successfully.',
    token,
    user: user.toJSON(),
  });
});

export const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;

  const user = await User.findOne({
    email: String(email).toLowerCase().trim(),
  }).select('+passwordHash');

  if (!user || !(await user.comparePassword(password))) {
    throw new ApiError(401, 'Invalid email or password.');
  }

  if (!user.isActive) {
    throw new ApiError(403, 'Your account has been deactivated. Contact store support.');
  }

  user.lastLoginAt = new Date();
  await user.save({ validateBeforeSave: false });

  const token = signToken(user);

  res.status(200).json({
    success: true,
    message: 'Signed in successfully.',
    token,
    user: user.toJSON(),
  });
});

export const getMe = asyncHandler(async (req, res) => {
  res.status(200).json({
    success: true,
    user: req.user.toJSON(),
  });
});

export const updateMe = asyncHandler(async (req, res) => {
  const { name, phone } = req.body;
  const user = await User.findById(req.user._id);
  if (!user) throw new ApiError(404, 'User not found.');

  if (name !== undefined) user.name = name;
  if (phone !== undefined) user.phone = phone;
  await user.save();

  res.status(200).json({
    success: true,
    message: 'Profile updated successfully.',
    user: user.toJSON(),
  });
});

export const changePassword = asyncHandler(async (req, res) => {
  const { currentPassword, newPassword } = req.body;
  const user = await User.findById(req.user._id).select('+passwordHash');
  if (!user) throw new ApiError(404, 'User not found.');

  const isMatch = await user.comparePassword(currentPassword);
  if (!isMatch) {
    throw new ApiError(400, 'Current password is incorrect.');
  }

  user.passwordHash = newPassword;
  await user.save();

  res.status(200).json({
    success: true,
    message: 'Password changed successfully.',
  });
});

export const logout = asyncHandler(async (_req, res) => {
  res.status(200).json({
    success: true,
    message: 'Signed out successfully.',
  });
});
