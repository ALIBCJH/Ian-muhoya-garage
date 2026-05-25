const db = require('../config/database');

/**
 * Migration: Add other_expenses field to service_records table
 * This allows tracking additional expenses per service (e.g., towing, parking, etc.)
 */

async function up() {
    console.log('Adding other_expenses field to service_records table...');

    try {
        await db.query(`
      ALTER TABLE service_records 
      ADD COLUMN IF NOT EXISTS other_expenses DECIMAL(10, 2) DEFAULT 0;
    `);

        console.log('✓ Successfully added other_expenses column to service_records table');

        // Add comment
        await db.query(`
      COMMENT ON COLUMN service_records.other_expenses IS 'Additional expenses for the service (towing, parking, etc.) - subtracted from profit';
    `);

        console.log('✓ Added column comment');
        return true;
    } catch (error) {
        console.error('✗ Error adding other_expenses field:', error.message);
        throw error;
    }
}

async function down() {
    console.log('Removing other_expenses field from service_records table...');

    try {
        await db.query(`
      ALTER TABLE service_records 
      DROP COLUMN IF EXISTS other_expenses;
    `);

        console.log('✓ Successfully removed other_expenses field from service_records table');
        return true;
    } catch (error) {
        console.error('✗ Error removing other_expenses field:', error.message);
        throw error;
    }
}

// Run migration if executed directly
if (require.main === module) {
    (async () => {
        try {
            await up();
            console.log('\nMigration completed successfully!');
            process.exit(0);
        } catch (error) {
            console.error('\nMigration failed:', error);
            process.exit(1);
        }
    })();
}

module.exports = { up, down };
