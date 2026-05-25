require('dotenv').config();
const db = require('./config/database');

async function viewDatabaseSimple() {
    try {
        console.log('\n🗄️  DATABASE OVERVIEW\n');

        // Get all tables with row counts
        const tablesResult = await db.query(`
      SELECT 
        schemaname,
        tablename,
        (SELECT COUNT(*) FROM information_schema.columns WHERE table_name = tablename) as column_count
      FROM pg_tables 
      WHERE schemaname = 'public'
      ORDER BY tablename
    `);

        console.log('📊 TABLES:\n');

        for (const table of tablesResult.rows) {
            const countResult = await db.query(`SELECT COUNT(*) FROM ${table.tablename}`);
            const rowCount = parseInt(countResult.rows[0].count);

            console.log(`\n📋 ${table.tablename.toUpperCase()}`);
            console.log(`   Columns: ${table.column_count}`);
            console.log(`   Rows: ${rowCount}`);

            // Show first 3 rows if data exists
            if (rowCount > 0) {
                const sampleData = await db.query(`SELECT * FROM ${table.tablename} LIMIT 3`);
                console.log('   Sample data:');
                console.table(sampleData.rows);
            }
        }

        console.log('\n✅ Done!\n');
        process.exit(0);
    } catch (error) {
        console.error('❌ Error:', error.message);
        process.exit(1);
    }
}

viewDatabaseSimple();
