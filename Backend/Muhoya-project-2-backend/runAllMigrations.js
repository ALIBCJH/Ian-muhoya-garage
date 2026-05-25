const fs = require('fs');
const path = require('path');
const db = require('./config/database');

const migrations = [
    'add_payment_fields_to_service_records.sql',
    'add_part_type_to_service_parts.sql',
    'add_purchase_fields_to_parts.sql'
];

async function runAllMigrations() {
    console.log('🔄 Running all migrations...\n');

    for (const migration of migrations) {
        try {
            console.log(`📝 Running: ${migration}`);
            const migrationPath = path.join(__dirname, 'database', 'migrations', migration);
            const migrationSQL = fs.readFileSync(migrationPath, 'utf8');

            await db.query(migrationSQL);
            console.log(`✅ Completed: ${migration}\n`);
        } catch (error) {
            console.error(`❌ Failed: ${migration}`);
            console.error(`   Error: ${error.message}\n`);
        }
    }

    console.log('🎉 All migrations completed!');
    process.exit(0);
}

runAllMigrations();
