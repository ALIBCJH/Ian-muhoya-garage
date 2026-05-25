const fs = require('fs');
const path = require('path');
const db = require('./config/database');

async function runMigration() {
    try {
        console.log('🔄 Running KRA PIN migration...');

        const migrationSQL = fs.readFileSync(
            path.join(__dirname, 'database/migrations/add_kra_pin.sql'),
            'utf8'
        );

        await db.query(migrationSQL);

        console.log('✅ Migration completed successfully!');
        console.log('📊 KRA PIN fields added to clients and organizations tables.');

    } catch (error) {
        console.error('❌ Migration failed:', error.message);
        throw error;
    } finally {
        process.exit(0);
    }
}

runMigration();
