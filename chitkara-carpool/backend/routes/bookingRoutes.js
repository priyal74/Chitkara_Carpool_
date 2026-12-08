const express = require('express');
const booking = require('../controllers/bookingController');
const { protect } = require('../middleware/auth');

const router = express.Router();
router.use(protect);

router.post('/', booking.createBooking);
router.get('/mine', booking.getMyBookings);
router.get('/ride/:rideId', booking.getRideBookings);
router.patch('/:id/status', booking.updateBookingStatus);
router.patch('/:id/cancel', booking.cancelBooking);

module.exports = router;
