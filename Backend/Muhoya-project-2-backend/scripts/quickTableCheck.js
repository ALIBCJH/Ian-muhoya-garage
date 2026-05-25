const { pool } = require('../config/database');

/**
 * Quick script to check all tables and their row counts
 */

async function quickTableCheck() {
    console.log('\n========================================');
    console.log('QUICK DATABASE TABLE CHECK');
    console.log('========================================\n');

    const client = await pool.connect();

    try {
        // Get all tables with row counts
        const query = `
      SELECT 
        schemaname,
        tablename,
        n_live_tup as row_count
      FROM pg_stat_user_tables
      ORDER BY tablename;
    `;

        const result = await client.query(query);
        const tables = result.rows;

        console.log('Table Name                    | Rows');
        console.log('-'.repeat(50));

        let totalRows = 0;
        for (const table of tables) {
            const paddedName = table.tablename.padEnd(30);
            const rowCount = parseInt(table.row_count) || 0;
            totalRows += rowCount;

            // Color code based on row count
            const icon = rowCount === 0 ? '⚪' : rowCount < 10 ? '🟡' : '🟢';
            console.log(`${icon} ${paddedName}| ${rowCount}`);
        }

        console.log('-'.repeat(50));
        console.log(`Total Tables: ${tables.length}`.padEnd(30) + `| Total Rows: ${totalRows}`);

        // Check for empty tables
        const emptyTables = tables.filter(t => parseInt(t.row_count) === 0);
        if (emptyTables.length > 0) {
            console.log(`\n⚠️  Empty Tables (${emptyTables.length}):`);
            emptyTables.forEach(t => console.log(`   - ${t.tablename}`));
        }

        console.log('\n========================================');
        console.log('✅ CHECK COMPLETE');
        console.log('========================================\n');

    } catch (error) {
        console.error('\n❌ Error:', error.message);
        throw error;
    } finally {
        client.release();
        await pool.end();
    }
}

// Run the script
quickTableCheck()
    .then(() => process.exit(0))
    .catch((error) => {
        console.error('Script failed:', error);
        process.exit(1);
    });
