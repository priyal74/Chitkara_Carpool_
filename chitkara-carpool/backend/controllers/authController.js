
const crypto = require('crypto');
const User = require('../models/User');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');
const { signToken } = require('../utils/helpers');
const { sendOtpEmail } = require('../utils/email');

const EMAIL_PATTERN = /^[a-zA-Z0-9._%+-]+@chitkara\.edu\.in$/;
const sha256 = (text) =>
  crypto.createHash('sha256').update(text).digest('hex');

const generateOtp = () => String(crypto.randomInt(100000, 1000000));
const expiryTime = () => new Date(Date.now() + 15 * 60 * 1000);

// POST /api/auth/signup
exports.signup = asyncHandler(async (req, res) => {
  const name = String(req.body.name || '').trim();
  const email = String(req.body.email || '').trim().toLowerCase();
  const password = String(req.body.password || '');

  if (!name || !email || !password) {
    throw new AppError('Name, email and password are required.', 400);
  }
  if (!EMAIL_PATTERN.test(email)) {
    throw new AppError('Please use your @chitkara.edu.in email.', 400);
  }
  if (password.length < 6) {
    throw new AppError('Password must contain at least 6 characters.', 400);
  }

  if (await User.findOne({ email })) {
    throw new AppError('An account with this email already exists. Please login.', 409);
  }

  const user = await User.create({ name, email, password });

  res.status(201).json({
    success: true,
    message: 'Account created successfully.',
    token: signToken(user._id),
    user: user.toClient(req)
  });
});

// POST /api/auth/login
exports.login = asyncHandler(async (req, res) => {
  const email = String(req.body.email || '').trim().toLowerCase();
  const password = String(req.body.password || '');

  if (!email || !password) {
    throw new AppError('Email and password are required.', 400);
  }

  const user = await User.findOne({ email }).select('+password');

  if (!user || !(await user.comparePassword(password))) {
    throw new AppError('Invalid email or password.', 401);
  }

  res.json({
    success: true,
    message: 'Login successful.',
    token: signToken(user._id),
    user: user.toClient(req)
  });
});

// GET /api/auth/me
exports.getMe = asyncHandler(async (req, res) => {
  res.json({ success: true, user: req.user.toClient(req) });
});

// POST /api/auth/forgot-password



// POST /api/auth/reset-password

// POST /api/auth/forgot-password
exports.forgotPassword = asyncHandler(async (req, res) => {
  const email = String(req.body.email || '').trim().toLowerCase();

  if (!EMAIL_PATTERN.test(email)) {
    throw new AppError('Please enter a valid Chitkara email.', 400);
  }

  const user = await User.findOne({ email });

  if (!user) {
    throw new AppError('No account found with this email address.', 404);
  }

  const code = generateOtp();

  user.resetCodeHash = sha256(code);
  user.resetCodeExpires = expiryTime();
  await user.save();

  try {
    await sendOtpEmail(email, code, 'password reset');
  } catch (error) {
    console.error('Password reset OTP email failed:', error.message);

    user.resetCodeHash = undefined;
    user.resetCodeExpires = undefined;
    await user.save();

    throw new AppError(
      'Could not send OTP email. Please try again later.',
      500
    );
  }

  res.json({
    success: true,
    message: 'Password reset OTP has been sent to your registered email address.'
  });
});


