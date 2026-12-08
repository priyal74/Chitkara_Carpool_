const mongoose = require('mongoose');
const schema = new mongoose.Schema({
  orderId: { type: String, required: true, unique: true, index: true },
  paymentId: { type: String, default: '' },
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  ride: { type: mongoose.Schema.Types.ObjectId, ref: 'Ride', required: true },
  seats: { type: Number, required: true, min: 1, max: 8 },
  amount: { type: Number, required: true, min: 100 },
  currency: { type: String, default: 'INR' },
  status: { type: String, enum: ['pending', 'paid', 'consumed', 'failed'], default: 'pending' }
}, { timestamps: true });
module.exports = mongoose.model('PaymentTransaction', schema);
