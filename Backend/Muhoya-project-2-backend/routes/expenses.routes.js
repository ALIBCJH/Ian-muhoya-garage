const express = require('express');
const router = express.Router();
const {
    getExpenses,
    getExpense,
    createExpense,
    updateExpense,
    payExpense,
    deleteExpense,
    getExpenseStats,
} = require('../controllers/expensesController');
const { authenticateToken, requireAdmin } = require('../middleware/auth');

// All routes require authentication and admin role
router.use(authenticateToken);
router.use(requireAdmin);

// Statistics route (must be before /:id)
router.get('/stats/summary', getExpenseStats);

// CRUD routes
router.route('/')
    .get(getExpenses)
    .post(createExpense);

// Pay expense route (must be before /:id)
router.put('/:id/pay', payExpense);

router.route('/:id')
    .get(getExpense)
    .put(updateExpense)
    .delete(deleteExpense);

module.exports = router;
