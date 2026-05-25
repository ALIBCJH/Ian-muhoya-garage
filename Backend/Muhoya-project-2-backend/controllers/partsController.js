const db = require('../config/database');
const { asyncHandler } = require('../middleware/errorHandler');
const { AppError } = require('../middleware/errorHandler');
const { successResponse, getPagination, buildPaginationResponse } = require('../utils/helpers');
const { addStockBatch } = require('../utils/fifoHelpers');

/**
 * @desc    Get all parts
 * @route   GET /api/parts
 * @access  Private
 */
const getParts = asyncHandler(async (req, res) => {
  const { page, limit, offset } = getPagination(req);
  const { search, low_stock } = req.query;

  // Updated query to include latest batch information
  let query = `
    SELECT
      p.*,
      b.supplier_name,
      b.payment_method,
      b.date_of_purchase,
      b.transaction_code
    FROM parts p
    LEFT JOIN LATERAL (
      SELECT
        supplier_name,
        payment_method,
        date_of_purchase,
        transaction_code
      FROM part_batches
      WHERE part_id = p.id
      ORDER BY date_of_purchase DESC, created_at DESC
      LIMIT 1
    ) b ON true
  `;

  let countQuery = 'SELECT COUNT(*) FROM parts p';
  const queryParams = [];
  const conditions = [];
  let paramIndex = 1;

  if (search) {
    conditions.push(`(p.part_name ILIKE $${paramIndex} OR p.part_code ILIKE $${paramIndex})`);
    queryParams.push(`%${search}%`);
    paramIndex++;
  }

  if (low_stock === 'true') {
    conditions.push(`p.stock_quantity <= p.reorder_level`);
  }

  if (conditions.length > 0) {
    const whereClause = ` WHERE ${conditions.join(' AND ')}`;
    query += whereClause;
    countQuery += whereClause;
  }

  query += ' ORDER BY p.part_name ASC';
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
 * @desc    Get single part
 * @route   GET /api/parts/:id
 * @access  Private
 */
const getPart = asyncHandler(async (req, res) => {
  const { id } = req.params;

  const result = await db.query(
    'SELECT * FROM parts WHERE id = $1',
    [id]
  );

  if (result.rows.length === 0) {
    throw new AppError('Part not found', 404);
  }

  successResponse(res, 200, 'Part retrieved successfully', {
    part: result.rows[0]
  });
});

/**
 * @desc    Create new part or add stock batch
 * @route   POST /api/parts
 * @access  Private
 */
const createPart = asyncHandler(async (req, res) => {
  const {
    part_name,
    part_code,
    description,
    buying_price,
    selling_price_min,
    selling_price_max,
    stock_quantity = 0,
    reorder_level = 10,
    supplier_name,
    date_of_purchase,
    payment_method,
    transaction_code,
    part_type = 'solid',
    litres
  } = req.body;

  // Check if part already exists by code or name
  const existingPart = await db.query(
    `SELECT * FROM parts
     WHERE LOWER(part_code) = LOWER($1)
     LIMIT 1`,
    [part_code]
  );

  if (existingPart.rows.length > 0) {
    // Part exists - Create new batch for this stock
    const existing = existingPart.rows[0];

    const result = await db.transaction(async (client) => {
      // Create new batch (trigger will auto-sync stock_quantity)
      const batch = await addStockBatch(client, existing.id, {
        quantity: stock_quantity,
        buying_price: buying_price || existing.buying_price,
        supplier_name,
        date_of_purchase,
        payment_method,
        transaction_code,
        notes: description
      });

      // Update part details (optional fields only if provided)
      // Note: stock_quantity is NOT updated here - trigger handles it
      // Note: buying_price is NOT updated here - trigger handles it (syncs to oldest batch)
      // DO NOT update selling prices - they should remain as set initially

      const updateResult = await client.query(
        `UPDATE parts SET
          description = COALESCE($1, description),
          litres = COALESCE($2, litres),
          updated_at = CURRENT_TIMESTAMP
        WHERE id = $3
        RETURNING *`,
        [
          description,
          litres,
          existing.id
        ]
      );

      return {
        part: updateResult.rows[0],
        batch,
        previous_stock: Number(existing.stock_quantity || 0),
        new_stock: Number(updateResult.rows[0].stock_quantity),
        stock_added: Number(stock_quantity || 0)
      };
    });

    successResponse(res, 200, `Part already exists. New batch created. Stock updated from ${result.previous_stock} to ${result.new_stock}`, result);
  } else {
    // Part doesn't exist - Create new part and first batch
    const result = await db.transaction(async (client) => {
      // Create new part
      // For liquid parts, don't set stock_quantity or reorder_level
      const partResult = await client.query(
        `INSERT INTO parts (
          part_name, part_code, description, buying_price, selling_price_min, selling_price_max,
          stock_quantity, reorder_level, part_type, litres
        )
        VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
        RETURNING *`,
        [
          part_name,
          part_code,
          description,
          buying_price,
          selling_price_min,
          selling_price_max,
          part_type === 'liquid' ? null : (stock_quantity || 0), // NULL for liquids
          part_type === 'liquid' ? null : (reorder_level || 10), // NULL for liquids
          part_type,
          litres
        ]
      );

      const newPart = partResult.rows[0];

      // Create first batch for both solid and liquid parts
      let batch = null;
      const batchQuantity = part_type === 'liquid' ? (litres || 0) : (stock_quantity || 0);

      if (batchQuantity > 0) {
        batch = await addStockBatch(client, newPart.id, {
          quantity: batchQuantity,
          buying_price,
          supplier_name,
          date_of_purchase,
          payment_method,
          transaction_code,
          notes: part_type === 'liquid' ? `Initial purchase: ${litres} litres` : 'Initial stock'
        });
      }

      return { part: newPart, batch };
    });

    successResponse(res, 201, 'Part created successfully with initial batch', result);
  }
});

/**
 * @desc    Update part
 * @route   PUT /api/parts/:id
 * @access  Private (Admin, Mechanic)
 */
const updatePart = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const updates = req.body;

  // Check if part exists
  const existing = await db.query('SELECT id FROM parts WHERE id = $1', [id]);
  if (existing.rows.length === 0) {
    throw new AppError('Part not found', 404);
  }

  // If updating part code, check for duplicates
  if (updates.part_code) {
    const partCodeCheck = await db.query(
      'SELECT id FROM parts WHERE part_code = $1 AND id != $2',
      [updates.part_code, id]
    );
    if (partCodeCheck.rows.length > 0) {
      throw new AppError('Another part with this part code already exists', 409);
    }
  }

  // Build dynamic update query
  const updateFields = [];
  const values = [];
  let paramIndex = 1;

  // stock_quantity is intentionally excluded — it is managed exclusively by batch triggers
  // buying_price is excluded — it is per-batch, not a global part field
  const allowedFields = [
    'part_name', 'part_code', 'description', 'selling_price_min',
    'selling_price_max', 'reorder_level', 'part_type', 'litres'
  ];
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
  const query = `UPDATE parts SET ${updateFields.join(', ')} WHERE id = $${paramIndex} RETURNING *`;

  const result = await db.query(query, values);

  successResponse(res, 200, 'Part updated successfully', {
    part: result.rows[0]
  });
});

