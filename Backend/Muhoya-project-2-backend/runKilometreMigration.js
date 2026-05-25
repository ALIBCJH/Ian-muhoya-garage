/**
 * Migration Runner: Add Kilometre Fields
 */

const fs = require('fs');
const path = require('path');
const db = require('./config/database');

const runMigration = async () => {
    console.log('🚀 Adding Kilometre In/Out Fields...\n');

    try {
        const migrationPath = path.join(__dirname, 'migrations', 'add_kilometre_fields.sql');
        const migrationSQL = fs.readFileSync(migrationPath, 'utf8');

        await db.transaction(async (client) => {
            console.log('⚙️  Executing migration...');
            await client.query(migrationSQL);
            console.log('✅ Migration executed successfully\n');

            // Verify columns were added
            const verifyResult = await client.query(`
                SELECT 
                    column_name,
                    data_type,
                    is_nullable
                FROM information_schema.columns
                WHERE table_name = 'service_records'
                AND column_name IN ('kilometre_in', 'kilometre_out')
                ORDER BY column_name
            `);

            if (verifyResult.rows.length === 2) {
                console.log('✅ Columns added successfully:');
                verifyResult.rows.forEach(row => {
                    console.log(`   - ${row.column_name} (${row.data_type}, nullable: ${row.is_nullable})`);
                });
            } else {
                throw new Error(`Expected 2 columns, found ${verifyResult.rows.length}`);
            }

            console.log('\n✨ Migration completed successfully!\n');
        });

        process.exit(0);
    } catch (error) {
        console.error('❌ Migration failed:', error.message);
        console.error(error.stack);
        process.exit(1);
    }
};

runMigration();
