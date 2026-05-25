const db = require('../config/database');
const { asyncHandler } = require('../middleware/errorHandler');
const { AppError } = require('../middleware/errorHandler');
const { successResponse } = require('../utils/helpers');
const profitCalculator = require('../services/profitCalculator');

/**
 * GET /api/services
 */
const getServices = asyncHandler(async (req, res) => {
  const result = await db.query(`
    SELECT s.*,
           v.registration_number,
           v.make_model,
           COALESCE(o.name, c.name) AS owner_name
    FROM service_records s
    JOIN vehicles v ON s.vehicle_id = v.id
    LEFT JOIN organizations o ON v.organization_id = o.id
    LEFT JOIN clients c ON v.client_id = c.id
    ORDER BY s.service_date DESC;
  `);

  successResponse(res, 200, 'Services fetched successfully', result.rows);
});

/**
 * GET /api/services/:id
 */
const getService = asyncHandler(async (req, res) => {
  const { id } = req.params;

  const result = await db.query(`
    SELECT s.*,
           v.registration_number,
           v.make_model,
           COALESCE(o.name, c.name) AS owner_name
    FROM service_records s
    JOIN vehicles v ON s.vehicle_id = v.id
    LEFT JOIN organizations o ON v.organization_id = o.id
    LEFT JOIN clients c ON v.client_id = c.id
    WHERE s.id = $1;
  `, [id]);

  if (result.rows.length === 0) throw new AppError('Service record not found', 404);

  // also fetch service parts
  const partsRes = await db.query(`
    SELECT sp.*, p.part_name, p.part_code
    FROM service_parts sp
    JOIN parts p ON sp.part_id = p.id
    WHERE sp.service_id = $1;
  `, [id]);

  const service = result.rows[0];
  service.parts = partsRes.rows;

  successResponse(res, 200, 'Service fetched successfully', service);
});

/**
 * POST /api/services
 *
 * Expects:
 * {
 *   vehicle_id,
 *   description,
 *   labour_cost,
 *   parts: [{ part_id, quantity, unit_price }],
 *   status,
 *   payment_method,
 *   payment_reference,
 *   notes
 * }
 */