/**
 * @desc    Delete part
 * @route   DELETE /api/parts/:id
 * @access  Private (Admin)
 */
const deletePart = asyncHandler(async (req, res) => {
  const { id } = req.params;

  // Check if part is used in service records
  const servicesCheck = await db.query(
    'SELECT COUNT(*) FROM service_parts WHERE part_id = $1',
    [id]
  );

  if (parseInt(servicesCheck.rows[0].count) > 0) {
    throw new AppError('Cannot delete part that has been used in service records', 400);
  }

  const result = await db.query('DELETE FROM parts WHERE id = $1 RETURNING id', [id]);

  if (result.rows.length === 0) {
    throw new AppError('Part not found', 404);
  }

  successResponse(res, 200, 'Part deleted successfully');
});

/**
 * @desc    Get low stock parts
 * @route   GET /api/parts/alerts/low-stock
 * @access  Private
 */
const getLowStockParts = asyncHandler(async (req, res) => {
  const result = await db.query(
    `SELECT * FROM low_stock_parts ORDER BY quantity_in_stock ASC`
  );

  successResponse(res, 200, 'Low stock parts retrieved successfully', {
    parts: result.rows,
    count: result.rows.length
  });
});

/**
 * @desc    Get stock inventory for mechanics/users
 * @route   GET /api/parts/inventory/stock
 * @access  Private
 */
