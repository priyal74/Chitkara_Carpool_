
const express = require('express');
const auth = require('../controllers/authController');
const { protect } = require('../middleware/auth');

const router = express.Router();

// PUBLIC routes
router.post('/signup', auth.signup);
router.post('/login', auth.login);
router.post('/forgot-password', auth.forgotPassword);
router.post('/reset-password', auth.resetPassword);

// PROTECTED routes
router.get('/me', protect, auth.getMe);
router.post('/change-password', protect, auth.changePassword);
router.post('/change-email/request', protect, auth.requestEmailChange);
router.post('/change-email/verify', protect, auth.verifyEmailChange);

module.exports = router;
