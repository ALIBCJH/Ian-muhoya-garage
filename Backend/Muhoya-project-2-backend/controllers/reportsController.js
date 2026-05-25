const db = require('../config/database');
const { asyncHandler } = require('../middleware/errorHandler');
const { successResponse } = require('../utils/helpers');

/**
 * @desc    Get weekly garage report (last 7 days)
 * @route   GET /api/reports/weekly
 * @access  Private
 */
const getWeeklyReport = asyncHandler(async (req, res) => {
  const weekAgo = new Date();
  weekAgo.setDate(weekAgo.getDate() - 7);

  const report = await generateReport(weekAgo, new Date());

  successResponse(res, 200, 'Weekly report generated successfully', {
    period: 'weekly',
    start_date: weekAgo.toISOString(),
    end_date: new Date().toISOString(),
    ...report
  });
});

/**
 * @desc    Get monthly garage report (current calendar month)
 * @route   GET /api/reports/monthly
 * @access  Private
 */
const getMonthlyReport = asyncHandler(async (req, res) => {
  const now = new Date();
  const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
  const monthEnd = new Date(now.getFullYear(), now.getMonth() + 1, 0, 23, 59, 59);

  const report = await generateReport(monthStart, monthEnd);

  successResponse(res, 200, 'Monthly report generated successfully', {
    period: 'monthly',
    start_date: monthStart.toISOString(),
    end_date: monthEnd.toISOString(),
    ...report
  });
});

/**
 * @desc    Get custom date range report
 * @route   GET /api/reports/custom
 * @access  Private
 */
const getCustomReport = asyncHandler(async (req, res) => {
  const { start_date, end_date } = req.query;

  if (!start_date || !end_date) {
    return res.status(400).json({
      success: false,
      message: 'start_date and end_date are required'
    });
  }

  const startDate = new Date(start_date);
  const endDate = new Date(end_date);

  if (isNaN(startDate.getTime()) || isNaN(endDate.getTime())) {
    return res.status(400).json({
      success: false,
      message: 'Invalid date format'
    });
  }

  const report = await generateReport(startDate, endDate);

  successResponse(res, 200, 'Custom report generated successfully', {
    period: 'custom',
    start_date: startDate.toISOString(),
    end_date: endDate.toISOString(),
    ...report
  });
});

/**
 * Helper function to generate report for a given date range
 */
