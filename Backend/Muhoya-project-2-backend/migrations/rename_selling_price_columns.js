/**
 * Migration: Rename selling price columns for clarity
 * 
 * Changes:
 * - selling_price_min → selling_price_clients
 * - selling_price_max → selling_price_organizations
 * 
 * This makes the column names match their actual usage
 */

const db = require('../config/database');

async function up() {
    console.log('🔄 Starting migration: Rename selling price columns...');

    try {
        // Check if columns exist before renaming
        const checkColumns = await db.query(`
      SELECT column_name 
      FROM information_schema.columns 
      WHERE table_name = 'parts' 
      AND column_name IN ('selling_price_min', 'selling_price_max')
    `);

        if (checkColumns.rows.length === 0) {
            console.log('⚠️  Columns already renamed or do not exist. Skipping migration.');
            return;
        }

        // Rename columns
        await db.query(`
      ALTER TABLE parts 
      RENAME COLUMN selling_price_min TO selling_price_clients;
    `);
        console.log('✅ Renamed selling_price_min → selling_price_clients');

        await db.query(`
      ALTER TABLE parts 
      RENAME COLUMN selling_price_max TO selling_price_organizations;
    `);
        console.log('✅ Renamed selling_price_max → selling_price_organizations');

        console.log('✅ Migration completed successfully!');
    } catch (error) {
        console.error('❌ Migration failed:', error.message);
        throw error;
    }
}

async function down() {
    console.log('🔄 Rolling back migration: Rename selling price columns...');

    try {
        // Rename columns back to original names
        await db.query(`
      ALTER TABLE parts 
      RENAME COLUMN selling_price_clients TO selling_price_min;
    `);
        console.log('✅ Renamed selling_price_clients → selling_price_min');

        await db.query(`
      ALTER TABLE parts 
      RENAME COLUMN selling_price_organizations TO selling_price_max;
    `);
        console.log('✅ Renamed selling_price_organizations → selling_price_max');

        console.log('✅ Rollback completed successfully!');
    } catch (error) {
        console.error('❌ Rollback failed:', error.message);
        throw error;
    }
}

// Run migration if called directly
if (require.main === module) {
    const action = process.argv[2] || 'up';

    if (action === 'up') {
        up()
            .then(() => process.exit(0))
            .catch((error) => {
                console.error(error);
                process.exit(1);
            });
    } else if (action === 'down') {
        down()
            .then(() => process.exit(0))
            .catch((error) => {
                console.error(error);
                process.exit(1);
            });
    } else {
        console.error('Usage: node rename_selling_price_columns.js [up|down]');
        process.exit(1);
    }
}

module.exports = { up, down };