const createService = asyncHandler(async (req, res) => {
  const {
    vehicle_id,
    description = null,
    labour_cost = 0,
    labor_cost = 0, // Support both spellings
    other_expenses = 0,
    repairs = [], // Add repairs support
    parts = [],
    status = 'pending',
    notes = '',
    payment_method = null,
    payment_reference = null,
    service_date = null,
    kilometre_in = null,
    kilometre_out = null
  } = req.body;

  // Use labor_cost if labour_cost is not provided (support both spellings)
  const finalLabourCost = labour_cost || labor_cost;

  // validate vehicle
  const vehicleCheck = await db.query('SELECT id FROM vehicles WHERE id = $1', [vehicle_id]);
  if (vehicleCheck.rows.length === 0) throw new AppError('Vehicle not found', 404);

  // compute parts total
  const partsTotal = parts.reduce((sum, p) => {
    const qty = Number(p.quantity || 0);
    const price = Number(p.unit_price || 0);
    return sum + qty * price;
  }, 0);

  // compute repairs total
  const repairsTotal = repairs.reduce((sum, r) => {
    return sum + Number(r.repair_cost || 0);
  }, 0);

  const totalAmount = Number(finalLabourCost || 0) + partsTotal + repairsTotal + Number(other_expenses || 0);

  // transaction: insert service_records, insert service_parts, insert repairs, update stock
  const created = await db.transaction(async (client) => {
    const insertService = `
      INSERT INTO service_records (
        vehicle_id, service_date, description, mileage,
        labour_cost, parts_total, repairs_total, total_amount, other_expenses,
        status, mechanic_name, notes, payment_method, payment_reference,
        kilometre_in, kilometre_out
      ) VALUES ($1, COALESCE($2, CURRENT_DATE), $3, NULL, $4, $5, $6, $7, $8, $9, NULL, $10, $11, $12, $13, $14)
      RETURNING *;
    `;

    const svcRes = await client.query(insertService, [
      vehicle_id,
      service_date,
      description,
      finalLabourCost,
      partsTotal,
      repairsTotal,
      totalAmount,
      other_expenses,
      status,
      notes,
      payment_method,
      payment_reference,
      kilometre_in,
      kilometre_out
    ]);

    const service = svcRes.rows[0];

    // insert repairs
    if (repairs && repairs.length > 0) {
      for (const r of repairs) {
        await client.query(`
          INSERT INTO service_repairs (service_id, repair_type, repair_cost)
          VALUES ($1, $2, $3)
        `, [service.id, r.repair_type, r.repair_cost]);
      }
    }

    // insert parts and update stock
    if (parts && parts.length > 0) {
      for (const p of parts) {
        // validate part exists and get part type
        const pRes = await client.query('SELECT id, stock_quantity, part_type FROM parts WHERE id = $1 FOR UPDATE', [p.part_id]);
        if (pRes.rows.length === 0) throw new AppError(`Part with ID ${p.part_id} not found`, 404);

        const partType = pRes.rows[0].part_type || 'solid';
        const qty = Number(p.quantity);
        let actualBuyingPrice = p.buying_price || 0;

        // Check if part has batches (both solid and liquid can use batches)
        const batchCheck = await client.query(
          'SELECT COUNT(*) as count FROM part_batches WHERE part_id = $1 AND quantity_remaining > 0',
          [p.part_id]
        );
        const hasBatches = Number(batchCheck.rows[0].count) > 0;

        if (hasBatches) {
          // Use FIFO deduction for parts with batches (both solid and liquid)
          try {
            // Import deductStockFIFO inline to avoid circular dependency
            const { deductStockFIFO } = require('../utils/fifoHelpers');
            const deductionResult = await deductStockFIFO(client, p.part_id, qty);
            
            // Use weighted average cost from FIFO for accurate profit calculation
            actualBuyingPrice = deductionResult.weighted_average_cost;
            
            console.log(`✅ FIFO deduction for ${partType} part ${p.part_id}:`, {
              quantity: qty,
              batches_used: deductionResult.batches_used.length,
              cost: deductionResult.weighted_average_cost
            });
          } catch (error) {
            throw new AppError(
              `Cannot deduct ${qty} units of part ${p.part_id}. ${error.message}`,
              400
            );
          }
        } else {
          // Fallback for parts without batches (legacy solid parts only)
          const stock = Number(pRes.rows[0].stock_quantity || 0);
          
          if (partType === 'solid') {
            if (stock < qty) {
              throw new AppError(`Insufficient stock for part ID ${p.part_id}. Available: ${stock}`, 400);
            }
            // Direct deduction for legacy solid parts without batches
            await client.query(
              `UPDATE parts SET stock_quantity = stock_quantity - $1 WHERE id = $2`,
              [qty, p.part_id]
            );
          } else {
            // Liquid parts should always have batches
            throw new AppError(
              `Liquid part ${p.part_id} has no batches. Please add stock first.`,
              400
            );
          }
        }

        // Insert into service_parts with actual cost
        await client.query(`
          INSERT INTO service_parts (service_id, part_id, quantity, unit_price, buying_price, subtotal, part_type)
          VALUES ($1,$2,$3,$4,$5,$6,$7)
        `, [
          service.id,
          p.part_id,
          qty,
          p.unit_price,
          actualBuyingPrice,
          qty * p.unit_price,
          partType
        ]);
      }
    }

    return service;
  });

  successResponse(res, 201, 'Service record created successfully', created);
});

/**
 * PUT /api/services/:id
 * Update service details including parts, repairs, costs, etc.
 */
