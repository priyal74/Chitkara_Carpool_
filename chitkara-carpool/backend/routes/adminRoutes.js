const express = require('express');
const admin = require('../controllers/adminController');
const { protect, authorize } = require('../middleware/auth');

const router = express.Router();

// ROLE-BASED AUTHORIZATION: first protect (valid token), then authorize (role must be admin)
router.use(protect, authorize('admin'));

router.get('/stats', admin.getStats);
router.get('/users', admin.getUsers);
router.get('/rides', admin.getAllRides);
router.delete('/users/:id', admin.deleteUser);

module.exports = router;
