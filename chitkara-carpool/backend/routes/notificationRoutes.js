
const express = require('express');
const notification = require('../controllers/notificationController');
const { protect } = require('../middleware/auth');

const router = express.Router();

router.use(protect);

router.get('/', notification.getMyNotifications);
router.patch('/read-all', notification.markAllAsRead);
router.patch('/:id/read', notification.markAsRead);

module.exports = router;
