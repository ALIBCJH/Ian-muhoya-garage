const db = require('../config/database');
const { asyncHandler } = require('../middleware/errorHandler');
const { AppError } = require('../middleware/errorHandler');
const { successResponse, getPagination, buildPaginationResponse } = require('../utils/helpers');

const getInvoices = asyncHandler(async (req, res) => {
  const { page, limit, offset } = getPagination(req);
  const { search, status, start_date, end_date } = req.query;

  let query = `
    SELECT i.*,
           v.registration_number, v.make_model,
           COALESCE(o.name, c.name) as customer_name
    FROM invoices i
    JOIN service_records sr ON i.service_id = sr.id
    JOIN vehicles v ON sr.vehicle_id = v.id
    LEFT JOIN organizations o ON v.organization_id = o.id
    LEFT JOIN clients c ON v.client_id = c.id
  `;

  let countQuery = `
    SELECT COUNT(*) FROM invoices i
    JOIN service_records sr ON i.service_id = sr.id
    JOIN vehicles v ON sr.vehicle_id = v.id
  `;

  const queryParams = [];
  const conditions = [];
  let paramIndex = 1;

  if (search) {
    conditions.push(`(i.invoice_number ILIKE $${paramIndex} OR v.registration_number ILIKE $${paramIndex})`);
    queryParams.push(`%${search}%`);
    paramIndex++;
  }

  if (status) {
    conditions.push(`i.status = $${paramIndex}`);
    queryParams.push(status);
    paramIndex++;
  }

  if (start_date) {
    conditions.push(`i.issue_date >= $${paramIndex}`);
    queryParams.push(start_date);
    paramIndex++;
  }

  if (end_date) {
    conditions.push(`i.issue_date <= $${paramIndex}`);
    queryParams.push(end_date);
    paramIndex++;
  }

  if (conditions.length > 0) {
    const whereClause = ` WHERE ${conditions.join(' AND ')}`;
    query += whereClause;
    countQuery += whereClause;
  }

  query += ' ORDER BY i.issue_date DESC, i.created_at DESC';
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

const getInvoice = asyncHandler(async (req, res) => {
  const { id } = req.params;

  const invoiceResult = await db.query(
    `SELECT i.*,
            sr.description as service_description, sr.labour_cost, sr.service_date,
            v.registration_number, v.make_model, v.year,
            o.name as organization_name, o.contact_person, o.email as org_email, o.phone as org_phone, o.address as org_address,
            c.name as client_name, c.email as client_email, c.phone as client_phone, c.address as client_address
     FROM invoices i
     JOIN service_records sr ON i.service_id = sr.id
     JOIN vehicles v ON sr.vehicle_id = v.id
     LEFT JOIN organizations o ON v.organization_id = o.id
     LEFT JOIN clients c ON v.client_id = c.id
     WHERE i.id = $1`,
    [id]
  );

  if (invoiceResult.rows.length === 0) {
    throw new AppError('Invoice not found', 404);
  }

  const itemsResult = await db.query(
    `SELECT id, item_type, description, quantity, unit_price, subtotal
     FROM invoice_items
     WHERE invoice_id = $1
     ORDER BY id`,
    [id]
  );

  successResponse(res, 200, 'Invoice retrieved successfully', {
    invoice: {
      ...invoiceResult.rows[0],
      items: itemsResult.rows
    }
  });
});

const createInvoice = asyncHandler(async (req, res) => {
  const {
    invoice_number,
    service_id,
    issue_date,
    order_no,
    discount_percent = 0,
    gross_total,
    discount_amount = 0,
    subtotal,
    vat_amount = 0,
    net_total,
    items = [],
  } = req.body;

  // Verify service exists
  const serviceCheck = await db.query(
    'SELECT id FROM service_records WHERE id = $1',
    [service_id]
  );
  if (serviceCheck.rows.length === 0) {
    throw new AppError('Service record not found', 404);
  }

  // Check for duplicate invoice number
  const dupCheck = await db.query(
    'SELECT id FROM invoices WHERE invoice_number = $1',
    [invoice_number]
  );
  if (dupCheck.rows.length > 0) {
    throw new AppError('Invoice number already exists', 409);
  }

  const invoice = await db.transaction(async (client) => {
    const notes = order_no ? `Order No: ${order_no}` : null;

    const invoiceResult = await client.query(
      `INSERT INTO invoices (
         invoice_number, service_id, issue_date,
         subtotal, discount_amount, tax_amount, total_amount,
         notes, status
       )
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, 'unpaid')
       RETURNING *`,
      [
        invoice_number,
        service_id,
        issue_date || new Date().toISOString().split('T')[0],
        gross_total,
        discount_amount,
        vat_amount,
        net_total,
        notes,
      ]
    );

    const newInvoice = invoiceResult.rows[0];

    for (const item of items) {
      const itemType = /labour/i.test(item.description) ? 'labour' : 'part';
      await client.query(
        `INSERT INTO invoice_items (invoice_id, item_type, description, quantity, unit_price, subtotal)
         VALUES ($1, $2, $3, $4, $5, $6)`,
        [
          newInvoice.id,
          itemType,
          item.description,
          item.qty || 1,
          item.unitPrice || 0,
          item.total || 0,
        ]
      );
    }

    return newInvoice;
  });

  successResponse(res, 201, 'Invoice saved successfully', { invoice });
});

const updateInvoice = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const updates = req.body;

  const existing = await db.query('SELECT id, status FROM invoices WHERE id = $1', [id]);
  if (existing.rows.length === 0) {
    throw new AppError('Invoice not found', 404);
  }

  const updateFields = [];
  const values = [];
  let paramIndex = 1;

  const allowedFields = ['status', 'payment_method', 'discount_amount', 'notes'];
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

  if (updates.status === 'paid') {
    updateFields.push(`payment_date = CURRENT_DATE`);
  }

  values.push(id);
  const query = `UPDATE invoices SET ${updateFields.join(', ')} WHERE id = $${paramIndex} RETURNING *`;

  const result = await db.query(query, values);

  successResponse(res, 200, 'Invoice updated successfully', {
    invoice: result.rows[0]
  });
});

