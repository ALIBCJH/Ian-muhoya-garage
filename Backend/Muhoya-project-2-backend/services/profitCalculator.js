const db = require('../config/database');

/**
 * Profit Calculator Service
 * Handles both accrual and cash profit calculations
 */
class ProfitCalculator {
    /**
     * Build WHERE clause from filters
     * @param {Object} filters - Query filters (start_date, end_date, vehicle_id, etc.)
     * @returns {Object} { whereClause, params, paramIndex }
     */
    buildWhereClause(filters) {
        const whereConditions = [];
        const params = [];
        let paramIndex = 1;

        if (filters.start_date) {
            whereConditions.push(`s.service_date >= $${paramIndex}`);
            params.push(filters.start_date);
            paramIndex++;
        }

        if (filters.end_date) {
            whereConditions.push(`s.service_date <= $${paramIndex}`);
            params.push(filters.end_date);
            paramIndex++;
        }

        if (filters.vehicle_id) {
            whereConditions.push(`s.vehicle_id = $${paramIndex}`);
            params.push(filters.vehicle_id);
            paramIndex++;
        }

        if (filters.organization_id) {
            whereConditions.push(`v.organization_id = $${paramIndex}`);
            params.push(filters.organization_id);
            paramIndex++;
        }

        if (filters.client_id) {
            whereConditions.push(`v.client_id = $${paramIndex}`);
            params.push(filters.client_id);
            paramIndex++;
        }

        const whereClause = whereConditions.length > 0
            ? `WHERE ${whereConditions.join(' AND ')}`
            : '';

        return { whereClause, params, paramIndex };
    }