const getStockInventory = asyncHandler(async (req, res) => {
  const { search, part_type, low_stock } = req.query;

  // Base parts query — fields stay identical to prior version
  let partsQuery = `
    SELECT
      p.id,
      p.part_name,
      p.part_code,
      p.description,
      p.stock_quantity,
      p.reorder_level,
      p.part_type,
      p.selling_price_min,
      p.selling_price_max,
      CASE
        WHEN p.stock_quantity <= 0 THEN 'out_of_stock'
        WHEN p.stock_quantity <= p.reorder_level THEN 'low_stock'
        ELSE 'in_stock'
      END as stock_status,
      b.supplier_name,
      b.date_of_purchase
    FROM parts p
    LEFT JOIN LATERAL (
      SELECT
        supplier_name,
        date_of_purchase
      FROM part_batches
      WHERE part_id = p.id
      ORDER BY date_of_purchase DESC
      LIMIT 1
    ) b ON true
  `;

  const conditions = [];
  const queryParams = [];
  let paramIndex = 1;

  if (search) {
    conditions.push(
      `(p.part_name ILIKE $${paramIndex} OR p.part_code ILIKE $${paramIndex} OR p.description ILIKE $${paramIndex})`
    );
    queryParams.push(`%${search}%`);
    paramIndex++;
  }

  if (part_type) {
    conditions.push(`p.part_type = $${paramIndex}`);
    queryParams.push(part_type);
    paramIndex++;
  }

  if (low_stock === 'true') {
    conditions.push(`p.stock_quantity <= p.reorder_level`);
  }

  // When a search term is provided, also find parts whose batches match on supplier_name.
  // We collect those part IDs and add them via OR so we don't drop parts already matched
  // by the main condition — the final WHERE merges both sets cleanly.
  if (search) {
    const batchSupplierResult = await db.query(
      `SELECT DISTINCT part_id FROM part_batches WHERE supplier_name ILIKE $1`,
      [`%${search}%`]
    );

    if (batchSupplierResult.rows.length > 0) {
      const supplierPartIds = batchSupplierResult.rows.map(r => r.part_id);

      if (conditions.length > 0) {
        // Replace the first condition block with an expanded OR that includes supplier hits
        // We rebuild: (original name/code/desc match) OR (id in supplier-matched IDs)
        // The part_type and low_stock conditions stay as AND clauses around this block.
        const nameCondition = conditions.shift(); // remove the name/code/desc condition
        conditions.unshift(
          `(${nameCondition} OR p.id = ANY($${paramIndex}::int[]))`
        );
      } else {
        conditions.push(`p.id = ANY($${paramIndex}::int[])`);
      }

      queryParams.push(supplierPartIds);
      paramIndex++;
    }
  }

  if (conditions.length > 0) {
    partsQuery += ` WHERE ${conditions.join(' AND ')}`;
  }

  partsQuery += ' ORDER BY p.part_name ASC';

  const partsResult = await db.query(partsQuery, queryParams);

  // If we got results, fetch all batches for those parts in a single query
  let partsWithBatches = partsResult.rows.map(p => ({ ...p, batches: [] }));

  if (partsResult.rows.length > 0) {
    const partIds = partsResult.rows.map(p => p.id);

    const batchesResult = await db.query(
      `SELECT
        pb.id,
        pb.part_id,
        pb.batch_number,
        pb.quantity_received,
        pb.quantity_remaining,
        pb.buying_price,
        pb.date_of_purchase,
        pb.supplier_name,
        pb.payment_method,
        pb.transaction_code,
        pb.created_at
      FROM part_batches pb
      WHERE pb.part_id = ANY($1::int[])
      ORDER BY pb.date_of_purchase ASC, pb.created_at ASC`,
      [partIds]
    );

    // Group batches by part_id for O(n) attachment
    const batchesByPartId = {};
    for (const batch of batchesResult.rows) {
      if (!batchesByPartId[batch.part_id]) {
        batchesByPartId[batch.part_id] = [];
      }
      batchesByPartId[batch.part_id].push(batch);
    }

    partsWithBatches = partsResult.rows.map(p => ({
      ...p,
      batches: batchesByPartId[p.id] || [],
    }));
  }

  // Group by stock status for the UI — same shape as before, each part now has batches[]
  const inventory = {
    in_stock:     partsWithBatches.filter(p => p.stock_status === 'in_stock'),
    low_stock:    partsWithBatches.filter(p => p.stock_status === 'low_stock'),
    out_of_stock: partsWithBatches.filter(p => p.stock_status === 'out_of_stock'),
  };

  successResponse(res, 200, 'Stock inventory retrieved successfully', {
    inventory,
    total_parts: partsWithBatches.length,
    summary: {
      in_stock_count:     inventory.in_stock.length,
      low_stock_count:    inventory.low_stock.length,
      out_of_stock_count: inventory.out_of_stock.length,
    }
  });
});

// REMOVED: updatePartStock endpoint
// Stock updates should only happen through batch operations (addStockBatch/deductStockFIFO)
// This ensures proper FIFO tracking and automatic synchronization via database triggers

module.exports = {
  getParts,
  getPart,
  createPart,
  updatePart,
  deletePart,
  getLowStockParts,
  getStockInventory,
};
