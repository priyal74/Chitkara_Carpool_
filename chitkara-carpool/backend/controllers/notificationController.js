
const Notification = require('../models/Notification');
const asyncHandler = require('../utils/asyncHandler');
const AppError = require('../utils/AppError');
const mongoose = require('mongoose');

// GET /api/notifications
exports.getMyNotifications = asyncHandler(async (req, res) => {
  const notifications = await Notification.find({
    recipient: req.user._id
  }).sort({ createdAt: -1 }).limit(50);

  const unreadCount = await Notification.countDocuments({
    recipient: req.user._id,
    isRead: false
  });

  res.json({
    success: true,
    notifications,
    unreadCount
  });
});

// PATCH /api/notifications/:id/read
exports.markAsRead = asyncHandler(async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) {
    throw new AppError('Invalid notification ID.', 400);
  }

  const notification = await Notification.findOneAndUpdate(
    {
      _id: req.params.id,
      recipient: req.user._id
    },
    { isRead: true },
    { new: true }
  );

  if (!notification) {
    throw new AppError('Notification not found.', 404);
  }

  res.json({
    success: true,
    message: 'Notification marked as read.',
    notification
  });
});

// PATCH /api/notifications/read-all
exports.markAllAsRead = asyncHandler(async (req, res) => {
  await Notification.updateMany(
    {
      recipient: req.user._id,
      isRead: false
    },
    { isRead: true }
  );

  res.json({
    success: true,
    message: 'All notifications marked as read.'
  });
});