    /**
     * Calculate accrual profit (includes all transactions regardless of payment status)
     * @param {Object} client - Database client
     * @param {Object} filters - Query filters
     * @returns {Promise<Object>} Accrual profit data
     */
    async calculateAccrualProfit(client, filters = {}) {
        const { whereClause, params } = this.buildWhereClause(filters);

        // Get detailed service-level profit (accrual basis)
        const servicesQuery = `
            SELECT 
                s.id AS service_id,
                s.service_date,
                s.labour_cost,
                COALESCE(s.repairs_total, 0) AS repairs_total,
                s.total_amount,
                s.other_expenses,
                s.payment_method,
                s.payment_reference,
                v.registration_number,
                v.make_model,
                COALESCE(o.name, c.name) AS owner_name,
                CASE WHEN v.organization_id IS NOT NULL THEN 'organization' ELSE 'client' END AS owner_type,
                -- Parts profit calculation (accrual - all costs included)
                COALESCE(
                    SUM(sp.quantity * (sp.unit_price - COALESCE(sp.buying_price, 0))), 0
                ) AS parts_profit,
                COALESCE(SUM(sp.quantity * sp.unit_price), 0) AS parts_revenue,
                COALESCE(SUM(sp.quantity * COALESCE(sp.buying_price, 0)), 0) AS parts_cost,
                -- Total profit = parts profit + labour cost + repairs (100% profit) - other expenses
                COALESCE(
                    SUM(sp.quantity * (sp.unit_price - COALESCE(sp.buying_price, 0))), 0
                ) + COALESCE(s.labour_cost, 0) + COALESCE(s.repairs_total, 0) - COALESCE(s.other_expenses, 0) AS total_profit
            FROM service_records s
            JOIN vehicles v ON s.vehicle_id = v.id
            LEFT JOIN organizations o ON v.organization_id = o.id
            LEFT JOIN clients c ON v.client_id = c.id
            LEFT JOIN service_parts sp ON s.id = sp.service_id
            ${whereClause}
            GROUP BY s.id, s.service_date, s.labour_cost, s.repairs_total, s.total_amount, s.other_expenses, 
                     s.payment_method, s.payment_reference, v.registration_number, v.make_model, 
                     o.name, c.name, v.organization_id
            ORDER BY s.service_date DESC;
        `;

        const servicesResult = await client.query(servicesQuery, params);

        // Get organization profit (accrual)
        const orgProfitQuery = `
            SELECT 
                COALESCE(SUM(sp.quantity * (sp.unit_price - COALESCE(sp.buying_price, 0))), 0) as parts_profit,
                COALESCE(SUM(s.labour_cost), 0) as labor_profit,
                COALESCE(SUM(s.repairs_total), 0) as repairs_profit,
                COALESCE(SUM(s.other_expenses), 0) as other_expenses
            FROM service_records s
            INNER JOIN vehicles v ON s.vehicle_id = v.id AND v.organization_id IS NOT NULL
            LEFT JOIN service_parts sp ON s.id = sp.service_id
            ${whereClause}
        `;

        const orgProfitResult = await client.query(orgProfitQuery, params);
        const orgProfitData = orgProfitResult.rows[0];
        const orgProfit = parseFloat(orgProfitData.parts_profit || 0) +
            parseFloat(orgProfitData.labor_profit || 0) +
            parseFloat(orgProfitData.repairs_profit || 0) -
            parseFloat(orgProfitData.other_expenses || 0);

        // Get walk-in profit (accrual)
        const walkinProfitQuery = `
            SELECT 
                COALESCE(SUM(sp.quantity * (sp.unit_price - COALESCE(sp.buying_price, 0))), 0) as parts_profit,
                COALESCE(SUM(s.labour_cost), 0) as labor_profit,
                COALESCE(SUM(s.repairs_total), 0) as repairs_profit,
                COALESCE(SUM(s.other_expenses), 0) as other_expenses
            FROM service_records s
            INNER JOIN vehicles v ON s.vehicle_id = v.id AND v.client_id IS NOT NULL
            LEFT JOIN service_parts sp ON s.id = sp.service_id
            ${whereClause}
        `;

        const walkinProfitResult = await client.query(walkinProfitQuery, params);
        const walkinProfitData = walkinProfitResult.rows[0];
        const walkinProfit = parseFloat(walkinProfitData.parts_profit || 0) +
            parseFloat(walkinProfitData.labor_profit || 0) +
            parseFloat(walkinProfitData.repairs_profit || 0) -
            parseFloat(walkinProfitData.other_expenses || 0);

        // Calculate summary
        const services = servicesResult.rows;
        const totalRevenue = services.reduce((sum, row) => sum + parseFloat(row.total_amount || 0), 0);
        const totalPartsCost = services.reduce((sum, row) => sum + parseFloat(row.parts_cost || 0), 0);
        const totalLabourRevenue = services.reduce((sum, row) => sum + parseFloat(row.labour_cost || 0), 0);
        const totalOtherExpenses = services.reduce((sum, row) => sum + parseFloat(row.other_expenses || 0), 0);
        const totalProfit = services.reduce((sum, row) => sum + parseFloat(row.total_profit || 0), 0);

        return {
            total_services: services.length,
            total_revenue: parseFloat(totalRevenue.toFixed(2)),
            total_parts_cost: parseFloat(totalPartsCost.toFixed(2)),
            total_labour_revenue: parseFloat(totalLabourRevenue.toFixed(2)),
            total_other_expenses: parseFloat(totalOtherExpenses.toFixed(2)),
            total_profit: parseFloat(totalProfit.toFixed(2)),
            org_profit: parseFloat(orgProfit.toFixed(2)),
            walkin_profit: parseFloat(walkinProfit.toFixed(2)),
            average_profit_per_service: services.length > 0
                ? parseFloat((totalProfit / services.length).toFixed(2))
                : 0,
            services
        };
    }

