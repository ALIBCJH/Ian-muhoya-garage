const { pool } = require('../config/database');

/**
 * Script to clear all operational data from the database
 * Preserves: users table (authentication data)
 * Deletes: All operational data (organizations, clients, vehicles, parts, services, invoices, expenses, etc.)
 */

async function clearOperationalData() {
    console.log('\n========================================');
    console.log('CLEARING OPERATIONAL DATA');
    console.log('========================================\n');
    console.log('⚠️  WARNING: This will delete ALL operational data!');
    console.log('✅ User authentication data will be preserved.\n');

    const client = await pool.connect();

    try {
        // Start transaction
        await client.query('BEGIN');

        console.log('Starting deletion process...\n');

        // 1. Delete invoice items
        const invoiceItems = await client.query('DELETE FROM invoice_items');
        console.log(`✅ Deleted ${invoiceItems.rowCount} invoice items`);

        // 2. Delete invoices
        const invoices = await client.query('DELETE FROM invoices');
        console.log(`✅ Deleted ${invoices.rowCount} invoices`);

        // 3. Delete service_parts
        const serviceParts = await client.query('DELETE FROM service_parts');
        console.log(`✅ Deleted ${serviceParts.rowCount} service parts`);

        // 4. Delete service_records
        const services = await client.query('DELETE FROM service_records');
        console.log(`✅ Deleted ${services.rowCount} service records`);

        // 5. Delete other_services (if exists)
        try {
            const otherServices = await client.query('DELETE FROM other_services');
            console.log(`✅ Deleted ${otherServices.rowCount} other services`);
        } catch (err) {
            if (err.code !== '42P01') throw err; // Ignore if table doesn't exist
            console.log('⚠️  other_services table does not exist, skipping...');
        }

        // 6. Delete expenses (if exists)
        try {
            const expenses = await client.query('DELETE FROM expenses');
            console.log(`✅ Deleted ${expenses.rowCount} expenses`);
        } catch (err) {
            if (err.code !== '42P01') throw err; // Ignore if table doesn't exist
            console.log('⚠️  expenses table does not exist, skipping...');
        }

        // 7. Delete parts
        const parts = await client.query('DELETE FROM parts');
        console.log(`✅ Deleted ${parts.rowCount} parts`);

        // 8. Delete vehicles
        const vehicles = await client.query('DELETE FROM vehicles');
        console.log(`✅ Deleted ${vehicles.rowCount} vehicles`);

        // 9. Delete clients
        const clients = await client.query('DELETE FROM clients');
        console.log(`✅ Deleted ${clients.rowCount} clients`);

        // 10. Delete organizations
        const organizations = await client.query('DELETE FROM organizations');
        console.log(`✅ Deleted ${organizations.rowCount} organizations`);

        console.log('\n--- Resetting ID sequences ---\n');

        // Reset sequences
        await client.query('ALTER SEQUENCE invoice_items_id_seq RESTART WITH 1');
        await client.query('ALTER SEQUENCE invoices_id_seq RESTART WITH 1');
        await client.query('ALTER SEQUENCE service_parts_id_seq RESTART WITH 1');
        await client.query('ALTER SEQUENCE service_records_id_seq RESTART WITH 1');
        await client.query('ALTER SEQUENCE parts_id_seq RESTART WITH 1');
        await client.query('ALTER SEQUENCE vehicles_id_seq RESTART WITH 1');
        await client.query('ALTER SEQUENCE clients_id_seq RESTART WITH 1');
        await client.query('ALTER SEQUENCE organizations_id_seq RESTART WITH 1');

        // Reset optional sequences
        try {
            await client.query('ALTER SEQUENCE other_services_id_seq RESTART WITH 1');
            console.log('✅ Reset other_services sequence');
        } catch (err) {
            // Ignore if sequence doesn't exist
        }

        try {
            await client.query('ALTER SEQUENCE expenses_id_seq RESTART WITH 1');
            console.log('✅ Reset expenses sequence');
        } catch (err) {
            // Ignore if sequence doesn't exist
        }

        console.log('✅ All sequences reset to 1\n');

        // Get user count to verify preservation
        const userCount = await client.query('SELECT COUNT(*) FROM users');

        // Commit transaction
        await client.query('COMMIT');

        console.log('========================================');
        console.log('✅ DATA CLEANUP COMPLETE');
        console.log('========================================');
        console.log(`\n✅ PRESERVED: ${userCount.rows[0].count} user account(s)`);
        console.log('✅ All operational data has been deleted');
        console.log('✅ All ID sequences have been reset\n');

    } catch (error) {
        // Rollback on error
        await client.query('ROLLBACK');
        console.error('\n❌ Error clearing operational data:', error.message);
        throw error;
    } finally {
        client.release();
        await pool.end();
    }
}

// Run the script
clearOperationalData()
    .then(() => {
        console.log('Script completed successfully!');
        process.exit(0);
    })
    .catch((error) => {
        console.error('Script failed:', error);
        process.exit(1);
    });
