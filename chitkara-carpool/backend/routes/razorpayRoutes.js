const express = require('express');
const { protect } = require('../middleware/auth');
const razorpay = require('../controllers/razorpayController');
const router = express.Router();
router.use(protect);
router.post('/order', razorpay.createOrder);
router.post('/verify', razorpay.verifyPayment);
module.exports = router;