    /**
     * Calculate cash profit (only paid transactions)
     * Excludes:
     * - Services where payment_reference IS NULL (unpaid services)
     * - Batch costs where transaction_code IS NULL (unpaid supplier invoices)
     * @param {Object} client - Database client
     * @param {Object} filters - Query filters
     * @returns {Promise<Object>} Cash profit data
     */
    async calculateCashProfit(client, filters = {}) {
        const { whereClause, params } = this.buildWhereClause(filters);

        // Add credit exclusion and approval filter for services
        const creditExclusionClause = `NOT (s.payment_method = 'credit' AND (s.payment_reference IS NULL OR s.payment_reference = ''))`;
        const approvalClause = `s.approval_status = 'approved'`;
        const finalWhereClause = whereClause
            ? `${whereClause} AND ${creditExclusionClause} AND ${approvalClause}`
            : `WHERE ${creditExclusionClause} AND ${approvalClause}`;

        // Get detailed service-level profit (cash basis)
        // Only include costs from paid batches
        const servicesQuery = `
            SELECT 
                s.id AS service_id,
                s.service_date,
                s.labour_cost,
                COALESCE(s.repairs_total, 0) AS repairs_total,
                s.total_amount,
                s.other_expenses,
                s.payment_method,
                s.payment_reference,
                v.registration_number,
                v.make_model,
                COALESCE(o.name, c.name) AS owner_name,
                CASE WHEN v.organization_id IS NOT NULL THEN 'organization' ELSE 'client' END AS owner_type,
                -- Parts revenue (cash - only from paid services)
                COALESCE(SUM(sp.quantity * sp.unit_price), 0) AS parts_revenue,
                -- Parts cost (always count full cost regardless of supplier payment status)
                COALESCE(SUM(sp.quantity * COALESCE(sp.buying_price, 0)), 0) AS parts_cost,
                -- Parts profit
                COALESCE(SUM(sp.quantity * (sp.unit_price - COALESCE(sp.buying_price, 0))), 0) AS parts_profit,
                -- Total profit = parts profit + labour + repairs - other expenses
                COALESCE(SUM(sp.quantity * (sp.unit_price - COALESCE(sp.buying_price, 0))), 0)
                    + COALESCE(s.labour_cost, 0) + COALESCE(s.repairs_total, 0) - COALESCE(s.other_expenses, 0) AS total_profit
            FROM service_records s
            JOIN vehicles v ON s.vehicle_id = v.id
            LEFT JOIN organizations o ON v.organization_id = o.id
            LEFT JOIN clients c ON v.client_id = c.id
            LEFT JOIN service_parts sp ON s.id = sp.service_id
            ${finalWhereClause}
            GROUP BY s.id, s.service_date, s.labour_cost, s.repairs_total, s.total_amount, s.other_expenses,
                     s.payment_method, s.payment_reference, v.registration_number, v.make_model,
                     o.name, c.name, v.organization_id
            ORDER BY s.service_date DESC;
        `;

        const servicesResult = await client.query(servicesQuery, params);

        // Get organization profit (cash)
        const orgProfitQuery = `
            SELECT
                COALESCE(SUM(sp.quantity * (sp.unit_price - COALESCE(sp.buying_price, 0))), 0) as parts_profit,
                COALESCE(SUM(s.labour_cost), 0) as labor_profit,
                COALESCE(SUM(s.repairs_total), 0) as repairs_profit,
                COALESCE(SUM(s.other_expenses), 0) as other_expenses
            FROM service_records s
            INNER JOIN vehicles v ON s.vehicle_id = v.id AND v.organization_id IS NOT NULL
            LEFT JOIN service_parts sp ON s.id = sp.service_id
            ${finalWhereClause.replace('WHERE', 'WHERE v.organization_id IS NOT NULL AND')}
        `;

        const orgProfitResult = await client.query(orgProfitQuery, params);
        const orgProfitData = orgProfitResult.rows[0];
        const orgProfit = parseFloat(orgProfitData.parts_profit || 0) +
            parseFloat(orgProfitData.labor_profit || 0) +
            parseFloat(orgProfitData.repairs_profit || 0) -
            parseFloat(orgProfitData.other_expenses || 0);

        // Get walk-in profit (cash)
        const walkinProfitQuery = `
            SELECT
                COALESCE(SUM(sp.quantity * (sp.unit_price - COALESCE(sp.buying_price, 0))), 0) as parts_profit,
                COALESCE(SUM(s.labour_cost), 0) as labor_profit,
                COALESCE(SUM(s.repairs_total), 0) as repairs_profit,
                COALESCE(SUM(s.other_expenses), 0) as other_expenses
            FROM service_records s
            INNER JOIN vehicles v ON s.vehicle_id = v.id AND v.client_id IS NOT NULL
            LEFT JOIN service_parts sp ON s.id = sp.service_id
            ${finalWhereClause.replace('WHERE', 'WHERE v.client_id IS NOT NULL AND')}
        `;

        const walkinProfitResult = await client.query(walkinProfitQuery, params);
        const walkinProfitData = walkinProfitResult.rows[0];
        const walkinProfit = parseFloat(walkinProfitData.parts_profit || 0) +
            parseFloat(walkinProfitData.labor_profit || 0) +
            parseFloat(walkinProfitData.repairs_profit || 0) -
            parseFloat(walkinProfitData.other_expenses || 0);

        // Calculate summary
        const services = servicesResult.rows;
        const totalRevenue = services.reduce((sum, row) => sum + parseFloat(row.total_amount || 0), 0);
        const totalPartsCost = services.reduce((sum, row) => sum + parseFloat(row.parts_cost || 0), 0);
        const totalLabourRevenue = services.reduce((sum, row) => sum + parseFloat(row.labour_cost || 0), 0);
        const totalOtherExpenses = services.reduce((sum, row) => sum + parseFloat(row.other_expenses || 0), 0);
        const totalProfit = services.reduce((sum, row) => sum + parseFloat(row.total_profit || 0), 0);

        return {
            total_services: services.length,
            total_revenue: parseFloat(totalRevenue.toFixed(2)),
            total_parts_cost: parseFloat(totalPartsCost.toFixed(2)),
            total_labour_revenue: parseFloat(totalLabourRevenue.toFixed(2)),
            total_other_expenses: parseFloat(totalOtherExpenses.toFixed(2)),
            total_profit: parseFloat(totalProfit.toFixed(2)),
            org_profit: parseFloat(orgProfit.toFixed(2)),
            walkin_profit: parseFloat(walkinProfit.toFixed(2)),
            average_profit_per_service: services.length > 0
                ? parseFloat((totalProfit / services.length).toFixed(2))
                : 0,
            services
        };
    }

