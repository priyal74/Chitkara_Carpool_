
const mongoose = require('mongoose');
const Ride = require('../models/Ride');
const Booking = require('../models/Booking');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');
const { todayString } = require('../utils/helpers');
const Notification = require('../models/Notification');
const PaymentTransaction = require('../models/PaymentTransaction');
const { sendNotificationEmail } = require('../utils/email');

function checkId(id) {
  if (!mongoose.isValidObjectId(id)) {
    throw new AppError('Invalid id.', 400);
  }
}

async function notifyUser(email, subject, title, message) {
  if (!email) return;

  try {
    await sendNotificationEmail(email, subject, title, message);
    console.log(`Notification email sent to ${email}`);
  } catch (error) {
    console.error('Notification email failed:', error.message);
  }
}

async function createNotification(recipient, title, message, type, relatedBooking) {
  await Notification.create({
    recipient,
    title,
    message,
    type,
    relatedBooking
  });
}

// Loads a booking together with its ride, driver and passenger.
function withDetails(query) {
  return query
    .populate({
      path: 'ride',
      populate: {
        path: 'driver',
        select: 'name email photo phone'
      }
    })
    .populate('passenger', 'name email phone');
}


// POST /api/bookings
// body: { rideId, seats, paymentOrderId }
exports.createBooking = asyncHandler(async (req, res) => {
  const { rideId, paymentOrderId } = req.body;
  const seats = Number(req.body.seats || 1);

  if (!Number.isInteger(seats) || seats < 1 || seats > 8) {
    throw new AppError('Choose between 1 and 8 seats.', 400);
  }

  if (!rideId) {
    throw new AppError('rideId is required.', 400);
  }

  checkId(rideId);

  let paymentTransaction = null;

  if (paymentOrderId) {
    paymentTransaction = await PaymentTransaction.findOne({
      orderId: paymentOrderId,
      user: req.user._id,
      ride: rideId,
      seats,
      status: 'paid'
    });

    if (!paymentTransaction) {
      throw new AppError(
        'Complete and verify payment before sending this booking request.',
        400
      );
    }
  }

  const ride = await Ride.findById(rideId);

  if (!ride || ride.status !== 'upcoming') {
    throw new AppError('This ride is no longer available.', 404);
  }

  if (ride.date < todayString()) {
    throw new AppError('This ride date has already passed.', 400);
  }

  if (ride.driver.equals(req.user._id)) {
    throw new AppError('You cannot request a seat on your own ride.', 400);
  }

  let booking = await Booking.findOne({
    ride: ride._id,
    passenger: req.user._id
  });

  if (booking && ['pending', 'accepted'].includes(booking.status)) {
    throw new AppError('You have already requested this ride.', 409);
  }

  // Reserve seats atomically.
  const updatedRide = await Ride.findOneAndUpdate(
    {
      _id: ride._id,
      status: 'upcoming',
      seatsLeft: { $gte: seats }
    },
    {
      $inc: { seatsLeft: -seats }
    },
    { new: true }
  );

  if (!updatedRide) {
    throw new AppError('Sorry, no seats are available.', 400);
  }

  try {
    if (booking) {
      booking.status = 'pending';
      booking.seats = seats;
      await booking.save();
    } else {
      booking = await Booking.create({
        ride: ride._id,
        passenger: req.user._id,
        seats
      });
    }
  } catch (err) {
    await Ride.updateOne(
      { _id: ride._id },
      { $inc: { seatsLeft: seats } }
    );
    throw err;
  }

  if (paymentTransaction) {
    paymentTransaction.status = 'consumed';
    await paymentTransaction.save();

    booking.paymentId = paymentTransaction.paymentId;
    booking.paymentStatus = 'paid';
    await booking.save();
  }

  booking = await withDetails(Booking.findById(booking._id));

  // IN-APP NOTIFICATION TO RIDE OWNER
  await createNotification(
    booking.ride.driver._id,
    'New Booking Request',
    `${booking.passenger.name} requested ${booking.seats} seat(s) for your ride from ${booking.ride.pickup} to ${booking.ride.destination}.`,
    'booking',
    booking._id
  );

  // EMAIL NOTIFICATION TO RIDE OWNER
  await notifyUser(
    booking.ride.driver.email,
    'New Ride Booking Request - Chitkara Carpool',
    'You have a new booking request!',
    `${booking.passenger.name} has requested ${booking.seats} seat(s) for your ride from ${booking.ride.pickup} to ${booking.ride.destination} on ${booking.ride.date}. Please log in to Chitkara Carpool to accept or reject this request.`
  );

  res.status(201).json({
    success: true,
    message: 'Seat request sent successfully.',
    booking: booking.toClient(req),
    seatsLeft: updatedRide.seatsLeft
  });
});


// GET /api/bookings/mine
// Every request made by the logged-in user
exports.getMyBookings = asyncHandler(async (req, res) => {
  const bookings = await withDetails(
    Booking.find({ passenger: req.user._id })
  ).sort({ createdAt: -1 });

  const list = bookings
    .filter((b) => b.ride)
    .map((b) => b.toClient(req));

  res.json({
    success: true,
    count: list.length,
    bookings: list
  });
});


