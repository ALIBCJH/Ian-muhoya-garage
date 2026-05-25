const { Pool } = require('pg');
require('dotenv').config();

const pool = new Pool({
    host: process.env.DB_HOST,
    port: process.env.DB_PORT,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME,
});

async function addProfitCalculationIndexes() {
    const client = await pool.connect();

    try {
        console.log('🚀 Starting migration: Add profit calculation indexes...\n');

        await client.query('BEGIN');

        // Index 1: service_records payment status
        console.log('📝 Creating index: idx_service_records_payment_status...');
        await client.query(`
            CREATE INDEX IF NOT EXISTS idx_service_records_payment_status 
            ON service_records(payment_method, payment_reference);
        `);

        // Index 2: part_batches payment status
        console.log('📝 Creating index: idx_part_batches_payment_status...');
        await client.query(`
            CREATE INDEX IF NOT EXISTS idx_part_batches_payment_status 
            ON part_batches(payment_method, transaction_code);
        `);

        // Index 3: service_records service_date
        console.log('📝 Creating index: idx_service_records_service_date...');
        await client.query(`
            CREATE INDEX IF NOT EXISTS idx_service_records_service_date 
            ON service_records(service_date);
        `);

        // Index 4: service_parts service_id
        console.log('📝 Creating index: idx_service_parts_service_id...');
        await client.query(`
            CREATE INDEX IF NOT EXISTS idx_service_parts_service_id 
            ON service_parts(service_id);
        `);

        // Index 5: service_parts part_id
        console.log('📝 Creating index: idx_service_parts_part_id...');
        await client.query(`
            CREATE INDEX IF NOT EXISTS idx_service_parts_part_id 
            ON service_parts(part_id);
        `);

        // Index 6: vehicles organization_id
        console.log('📝 Creating index: idx_vehicles_organization_id...');
        await client.query(`
            CREATE INDEX IF NOT EXISTS idx_vehicles_organization_id 
            ON vehicles(organization_id);
        `);

        // Index 7: vehicles client_id
        console.log('📝 Creating index: idx_vehicles_client_id...');
        await client.query(`
            CREATE INDEX IF NOT EXISTS idx_vehicles_client_id 
            ON vehicles(client_id);
        `);

        // Index 8: Composite index for service_records
        console.log('📝 Creating index: idx_service_records_vehicle_date...');
        await client.query(`
            CREATE INDEX IF NOT EXISTS idx_service_records_vehicle_date 
            ON service_records(vehicle_id, service_date);
        `);

        await client.query('COMMIT');

        console.log('\n✅ Migration completed successfully!');
        console.log('\n📊 Verifying indexes...');

        // Verify indexes
        const verify = await client.query(`
            SELECT 
                schemaname,
                tablename,
                indexname,
                indexdef
            FROM pg_indexes
            WHERE tablename IN ('service_records', 'part_batches', 'service_parts', 'vehicles')
            AND indexname LIKE 'idx_%'
            ORDER BY tablename, indexname;
        `);

        console.log(`\n✓ Created ${verify.rows.length} indexes:\n`);
        verify.rows.forEach(row => {
            console.log(`  • ${row.tablename}.${row.indexname}`);
        });

        // Analyze tables for query planner
        console.log('\n📈 Analyzing tables for query optimization...');
        await client.query('ANALYZE service_records');
        await client.query('ANALYZE part_batches');
        await client.query('ANALYZE service_parts');
        await client.query('ANALYZE vehicles');
        console.log('✓ Analysis complete');

    } catch (error) {
        await client.query('ROLLBACK');
        console.error('❌ Migration failed:', error.message);
        throw error;
    } finally {
        client.release();
        await pool.end();
    }
}

addProfitCalculationIndexes()
    .then(() => {
        console.log('\n🎉 All done!');
        process.exit(0);
    })
    .catch((error) => {
        console.error('\n💥 Error:', error);
        process.exit(1);
    });
