import User from '../models/User.js';
import { ApiError, asyncHandler } from '../utils/apiError.js';

export const getUsers = asyncHandler(async (req, res) => {
  const filter = {};
  if (req.query.role !== undefined && req.query.role !== '') {
    if (typeof req.query.role !== 'string') {
      throw new ApiError(400, 'Invalid role filter.');
    }
    const allowedRoles = ['customer', 'cashier', 'manager', 'admin'];
    const roleVal = req.query.role.trim();
    if (!allowedRoles.includes(roleVal)) {
      throw new ApiError(400, 'Invalid role filter.');
    }
    filter.role = roleVal;
  }

  const users = await User.find(filter).sort({ createdAt: -1 });
  res.status(200).json({ success: true, count: users.length, users });
});

export const updateUserStatus = asyncHandler(async (req, res) => {
  const user = await User.findById(req.params.id);
  if (!user) throw new ApiError(404, 'User not found.');

  if (user._id.toString() === req.user._id.toString()) {
    if (req.body.isActive === false) {
      throw new ApiError(400, 'You cannot deactivate your own admin account.');
    }
    if (req.body.role !== undefined && req.body.role !== user.role) {
      throw new ApiError(400, 'You cannot change your own admin role.');
    }
  }

  if (req.body.isActive !== undefined) {
    user.isActive = Boolean(req.body.isActive);
  }
  if (req.body.role !== undefined) {
    user.role = req.body.role;
  }

  await user.save();
  res.status(200).json({
    success: true,
    message: 'User updated successfully.',
    user: user.toJSON(),
  });
});