const updateService = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const {
    labour_cost,
    labor_cost,
    other_expenses,
    service_date,
    kilometre_in,
    kilometre_out,
    payment_method,
    payment_reference,
    notes,
    status,
    parts,
    repairs
  } = req.body;

  const finalLabourCost = labour_cost || labor_cost;

  await db.transaction(async (client) => {
    // Build dynamic update query for service_records
    const updateFields = [];
    const values = [];
    let paramIndex = 1;

    if (finalLabourCost !== undefined) {
      updateFields.push(`labour_cost = $${paramIndex}`);
      values.push(finalLabourCost);
      paramIndex++;
    }

    if (other_expenses !== undefined) {
      updateFields.push(`other_expenses = $${paramIndex}`);
      values.push(other_expenses);
      paramIndex++;
    }

    if (service_date !== undefined) {
      updateFields.push(`service_date = $${paramIndex}`);
      values.push(service_date);
      paramIndex++;
    }

    if (kilometre_in !== undefined) {
      updateFields.push(`kilometre_in = $${paramIndex}`);
      values.push(kilometre_in);
      paramIndex++;
    }

    if (kilometre_out !== undefined) {
      updateFields.push(`kilometre_out = $${paramIndex}`);
      values.push(kilometre_out);
      paramIndex++;
    }

    if (payment_method !== undefined) {
      updateFields.push(`payment_method = $${paramIndex}`);
      values.push(payment_method);
      paramIndex++;
    }

    if (payment_reference !== undefined) {
      updateFields.push(`payment_reference = $${paramIndex}`);
      values.push(payment_reference);
      paramIndex++;
    }

    if (notes !== undefined) {
      updateFields.push(`notes = $${paramIndex}`);
      values.push(notes);
      paramIndex++;
    }

    if (status !== undefined) {
      updateFields.push(`status = $${paramIndex}`);
      values.push(status);
      paramIndex++;
    }

    // Calculate new totals if parts or repairs provided
    let partsTotal = null;
    let repairsTotal = null;

    if (parts && Array.isArray(parts)) {
      partsTotal = parts.reduce((sum, p) => sum + (Number(p.quantity || 0) * Number(p.unit_price || 0)), 0);
      updateFields.push(`parts_total = $${paramIndex}`);
      values.push(partsTotal);
      paramIndex++;
    }

    if (repairs && Array.isArray(repairs)) {
      repairsTotal = repairs.reduce((sum, r) => sum + Number(r.repair_cost || 0), 0);
      updateFields.push(`repairs_total = $${paramIndex}`);
      values.push(repairsTotal);
      paramIndex++;
    }

    // Update total_amount if we have all components
    if (finalLabourCost !== undefined || partsTotal !== null || repairsTotal !== null || other_expenses !== undefined) {
      // Get current values if not provided
      const currentService = await client.query('SELECT labour_cost, parts_total, repairs_total, other_expenses FROM service_records WHERE id = $1', [id]);
      if (currentService.rows.length === 0) throw new AppError('Service not found', 404);

      const current = currentService.rows[0];
      const newLabour = finalLabourCost !== undefined ? finalLabourCost : current.labour_cost;
      const newParts = partsTotal !== null ? partsTotal : current.parts_total;
      const newRepairs = repairsTotal !== null ? repairsTotal : current.repairs_total;
      const newExpenses = other_expenses !== undefined ? other_expenses : current.other_expenses;

      const totalAmount = Number(newLabour || 0) + Number(newParts || 0) + Number(newRepairs || 0) + Number(newExpenses || 0);
      updateFields.push(`total_amount = $${paramIndex}`);
      values.push(totalAmount);
      paramIndex++;
    }

    // Update service_records if there are fields to update
    if (updateFields.length > 0) {
      values.push(id);
      const query = `UPDATE service_records SET ${updateFields.join(', ')} WHERE id = $${paramIndex} RETURNING *`;
      await client.query(query, values);
    }

    // Update parts if provided (delete old, insert new)
    if (parts && Array.isArray(parts)) {
      // Delete existing parts
      await client.query('DELETE FROM service_parts WHERE service_id = $1', [id]);

      // Insert new parts
      for (const p of parts) {
        if (p.part_id && p.quantity && Number(p.quantity) > 0) {
          await client.query(`
            INSERT INTO service_parts (service_id, part_id, quantity, unit_price, buying_price, subtotal, part_type)
            VALUES ($1, $2, $3, $4, $5, $6, $7)
          `, [
            id,
            p.part_id,
            Number(p.quantity),
            Number(p.unit_price),
            Number(p.buying_price || 0),
            Number(p.quantity) * Number(p.unit_price),
            p.part_type || 'solid'
          ]);
        }
      }
    }

    // Update repairs if provided (delete old, insert new)
    if (repairs && Array.isArray(repairs)) {
      // Delete existing repairs
      await client.query('DELETE FROM service_repairs WHERE service_id = $1', [id]);

      // Insert new repairs
      for (const r of repairs) {
        if (r.repair_type && r.repair_cost && Number(r.repair_cost) > 0) {
          await client.query(`
            INSERT INTO service_repairs (service_id, repair_type, repair_cost)
            VALUES ($1, $2, $3)
          `, [id, r.repair_type, Number(r.repair_cost)]);
        }
      }
    }
  });

  // Fetch updated service
  const result = await db.query('SELECT * FROM service_records WHERE id = $1', [id]);
  successResponse(res, 200, 'Service updated successfully', result.rows[0]);
});

