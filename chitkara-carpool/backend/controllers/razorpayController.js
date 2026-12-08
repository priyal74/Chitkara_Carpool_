const crypto = require('crypto');
const Razorpay = require('razorpay');
const mongoose = require('mongoose');
const Ride = require('../models/Ride');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');
const { todayString } = require('../utils/helpers');
const PaymentTransaction = require('../models/PaymentTransaction');

function client() {
  const key_id = process.env.RAZORPAY_KEY_ID;
  const key_secret = process.env.RAZORPAY_KEY_SECRET;
  if (!key_id || !key_secret) throw new AppError('Razorpay is not configured yet. Add your Razorpay test keys to backend/.env to enable checkout.', 503);
  return { instance: new Razorpay({ key_id, key_secret }), key_id, key_secret };
}

// POST /api/razorpay/order — amount is always calculated on the server from the saved ride.
exports.createOrder = asyncHandler(async (req, res) => {
  const { rideId } = req.body;
  const seats = Number(req.body.seats || 1);
  if (!mongoose.isValidObjectId(rideId)) throw new AppError('Select a valid ride.', 400);
  if (!Number.isInteger(seats) || seats < 1 || seats > 8) throw new AppError('Choose between 1 and 8 seats.', 400);
  const ride = await Ride.findById(rideId).populate('driver', 'name');
  if (!ride || ride.status !== 'upcoming' || ride.date < todayString()) throw new AppError('This ride is no longer available.', 404);
  if (ride.driver._id.equals(req.user._id)) throw new AppError('You cannot book your own ride.', 400);
  if (ride.seatsLeft < seats) throw new AppError('Not enough seats are available.', 400);
  const { instance, key_id } = client();
  const amount = Math.round(Number(ride.price) * seats * 100);
  if (!Number.isSafeInteger(amount) || amount < 100) throw new AppError('Invalid ride amount.', 400);
  const order = await instance.orders.create({ amount, currency: 'INR', receipt: `ride_${String(ride._id).slice(-12)}_${Date.now()}`, notes: { rideId: String(ride._id), passengerId: String(req.user._id), seats: String(seats) } });
  await PaymentTransaction.create({ orderId: order.id, user: req.user._id, ride: ride._id, seats, amount, currency: 'INR' });
  res.status(201).json({ success: true, keyId: key_id, order, ride: { id: ride._id, pickup: ride.pickup, destination: ride.destination, price: ride.price }, seats });
});

// POST /api/razorpay/verify — verify Checkout's signature before the frontend creates a booking.
exports.verifyPayment = asyncHandler(async (req, res) => {
  const { razorpay_order_id, razorpay_payment_id, razorpay_signature } = req.body;
  if (!razorpay_order_id || !razorpay_payment_id || !razorpay_signature) throw new AppError('Payment verification details are incomplete.', 400);
  const { key_secret } = client();
  const transaction = await PaymentTransaction.findOne({ orderId: razorpay_order_id, user: req.user._id });
  if (!transaction) throw new AppError('Payment order not found for this account.', 404);
  if (transaction.status === 'consumed') throw new AppError('This payment has already been used for a booking.', 409);
  const expected = crypto.createHmac('sha256', key_secret).update(`${razorpay_order_id}|${razorpay_payment_id}`).digest('hex');
  const a = Buffer.from(expected, 'hex');
  const b = Buffer.from(String(razorpay_signature), 'hex');
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) throw new AppError('Payment signature could not be verified.', 400);
  transaction.paymentId = razorpay_payment_id;
  transaction.status = 'paid';
  await transaction.save();
  res.json({ success: true, verified: true, paymentId: razorpay_payment_id, message: 'Payment verified successfully.' });
});
