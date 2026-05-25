const express = require('express');
const router = express.Router();
const {
    getCreditPayments,
    clearCreditPayment,
} = require('../controllers/creditPaymentsController');
const { authenticateToken } = require('../middleware/auth');

// All routes require authentication
router.use(authenticateToken);

// Get all credit payments (parts and services)
router.get('/', getCreditPayments);

// Clear a credit payment
router.post('/clear', clearCreditPayment);

module.exports = router;