/**
 * DELETE /api/services/:id
 */
const deleteService = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const result = await db.query(`DELETE FROM service_records WHERE id = $1 RETURNING *;`, [id]);
  if (result.rows.length === 0) throw new AppError('Service not found', 404);
  successResponse(res, 200, 'Service deleted successfully', result.rows[0]);
});

/**
 * POST /api/services/:id/parts
 * Add a single part to an existing service (admin/mechanic)
 * Expects: { part_id, quantity, unit_price }
 */
const addPartToService = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const { part_id, quantity, unit_price } = req.body;

  await db.transaction(async (client) => {
    const svcCheck = await client.query('SELECT id FROM service_records WHERE id = $1 FOR UPDATE', [id]);
    if (svcCheck.rows.length === 0) throw new AppError('Service not found', 404);

    const pRes = await client.query('SELECT id, stock_quantity, part_type FROM parts WHERE id = $1 FOR UPDATE', [part_id]);
    if (pRes.rows.length === 0) throw new AppError('Part not found', 404);

    const partType = pRes.rows[0].part_type || 'solid';
    const stock = Number(pRes.rows[0].stock_quantity || 0);

    // Only check stock for solid parts
    if (partType === 'solid' && stock < quantity) {
      throw new AppError('Insufficient stock', 400);
    }

    await client.query(`
      INSERT INTO service_parts (service_id, part_id, quantity, unit_price, subtotal)
      VALUES ($1,$2,$3,$4,$5)
    `, [id, part_id, quantity, unit_price, quantity * unit_price]);

    // Only decrement stock for solid parts
    if (partType === 'solid') {
      await client.query(`UPDATE parts SET stock_quantity = stock_quantity - $1 WHERE id = $2`, [quantity, part_id]);
    }

    // update parts_total and total_amount on service_records
    const sumParts = await client.query(`
      SELECT COALESCE(SUM(subtotal), 0) AS parts_sum
      FROM service_parts WHERE service_id = $1
    `, [id]);

    const partsTotal = Number(sumParts.rows[0].parts_sum || 0);

    await client.query(`
      UPDATE service_records
      SET parts_total = $2,
          total_amount = COALESCE(labour_cost,0) + $2
      WHERE id = $1
    `, [id, partsTotal]);
  });

  successResponse(res, 201, 'Part added to service successfully');
});

/**
 * GET /api/services/analytics/profit
 * Calculate profit for services with detailed breakdown
 * Supports dual profit calculation (accrual and cash)
 * 
 * Query Parameters:
 * - profit_type: 'accrual' | 'cash' | 'both' (default: 'both')
 * - start_date, end_date, vehicle_id, organization_id, client_id: filters
 */
