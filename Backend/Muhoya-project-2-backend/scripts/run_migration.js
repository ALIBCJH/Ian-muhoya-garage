/**
 * Run Database Migration
 * Renames selling_price_min/max to selling_price_clients/organizations
 */

const db = require('../config/database');

const colors = {
    reset: '\x1b[0m',
    bright: '\x1b[1m',
    green: '\x1b[32m',
    yellow: '\x1b[33m',
    red: '\x1b[31m',
    cyan: '\x1b[36m',
};

async function runMigration() {
    try {
        console.log(colors.bright + colors.cyan + '\n🔄 Running Database Migration...\n' + colors.reset);

        // Step 1: Check current state
        console.log(colors.yellow + '1. Checking current column names...' + colors.reset);
        const checkQuery = `
      SELECT column_name, data_type 
      FROM information_schema.columns 
      WHERE table_name = 'parts' 
      AND column_name IN ('selling_price_min', 'selling_price_max', 'selling_price_clients', 'selling_price_organizations')
      ORDER BY column_name;
    `;
        const currentColumns = await db.query(checkQuery);

        console.log('   Found columns:');
        currentColumns.rows.forEach(col => {
            console.log('   - ' + col.column_name + ' (' + col.data_type + ')');
        });

        // Check if migration already done
        const hasOldColumns = currentColumns.rows.some(col =>
            col.column_name === 'selling_price_min' || col.column_name === 'selling_price_max'
        );
        const hasNewColumns = currentColumns.rows.some(col =>
            col.column_name === 'selling_price_clients' || col.column_name === 'selling_price_organizations'
        );

        if (!hasOldColumns && hasNewColumns) {
            console.log(colors.green + '\n✅ Migration already completed! New column names are in place.\n' + colors.reset);
            process.exit(0);
        }

        if (hasNewColumns && hasOldColumns) {
            console.log(colors.red + '\n⚠️  Warning: Both old and new columns exist! Manual intervention needed.\n' + colors.reset);
            process.exit(1);
        }

        // Step 2: Rename selling_price_min to selling_price_clients
        console.log(colors.yellow + '\n2. Renaming selling_price_min to selling_price_clients...' + colors.reset);
        await db.query('ALTER TABLE parts RENAME COLUMN selling_price_min TO selling_price_clients;');
        console.log(colors.green + '   ✓ Successfully renamed selling_price_min' + colors.reset);

        // Step 3: Rename selling_price_max to selling_price_organizations
        console.log(colors.yellow + '\n3. Renaming selling_price_max to selling_price_organizations...' + colors.reset);
        await db.query('ALTER TABLE parts RENAME COLUMN selling_price_max TO selling_price_organizations;');
        console.log(colors.green + '   ✓ Successfully renamed selling_price_max' + colors.reset);

        // Step 4: Verify changes
        console.log(colors.yellow + '\n4. Verifying changes...' + colors.reset);
        const verifyQuery = `
      SELECT column_name, data_type 
      FROM information_schema.columns 
      WHERE table_name = 'parts' 
      AND column_name IN ('selling_price_clients', 'selling_price_organizations')
      ORDER BY column_name;
    `;
        const newColumns = await db.query(verifyQuery);

        if (newColumns.rows.length === 2) {
            console.log(colors.green + '   ✓ Verification successful! New columns:' + colors.reset);
            newColumns.rows.forEach(col => {
                console.log(colors.green + '     - ' + col.column_name + ' (' + col.data_type + ')' + colors.reset);
            });
        } else {
            throw new Error('Verification failed: Expected 2 columns, found ' + newColumns.rows.length);
        }

        // Step 5: Check for any data
        console.log(colors.yellow + '\n5. Checking data integrity...' + colors.reset);
        const dataCheck = await db.query(`
      SELECT 
        COUNT(*) as total,
        COUNT(selling_price_clients) as has_client_price,
        COUNT(selling_price_organizations) as has_org_price
      FROM parts;
    `);
        const data = dataCheck.rows[0];
        console.log('   Total parts: ' + data.total);
        console.log('   Parts with client price: ' + data.has_client_price);
        console.log('   Parts with org price: ' + data.has_org_price);

        console.log(colors.bright + colors.green + '\n✅ MIGRATION COMPLETED SUCCESSFULLY!\n' + colors.reset);
        console.log(colors.cyan + 'Next steps:' + colors.reset);
        console.log('  1. Update backend controllers to use new column names');
        console.log('  2. Update validators to use new column names');
        console.log('  3. Test the application\n');

    } catch (error) {
        console.error(colors.red + '\n❌ Migration failed:' + colors.reset);
        console.error(error.message);
        console.error(error);
        process.exit(1);
    } finally {
        // Close the database connection
        await db.pool.end();
    }
}

// Run the migration
runMigration();
