const fs = require('fs');
const path = require('path');
const db = require('./config/database');

async function runMigration() {
    try {
        console.log('🔄 Running payment fields migration...');

        const migrationPath = path.join(__dirname, 'database', 'migrations', 'add_payment_fields_to_service_records.sql');
        const migrationSQL = fs.readFileSync(migrationPath, 'utf8');

        await db.query(migrationSQL);

        console.log('✅ Migration completed successfully!');
        console.log('   - Added payment_method column to service_records table');
        console.log('   - Added payment_reference column to service_records table');

        process.exit(0);
    } catch (error) {
        console.error('❌ Migration failed:', error.message);
        process.exit(1);
    }
}

runMigration();
