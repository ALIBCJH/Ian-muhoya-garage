const db = require('../config/database');
const { asyncHandler } = require('../middleware/errorHandler');
const { AppError } = require('../middleware/errorHandler');
const { successResponse } = require('../utils/helpers');

/**
 * GET /api/other-services
 * Get all other services
 */
const getOtherServices = asyncHandler(async (req, res) => {
    const { page = 1, limit = 50, search = '' } = req.query;
    const offset = (page - 1) * limit;

    let query = `
    SELECT *
    FROM other_services
  `;

    const params = [];

    if (search) {
        query += ` WHERE 
      service_name ILIKE $1 OR 
      offered_by ILIKE $1 OR 
      offered_to ILIKE $1 OR
      description ILIKE $1
    `;
        params.push(`%${search}%`);
    }

    query += ` ORDER BY service_date DESC, created_at DESC`;
    query += ` LIMIT $${params.length + 1} OFFSET $${params.length + 2}`;
    params.push(limit, offset);

    const result = await db.query(query, params);

    // Get total count
    let countQuery = 'SELECT COUNT(*) FROM other_services';
    const countParams = [];

    if (search) {
        countQuery += ` WHERE 
      service_name ILIKE $1 OR 
      offered_by ILIKE $1 OR 
      offered_to ILIKE $1 OR
      description ILIKE $1
    `;
        countParams.push(`%${search}%`);
    }

    const countResult = await db.query(countQuery, countParams);
    const totalItems = parseInt(countResult.rows[0].count);

    successResponse(res, 200, 'Other services fetched successfully', result.rows, {
        currentPage: parseInt(page),
        totalPages: Math.ceil(totalItems / limit),
        totalItems,
        itemsPerPage: parseInt(limit)
    });
});

/**
 * GET /api/other-services/:id
 * Get a single other service by ID
 */
const getOtherService = asyncHandler(async (req, res) => {
    const { id } = req.params;

    const result = await db.query(
        'SELECT * FROM other_services WHERE id = $1',
        [id]
    );

    if (result.rows.length === 0) {
        throw new AppError('Other service not found', 404);
    }

    successResponse(res, 200, 'Other service fetched successfully', result.rows[0]);
});

/**
 * POST /api/other-services
 * Create a new other service
 */
const createOtherService = asyncHandler(async (req, res) => {
    const {
        service_name,
        service_date,
        offered_by,
        offered_to,
        payment_amount,
        payment_method,
        payment_reference,
        description,
        notes
    } = req.body;

    // Validation
    if (!service_name || !offered_by || !offered_to) {
        throw new AppError('Service name, offered by, and offered to are required', 400);
    }

    const query = `
    INSERT INTO other_services (
      service_name,
      service_date,
      offered_by,
      offered_to,
      payment_amount,
      payment_method,
      payment_reference,
      description,
      notes
    ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
    RETURNING *
  `;

    const values = [
        service_name,
        service_date || new Date(),
        offered_by,
        offered_to,
        payment_amount || 0,
        payment_method || null,
        payment_reference || null,
        description || null,
        notes || null
    ];

    const result = await db.query(query, values);

    successResponse(res, 201, 'Other service created successfully', result.rows[0]);
});

/**
 * PUT /api/other-services/:id
 * Update an other service
 */
const updateOtherService = asyncHandler(async (req, res) => {
    const { id } = req.params;
    const {
        service_name,
        service_date,
        offered_by,
        offered_to,
        payment_amount,
        payment_method,
        payment_reference,
        description,
        notes
    } = req.body;

    // Check if service exists
    const checkResult = await db.query(
        'SELECT id FROM other_services WHERE id = $1',
        [id]
    );

    if (checkResult.rows.length === 0) {
        throw new AppError('Other service not found', 404);
    }

    const query = `
    UPDATE other_services
    SET 
      service_name = COALESCE($2, service_name),
      service_date = COALESCE($3, service_date),
      offered_by = COALESCE($4, offered_by),
      offered_to = COALESCE($5, offered_to),
      payment_amount = COALESCE($6, payment_amount),
      payment_method = COALESCE($7, payment_method),
      payment_reference = COALESCE($8, payment_reference),
      description = COALESCE($9, description),
      notes = COALESCE($10, notes)
    WHERE id = $1
    RETURNING *
  `;

    const values = [
        id,
        service_name,
        service_date,
        offered_by,
        offered_to,
        payment_amount,
        payment_method,
        payment_reference,
        description,
        notes
    ];

    const result = await db.query(query, values);

    successResponse(res, 200, 'Other service updated successfully', result.rows[0]);
});

/**
 * DELETE /api/other-services/:id
 * Delete an other service
 */
const deleteOtherService = asyncHandler(async (req, res) => {
    const { id } = req.params;

    const result = await db.query(
        'DELETE FROM other_services WHERE id = $1 RETURNING *',
        [id]
    );

    if (result.rows.length === 0) {
        throw new AppError('Other service not found', 404);
    }

    successResponse(res, 200, 'Other service deleted successfully', result.rows[0]);
});

/**
 * GET /api/other-services/stats/summary
 * Get summary statistics for other services
 */
const getOtherServicesStats = asyncHandler(async (req, res) => {
    const { year, month } = req.query;

    let query = `
    SELECT 
      COUNT(*) as total_services,
      SUM(payment_amount) as total_revenue,
      AVG(payment_amount) as average_payment,
      MIN(payment_amount) as min_payment,
      MAX(payment_amount) as max_payment
    FROM other_services
  `;

    const params = [];
    const conditions = [];

    if (year) {
        conditions.push(`EXTRACT(YEAR FROM service_date) = $${params.length + 1}`);
        params.push(year);
    }

    if (month) {
        conditions.push(`EXTRACT(MONTH FROM service_date) = $${params.length + 1}`);
        params.push(month);
    }

    if (conditions.length > 0) {
        query += ` WHERE ${conditions.join(' AND ')}`;
    }

    const result = await db.query(query, params);

    successResponse(res, 200, 'Other services statistics fetched successfully', result.rows[0]);
});

module.exports = {
    getOtherServices,
    getOtherService,
    createOtherService,
    updateOtherService,
    deleteOtherService,
    getOtherServicesStats
};