// GET /api/bookings/ride/:rideId
// Requests received on MY ride
exports.getRideBookings = asyncHandler(async (req, res) => {
  checkId(req.params.rideId);

  const ride = await Ride.findById(req.params.rideId);

  if (!ride) {
    throw new AppError('Ride not found.', 404);
  }

  if (
    !ride.driver.equals(req.user._id) &&
    req.user.role !== 'admin'
  ) {
    throw new AppError(
      'Only the driver can see the requests for this ride.',
      403
    );
  }

  const bookings = await withDetails(
    Booking.find({ ride: ride._id })
  ).sort({ createdAt: -1 });

  res.json({
    success: true,
    count: bookings.length,
    bookings: bookings.map((b) => b.toClient(req))
  });
});


// PATCH /api/bookings/:id/status
// body: { status: "accepted" | "rejected" }
exports.updateBookingStatus = asyncHandler(async (req, res) => {
  checkId(req.params.id);

  const { status } = req.body;

  if (!['accepted', 'rejected'].includes(status)) {
    throw new AppError(
      'Status must be accepted or rejected.',
      400
    );
  }

  const booking = await withDetails(
    Booking.findById(req.params.id)
  );

  if (!booking || !booking.ride) {
    throw new AppError('Booking not found.', 404);
  }

  // Only the driver of this ride may accept/reject.
  if (!booking.ride.driver._id.equals(req.user._id)) {
    throw new AppError(
      'Only the driver of this ride can accept or reject requests.',
      403
    );
  }

  if (booking.status !== 'pending') {
    throw new AppError(
      'This request has already been ' + booking.status + '.',
      400
    );
  }

  booking.status = status;
  await booking.save();

  // IN-APP NOTIFICATION TO PASSENGER
  await createNotification(
    booking.passenger._id,
    status === 'accepted'
      ? 'Booking Accepted'
      : 'Booking Rejected',
    status === 'accepted'
      ? `Your booking for ${booking.ride.pickup} to ${booking.ride.destination} has been accepted!`
      : `Your booking for ${booking.ride.pickup} to ${booking.ride.destination} has been rejected.`,
    status,
    booking._id
  );

  if (status === 'rejected') {
    await Ride.updateOne(
      { _id: booking.ride._id },
      { $inc: { seatsLeft: booking.seats || 1 } }
    );
  }

  // EMAIL NOTIFICATION TO PASSENGER
  await notifyUser(
    booking.passenger.email,
    `Booking ${status} - Chitkara Carpool`,
    status === 'accepted'
      ? 'Your ride request has been accepted!'
      : 'Your ride request was rejected',
    status === 'accepted'
      ? `Good news! Your booking for ${booking.ride.pickup} to ${booking.ride.destination} on ${booking.ride.date} has been accepted by the ride owner.`
      : `Your booking request for ${booking.ride.pickup} to ${booking.ride.destination} on ${booking.ride.date} was rejected. The reserved seats have been released.`
  );

  res.json({
    success: true,
    message: 'Request ' + status + '.',
    booking: booking.toClient(req)
  });
});


// PATCH /api/bookings/:id/cancel
// Passenger who made it, or an admin
exports.cancelBooking = asyncHandler(async (req, res) => {
  checkId(req.params.id);

  const booking = await withDetails(
    Booking.findById(req.params.id)
  );

  if (!booking || !booking.ride) {
    throw new AppError('Booking not found.', 404);
  }

  // You can cancel only YOUR OWN booking.
  if (
    !booking.passenger._id.equals(req.user._id) &&
    req.user.role !== 'admin'
  ) {
    throw new AppError(
      'You can only cancel your own bookings.',
      403
    );
  }

  if (!['pending', 'accepted'].includes(booking.status)) {
    throw new AppError(
      'This booking is already ' + booking.status + '.',
      400
    );
  }

  booking.status = 'cancelled';
  await booking.save();

  await Ride.updateOne(
    { _id: booking.ride._id },
    { $inc: { seatsLeft: booking.seats || 1 } }
  );

  // IN-APP NOTIFICATION TO RIDE OWNER
  await createNotification(
    booking.ride.driver._id,
    'Booking Cancelled',
    `${booking.passenger.name} cancelled their booking for your ride from ${booking.ride.pickup} to ${booking.ride.destination}.`,
    'cancelled',
    booking._id
  );

  // EMAIL NOTIFICATION TO RIDE OWNER
  await notifyUser(
    booking.ride.driver.email,
    'Ride Booking Cancelled - Chitkara Carpool',
    'A passenger has cancelled their booking',
    `${booking.passenger.name} has cancelled their booking for your ride from ${booking.ride.pickup} to ${booking.ride.destination} on ${booking.ride.date}. ${booking.seats} seat(s) are available again.`
  );

  res.json({
    success: true,
    message: 'Booking cancelled.',
    booking: booking.toClient(req)
  });
});
