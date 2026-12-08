const fs = require('fs');
const path = require('path');
const mongoose = require('mongoose');
const User = require('../models/User');
const Ride = require('../models/Ride');
const Booking = require('../models/Booking');
const PaymentMethod = require('../models/PaymentMethod');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');
const { PROFILE_DIR } = require('../middleware/upload');

// All routes in this file are protected by protect + authorize('admin') in routes/adminRoutes.js

// GET /api/admin/stats
exports.getStats = asyncHandler(async (req, res) => {
  const [users, rides, activeRides, bookings] = await Promise.all([
    User.countDocuments(),
    Ride.countDocuments(),
    Ride.countDocuments({ status: 'upcoming' }),
    Booking.countDocuments()
  ]);
  res.json({ success: true, stats: { users, rides, activeRides, bookings } });
});

// GET /api/admin/users
exports.getUsers = asyncHandler(async (req, res) => {
  const users = await User.find().sort({ createdAt: -1 });
  res.json({ success: true, count: users.length, users: users.map((u) => u.toClient(req)) });
});

// GET /api/admin/rides
exports.getAllRides = asyncHandler(async (req, res) => {
  const rides = await Ride.find().populate('driver', 'name email photo phone').sort({ createdAt: -1 });
  res.json({ success: true, count: rides.length, rides: rides.map((r) => r.toClient(req)) });
});

// DELETE /api/admin/users/:id  -> removes the user and everything that belongs to them
exports.deleteUser = asyncHandler(async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) throw new AppError('Invalid id.', 400);
  if (req.params.id === String(req.user._id)) throw new AppError('You cannot delete your own admin account.', 400);

  const user = await User.findById(req.params.id);
  if (!user) throw new AppError('User not found.', 404);
  if (user.role === 'admin') throw new AppError('Admin accounts cannot be deleted from here.', 400);

  const rides = await Ride.find({ driver: user._id }).select('_id');
  const rideIds = rides.map((r) => r._id);
  await Booking.deleteMany({ $or: [{ ride: { $in: rideIds } }, { passenger: user._id }] });
  await Ride.deleteMany({ driver: user._id });
  await PaymentMethod.deleteMany({ user: user._id });
  if (user.photo) fs.unlink(path.join(PROFILE_DIR, path.basename(user.photo)), () => {});
  await user.deleteOne();

  res.json({ success: true, message: 'User and all related data deleted.' });
});