const deleteInvoice = asyncHandler(async (req, res) => {
  const { id } = req.params;

  await db.transaction(async (transactionClient) => {
    await transactionClient.query('DELETE FROM invoice_items WHERE invoice_id = $1', [id]);

    const deleteResult = await transactionClient.query(
      'DELETE FROM invoices WHERE id = $1 RETURNING id',
      [id]
    );

    if (deleteResult.rows.length === 0) {
      throw new AppError('Invoice not found', 404);
    }
  });

  successResponse(res, 200, 'Invoice deleted successfully');
});

const getRevenueStats = asyncHandler(async (req, res) => {
  const { year, month } = req.query;
  const currentYear = year || new Date().getFullYear();

  const result = await db.query(
    `SELECT
       EXTRACT(MONTH FROM issue_date) as month,
       EXTRACT(YEAR FROM issue_date) as year,
       COUNT(*) as invoice_count,
       SUM(total_amount) as total_revenue,
       SUM(CASE WHEN status = 'paid' THEN total_amount ELSE 0 END) as paid_revenue,
       SUM(CASE WHEN status != 'paid' THEN total_amount ELSE 0 END) as outstanding_revenue
     FROM invoices
     WHERE EXTRACT(YEAR FROM issue_date) = $1
     ${month ? 'AND EXTRACT(MONTH FROM issue_date) = $2' : ''}
     GROUP BY EXTRACT(YEAR FROM issue_date), EXTRACT(MONTH FROM issue_date)
     ORDER BY month`,
    month ? [currentYear, month] : [currentYear]
  );

  successResponse(res, 200, 'Revenue statistics retrieved successfully', {
    revenue: result.rows
  });
});

const markInvoiceAsPaid = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const { payment_method } = req.body;

  const result = await db.query(
    `UPDATE invoices
     SET status = 'paid',
         payment_date = CURRENT_DATE,
         payment_method = COALESCE($2, payment_method)
     WHERE id = $1
     RETURNING *`,
    [id, payment_method]
  );

  if (result.rows.length === 0) {
    throw new AppError('Invoice not found', 404);
  }

  successResponse(res, 200, 'Invoice marked as paid successfully', {
    invoice: result.rows[0]
  });
});

const getOrganizationStatement = asyncHandler(async (req, res) => {
  const { organizationId } = req.params;
  const { start_date, end_date } = req.query;

  const orgResult = await db.query(
    'SELECT * FROM organizations WHERE id = $1',
    [organizationId]
  );

  if (orgResult.rows.length === 0) {
    throw new AppError('Organization not found', 404);
  }

  let query = `
    SELECT
      sr.id, sr.service_date, sr.total_amount, sr.labour_cost,
      sr.repairs_total, sr.description,
      v.registration_number, v.make_model
    FROM service_records sr
    JOIN vehicles v ON sr.vehicle_id = v.id
    WHERE v.organization_id = $1
  `;

  const params = [organizationId];
  let paramIndex = 2;

  if (start_date) {
    query += ` AND sr.service_date >= $${paramIndex}`;
    params.push(start_date);
    paramIndex++;
  }

  if (end_date) {
    query += ` AND sr.service_date <= $${paramIndex}`;
    params.push(end_date);
    paramIndex++;
  }

  query += ' ORDER BY sr.service_date ASC';

  const servicesResult = await db.query(query, params);

  const servicesWithDetails = await Promise.all(
    servicesResult.rows.map(async (service) => {
      const partsResult = await db.query(
        `SELECT
           p.part_name,
           sp.quantity,
           sp.unit_price,
           (sp.quantity * sp.unit_price) as total
         FROM service_parts sp
         JOIN parts p ON sp.part_id = p.id
         WHERE sp.service_id = $1`,
        [service.id]
      );

      return { ...service, parts: partsResult.rows };
    })
  );

  const totalAmount = servicesWithDetails.reduce(
    (sum, svc) => sum + parseFloat(svc.total_amount || 0),
    0
  );

  successResponse(res, 200, 'Organization statement retrieved successfully', {
    organization: orgResult.rows[0],
    services: servicesWithDetails,
    totalAmount,
    startDate: start_date,
    endDate: end_date
  });
});

module.exports = {
  getInvoices,
  getInvoice,
  createInvoice,
  updateInvoice,
  deleteInvoice,
  getRevenueStats,
  markInvoiceAsPaid,
  getOrganizationStatement,
};
