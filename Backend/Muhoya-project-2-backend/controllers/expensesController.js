const db = require('../config/database');
const { asyncHandler } = require('../middleware/errorHandler');
const { AppError } = require('../middleware/errorHandler');
const { successResponse, getPagination, buildPaginationResponse } = require('../utils/helpers');

/**
 * @desc    Get all expenses
 * @route   GET /api/expenses
 * @access  Private (Admin only)
 */
const getExpenses = asyncHandler(async (req, res) => {
    const { page, limit, offset } = getPagination(req);
    const { search, start_date, end_date, status } = req.query;

    let query = `
    SELECT e.*, 
           u.fullname as created_by_name
    FROM expenses e
    LEFT JOIN users u ON e.created_by = u.id
  `;
    let countQuery = 'SELECT COUNT(*) FROM expenses e';
    const queryParams = [];
    const conditions = [];
    let paramIndex = 1;

    if (search) {
        conditions.push(`(e.expense_name ILIKE $${paramIndex} OR e.description ILIKE $${paramIndex})`);
        queryParams.push(`%${search}%`);
        paramIndex++;
    }

    if (start_date) {
        conditions.push(`e.payment_date >= $${paramIndex}`);
        queryParams.push(start_date);
        paramIndex++;
    }

    if (end_date) {
        conditions.push(`e.payment_date <= $${paramIndex}`);
        queryParams.push(end_date);
        paramIndex++;
    }

    if (status) {
        conditions.push(`e.status = $${paramIndex}`);
        queryParams.push(status);
        paramIndex++;
    }

    if (conditions.length > 0) {
        const whereClause = ` WHERE ${conditions.join(' AND ')}`;
        query += whereClause;
        countQuery += whereClause;
    }

    query += ' ORDER BY CASE WHEN e.status = \'pending\' THEN 0 ELSE 1 END ASC, e.created_at DESC';
    query += ` LIMIT $${paramIndex} OFFSET $${paramIndex + 1}`;
    queryParams.push(limit, offset);

    const countParams = queryParams.slice(0, -2);

    const [dataResult, countResult] = await Promise.all([
        db.query(query, queryParams),
        db.query(countQuery, countParams)
    ]);

    const response = buildPaginationResponse(
        dataResult.rows,
        page,
        limit,
        parseInt(countResult.rows[0].count)
    );

    res.status(200).json(response);
});

/**
 * @desc    Get single expense
 * @route   GET /api/expenses/:id
 * @access  Private (Admin only)
 */
const getExpense = asyncHandler(async (req, res) => {
    const { id } = req.params;

    const result = await db.query(
        `SELECT e.*, 
                u.fullname as created_by_name
         FROM expenses e
         LEFT JOIN users u ON e.created_by = u.id
         WHERE e.id = $1`,
        [id]
    );

    if (result.rows.length === 0) {
        throw new AppError('Expense not found', 404);
    }

    successResponse(res, 200, 'Expense retrieved successfully', {
        expense: result.rows[0]
    });
});

/**
 * @desc    Create new expense
 * @route   POST /api/expenses
 * @access  Private (Admin only)
 */
const createExpense = asyncHandler(async (req, res) => {
    const {
        expense_name,
        amount,
        payment_date,
        description,
        status = 'pending'
    } = req.body;

    const created_by = req.user.id;

    const result = await db.query(
        `INSERT INTO expenses (
      expense_name, amount, payment_date, description, status, created_by
    )
    VALUES ($1, $2, $3, $4, $5, $6)
    RETURNING *`,
        [expense_name, amount, payment_date, description, status, created_by]
    );

    successResponse(res, 201, 'Expense created successfully', {
        expense: result.rows[0]
    });
});

/**
 * @desc    Update expense
 * @route   PUT /api/expenses/:id
 * @access  Private (Admin only)
 */