// POST /api/auth/change-password (protected)
// POST /api/auth/reset-password
exports.resetPassword = asyncHandler(async (req, res) => {
  const email = String(req.body.email || '').trim().toLowerCase();
  const code = String(req.body.code || '').trim();
  const newPassword = String(req.body.newPassword || '');

  if (!EMAIL_PATTERN.test(email)) {
    throw new AppError('Please enter a valid Chitkara email.', 400);
  }

  if (!code || !newPassword) {
    throw new AppError('Verification code and new password are required.', 400);
  }

  if (newPassword.length < 6) {
    throw new AppError('Password must contain at least 6 characters.', 400);
  }

  const user = await User.findOne({ email })
    .select('+resetCodeHash +resetCodeExpires');

  if (
    !user ||
    !user.resetCodeHash ||
    !user.resetCodeExpires ||
    user.resetCodeExpires < new Date() ||
    user.resetCodeHash !== sha256(code)
  ) {
    throw new AppError('Invalid or expired verification code.', 400);
  }

  user.password = newPassword;
  user.resetCodeHash = undefined;
  user.resetCodeExpires = undefined;

  await user.save();

  res.json({
    success: true,
    message: 'Password reset successfully. Please log in with your new password.'
  });
});
exports.changePassword = asyncHandler(async (req, res) => {
  const currentPassword = String(req.body.currentPassword || '');
  const newPassword = String(req.body.newPassword || '');

  if (!currentPassword || !newPassword) {
    throw new AppError('Current password and new password are required.', 400);
  }
  if (newPassword.length < 6) {
    throw new AppError('New password must contain at least 6 characters.', 400);
  }
  if (currentPassword === newPassword) {
    throw new AppError('New password must be different from your current password.', 400);
  }

  const user = await User.findById(req.user._id).select('+password');

  if (!user || !(await user.comparePassword(currentPassword))) {
    throw new AppError('Your current password is incorrect.', 401);
  }

  user.password = newPassword;
  await user.save();

  res.json({
    success: true,
    message: 'Password changed successfully. Please log in again on all devices.'
  });
});

// POST /api/auth/change-email/request (protected)
exports.requestEmailChange = asyncHandler(async (req, res) => {
  const newEmail = String(req.body.newEmail || '').trim().toLowerCase();
  const currentPassword = String(req.body.currentPassword || '');

  if (!EMAIL_PATTERN.test(newEmail)) {
    throw new AppError('Please enter a valid @chitkara.edu.in email.', 400);
  }
  if (!currentPassword) {
    throw new AppError('Please enter your current password.', 400);
  }

  const user = await User.findById(req.user._id).select('+password');

  if (!user || !(await user.comparePassword(currentPassword))) {
    throw new AppError('Your current password is incorrect.', 401);
  }

  if (newEmail === user.email) {
    throw new AppError('This is already your current email address.', 400);
  }

  if (await User.findOne({ email: newEmail })) {
    throw new AppError('This email is already registered with another account.', 409);
  }

  const code = generateOtp();

  user.pendingEmail = newEmail;
  user.emailChangeCodeHash = sha256(code);
  user.emailChangeCodeExpires = expiryTime();
  await user.save();

  try {
    await sendOtpEmail(newEmail, code, 'email address change');
  } catch (error) {
    console.error('Email change OTP failed:', error.message);
    user.pendingEmail = undefined;
    user.emailChangeCodeHash = undefined;
    user.emailChangeCodeExpires = undefined;
    await user.save();
    throw new AppError('Could not send verification email. Please check email configuration and try again.', 500);
  }

  res.json({
    success: true,
    message: 'Verification code sent to your new email address.'
  });
});

// POST /api/auth/change-email/verify (protected)
exports.verifyEmailChange = asyncHandler(async (req, res) => {
  const code = String(req.body.code || '').trim();

  if (!code) {
    throw new AppError('Please enter the verification code.', 400);
  }

  const user = await User.findById(req.user._id)
    .select('+pendingEmail +emailChangeCodeHash +emailChangeCodeExpires');

  if (
    !user ||
    !user.pendingEmail ||
    !user.emailChangeCodeHash ||
    !user.emailChangeCodeExpires ||
    user.emailChangeCodeExpires < new Date() ||
    user.emailChangeCodeHash !== sha256(code)
  ) {
    throw new AppError('Invalid or expired verification code.', 400);
  }

  if (await User.findOne({ email: user.pendingEmail, _id: { $ne: user._id } })) {
    throw new AppError('This email is already registered with another account.', 409);
  }

  user.email = user.pendingEmail;
  user.pendingEmail = undefined;
  user.emailChangeCodeHash = undefined;
  user.emailChangeCodeExpires = undefined;
  await user.save();

  res.json({
    success: true,
    message: 'Email address changed successfully.',
    user: user.toClient(req)
  });
});
