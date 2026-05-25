const { Pool } = require('pg');
const fs = require('fs');
const path = require('path');
require('dotenv').config();

const pool = new Pool({
    host: process.env.DB_HOST || 'localhost',
    port: process.env.DB_PORT || 5432,
    database: process.env.DB_NAME || 'muhoya_garage',
    user: process.env.DB_USER || 'postgres',
    password: process.env.DB_PASSWORD || 'your_password',
});

async function runMigration() {
    const client = await pool.connect();

    try {
        console.log('🔄 Running migration: Add payment fields to service_records...');

        const migrationPath = path.join(__dirname, 'database', 'migrations', 'add_payment_fields_to_service_records.sql');
        const migrationSQL = fs.readFileSync(migrationPath, 'utf8');

        await client.query(migrationSQL);

        console.log('✅ Migration completed successfully!');
        console.log('   - Added payment_method column');
        console.log('   - Added payment_reference column');

    } catch (error) {
        console.error('❌ Migration failed:', error.message);
        throw error;
    } finally {
        client.release();
        await pool.end();
    }
}

runMigration()
    .then(() => {
        console.log('\n✨ All migrations completed!');
        process.exit(0);
    })
    .catch((error) => {
        console.error('\n💥 Migration error:', error);
        process.exit(1);
    });
