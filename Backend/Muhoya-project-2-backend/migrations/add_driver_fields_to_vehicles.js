const db = require('../config/database');

/**
 * Migration: Add driver_name and driver_contact fields to vehicles table
 * This allows tracking driver information for organization vehicles
 */

async function up() {
    console.log('Adding driver fields to vehicles table...');

    try {
        await db.query(`
      ALTER TABLE vehicles 
      ADD COLUMN IF NOT EXISTS driver_name VARCHAR(100),
      ADD COLUMN IF NOT EXISTS driver_contact VARCHAR(20);
    `);

        console.log('✓ Successfully added driver_name and driver_contact columns to vehicles table');
        return true;
    } catch (error) {
        console.error('✗ Error adding driver fields:', error.message);
        throw error;
    }
}

async function down() {
    console.log('Removing driver fields from vehicles table...');

    try {
        await db.query(`
      ALTER TABLE vehicles 
      DROP COLUMN IF EXISTS driver_name,
      DROP COLUMN IF EXISTS driver_contact;
    `);

        console.log('✓ Successfully removed driver fields from vehicles table');
        return true;
    } catch (error) {
        console.error('✗ Error removing driver fields:', error.message);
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
