/**
 * Check Stock Inventory
 * Displays current stock levels for all parts
 */

const db = require('../config/database');

const colors = {
    reset: '\x1b[0m',
    bright: '\x1b[1m',
    green: '\x1b[32m',
    yellow: '\x1b[33m',
    red: '\x1b[31m',
    cyan: '\x1b[36m',
};

async function checkStock() {
    try {
        console.log(colors.bright + colors.cyan + '\n📦 STOCK INVENTORY CHECK\n' + colors.reset);

        // Get all parts with stock info
        const query = `
      SELECT 
        id,
        part_name,
        part_code,
        part_type,
        stock_quantity,
        reorder_level,
        buying_price,
        selling_price_clients,
        selling_price_organizations,
        supplier_name,
        date_of_purchase,
        created_at,
        updated_at
      FROM parts
      ORDER BY part_name;
    `;

        const result = await db.query(query);

        if (result.rows.length === 0) {
            console.log(colors.yellow + 'No parts found in inventory.' + colors.reset);
        } else {
            console.log(colors.bright + `Total Parts: ${result.rows.length}\n` + colors.reset);

            console.log(colors.bright + 'ID'.padEnd(6) + 'Part Name'.padEnd(30) + 'Code'.padEnd(15) + 'Type'.padEnd(10) + 'Stock'.padEnd(10) + 'Reorder' + colors.reset);
            console.log('-'.repeat(85));

            result.rows.forEach(part => {
                const stock = Number(part.stock_quantity || 0);
                const reorder = Number(part.reorder_level || 0);

                // Color code based on stock level
                let stockColor = colors.green;
                if (stock === 0) {
                    stockColor = colors.red;
                } else if (stock <= reorder) {
                    stockColor = colors.yellow;
                }

                console.log(
                    part.id.toString().padEnd(6) +
                    part.part_name.padEnd(30) +
                    (part.part_code || '-').padEnd(15) +
                    (part.part_type || 'solid').padEnd(10) +
                    stockColor + stock.toString().padEnd(10) + colors.reset +
                    reorder.toString()
                );
            });

            // Summary
            console.log('\n' + colors.bright + 'Summary:' + colors.reset);
            const totalStock = result.rows.reduce((sum, p) => sum + Number(p.stock_quantity || 0), 0);
            const zeroStock = result.rows.filter(p => Number(p.stock_quantity || 0) === 0).length;
            const lowStock = result.rows.filter(p => {
                const stock = Number(p.stock_quantity || 0);
                const reorder = Number(p.reorder_level || 0);
                return stock > 0 && stock <= reorder;
            }).length;

            console.log(`  Total Stock Units: ${totalStock}`);
            console.log(`  ${colors.red}Out of Stock: ${zeroStock}${colors.reset}`);
            console.log(`  ${colors.yellow}Low Stock: ${lowStock}${colors.reset}`);
            console.log(`  ${colors.green}In Stock: ${result.rows.length - zeroStock}${colors.reset}`);

            // Show detailed info for parts with issues
            const problemParts = result.rows.filter(p => Number(p.stock_quantity || 0) === 0);
            if (problemParts.length > 0) {
                console.log('\n' + colors.red + colors.bright + '⚠️  Parts with ZERO Stock:' + colors.reset);
                problemParts.forEach(part => {
                    console.log(colors.red + `  - ${part.part_name} (${part.part_code})` + colors.reset);
                    console.log(`    Last Purchase: ${part.date_of_purchase || 'Never'}`);
                    console.log(`    Last Updated: ${part.updated_at || part.created_at}`);
                });
            }
        }

        console.log('\n' + colors.green + '✅ Stock check complete!\n' + colors.reset);

    } catch (error) {
        console.error(colors.red + '\n❌ Error checking stock:' + colors.reset);
        console.error(error);
    } finally {
        await db.pool.end();
    }
}

checkStock();
