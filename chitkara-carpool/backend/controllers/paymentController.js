const mongoose = require('mongoose');
const PaymentMethod = require('../models/PaymentMethod');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');

const UPI_PATTERN = /^[a-zA-Z0-9._-]+@[a-zA-Z0-9.-]+$/;

// GET /api/payments
exports.getPayments = asyncHandler(async (req, res) => {
  const list = await PaymentMethod.find({ user: req.user._id }).sort({ createdAt: 1 });
  res.json({ success: true, payments: list.map((p) => p.toClient()) });
});

// POST /api/payments
// UPI  : { type:"upi", upi:"name@bank" }
// Card : { type:"card", name, last4, expiry }  (the browser sends only the LAST 4 digits, never the full number or CVV)
exports.addPayment = asyncHandler(async (req, res) => {
  const { type } = req.body;
  const data = { user: req.user._id, type };

  if (type === 'upi') {
    const upi = String(req.body.upi || '').trim();
    if (!UPI_PATTERN.test(upi)) throw new AppError('Please enter a valid UPI ID.', 400);
    data.upi = upi;
  } else if (type === 'card') {
    const last4 = String(req.body.last4 || '');
    const expiry = String(req.body.expiry || '');
    if (!/^\d{4}$/.test(last4)) throw new AppError('Invalid card details.', 400);
    if (!/^(0[1-9]|1[0-2])\/\d{2}$/.test(expiry)) throw new AppError('Enter expiry in MM/YY format.', 400);
    data.name = String(req.body.name || '').trim();
    data.last4 = last4;
    data.expiry = expiry;
  } else {
    throw new AppError('Payment type must be upi or card.', 400);
  }

  const payment = await PaymentMethod.create(data);
  res.status(201).json({ success: true, message: 'Payment method added.', payment: payment.toClient() });
});

// DELETE /api/payments/:id   (only your own)
exports.deletePayment = asyncHandler(async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) throw new AppError('Invalid id.', 400);
  // the filter includes user:req.user._id, so another student's id simply "is not found"
  const removed = await PaymentMethod.findOneAndDelete({ _id: req.params.id, user: req.user._id });
  if (!removed) throw new AppError('Payment method not found.', 404);
  res.json({ success: true, message: 'Payment method removed.' });
});
