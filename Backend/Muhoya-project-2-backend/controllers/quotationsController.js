const db = require('../config/database');
const { asyncHandler } = require('../middleware/errorHandler');
const { AppError } = require('../middleware/errorHandler');
const { successResponse, getPagination, buildPaginationResponse } = require('../utils/helpers');

const getQuotations = asyncHandler(async (req, res) => {
  const { page, limit, offset } = getPagination(req);
  const { search, start_date, end_date } = req.query;

  let query = `
    SELECT q.*,
           o.name as organization_name,
           v.registration_number
    FROM quotations q
    LEFT JOIN organizations o ON q.organization_id = o.id
    LEFT JOIN vehicles v ON q.vehicle_id = v.id
  `;

  let countQuery = 'SELECT COUNT(*) FROM quotations q';

  const queryParams = [];
  const conditions = [];
  let paramIndex = 1;

  if (search) {
    conditions.push(`(q.quotation_number ILIKE $${paramIndex} OR o.name ILIKE $${paramIndex} OR v.registration_number ILIKE $${paramIndex})`);
    queryParams.push(`%${search}%`);
    paramIndex++;
  }

  if (start_date) {
    conditions.push(`q.quotation_date >= $${paramIndex}`);
    queryParams.push(start_date);
    paramIndex++;
  }

  if (end_date) {
    conditions.push(`q.quotation_date <= $${paramIndex}`);
    queryParams.push(end_date);
    paramIndex++;
  }

  if (conditions.length > 0) {
    const whereClause = ` WHERE ${conditions.join(' AND ')}`;
    query += whereClause;
    countQuery += whereClause;
  }

  query += ' ORDER BY q.quotation_date DESC, q.created_at DESC';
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

const getQuotation = asyncHandler(async (req, res) => {
  const { id } = req.params;

  const quotationResult = await db.query(
    `SELECT q.*,
            o.name as organization_name, o.address as org_address,
            o.contact_person, o.email as org_email, o.phone as org_phone,
            v.registration_number, v.make_model
     FROM quotations q
     LEFT JOIN organizations o ON q.organization_id = o.id
     LEFT JOIN vehicles v ON q.vehicle_id = v.id
     WHERE q.id = $1`,
    [id]
  );

  if (quotationResult.rows.length === 0) {
    throw new AppError('Quotation not found', 404);
  }

  const itemsResult = await db.query(
    `SELECT id, description, amount, sort_order
     FROM quotation_items
     WHERE quotation_id = $1
     ORDER BY sort_order ASC, id ASC`,
    [id]
  );

  successResponse(res, 200, 'Quotation retrieved successfully', {
    quotation: {
      ...quotationResult.rows[0],
      items: itemsResult.rows
    }
  });
});

const createQuotation = asyncHandler(async (req, res) => {
  const {
    quotation_number,
    organization_id,
    vehicle_id,
    quotation_date,
    att_name,
    city,
    subtotal,
    vat_amount,
    total_amount,
    items = [],
    notes,
  } = req.body;

  // Verify organization exists if provided
  if (organization_id) {
    const orgCheck = await db.query('SELECT id FROM organizations WHERE id = $1', [organization_id]);
    if (orgCheck.rows.length === 0) {
      throw new AppError('Organization not found', 404);
    }
  }

  // Check for duplicate quotation number
  const dupCheck = await db.query(
    'SELECT id FROM quotations WHERE quotation_number = $1',
    [quotation_number]
  );
  if (dupCheck.rows.length > 0) {
    throw new AppError('Quotation number already exists', 409);
  }

  const quotation = await db.transaction(async (client) => {
    const quotationResult = await client.query(
      `INSERT INTO quotations (
         quotation_number, organization_id, vehicle_id,
         quotation_date, att_name, city,
         subtotal, vat_amount, total_amount, notes
       )
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
       RETURNING *`,
      [
        quotation_number,
        organization_id || null,
        vehicle_id || null,
        quotation_date || new Date().toISOString().split('T')[0],
        att_name || null,
        city || null,
        subtotal || 0,
        vat_amount || 0,
        total_amount || 0,
        notes || null,
      ]
    );

    const newQuotation = quotationResult.rows[0];

    for (let i = 0; i < items.length; i++) {
      const item = items[i];
      await client.query(
        `INSERT INTO quotation_items (quotation_id, description, amount, sort_order)
         VALUES ($1, $2, $3, $4)`,
        [newQuotation.id, item.description, item.amount || 0, i + 1]
      );
    }

    return newQuotation;
  });

  successResponse(res, 201, 'Quotation saved successfully', { quotation });
});

const updateQuotation = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const {
    quotation_date,
    att_name,
    city,
    subtotal,
    vat_amount,
    total_amount,
    items = [],
    notes,
  } = req.body;

  const existing = await db.query('SELECT id FROM quotations WHERE id = $1', [id]);
  if (existing.rows.length === 0) {
    throw new AppError('Quotation not found', 404);
  }

  const quotation = await db.transaction(async (client) => {
    const result = await client.query(
      `UPDATE quotations
       SET quotation_date = COALESCE($1, quotation_date),
           att_name = $2,
           city = $3,
           subtotal = COALESCE($4, subtotal),
           vat_amount = COALESCE($5, vat_amount),
           total_amount = COALESCE($6, total_amount),
           notes = $7,
           updated_at = CURRENT_TIMESTAMP
       WHERE id = $8
       RETURNING *`,
      [quotation_date, att_name || null, city || null, subtotal, vat_amount, total_amount, notes || null, id]
    );

    // Replace all items
    await client.query('DELETE FROM quotation_items WHERE quotation_id = $1', [id]);

    for (let i = 0; i < items.length; i++) {
      const item = items[i];
      await client.query(
        `INSERT INTO quotation_items (quotation_id, description, amount, sort_order)
         VALUES ($1, $2, $3, $4)`,
        [id, item.description, item.amount || 0, i + 1]
      );
    }

    return result.rows[0];
  });

  successResponse(res, 200, 'Quotation updated successfully', { quotation });
});

const deleteQuotation = asyncHandler(async (req, res) => {
  const { id } = req.params;

  const result = await db.query(
    'DELETE FROM quotations WHERE id = $1 RETURNING id',
    [id]
  );

  if (result.rows.length === 0) {
    throw new AppError('Quotation not found', 404);
  }

  successResponse(res, 200, 'Quotation deleted successfully');
});

module.exports = {
  getQuotations,
  getQuotation,
  createQuotation,
  updateQuotation,
  deleteQuotation,
};
