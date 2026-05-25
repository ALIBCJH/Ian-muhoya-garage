const fs = require('fs');
const path = require('path');
const db = require('./config/database');

async function runMigration() {
    try {
        console.log('🔄 Running purchase fields migration...');

        const migrationPath = path.join(__dirname, 'database', 'migrations', 'add_purchase_fields_to_parts.sql');
        const migrationSQL = fs.readFileSync(migrationPath, 'utf8');

        await db.query(migrationSQL);

        console.log('✅ Migration completed successfully!');
        console.log('   - Added supplier_name column');
        console.log('   - Added date_of_purchase column');
        console.log('   - Added payment_method column');
        console.log('   - Added transaction_code column');
        console.log('   - Added litres column');
        console.log('   - Added part_type column');

        process.exit(0);
    } catch (error) {
        console.error('❌ Migration failed:', error.message);
        process.exit(1);
    }
}

runMigration();
