const User = require('../models/User');
const ErrorResponse = require('../utils/errorResponse');
const asyncHandler = require('../middleware/async');
const sendEmail = require('../utils/sendEmail');
const crypto = require('crypto');
const { logEvent } = require('../utils/logger');

// @desc    Register user
// @route   POST /api/v1/auth/register
// @access  Public
exports.register = asyncHandler(async (req, res, next) => {
  const { name, email, password, phone, address } = req.body;

  // Validate required fields
  if (!name || !email || !password || !phone || !address) {
    return next(new ErrorResponse('Please provide all required fields', 400));
  }

  // Check if user exists
  const existingUser = await User.findOne({ email });
  if (existingUser) {
    return next(new ErrorResponse('User already exists with this email', 400));
  }

  // Create user
  const user = await User.create({
    name,
    email,
    password,
    phone,
    address,
    role: 'user' // Default role is 'user'
  });

  await logEvent({
    user: user._id,
    action: 'REGISTER',
    details: 'New user registered',
    ip: req.ip,
    userAgent: req.get('User-Agent'),
    severity: 'INFO'
  });

  sendTokenResponse(user, 200, res);
});

// @desc    Login user
// @route   POST /api/v1/auth/login
// @access  Public
exports.login = asyncHandler(async (req, res, next) => {
  const { email, password } = req.body;

  // Validate email & password
  if (!email || !password) {
    return next(new ErrorResponse('Please provide an email and password', 400));
  }

  // Check for user
  const user = await User.findOne({ email }).select('+password');

  if (!user) {
    await logEvent({
      action: 'ACCESS_DENIED',
      details: `Failed login attempt for email: ${email}`,
      ip: req.ip,
      userAgent: req.get('User-Agent'),
      severity: 'WARNING'
    });
    return next(new ErrorResponse('Invalid credentials', 401));
  }

  // Check if user is active
  if (user.isActive === false) {
    await logEvent({
      user: user._id,
      action: 'ACCESS_DENIED',
      details: 'Login attempt on suspended account',
      ip: req.ip,
      userAgent: req.get('User-Agent'),
      severity: 'WARNING'
    });
    return next(new ErrorResponse('Your account has been suspended. Please contact support.', 401));
  }

  // Check if password matches
  const isMatch = await user.matchPassword(password);

  if (!isMatch) {
    await logEvent({
      user: user._id,
      action: 'ACCESS_DENIED',
      details: 'Failed login attempt (Invalid Password)',
      ip: req.ip,
      userAgent: req.get('User-Agent'),
      severity: 'WARNING'
    });
    return next(new ErrorResponse('Invalid credentials', 401));
  }

  await logEvent({
    user: user._id,
    action: 'LOGIN',
    details: 'Successful user login',
    ip: req.ip,
    userAgent: req.get('User-Agent'),
    severity: 'INFO'
  });

  sendTokenResponse(user, 200, res);
});

// @desc    Get current logged in user
// @route   GET /api/v1/auth/me
// @access  Private
exports.getMe = asyncHandler(async (req, res, next) => {
  const user = await User.findById(req.user.id);

  res.status(200).json({
    success: true,
    data: user
  });
});

// @desc    Update user details
// @route   PUT /api/v1/auth/updatedetails
// @access  Private
exports.updateDetails = asyncHandler(async (req, res, next) => {
  const fieldsToUpdate = {
    name: req.body.name,
    email: req.body.email,
    phone: req.body.phone,
    address: req.body.address
  };

  const user = await User.findByIdAndUpdate(req.user.id, fieldsToUpdate, {
    new: true,
    runValidators: true
  });

  res.status(200).json({
    success: true,
    data: user
  });
});

// @desc    Update password
// @route   PUT /api/v1/auth/updatepassword
// @access  Private
exports.updatePassword = asyncHandler(async (req, res, next) => {
  const user = await User.findById(req.user.id).select('+password');

  // Check current password
  if (!(await user.matchPassword(req.body.currentPassword))) {
    return next(new ErrorResponse('Password is incorrect', 401));
  }

  user.password = req.body.newPassword;
  await user.save();

  sendTokenResponse(user, 200, res);
});