async function generateReport(startDate, endDate) {
  // 1. Services Summary
  const servicesQuery = await db.query(`
    SELECT 
      COUNT(*) as total_services,
      COUNT(CASE WHEN v.organization_id IS NOT NULL THEN 1 END) as org_services,
      COUNT(CASE WHEN v.client_id IS NOT NULL THEN 1 END) as walkin_services,
      COUNT(CASE WHEN s.status = 'completed' THEN 1 END) as completed_services,
      COUNT(CASE WHEN s.status = 'pending' THEN 1 END) as pending_services,
      COUNT(CASE WHEN s.status = 'in_progress' THEN 1 END) as in_progress_services
    FROM service_records s
    LEFT JOIN vehicles v ON s.vehicle_id = v.id
    WHERE s.service_date >= $1 AND s.service_date <= $2
  `, [startDate, endDate]);

  const servicesData = servicesQuery.rows[0];

  // 2. Profit Calculation - Organization
  // Profit = (Selling Price Organizations - Buying Price) + Labour - Other Expenses
  // EXCLUDE services paid on credit (payment_method = 'credit' AND payment_reference IS NULL/empty)
  const orgProfitQuery = await db.query(`
    SELECT 
      COALESCE(SUM((sp.quantity * p.selling_price_max) - (sp.quantity * p.buying_price)), 0) as parts_profit,
      COALESCE(SUM(s.labour_cost), 0) as labor_profit,
      COALESCE(SUM(s.other_expenses), 0) as other_expenses
    FROM service_records s
    INNER JOIN vehicles v ON s.vehicle_id = v.id AND v.organization_id IS NOT NULL
    LEFT JOIN service_parts sp ON s.id = sp.service_id
    LEFT JOIN parts p ON sp.part_id = p.id
    WHERE s.service_date >= $1 AND s.service_date <= $2
      AND NOT (s.payment_method = 'credit' AND (s.payment_reference IS NULL OR s.payment_reference = ''))
  `, [startDate, endDate]);

  const orgProfitData = orgProfitQuery.rows[0];
  const orgProfit = parseFloat(orgProfitData.parts_profit || 0) + parseFloat(orgProfitData.labor_profit || 0) - parseFloat(orgProfitData.other_expenses || 0);

  // 3. Profit Calculation - Walk-in
  // Profit = (Selling Price Clients - Buying Price) + Labour - Other Expenses
  // EXCLUDE services paid on credit (payment_method = 'credit' AND payment_reference IS NULL/empty)
  const walkinProfitQuery = await db.query(`
    SELECT 
      COALESCE(SUM((sp.quantity * p.selling_price_min) - (sp.quantity * p.buying_price)), 0) as parts_profit,
      COALESCE(SUM(s.labour_cost), 0) as labor_profit,
      COALESCE(SUM(s.other_expenses), 0) as other_expenses
    FROM service_records s
    INNER JOIN vehicles v ON s.vehicle_id = v.id AND v.client_id IS NOT NULL
    LEFT JOIN service_parts sp ON s.id = sp.service_id
    LEFT JOIN parts p ON sp.part_id = p.id
    WHERE s.service_date >= $1 AND s.service_date <= $2
      AND NOT (s.payment_method = 'credit' AND (s.payment_reference IS NULL OR s.payment_reference = ''))
  `, [startDate, endDate]);

  const walkinProfitData = walkinProfitQuery.rows[0];
  const walkinProfit = parseFloat(walkinProfitData.parts_profit || 0) + parseFloat(walkinProfitData.labor_profit || 0) - parseFloat(walkinProfitData.other_expenses || 0);

  // 4. Profit Calculation - Other Services
  // Other Services profit = payment_amount (no parts cost)
  const otherServicesProfitQuery = await db.query(`
    SELECT 
      COALESCE(SUM(payment_amount), 0) as other_services_profit,
      COUNT(*) as other_services_count
    FROM other_services
    WHERE service_date >= $1 AND service_date <= $2
  `, [startDate, endDate]);

  const otherServicesProfitData = otherServicesProfitQuery.rows[0];
  const otherServicesProfit = parseFloat(otherServicesProfitData.other_services_profit || 0);
  const otherServicesCount = parseInt(otherServicesProfitData.other_services_count || 0);

  // 5. Get paid expenses within the report date range
  const paidExpensesQuery = await db.query(`
    SELECT
      COALESCE(SUM(amount), 0) as total_paid_expenses,
      COUNT(*) as paid_expenses_count
    FROM expenses
    WHERE status = 'paid'
      AND payment_date >= $1 AND payment_date <= $2
  `, [startDate, endDate]);

  const paidExpensesData = paidExpensesQuery.rows[0];
  const totalPaidExpenses = parseFloat(paidExpensesData.total_paid_expenses || 0);
  const paidExpensesCount = parseInt(paidExpensesData.paid_expenses_count || 0);

  // Total Profit = (Organization + Walk-in + Other Services) - ALL Paid Expenses
  const grossProfit = orgProfit + walkinProfit + otherServicesProfit;
  const totalProfit = grossProfit - totalPaidExpenses;

  // 5. Parts & Stock Movement
  const partsUsedQuery = await db.query(`
    SELECT 
      COUNT(DISTINCT sp.part_id) as unique_parts_used,
      COALESCE(SUM(sp.quantity), 0) as total_parts_quantity
    FROM service_parts sp
    INNER JOIN service_records s ON sp.service_id = s.id
    WHERE s.service_date >= $1 AND s.service_date <= $2
  `, [startDate, endDate]);

  const partsUsedData = partsUsedQuery.rows[0];

  // Stock added from purchases
  const stockAddedQuery = await db.query(`
    SELECT 
      COUNT(*) as purchase_count,
      COALESCE(SUM(stock_quantity), 0) as total_stock_added
    FROM parts
    WHERE date_of_purchase >= $1 AND date_of_purchase <= $2
  `, [startDate, endDate]);

  const stockAddedData = stockAddedQuery.rows[0];

  // Parts running low
  const lowStockQuery = await db.query(`
    SELECT 
      id,
      part_name,
      stock_quantity,
      reorder_level
    FROM parts
    WHERE stock_quantity <= reorder_level
    ORDER BY stock_quantity ASC
    LIMIT 10
  `);

  return {
    services_summary: {
      total_services: parseInt(servicesData.total_services || 0),
      completed_services: parseInt(servicesData.completed_services || 0),
      pending_services: parseInt(servicesData.pending_services || 0),
      in_progress_services: parseInt(servicesData.in_progress_services || 0),
      org_services: parseInt(servicesData.org_services || 0),
      walkin_services: parseInt(servicesData.walkin_services || 0),
      other_services: otherServicesCount
    },
    profit: {
      total_profit: parseFloat(totalProfit.toFixed(2)),
      gross_profit: parseFloat(grossProfit.toFixed(2)),
      org_profit: parseFloat(orgProfit.toFixed(2)),
      walkin_profit: parseFloat(walkinProfit.toFixed(2)),
      other_services_profit: parseFloat(otherServicesProfit.toFixed(2)),
      paid_expenses: parseFloat(totalPaidExpenses.toFixed(2)),
      paid_expenses_count: paidExpensesCount
    },
    parts_and_stock: {
      unique_parts_used: parseInt(partsUsedData.unique_parts_used || 0),
      total_parts_quantity: parseInt(partsUsedData.total_parts_quantity || 0),
      stock_added_count: parseInt(stockAddedData.purchase_count || 0),
      total_stock_added: parseInt(stockAddedData.total_stock_added || 0),
      low_stock_parts: lowStockQuery.rows
    }
  };
}

module.exports = {
  getWeeklyReport,
  getMonthlyReport,
  getCustomReport
};
