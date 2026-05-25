const express = require('express');
const router = express.Router();
const otherExpensesController = require('../controllers/otherExpensesController');

// Create a new other expense
router.post('/', otherExpensesController.createOtherExpense);

// Get all expenses for a specific service
router.get('/service/:serviceId', otherExpensesController.getExpensesByServiceId);

// Update expense payment (mark as paid)
router.put('/payment/:id', otherExpensesController.updateExpensePayment);

// Get all pending credit expenses (for dashboard)
router.get('/pending-credit', otherExpensesController.getPendingCreditExpenses);

// Delete an other expense
router.delete('/:id', otherExpensesController.deleteOtherExpense);

module.exports = router;
