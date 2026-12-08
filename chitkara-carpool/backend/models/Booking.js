const mongoose = require('mongoose');
const { fileUrl } = require('../utils/helpers');

// A Booking = one passenger asking for one seat on one ride.
const bookingSchema = new mongoose.Schema(
  {
    ride: { type: mongoose.Schema.Types.ObjectId, ref: 'Ride', required: true, index: true },
    passenger: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    seats: { type: Number, required: true, min: 1, max: 8, default: 1 },
    paymentId: { type: String, default: '' },
    paymentStatus: { type: String, enum: ['unpaid', 'paid', 'refunded'], default: 'unpaid' },
    status: {
      type: String,
      enum: ['pending', 'accepted', 'rejected', 'cancelled'],
      default: 'pending'
    }
  },
  { timestamps: true }
);

// A passenger can have only ONE booking document per ride (stops duplicate requests, even in a race).
bookingSchema.index({ ride: 1, passenger: 1 }, { unique: true });

// Maps booking status to the words the My Rides page already understands.
const STATUS_FOR_UI = {
  pending: 'pending',
  accepted: 'upcoming',
  rejected: 'cancelled',
  cancelled: 'cancelled'
};

// `ride` must be populated (with ride.driver populated) and `passenger` populated.
bookingSchema.methods.toClient = function (req) {
  const ride = this.ride;
  const driver = ride && ride.driver && ride.driver.name ? ride.driver : null;
  const passenger = this.passenger && this.passenger.name ? this.passenger : null;

  let uiStatus = STATUS_FOR_UI[this.status];
  if (ride && ride.status === 'cancelled') uiStatus = 'cancelled';

  return {
    id: this._id,
    bookingId: this._id,
    rideId: ride ? ride._id : null,
    requestId: 'REQ-' + this._id.toString().slice(-6).toUpperCase(),
    type: 'requested',
    status: uiStatus,
    bookingStatus: this.status,
    seats: this.seats || 1,
    paymentId: this.paymentId || '',
    paymentStatus: this.paymentStatus || 'unpaid',
    driverName: driver ? driver.name : 'Chitkara Student',
    driverEmail: driver ? driver.email : '',
    driverPhoto: driver ? fileUrl(req, driver.photo) : '',
    pickup: ride ? ride.pickup : '',
    destination: ride ? ride.destination : '',
    date: ride ? ride.date : '',
    time: ride ? ride.time : '',
    price: ride ? ride.price : 0,
    carModel: ride ? ride.carModel : '',
    carColor: ride ? ride.carColor : '',
    carNumber: ride ? ride.carNumber : '',
    email: passenger ? passenger.email : '',
    userEmail: passenger ? passenger.email : '',
    passengerName: passenger ? passenger.name : '',
    passengerPhone: passenger ? passenger.phone : '',
    requestedAt: this.createdAt
  };
};

module.exports = mongoose.model('Booking', bookingSchema);
