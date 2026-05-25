const db = require('../config/database');
const { asyncHandler } = require('../middleware/errorHandler');
const { AppError } = require('../middleware/errorHandler');
const { successResponse, getPagination, buildPaginationResponse } = require('../utils/helpers');
const {
    getAvailableBatches,
    addStockBatch,
    getInventoryValue 
} = require('../utils/fifoHelpers');

/**
 * @desc    Get all batches for a specific part
 * @route   GET /api/parts/:partId/batches
 * @access  Private
 */
const getPartBatches = asyncHandler(async (req, res) => {
    const { partId } = req.params;
    const { include_depleted } = req.query;

    let query = `
    SELECT pb.*, p.part_name, p.part_code
    FROM part_batches pb
    JOIN parts p ON pb.part_id = p.id
    WHERE pb.part_id = $1
  `;

    if (include_depleted !== 'true') {
        query += ' AND pb.quantity_remaining > 0';
    }

    query += ' ORDER BY pb.date_of_purchase ASC, pb.id ASC';

    const result = await db.query(query, [partId]);

    successResponse(res, 200, 'Batches retrieved successfully', {
        batches: result.rows,
        count: result.rows.length
    });
});

/**
 * @desc    Get all batches (with pagination)
 * @route   GET /api/batches
 * @access  Private
 */