const updateExpense = asyncHandler(async (req, res) => {
    const { id } = req.params;
    const updates = req.body;

    // Check if expense exists
    const existing = await db.query('SELECT id FROM expenses WHERE id = $1', [id]);
    if (existing.rows.length === 0) {
        throw new AppError('Expense not found', 404);
    }

    // Build dynamic update query
    const updateFields = [];
    const values = [];
    let paramIndex = 1;

    const allowedFields = ['expense_name', 'amount', 'payment_date', 'description', 'status', 'payment_details'];

    Object.keys(updates).forEach(key => {
        if (allowedFields.includes(key)) {
            updateFields.push(`${key} = $${paramIndex}`);
            values.push(updates[key]);
            paramIndex++;
        }
    });

    if (updateFields.length === 0) {
        throw new AppError('No valid fields to update', 400);
    }

    values.push(id);
    const query = `UPDATE expenses SET ${updateFields.join(', ')} WHERE id = $${paramIndex} RETURNING *`;

    const result = await db.query(query, values);

    successResponse(res, 200, 'Expense updated successfully', {
        expense: result.rows[0]
    });
});

/**
 * @desc    Pay expense (update status to paid)
 * @route   PUT /api/expenses/:id/pay
 * @access  Private (Admin only)
 */
const payExpense = asyncHandler(async (req, res) => {
    const { id } = req.params;
    const { payment_date, payment_details } = req.body;

    // Check if expense exists
    const existing = await db.query('SELECT * FROM expenses WHERE id = $1', [id]);
    if (existing.rows.length === 0) {
        throw new AppError('Expense not found', 404);
    }

    // Check if already paid
    if (existing.rows[0].status === 'paid') {
        throw new AppError('Expense is already paid', 400);
    }

    // Update expense to paid
    const result = await db.query(
        `UPDATE expenses 
         SET status = 'paid', 
             payment_date = $1, 
             payment_details = $2
         WHERE id = $3 
         RETURNING *`,
        [payment_date, payment_details, id]
    );

    successResponse(res, 200, 'Expense marked as paid successfully', {
        expense: result.rows[0]
    });
});

/**
 * @desc    Delete expense
 * @route   DELETE /api/expenses/:id
 * @access  Private (Admin only)
 */
const deleteExpense = asyncHandler(async (req, res) => {
    const { id } = req.params;

    const result = await db.query('DELETE FROM expenses WHERE id = $1 RETURNING id', [id]);

    if (result.rows.length === 0) {
        throw new AppError('Expense not found', 404);
    }

    successResponse(res, 200, 'Expense deleted successfully');
});

/**
 * @desc    Get expense statistics
 * @route   GET /api/expenses/stats/summary
 * @access  Private (Admin only)
 */
const getExpenseStats = asyncHandler(async (req, res) => {
    const { start_date, end_date } = req.query;

    let query = `
    SELECT 
      COUNT(*) as total_expenses,
      COUNT(CASE WHEN status = 'pending' THEN 1 END) as pending_expenses,
      COUNT(CASE WHEN status = 'paid' THEN 1 END) as paid_expenses,
      COALESCE(SUM(amount), 0) as total_amount,
      COALESCE(SUM(CASE WHEN status = 'paid' THEN amount ELSE 0 END), 0) as paid_amount,
      COALESCE(SUM(CASE WHEN status = 'pending' THEN amount ELSE 0 END), 0) as pending_amount,
      COALESCE(AVG(amount), 0) as average_amount,
      COALESCE(MAX(amount), 0) as max_amount,
      COALESCE(MIN(amount), 0) as min_amount
    FROM expenses
  `;

    const queryParams = [];
    const conditions = [];
    let paramIndex = 1;

    if (start_date) {
        conditions.push(`payment_date >= $${paramIndex}`);
        queryParams.push(start_date);
        paramIndex++;
    }

    if (end_date) {
        conditions.push(`payment_date <= $${paramIndex}`);
        queryParams.push(end_date);
        paramIndex++;
    }

    if (conditions.length > 0) {
        query += ` WHERE ${conditions.join(' AND ')}`;
    }

    const result = await db.query(query, queryParams);

    successResponse(res, 200, 'Expense statistics retrieved successfully', {
        stats: result.rows[0]
    });
});

module.exports = {
    getExpenses,
    getExpense,
    createExpense,
    updateExpense,
    payExpense,
    deleteExpense,
    getExpenseStats,
};
