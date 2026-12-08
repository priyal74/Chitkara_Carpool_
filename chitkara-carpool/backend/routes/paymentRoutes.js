const express = require('express');
const payment = require('../controllers/paymentController');
const { protect } = require('../middleware/auth');

const router = express.Router();
router.use(protect);

router.get('/', payment.getPayments);
router.post('/', payment.addPayment);
router.delete('/:id', payment.deletePayment);

module.exports = router;