const getAllBatches = asyncHandler(async (req, res) => {
    const { page, limit, offset } = getPagination(req);
    const { part_id, low_stock, search } = req.query;

    let conditions = [];
    let params = [];
    let paramIndex = 1;

    if (part_id) {
        conditions.push(`pb.part_id = $${paramIndex}`);
        params.push(part_id);
        paramIndex++;
    }

    if (low_stock === 'true') {
        conditions.push(`pb.quantity_remaining > 0 AND pb.quantity_remaining <= (pb.quantity_received * 0.2)`);
    }

    if (search) {
        conditions.push(`(p.part_name ILIKE $${paramIndex} OR p.part_code ILIKE $${paramIndex} OR pb.batch_number ILIKE $${paramIndex})`);
        params.push(`%${search}%`);
        paramIndex++;
    }

    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

    const query = `
    SELECT 
      pb.*,
      p.part_name,
      p.part_code,
      p.part_type,
      (pb.quantity_received - pb.quantity_remaining) as quantity_used,
      (pb.quantity_remaining * pb.buying_price) as current_value
    FROM part_batches pb
    JOIN parts p ON pb.part_id = p.id
    ${whereClause}
    ORDER BY pb.date_of_purchase DESC, pb.id DESC
    LIMIT $${paramIndex} OFFSET $${paramIndex + 1}
  `;

    const countQuery = `
    SELECT COUNT(*) FROM part_batches pb
    JOIN parts p ON pb.part_id = p.id
    ${whereClause}
  `;

    params.push(limit, offset);
    const countParams = params.slice(0, -2);

    const [dataResult, countResult] = await Promise.all([
        db.query(query, params),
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
 * @desc    Get single batch details
 * @route   GET /api/batches/:id
 * @access  Private
 */
const getBatch = asyncHandler(async (req, res) => {
    const { id } = req.params;

    const result = await db.query(`
    SELECT 
      pb.*,
      p.part_name,
      p.part_code,
      p.part_type,
      (pb.quantity_received - pb.quantity_remaining) as quantity_used,
      (pb.quantity_remaining * pb.buying_price) as current_value
    FROM part_batches pb
    JOIN parts p ON pb.part_id = p.id
    WHERE pb.id = $1
  `, [id]);

    if (result.rows.length === 0) {
        throw new AppError('Batch not found', 404);
    }

    successResponse(res, 200, 'Batch retrieved successfully', {
        batch: result.rows[0]
    });
});

/**
 * @desc    Create new batch (add stock to existing part)
 * @route   POST /api/parts/:partId/batches
 * @access  Private
 */
const createBatch = asyncHandler(async (req, res) => {
    const { partId } = req.params;
    const {
        quantity,
        buying_price,
        supplier_name,
        date_of_purchase,
        payment_method,
        transaction_code,
        notes
    } = req.body;

    if (!quantity || quantity <= 0) {
        throw new AppError('Quantity must be a positive number', 400);
    }

    if (!buying_price || buying_price < 0) {
        throw new AppError('Buying price must be a non-negative number', 400);
    }

    // Verify part exists
    const partCheck = await db.query('SELECT id, part_name FROM parts WHERE id = $1', [partId]);
    if (partCheck.rows.length === 0) {
        throw new AppError('Part not found', 404);
    }

    const batch = await db.transaction(async (client) => {
        // Create new batch (trigger will auto-sync stock_quantity)
        const newBatch = await addStockBatch(client, partId, {
            quantity,
            buying_price,
            supplier_name,
            date_of_purchase,
            payment_method,
            transaction_code,
            notes
        });

        return newBatch;
    });

    successResponse(res, 201, 'Batch created successfully', {
        batch
    });
});

/**
 * @desc    Update batch details (not quantity)
 * @route   PUT /api/batches/:id
 * @access  Private
 */
const updateBatch = asyncHandler(async (req, res) => {
    const { id } = req.params;
    const updates = req.body;

    // Check if batch exists
    const existing = await db.query('SELECT id FROM part_batches WHERE id = $1', [id]);
    if (existing.rows.length === 0) {
        throw new AppError('Batch not found', 404);
    }

    // Build dynamic update query (exclude quantity fields)
    const updateFields = [];
    const values = [];
    let paramIndex = 1;

    // date_of_purchase is intentionally excluded — changing it would reorder FIFO deduction
    // buying_price is only allowed on untouched batches (quantity_remaining === quantity_received)
    const batchForCheck = await db.query(
        'SELECT quantity_received, quantity_remaining FROM part_batches WHERE id = $1',
        [id]
    );
    const { quantity_received, quantity_remaining } = batchForCheck.rows[0];
    const isUntouched = parseFloat(quantity_received) === parseFloat(quantity_remaining);

    const allowedFields = ['supplier_name', 'payment_method', 'transaction_code', 'notes'];
    if (isUntouched) {
        allowedFields.push('buying_price');
    }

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
    const query = `
    UPDATE part_batches 
    SET ${updateFields.join(', ')} 
    WHERE id = $${paramIndex} 
    RETURNING *
  `;

    const result = await db.query(query, values);

    successResponse(res, 200, 'Batch updated successfully', {
        batch: result.rows[0]
    });
});

/**
 * @desc    Delete batch (only if not used)
 * @route   DELETE /api/batches/:id
 * @access  Private (Admin)
 */
const deleteBatch = asyncHandler(async (req, res) => {
    const { id } = req.params;

    await db.transaction(async (client) => {
        // Get batch details
        const batchResult = await client.query(
            'SELECT part_id, quantity_received, quantity_remaining FROM part_batches WHERE id = $1',
            [id]
        );

        if (batchResult.rows.length === 0) {
            throw new AppError('Batch not found', 404);
        }

        const batch = batchResult.rows[0];

        // Only allow deletion if batch hasn't been used
        if (batch.quantity_received !== batch.quantity_remaining) {
            throw new AppError('Cannot delete batch that has been partially used', 400);
        }

        // Delete batch (trigger will auto-sync stock_quantity)
        await client.query('DELETE FROM part_batches WHERE id = $1', [id]);
    });

    successResponse(res, 200, 'Batch deleted successfully');
});

/**
 * @desc    Get inventory summary for a part
 * @route   GET /api/parts/:partId/inventory-summary
 * @access  Private
 */
const getPartInventorySummary = asyncHandler(async (req, res) => {
    const { partId } = req.params;

    // Verify part exists
    const partCheck = await db.query(
        'SELECT id, part_name, part_code, stock_quantity FROM parts WHERE id = $1',
        [partId]
    );

    if (partCheck.rows.length === 0) {
        throw new AppError('Part not found', 404);
    }

    const part = partCheck.rows[0];

    const summary = await db.transaction(async (client) => {
        const inventoryValue = await getInventoryValue(client, partId);
        const batches = await getAvailableBatches(client, partId);

        return {
            part_id: partId,
            part_name: part.part_name,
            part_code: part.part_code,
            total_quantity: inventoryValue.total_quantity,
            total_value: inventoryValue.total_value,
            average_cost: inventoryValue.average_cost,
            active_batches: batches.length,
            oldest_batch_date: batches.length > 0 ? batches[0].date_of_purchase : null,
            newest_batch_date: batches.length > 0 ? batches[batches.length - 1].date_of_purchase : null
        };
    });

    successResponse(res, 200, 'Inventory summary retrieved successfully', summary);
});

/**
 * @desc    Preview FIFO batch usage for a given quantity
 * @route   POST /api/parts/:partId/batches/preview
 * @access  Private
 */
const previewBatchUsage = asyncHandler(async (req, res) => {
    const { partId } = req.params;
    const { quantity } = req.body;

    if (!quantity || quantity <= 0) {
        throw new AppError('Quantity must be a positive number', 400);
    }

    // Verify part exists and get part type
    const partCheck = await db.query(
        'SELECT id, part_name, part_code, part_type, selling_price_min, selling_price_max FROM parts WHERE id = $1',
        [partId]
    );

    if (partCheck.rows.length === 0) {
        throw new AppError('Part not found', 404);
    }

    const part = partCheck.rows[0];
    const partType = part.part_type || 'solid';

    await db.transaction(async (client) => {
        const batches = await getAvailableBatches(client, partId);

        // For liquid parts, skip stock availability check (they don't track stock quantity)
        if (partType === 'solid') {
            // Check if sufficient stock is available (only for solid parts)
            const totalAvailable = batches.reduce((sum, batch) =>
                sum + parseFloat(batch.quantity_remaining), 0
            );

            if (totalAvailable < quantity) {
                throw new AppError(
                    `Insufficient stock. Available: ${totalAvailable}, Needed: ${quantity}`,
                    400
                );
            }
        }

        // Calculate which batches will be used (FIFO simulation)
        let remainingToDeduct = quantity;
        const batchesUsed = [];
        let totalCost = 0;

        for (const batch of batches) {
            if (remainingToDeduct <= 0) break;

            const batchRemaining = parseFloat(batch.quantity_remaining);
            const deductFromBatch = Math.min(remainingToDeduct, batchRemaining);

            batchesUsed.push({
                batch_id: batch.id,
                batch_number: batch.batch_number,
                quantity_used: deductFromBatch,
                buying_price: parseFloat(batch.buying_price),
                cost: deductFromBatch * parseFloat(batch.buying_price),
                date_of_purchase: batch.date_of_purchase
            });

            totalCost += deductFromBatch * parseFloat(batch.buying_price);
            remainingToDeduct -= deductFromBatch;
        }

        // Calculate weighted average cost
        const weightedAverageCost = totalCost / quantity;

        // Calculate recommended selling price (cost + 30% markup as default)
        const recommendedPrice = weightedAverageCost * 1.3;

        // Determine if multiple batches with different prices are involved
        const uniquePrices = [...new Set(batchesUsed.map(b => b.buying_price))];
        const multipleBatches = batchesUsed.length > 1;
        const differentPrices = uniquePrices.length > 1;

        successResponse(res, 200, 'Batch usage preview generated', {
            part_name: part.part_name,
            part_code: part.part_code,
            quantity_requested: quantity,
            batches_used: batchesUsed,
            total_cost: totalCost,
            weighted_average_cost: weightedAverageCost,
            recommended_selling_price: recommendedPrice,
            minimum_selling_price_min: parseFloat(part.selling_price_min || 0),
            minimum_selling_price_max: parseFloat(part.selling_price_max || 0),
            uses_multiple_batches: multipleBatches,
            has_different_prices: differentPrices,
            warning: differentPrices ?
                `This quantity will use stock from ${batchesUsed.length} batches with different costs. Ensure your selling price covers all costs.` :
                null
        });
    });
});

/**
 * @desc    Get all unpaid credit batches (no pagination — used by Update Payment tab)
 * @route   GET /api/batches/unpaid-credit
 * @access  Private
 */
const getUnpaidCreditBatches = asyncHandler(async (req, res) => {
    const result = await db.query(`
        SELECT
            pb.*,
            p.part_name,
            p.part_code,
            p.part_type,
            (pb.quantity_received - pb.quantity_remaining) AS quantity_used,
            (pb.quantity_remaining * pb.buying_price) AS current_value
        FROM part_batches pb
        JOIN parts p ON pb.part_id = p.id
        WHERE pb.payment_method ILIKE 'credit'
          AND (pb.transaction_code IS NULL OR pb.transaction_code = '')
        ORDER BY pb.date_of_purchase ASC, pb.id ASC
    `);

    successResponse(res, 200, 'Unpaid credit batches retrieved successfully', {
        batches: result.rows,
        count: result.rows.length
    });
});

module.exports = {
    getPartBatches,
    getAllBatches,
    getBatch,
    createBatch,
    updateBatch,
    deleteBatch,
    getPartInventorySummary,
    previewBatchUsage,
    getUnpaidCreditBatches
};
