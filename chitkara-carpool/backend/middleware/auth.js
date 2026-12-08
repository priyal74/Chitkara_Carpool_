const jwt = require('jsonwebtoken');
const User = require('../models/User');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');

// AUTHENTICATION: "Who are you?"
// Reads the token from the header  ->  Authorization: Bearer <token>
// verifies the signature + expiry, loads the user, and puts it on req.user.
const protect = asyncHandler(async (req, res, next) => {
  const header = req.headers.authorization || '';
  if (!header.startsWith('Bearer ')) {
    throw new AppError('Please log in to continue.', 401);
  }
  const token = header.split(' ')[1];

  let decoded;
  try {
    decoded = jwt.verify(token, process.env.JWT_SECRET); // throws if tampered or expired
  } catch (err) {
    throw new AppError('Your session is invalid or has expired. Please log in again.', 401);
  }

  const user = await User.findById(decoded.id);
  if (!user) {
    throw new AppError('The account for this token no longer exists.', 401);
  }

  // If the password was changed after this token was issued, reject the old token.
  if (user.passwordChangedAt && decoded.iat < Math.floor(user.passwordChangedAt.getTime() / 1000)) {
    throw new AppError('Password was changed recently. Please log in again.', 401);
  }

  req.user = user;
  next();
});

// AUTHORIZATION (role based): "Are you allowed to do this?"
// Usage: router.get('/users', protect, authorize('admin'), handler)
const authorize = (...roles) => (req, res, next) => {
  if (!req.user || !roles.includes(req.user.role)) {
    return next(new AppError('You do not have permission to perform this action.', 403));
  }
  next();
};

module.exports = { protect, authorize };
