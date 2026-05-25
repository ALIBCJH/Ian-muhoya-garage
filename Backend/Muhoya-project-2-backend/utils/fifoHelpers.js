/**
 * FIFO (First In, First Out) Stock Management Helpers
 * 
 * These functions handle batch-based inventory management where:
 * - Multiple batches can exist for the same part
 * - Stock is deducted from oldest batches first
 * - Each batch tracks its own cost and remaining quantity
 */

/**
 * Generate a unique batch number
 * Format: BATCH-YYYY-MM-DD-XXXXX
 */
const generateBatchNumber = () => {
    const date = new Date().toISOString().split('T')[0];
    const random = Math.random().toString(36).substr(2, 5).toUpperCase();
    return `BATCH-${date}-${random}`;
};

/**
 * Get available batches for a part (FIFO order)
 * @param {Object} client - Database client
 * @param {number} partId - Part ID
 * @returns {Array} Array of available batches ordered by date (oldest first)
 */
const getAvailableBatches = async (client, partId) => {
    const result = await client.query(`
    SELECT * FROM part_batches
    WHERE part_id = $1 AND quantity_remaining > 0
    ORDER BY date_of_purchase ASC, id ASC
  `, [partId]);

    return result.rows;
};

/**
 * Deduct stock using FIFO method
 * @param {Object} client - Database client
 * @param {number} partId - Part ID
 * @param {number} quantityNeeded - Quantity to deduct
 * @returns {Object} Deduction details including batches used and weighted average cost
 * 
 * Note: parts.stock_quantity is automatically updated by database triggers
 */
const deductStockFIFO = async (client, partId, quantityNeeded) => {
    const batches = await getAvailableBatches(client, partId);

    // Check if sufficient stock is available
    const totalAvailable = batches.reduce((sum, batch) =>
        sum + parseFloat(batch.quantity_remaining), 0
    );

    if (totalAvailable < quantityNeeded) {
        throw new Error(
            `Insufficient stock. Available: ${totalAvailable}, Needed: ${quantityNeeded}`
        );
    }

    let remainingToDeduct = quantityNeeded;
    const batchesUsed = [];
    let totalCost = 0;

    // Deduct from batches in FIFO order
    for (const batch of batches) {
        if (remainingToDeduct <= 0) break;

        const batchRemaining = parseFloat(batch.quantity_remaining);
        const deductFromBatch = Math.min(remainingToDeduct, batchRemaining);
        const newRemaining = batchRemaining - deductFromBatch;

        // Update batch quantity (trigger will auto-sync parts.stock_quantity)
        await client.query(`
      UPDATE part_batches
      SET quantity_remaining = $1
      WHERE id = $2
    `, [newRemaining, batch.id]);

        // Track batch usage
        batchesUsed.push({
            batch_id: batch.id,
            batch_number: batch.batch_number,
            quantity_used: deductFromBatch,
            buying_price: parseFloat(batch.buying_price),
            cost: deductFromBatch * parseFloat(batch.buying_price)
        });

        totalCost += deductFromBatch * parseFloat(batch.buying_price);
        remainingToDeduct -= deductFromBatch;
    }

    // Calculate weighted average cost
    const weightedAverageCost = totalCost / quantityNeeded;

    return {
        quantity_deducted: quantityNeeded,
        batches_used: batchesUsed,
        total_cost: totalCost,
        weighted_average_cost: weightedAverageCost
    };
};

/**
 * Add stock as a new batch
 * @param {Object} client - Database client
 * @param {number} partId - Part ID
 * @param {Object} batchData - Batch details
 * @returns {Object} Created batch
 * 
 * Note: parts.stock_quantity is automatically updated by database triggers
 */
const addStockBatch = async (client, partId, batchData) => {
    const {
        quantity,
        buying_price,
        supplier_name = null,
        date_of_purchase = new Date().toISOString().split('T')[0],
        payment_method = null,
        transaction_code = null,
        notes = null
    } = batchData;

    const batch_number = generateBatchNumber();

    const result = await client.query(`
    INSERT INTO part_batches (
      part_id, batch_number, quantity_received, quantity_remaining,
      buying_price, supplier_name, date_of_purchase, payment_method,
      transaction_code, notes
    )
    VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
    RETURNING *
  `, [
        partId, batch_number, quantity, quantity,
        buying_price, supplier_name, date_of_purchase, payment_method,
        transaction_code, notes
    ]);

    return result.rows[0];
};

/**
 * Get total available stock for a part across all batches
 * @param {Object} client - Database client
 * @param {number} partId - Part ID
 * @returns {number} Total available quantity
 */
const getTotalAvailableStock = async (client, partId) => {
    const result = await client.query(`
    SELECT COALESCE(SUM(quantity_remaining), 0) as total
    FROM part_batches
    WHERE part_id = $1
  `, [partId]);

    return parseFloat(result.rows[0].total);
};

/**
 * Get current inventory value for a part using FIFO
 * @param {Object} client - Database client
 * @param {number} partId - Part ID
 * @returns {Object} Inventory value details
 */
const getInventoryValue = async (client, partId) => {
    const result = await client.query(`
    SELECT 
      SUM(quantity_remaining) as total_quantity,
      SUM(quantity_remaining * buying_price) as total_value,
      CASE 
        WHEN SUM(quantity_remaining) > 0 
        THEN SUM(quantity_remaining * buying_price) / SUM(quantity_remaining)
        ELSE 0
      END as average_cost
    FROM part_batches
    WHERE part_id = $1 AND quantity_remaining > 0
  `, [partId]);

    const row = result.rows[0];
    return {
        total_quantity: parseFloat(row.total_quantity || 0),
        total_value: parseFloat(row.total_value || 0),
        average_cost: parseFloat(row.average_cost || 0)
    };
};

module.exports = {
    generateBatchNumber,
    getAvailableBatches,
    deductStockFIFO,
    addStockBatch,
    getTotalAvailableStock,
    getInventoryValue
};