// @desc    Forgot password
// @route   POST /api/v1/auth/forgotpassword
// @access  Public
exports.forgotPassword = asyncHandler(async (req, res, next) => {
  const user = await User.findOne({ email: req.body.email });

  if (!user) {
    return next(new ErrorResponse('There is no user with that email', 404));
  }

  // Get reset token
  const resetToken = user.getResetPasswordToken();

  await user.save({ validateBeforeSave: false });

  // Create reset url
  // Hardcoded to frontend port 5173 for development
  const resetUrl = `http://localhost:5173/reset-password/${resetToken}`;

  const message = `You are receiving this email because you (or someone else) has requested the reset of a password. Please make a PUT request to: \n\n ${resetUrl}`;

  try {
    await sendEmail({
      email: user.email,
      subject: 'Password reset token',
      message
    });

    res.status(200).json({ success: true, data: 'Email sent' });
  } catch (err) {
    console.log(err);
    user.resetPasswordToken = undefined;
    user.resetPasswordExpire = undefined;

    await user.save({ validateBeforeSave: false });

    return next(new ErrorResponse('Email could not be sent', 500));
  }
});

// @desc    Reset password
// @route   PUT /api/v1/auth/resetpassword/:resettoken
// @access  Public
exports.resetPassword = asyncHandler(async (req, res, next) => {
  // Get hashed token
  const resetPasswordToken = crypto
    .createHash('sha256')
    .update(req.params.resettoken)
    .digest('hex');

  const user = await User.findOne({
    resetPasswordToken,
    resetPasswordExpire: { $gt: Date.now() }
  });

  if (!user) {
    return next(new ErrorResponse('Invalid token', 400));
  }

  // Set new password
  user.password = req.body.password;
  user.resetPasswordToken = undefined;
  user.resetPasswordExpire = undefined;
  await user.save();

  sendTokenResponse(user, 200, res);
});

// Get token from model, create cookie and send response
const sendTokenResponse = (user, statusCode, res) => {
  // Create token
  const token = user.getSignedJwtToken();

  const options = {
    expires: new Date(
      Date.now() + process.env.JWT_COOKIE_EXPIRE * 24 * 60 * 60 * 1000
    ),
    httpOnly: true
  };

  if (process.env.NODE_ENV === 'production') {
    options.secure = true;
  }

  res
    .status(statusCode)
    .cookie('token', token, options)
    .json({
      success: true,
      token,
      user: {
        _id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        phone: user.phone,
        address: user.address
      }
    });
};

// @desc    Get system notifications for logged in user
// @route   GET /api/v1/auth/notifications
// @access  Private
exports.getNotifications = asyncHandler(async (req, res, next) => {
  const Notification = require('../models/Notification');
  const userRole = req.user.role; // user, admin, delivery, superadmin

  // Define scope mapping
  // 'ALL' is for everyone
  // 'USERS' is for role 'user'
  // 'PHARMACIES' is for role 'admin' (assuming pharmacy admins are role 'admin')
  // 'DELIVERY' is for role 'delivery'
  // 'ADMINS' is for role 'admin' or 'superadmin'

  const scopes = ['ALL'];

  if (userRole === 'user') {
    scopes.push('USERS');
  } else if (userRole === 'admin') {
    scopes.push('PHARMACIES');
    scopes.push('ADMINS');
  } else if (userRole === 'delivery') {
    scopes.push('DELIVERY');
  } else if (userRole === 'superadmin') {
    scopes.push('ADMINS');
    scopes.push('PHARMACIES'); // Superadmin sees everything likely, but technically 'Admin' scope covers them
  }

  const notifications = await Notification.find({
    scope: { $in: scopes }
  }).sort('-createdAt');

  res.status(200).json({
    success: true,
    count: notifications.length,
    data: notifications
  });
});
