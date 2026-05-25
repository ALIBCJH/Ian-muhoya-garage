const db = require('../config/database');
const { asyncHandler } = require('../middleware/errorHandler');
const { AppError } = require('../middleware/errorHandler');
const { successResponse } = require('../utils/helpers');

/**
 * @desc    Get all credit payments (parts purchases and services)
 * @route   GET /api/credit-payments
 * @access  Private
 */
const getCreditPayments = asyncHandler(async (req, res) => {
    // Get parts purchased on credit
    const partsQuery = `
    SELECT 
      'part' as type,
      id,
      part_name as name,
      supplier_name,
      buying_price as amount,
      date_of_purchase as date,
      transaction_code,
      payment_method,
      created_at
    FROM parts
    WHERE payment_method = 'Credit' AND (transaction_code IS NULL OR transaction_code = '')
    ORDER BY date_of_purchase DESC, created_at DESC
  `;

    // Get services paid on credit
    const servicesQuery = `
    SELECT 
      'service' as type,
      sr.id,
      CONCAT(v.registration_number, ' - ', v.make_model) as name,
      CASE 
        WHEN v.organization_id IS NOT NULL THEN o.name
        WHEN v.client_id IS NOT NULL THEN c.name
        ELSE 'Unknown'
      END as customer_name,
      sr.total_amount as amount,
      sr.service_date as date,
      sr.payment_reference as transaction_code,
      sr.payment_method,
      sr.created_at
    FROM service_records sr
    JOIN vehicles v ON sr.vehicle_id = v.id
    LEFT JOIN organizations o ON v.organization_id = o.id
    LEFT JOIN clients c ON v.client_id = c.id
    WHERE sr.payment_method = 'credit' 
      AND (sr.payment_reference IS NULL OR sr.payment_reference = '')
    ORDER BY sr.service_date DESC, sr.created_at DESC
  `;

    const [partsResult, servicesResult] = await Promise.all([
        db.query(partsQuery),
        db.query(servicesQuery)
    ]);

    const creditPayments = {
        parts: partsResult.rows,
        services: servicesResult.rows,
        totalParts: partsResult.rows.reduce((sum, p) => sum + parseFloat(p.amount || 0), 0),
        totalServices: servicesResult.rows.reduce((sum, s) => sum + parseFloat(s.amount || 0), 0),
    };

    creditPayments.totalAmount = creditPayments.totalParts + creditPayments.totalServices;

    successResponse(res, 200, 'Credit payments retrieved successfully', creditPayments);
});

/**
 * @desc    Clear a credit payment by adding transaction code
 * @route   POST /api/credit-payments/clear
 * @access  Private
 */
const clearCreditPayment = asyncHandler(async (req, res) => {
    const { type, id, transaction_code } = req.body;

    if (!type || !id || !transaction_code) {
        throw new AppError('Type, ID, and transaction code are required', 400);
    }

    if (!transaction_code.trim()) {
        throw new AppError('Transaction code cannot be empty', 400);
    }

    let result;
    let message;

    if (type === 'part') {
        // Update part purchase
        result = await db.query(
            `UPDATE parts 
       SET transaction_code = $1, updated_at = CURRENT_TIMESTAMP
       WHERE id = $2 AND payment_method = 'Credit'
       RETURNING *`,
            [transaction_code.trim(), id]
        );

        if (result.rows.length === 0) {
            throw new AppError('Part not found or not on credit', 404);
        }

        message = 'Part purchase payment cleared successfully';
    } else if (type === 'service') {
        // Update service record
        result = await db.query(
            `UPDATE service_records 
       SET payment_reference = $1, updated_at = CURRENT_TIMESTAMP
       WHERE id = $2 AND payment_method = 'credit'
       RETURNING *`,
            [transaction_code.trim(), id]
        );

        if (result.rows.length === 0) {
            throw new AppError('Service record not found or not on credit', 404);
        }

        message = 'Service payment cleared successfully';
    } else {
        throw new AppError('Invalid type. Must be "part" or "service"', 400);
    }

    successResponse(res, 200, message, {
        [type]: result.rows[0]
    });
});

module.exports = {
    getCreditPayments,
    clearCreditPayment,
};
