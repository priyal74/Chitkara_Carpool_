const express = require('express');
const ride = require('../controllers/rideController');
const { protect } = require('../middleware/auth');

const router = express.Router();
router.use(protect);

router.post('/', ride.createRide);
router.get('/', ride.getRides);
router.get('/mine', ride.getMyRides);      // must be declared BEFORE '/:id'
router.get('/:id', ride.getRide);
router.put('/:id', ride.updateRide);
router.patch('/:id/status', ride.updateRideStatus);
router.patch('/:id/cancel', ride.cancelRide);
router.delete('/:id', ride.deleteRide);

module.exports = router;
