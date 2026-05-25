/**
 * Fix Stock - Set initial stock for all parts
 * This is a one-time fix for existing parts with 0 stock
 */

const db = require('../config/database');

const colors = {
    reset: '\x1b[0m',
    bright: '\x1b[1m',
    green: '\x1b[32m',
    yellow: '\x1b[33m',
    cyan: '\x1b[36m',
};

async function fixStock() {
    try {
        console.log(colors.bright + colors.cyan + '\n🔧 FIXING STOCK QUANTITIES\n' + colors.reset);

        // Get all parts with 0 stock
        const partsQuery = await db.query('SELECT id, part_name, part_code, stock_quantity FROM parts WHERE stock_quantity = 0 OR stock_quantity IS NULL');

        console.log(`Found ${partsQuery.rows.length} parts with 0 or NULL stock\n`);

        if (partsQuery.rows.length === 0) {
            console.log(colors.green + '✅ All parts already have stock!' + colors.reset);
            return;
        }

        // Set default stock of 10 for each part
        const defaultStock = 10;

        for (const part of partsQuery.rows) {
            await db.query(
                'UPDATE parts SET stock_quantity = $1, updated_at = CURRENT_TIMESTAMP WHERE id = $2',
                [defaultStock, part.id]
            );
            console.log(colors.green + `✓ ${part.part_name} (${part.part_code}): 0 → ${defaultStock}` + colors.reset);
        }

        console.log(colors.bright + colors.green + `\n✅ Updated ${partsQuery.rows.length} parts with default stock of ${defaultStock}\n` + colors.reset);

        // Show summary
        const summaryQuery = await db.query(`
      SELECT 
        COUNT(*) as total_parts,
        SUM(stock_quantity) as total_stock,
        AVG(stock_quantity) as avg_stock,
        MIN(stock_quantity) as min_stock,
        MAX(stock_quantity) as max_stock
      FROM parts
    `);

        const summary = summaryQuery.rows[0];
        console.log(colors.bright + 'Stock Summary:' + colors.reset);
        console.log(`  Total Parts: ${summary.total_parts}`);
        console.log(`  Total Stock: ${summary.total_stock}`);
        console.log(`  Average Stock: ${parseFloat(summary.avg_stock).toFixed(2)}`);
        console.log(`  Min Stock: ${summary.min_stock}`);
        console.log(`  Max Stock: ${summary.max_stock}`);

    } catch (error) {
        console.error(colors.red + '\n❌ Error fixing stock:' + colors.reset);
        console.error(error);
    } finally {
        await db.pool.end();
    }
}

fixStock();
