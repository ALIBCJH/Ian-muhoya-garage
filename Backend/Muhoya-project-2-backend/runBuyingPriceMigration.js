const fs = require('fs');
const path = require('path');
const db = require('./config/database');

async function runMigration() {
    try {
        console.log('🔄 Running buying_price migration...');

        const migrationSQL = fs.readFileSync(
            path.join(__dirname, 'database/migrations/add_buying_price_to_service_parts.sql'),
            'utf8'
        );

        await db.query(migrationSQL);

        console.log('✅ Migration completed successfully!');
        console.log('📊 The service_parts table now has a buying_price column for profit tracking.');

    } catch (error) {
        console.error('❌ Migration failed:', error.message);
        throw error;
    } finally {
        process.exit(0);
    }
}

runMigration();