    /**
     * Calculate both accrual and cash profit
     * @param {Object} client - Database client
     * @param {Object} filters - Query filters
     * @returns {Promise<Object>} Combined profit data
     */
    async calculateDualProfit(client, filters = {}) {
        // Calculate both profit types
        const accrual = await this.calculateAccrualProfit(client, filters);
        const cash = await this.calculateCashProfit(client, filters);

        // Calculate differences (outstanding credits)
        const difference = {
            revenue: parseFloat((accrual.total_revenue - cash.total_revenue).toFixed(2)),
            cost: parseFloat((accrual.total_parts_cost - cash.total_parts_cost).toFixed(2)),
            profit: parseFloat((accrual.total_profit - cash.total_profit).toFixed(2)),
            unpaid_services: accrual.total_services - cash.total_services,
            unpaid_service_amount: parseFloat((accrual.total_revenue - cash.total_revenue).toFixed(2)),
            unpaid_batch_costs: parseFloat((accrual.total_parts_cost - cash.total_parts_cost).toFixed(2)),
            net_outstanding: parseFloat(
                ((accrual.total_revenue - cash.total_revenue) - (accrual.total_parts_cost - cash.total_parts_cost)).toFixed(2)
            )
        };

        return {
            accrual,
            cash,
            difference
        };
    }

    /**
     * Get other services profit and expenses, filtered by date range
     * @param {Object} client - Database client
     * @param {Object} filters - Query filters (start_date, end_date)
     * @returns {Promise<Object>} Other financial data
     */
    async getOtherFinancials(client, filters = {}) {
        const { start_date, end_date } = filters;

        // other_services uses service_date
        const svcConditions = [];
        const svcParams = [];
        if (start_date) { svcConditions.push(`service_date >= $${svcParams.length + 1}`); svcParams.push(start_date); }
        if (end_date)   { svcConditions.push(`service_date <= $${svcParams.length + 1}`); svcParams.push(end_date); }
        const svcWhere = svcConditions.length ? `WHERE ${svcConditions.join(' AND ')}` : '';

        const otherServicesQuery = await client.query(
            `SELECT COALESCE(SUM(payment_amount), 0) as other_services_profit FROM other_services ${svcWhere}`,
            svcParams
        );
        const otherServicesProfit = parseFloat(otherServicesQuery.rows[0].other_services_profit || 0);

        // expenses uses payment_date
        const expConditions = [`status = 'paid'`];
        const expParams = [];
        if (start_date) { expConditions.push(`payment_date >= $${expParams.length + 1}`); expParams.push(start_date); }
        if (end_date)   { expConditions.push(`payment_date <= $${expParams.length + 1}`); expParams.push(end_date); }

        const expensesQuery = await client.query(
            `SELECT COALESCE(SUM(amount), 0) as total_expenses FROM expenses WHERE ${expConditions.join(' AND ')}`,
            expParams
        );
        const totalExpenses = parseFloat(expensesQuery.rows[0].total_expenses || 0);

        return {
            other_services_profit: parseFloat(otherServicesProfit.toFixed(2)),
            total_expenses: parseFloat(totalExpenses.toFixed(2))
        };
    }
}

module.exports = new ProfitCalculator();
