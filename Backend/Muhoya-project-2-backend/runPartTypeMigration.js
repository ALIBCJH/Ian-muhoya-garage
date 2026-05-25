const fs = require('fs');
const path = require('path');
const db = require('./config/database');

async function runMigration() {
    try {
        console.log('🔄 Running part_type migration...');

        const migrationPath = path.join(__dirname, 'database', 'migrations', 'add_part_type_to_service_parts.sql');
        const migrationSQL = fs.readFileSync(migrationPath, 'utf8');

        await db.query(migrationSQL);

        console.log('✅ Migration completed successfully!');
        console.log('   - Added part_type column to service_parts table');
        console.log('   - Part types: solid (quantity) or liquid (litres)');

        process.exit(0);
    } catch (error) {
        console.error('❌ Migration failed:', error.message);
        process.exit(1);
    }
}

runMigration();
