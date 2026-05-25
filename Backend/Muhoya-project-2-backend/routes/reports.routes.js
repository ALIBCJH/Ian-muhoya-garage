const express = require('express');
const router = express.Router();
const {
    getWeeklyReport,
    getMonthlyReport,
    getCustomReport
} = require('../controllers/reportsController');
const { authenticateToken } = require('../middleware/auth');

// All report routes require authentication
router.use(authenticateToken);

// Report routes
router.get('/weekly', getWeeklyReport);
router.get('/monthly', getMonthlyReport);
router.get('/custom', getCustomReport);

module.exports = router;
