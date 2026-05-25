const db = require('./config/database');
const fs = require('fs');
const path = require('path');

async function runMigration() {
    try {
        console.log('🔄 Running other services migration...');

        const sql = fs.readFileSync(
            path.join(__dirname, 'database/migrations/create_other_services_table.sql'),
            'utf8'
        );

        await db.query(sql);

        console.log('✅ Other services table created successfully');
        process.exit(0);
    } catch (err) {
        console.error('❌ Migration failed:', err.message);
        console.error(err);
        process.exit(1);
    }
}

runMigration();