const getProfitAnalytics = asyncHandler(async (req, res) => {
  const {
    start_date,
    end_date,
    vehicle_id,
    organization_id,
    client_id,
    profit_type = 'both' // Default to both
  } = req.query;

  // Validate profit_type parameter
  if (!['accrual', 'cash', 'both'].includes(profit_type)) {
    throw new AppError('Invalid profit_type. Must be accrual, cash, or both', 400);
  }

  // Build filters object
  const filters = {
    start_date,
    end_date,
    vehicle_id,
    organization_id,
    client_id
  };

  await db.transaction(async (client) => {
    let responseData = {};

    if (profit_type === 'both') {
      // Calculate both accrual and cash profit
      const dualProfit = await profitCalculator.calculateDualProfit(client, filters);
      const otherFinancials = await profitCalculator.getOtherFinancials(client, filters);

      // Add other services and expenses to both calculations
      const accrualGrossProfit = dualProfit.accrual.org_profit +
        dualProfit.accrual.walkin_profit +
        otherFinancials.other_services_profit;
      const accrualNetProfit = accrualGrossProfit - otherFinancials.total_expenses;

      const cashGrossProfit = dualProfit.cash.org_profit +
        dualProfit.cash.walkin_profit +
        otherFinancials.other_services_profit;
      const cashNetProfit = cashGrossProfit - otherFinancials.total_expenses;

      responseData = {
        accrual: {
          ...dualProfit.accrual,
          other_services_profit: otherFinancials.other_services_profit,
          gross_profit: parseFloat(accrualGrossProfit.toFixed(2)),
          total_expenses: otherFinancials.total_expenses,
          net_profit: parseFloat(accrualNetProfit.toFixed(2))
        },
        cash: {
          ...dualProfit.cash,
          other_services_profit: otherFinancials.other_services_profit,
          gross_profit: parseFloat(cashGrossProfit.toFixed(2)),
          total_expenses: otherFinancials.total_expenses,
          net_profit: parseFloat(cashNetProfit.toFixed(2))
        },
        difference: dualProfit.difference,
        // Merge services with both accrual and cash profit
        services: dualProfit.accrual.services.map((accrualService) => {
          const cashService = dualProfit.cash.services.find(cs => cs.service_id === accrualService.service_id);
          return {
            service_id: accrualService.service_id,
            service_date: accrualService.service_date,
            registration_number: accrualService.registration_number,
            make_model: accrualService.make_model,
            owner_name: accrualService.owner_name,
            owner_type: accrualService.owner_type,
            total_amount: accrualService.total_amount,
            labour_cost: accrualService.labour_cost,
            other_expenses: accrualService.other_expenses,
            payment_method: accrualService.payment_method,
            payment_reference: accrualService.payment_reference,
            payment_status: accrualService.payment_method === 'credit' &&
              (!accrualService.payment_reference || accrualService.payment_reference === '')
              ? 'credit' : 'paid',
            accrual_profit: accrualService.total_profit,
            accrual_parts_profit: accrualService.parts_profit,
            accrual_parts_cost: accrualService.parts_cost,
            cash_profit: cashService ? cashService.total_profit : 0,
            cash_parts_profit: cashService ? cashService.parts_profit : 0,
            cash_parts_cost: cashService ? cashService.parts_cost : 0,
            has_unpaid_batch_costs: cashService ? cashService.has_unpaid_batch_costs : false
          };
        })
      };

    } else if (profit_type === 'accrual') {
      // Calculate only accrual profit
      const accrual = await profitCalculator.calculateAccrualProfit(client, filters);
      const otherFinancials = await profitCalculator.getOtherFinancials(client, filters);

      const grossProfit = accrual.org_profit + accrual.walkin_profit + otherFinancials.other_services_profit;
      const netProfit = grossProfit - otherFinancials.total_expenses;

      responseData = {
        summary: {
          ...accrual,
          other_services_profit: otherFinancials.other_services_profit,
          gross_profit: parseFloat(grossProfit.toFixed(2)),
          total_expenses: otherFinancials.total_expenses,
          net_profit: parseFloat(netProfit.toFixed(2))
        },
        services: accrual.services.map(service => ({
          ...service,
          payment_status: service.payment_method === 'credit' &&
            (!service.payment_reference || service.payment_reference === '')
            ? 'credit' : 'paid',
          total_profit: service.total_profit
        }))
      };

    } else if (profit_type === 'cash') {
      // Calculate only cash profit
      const cash = await profitCalculator.calculateCashProfit(client, filters);
      const otherFinancials = await profitCalculator.getOtherFinancials(client, filters);

      const grossProfit = cash.org_profit + cash.walkin_profit + otherFinancials.other_services_profit;
      const netProfit = grossProfit - otherFinancials.total_expenses;

      responseData = {
        summary: {
          ...cash,
          other_services_profit: otherFinancials.other_services_profit,
          gross_profit: parseFloat(grossProfit.toFixed(2)),
          total_expenses: otherFinancials.total_expenses,
          net_profit: parseFloat(netProfit.toFixed(2))
        },
        services: cash.services.map(service => ({
          ...service,
          payment_status: 'paid', // All services in cash view are paid
          total_profit: service.total_profit,
          has_unpaid_batch_costs: service.has_unpaid_batch_costs
        }))
      };
    }

    successResponse(res, 200, 'Profit analytics fetched successfully', responseData);
  });
});

