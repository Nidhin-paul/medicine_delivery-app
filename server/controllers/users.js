// Placeholder user controller
const asyncHandler = require('../middleware/async');
const User = require('../models/User');
const logEvent = require('../utils/logger');

// @desc    Get all users
// @route   GET /api/v1/users
// @access  Private/Admin
exports.getUsers = asyncHandler(async (req, res, next) => {
  const users = await User.find(req.query);
  res.status(200).json(users);
});

// @desc    Get single user
// @route   GET /api/v1/users/:id
// @access  Private/Admin
exports.getUser = asyncHandler(async (req, res, next) => {
  const user = await User.findById(req.params.id);
  if (!user) {
    return res.status(404).json({ message: 'User not found' });
  }
  res.status(200).json(user);
});

// @desc    Update user
// @route   PUT /api/v1/users/:id
// @access  Private/Admin
exports.updateUser = asyncHandler(async (req, res, next) => {
  const user = await User.findByIdAndUpdate(req.params.id, req.body, { new: true });
  if (!user) {
    return res.status(404).json({ message: 'User not found' });
  }

  await logEvent({
    user: req.user ? req.user._id : null, // Assuming auth middleware attaches user
    action: 'UPDATE_SETTINGS',
    details: `Updated user profile for: ${user.email}`,
    ip: req.ip,
    userAgent: req.get('User-Agent'),
    severity: 'WARNING'
  });

  res.status(200).json(user);
});

// @desc    Delete user
// @route   DELETE /api/v1/users/:id
// @access  Private/Admin
exports.deleteUser = asyncHandler(async (req, res, next) => {
  const user = await User.findByIdAndDelete(req.params.id);
  if (!user) {
    return res.status(404).json({ message: 'User not found' });
  }

  await logEvent({
    user: req.user ? req.user._id : null,
    action: 'DELETE_USER',
    details: `Deleted user account: ${user.email}`,
    ip: req.ip,
    userAgent: req.get('User-Agent'),
    severity: 'CRITICAL'
  });

  res.status(200).json({ message: 'User deleted' });
});

// @desc    Create user
// @route   POST /api/v1/users
// @access  Private/Admin
exports.createUser = asyncHandler(async (req, res, next) => {
  const { name, email, password, role, phone } = req.body;
  const user = await User.create({ name, email, password, role, phone });

  await logEvent({
    user: req.user ? req.user._id : user._id,
    action: 'REGISTER',
    details: `Created new user by admin: ${email}`,
    ip: req.ip,
    userAgent: req.get('User-Agent'),
    severity: 'INFO'
  });

  res.status(201).json(user);
});
