const pool = require('../config/database');

/**
 * Create a new other expense
 */
const createOtherExpense = async (req, res) => {
  try {
    const {
      service_id,
      description,
      amount,
      payment_type,
      mpesa_code
    } = req.body;

    // Validation
    if (!service_id || !description || !amount || !payment_type) {
      return res.status(400).json({
        error: 'Missing required fields: service_id, description, amount, payment_type'
      });
    }

    // If payment type is cash, mpesa_code is required
    if (payment_type === 'cash' && !mpesa_code) {
      return res.status(400).json({
        error: 'M-Pesa code is required for Cash payments'
      });
    }

    const is_paid = payment_type === 'cash' ? true : false;

    const [result] = await pool.query(
      `INSERT INTO other_expenses (service_id, description, amount, payment_type, mpesa_code, is_paid)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [service_id, description, amount, payment_type, mpesa_code, is_paid]
    );

    const [newExpense] = await pool.query(
      'SELECT * FROM other_expenses WHERE id = ?',
      [result.insertId]
    );

    res.status(201).json(newExpense[0]);
  } catch (error) {
    console.error('Error creating other expense:', error);
    res.status(500).json({ error: 'Failed to create other expense' });
  }
};

/**
 * Get all expenses for a specific service
 */
const getExpensesByServiceId = async (req, res) => {
  try {
    const { serviceId } = req.params;

    const [expenses] = await pool.query(
      'SELECT * FROM other_expenses WHERE service_id = ? ORDER BY created_at DESC',
      [serviceId]
    );

    res.json(expenses);
  } catch (error) {
    console.error('Error fetching other expenses:', error);
    res.status(500).json({ error: 'Failed to fetch other expenses' });
  }
};

/**
 * Update expense payment (mark as paid with mpesa code)
 */
const updateExpensePayment = async (req, res) => {
  try {
    const { id } = req.params;
    const { mpesa_code } = req.body;

    if (!mpesa_code) {
      return res.status(400).json({ error: 'M-Pesa code is required' });
    }

    await pool.query(
      'UPDATE other_expenses SET mpesa_code = ?, is_paid = TRUE, updated_at = CURRENT_TIMESTAMP WHERE id = ?',
      [mpesa_code, id]
    );

    const [updatedExpense] = await pool.query(
      'SELECT * FROM other_expenses WHERE id = ?',
      [id]
    );

    res.json(updatedExpense[0]);
  } catch (error) {
    console.error('Error updating expense payment:', error);
    res.status(500).json({ error: 'Failed to update expense payment' });
  }
};

/**
 * Get all pending credit expenses (for dashboard)
 */
const getPendingCreditExpenses = async (req, res) => {
  try {
    const [expenses] = await pool.query(`
      SELECT oe.*, s.vehicle_id, v.registration_number, v.make, v.model
      FROM other_expenses oe
      JOIN services s ON oe.service_id = s.id
      JOIN vehicles v ON s.vehicle_id = v.id
      WHERE oe.payment_type = 'credit' AND oe.is_paid = FALSE
      ORDER BY oe.created_at DESC
    `);

    res.json(expenses);
  } catch (error) {
    console.error('Error fetching pending credit expenses:', error);
    res.status(500).json({ error: 'Failed to fetch pending credit expenses' });
  }
};

/**
 * Delete an other expense
 */
const deleteOtherExpense = async (req, res) => {
  try {
    const { id } = req.params;

    await pool.query('DELETE FROM other_expenses WHERE id = ?', [id]);

    res.json({ message: 'Other expense deleted successfully' });
  } catch (error) {
    console.error('Error deleting other expense:', error);
    res.status(500).json({ error: 'Failed to delete other expense' });
  }
};

module.exports = {
  createOtherExpense,
  getExpensesByServiceId,
  updateExpensePayment,
  getPendingCreditExpenses,
  deleteOtherExpense
};