/**
 * GET /api/services/pending
 * Get all services pending approval (admin only)
 */
const getPendingServices = asyncHandler(async (req, res) => {
  const query = `
    SELECT 
      s.*,
      v.registration_number,
      v.make_model,
      COALESCE(o.name, c.name) AS owner_name,
      CASE WHEN v.organization_id IS NOT NULL THEN 'organization' ELSE 'client' END AS owner_type,
      u.fullname as created_by_user
    FROM service_records s
    JOIN vehicles v ON s.vehicle_id = v.id
    LEFT JOIN organizations o ON v.organization_id = o.id
    LEFT JOIN clients c ON v.client_id = c.id
    LEFT JOIN users u ON s.created_by = u.id
    WHERE s.approval_status = 'pending_approval'
    ORDER BY s.created_at DESC;
  `;

  const result = await db.query(query);

  // Get parts for each service
  for (let service of result.rows) {
    const partsQuery = `
      SELECT sp.*, p.part_name, p.part_code
      FROM service_parts sp
      JOIN parts p ON sp.part_id = p.id
      WHERE sp.service_id = $1;
    `;
    const partsResult = await db.query(partsQuery, [service.id]);
    service.parts = partsResult.rows;
  }

  successResponse(res, 200, 'Pending services fetched successfully', result.rows);
});

/**
 * POST /api/services/:id/approve
 * Approve a service (admin only)
 */
const approveService = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const { notes } = req.body;
  const userId = req.user.id;

  const query = `
    UPDATE service_records
    SET approval_status = 'approved',
        approved_by = $1,
        approved_at = CURRENT_TIMESTAMP,
        notes = COALESCE($2, notes)
    WHERE id = $3 AND approval_status = 'pending_approval'
    RETURNING *;
  `;

  const result = await db.query(query, [userId, notes, id]);

  if (result.rows.length === 0) {
    throw new AppError('Service not found or already processed', 404);
  }

  successResponse(res, 200, 'Service approved successfully', result.rows[0]);
});

/**
 * POST /api/services/:id/reject
 * Reject a service (admin only)
 */
const rejectService = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const { reason } = req.body;
  const userId = req.user.id;

  if (!reason || !reason.trim()) {
    throw new AppError('Rejection reason is required', 400);
  }

  const query = `
    UPDATE service_records
    SET approval_status = 'rejected',
        approved_by = $1,
        approved_at = CURRENT_TIMESTAMP,
        rejection_reason = $2
    WHERE id = $3 AND approval_status = 'pending_approval'
    RETURNING *;
  `;

  const result = await db.query(query, [userId, reason, id]);

  if (result.rows.length === 0) {
    throw new AppError('Service not found or already processed', 404);
  }

  successResponse(res, 200, 'Service rejected successfully', result.rows[0]);
});

module.exports = {
  getServices,
  getService,
  createService,
  updateService,
  deleteService,
  addPartToService,
  getProfitAnalytics,
  getPendingServices,
  approveService,
  rejectService
};
