const mongoose = require('mongoose');

// Only SAFE data is stored: UPI id, or card holder + last 4 digits + expiry.
// The full card number and CVV are never sent to or stored by the server.
const paymentSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    type: { type: String, enum: ['upi', 'card'], required: true },
    upi: { type: String, trim: true, lowercase: true },
    name: { type: String, trim: true, maxlength: 60 },
    last4: { type: String, match: /^\d{4}$/ },
    expiry: { type: String, match: /^(0[1-9]|1[0-2])\/\d{2}$/ }
  },
  { timestamps: true }
);

paymentSchema.methods.toClient = function () {
  return {
    id: this._id,
    type: this.type,
    upi: this.upi,
    name: this.name,
    last4: this.last4,
    expiry: this.expiry
  };
};

module.exports = mongoose.model('PaymentMethod', paymentSchema);
