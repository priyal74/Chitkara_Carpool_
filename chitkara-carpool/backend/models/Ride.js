const mongoose = require('mongoose');
const { fileUrl } = require('../utils/helpers');

const rideSchema = new mongoose.Schema(
  {
    // RELATIONSHIP: each ride belongs to one user (the driver)
    driver: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },

    pickup: { type: String, required: [true, 'Pickup is required'], trim: true, maxlength: 100 },
    destination: { type: String, required: [true, 'Destination is required'], trim: true, maxlength: 100 },
    date: { type: String, required: true, match: [/^\d{4}-\d{2}-\d{2}$/, 'Date must be YYYY-MM-DD'] },
    time: { type: String, required: true, match: [/^([01]\d|2[0-3]):[0-5]\d$/, 'Time must be HH:MM'] },

    totalSeats: { type: Number, required: true, min: 1, max: 8 },
    seatsLeft: { type: Number, required: true, min: 0 },
    price: { type: Number, required: true, min: 0, max: 1000 },

    carModel: { type: String, trim: true, maxlength: 60, default: '' },
    carColor: { type: String, trim: true, maxlength: 30, default: '' },
    carNumber: { type: String, trim: true, uppercase: true, maxlength: 12, default: '' },
    notes: { type: String, trim: true, maxlength: 300, default: '' },

    status: { type: String, enum: ['upcoming', 'ongoing', 'completed', 'cancelled'], default: 'upcoming' }
  },
  { timestamps: true }
);

// Speeds up the dashboard search
rideSchema.index({ status: 1, date: 1, time: 1 });

// Shape sent to the frontend. Field names match what the existing frontend JS already reads.
// `driver` must be populated (name, email, photo) before calling this.
rideSchema.methods.toClient = function (req) {
  const d = this.driver && this.driver.name ? this.driver : null;
  return {
    id: this._id,
    rideId: this._id,
    type: 'offered',
    status: this.status,
    driverId: d ? d._id : this.driver,
    driverName: d ? d.name : 'Chitkara Student',
    driverEmail: d ? d.email : '',
    email: d ? d.email : '',
    driverPhoto: d ? fileUrl(req, d.photo) : '',
    pickup: this.pickup,
    pickupLocation: this.pickup,
    destination: this.destination,
    destinationLocation: this.destination,
    date: this.date,
    rideDate: this.date,
    time: this.time,
    rideTime: this.time,
    totalSeats: this.totalSeats,
    // ride.js treats "seats" as the seats still available, so all three show seatsLeft
    seats: this.seatsLeft,
    seatsLeft: this.seatsLeft,
    availableSeats: this.seatsLeft,
    price: this.price,
    carModel: this.carModel,
    carName: this.carModel,
    carColor: this.carColor,
    carNumber: this.carNumber,
    notes: this.notes,
    createdAt: this.createdAt
  };
};

module.exports = mongoose.model('Ride', rideSchema);
