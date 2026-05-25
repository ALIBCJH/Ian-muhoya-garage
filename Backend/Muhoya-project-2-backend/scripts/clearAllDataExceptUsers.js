const { pool } = require('../config/database');

/**
 * Script to clear all data from database except users table
 * Preserves: users table (authentication data)
 * Deletes: All operational data
 */

async function clearAllDataExceptUsers() {
    console.log('\n========================================');
    console.log('CLEARING ALL DATA EXCEPT USERS');
    console.log('========================================\n');
    console.log('⚠️  WARNING: This will delete ALL operational data!');
    console.log('✅ User authentication data will be preserved.\n');

    const client = await pool.connect();

    try {
        // Start transaction
        await client.query('BEGIN');

        console.log('Starting deletion process...\n');

        // 1. Delete invoice items (depends on invoices)
        const invoiceItems = await client.query('DELETE FROM invoice_items');
        console.log(`✅ Deleted ${invoiceItems.rowCount} invoice items`);

        // 2. Delete invoices (depends on service_records)
        const invoices = await client.query('DELETE FROM invoices');
        console.log(`✅ Deleted ${invoices.rowCount} invoices`);

        // 3. Delete service_parts (junction table)
        const serviceParts = await client.query('DELETE FROM service_parts');
        console.log(`✅ Deleted ${serviceParts.rowCount} service parts`);

        // 4. Delete service_records (depends on vehicles)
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

        // 7. Delete parts (inventory)
        const parts = await client.query('DELETE FROM parts');
        console.log(`✅ Deleted ${parts.rowCount} parts`);

        // 8. Delete vehicles (depends on organizations and clients)
        const vehicles = await client.query('DELETE FROM vehicles');
        console.log(`✅ Deleted ${vehicles.rowCount} vehicles`);

        // 9. Delete clients (walk-in customers)
        const clients = await client.query('DELETE FROM clients');
        console.log(`✅ Deleted ${clients.rowCount} clients`);

        // 10. Delete organizations (fleet customers)
        const organizations = await client.query('DELETE FROM organizations');
        console.log(`✅ Deleted ${organizations.rowCount} organizations`);

        console.log('\n--- Resetting ID sequences ---\n');

        // Reset sequences to start from 1
        const sequences = [
            'invoice_items_id_seq',
            'invoices_id_seq',
            'service_parts_id_seq',
            'service_records_id_seq',
            'parts_id_seq',
            'vehicles_id_seq',
            'clients_id_seq',
            'organizations_id_seq'
        ];

        for (const seq of sequences) {
            try {
                await client.query(`ALTER SEQUENCE ${seq} RESTART WITH 1`);
                console.log(`✅ Reset ${seq}`);
            } catch (err) {
                // Ignore if sequence doesn't exist
                console.log(`⚠️  ${seq} does not exist, skipping...`);
            }
        }

        // Reset optional sequences
        try {
            await client.query('ALTER SEQUENCE other_services_id_seq RESTART WITH 1');
            console.log('✅ Reset other_services_id_seq');
        } catch (err) {
            // Ignore if sequence doesn't exist
        }

        try {
            await client.query('ALTER SEQUENCE expenses_id_seq RESTART WITH 1');
            console.log('✅ Reset expenses_id_seq');
        } catch (err) {
            // Ignore if sequence doesn't exist
        }

        console.log('\n--- Verifying user data preservation ---\n');

        // Get user count to verify preservation
        const userCount = await client.query('SELECT COUNT(*) FROM users');
        const userDetails = await client.query('SELECT id, fullname, email, role FROM users ORDER BY id');

        // Commit transaction
        await client.query('COMMIT');

        console.log('========================================');
        console.log('✅ DATA CLEANUP COMPLETE');
        console.log('========================================');
        console.log(`\n✅ PRESERVED: ${userCount.rows[0].count} user account(s)\n`);

        console.log('User Details:');
        console.log('─'.repeat(60));
        userDetails.rows.forEach(user => {
            console.log(`ID: ${user.id} | ${user.fullname} | ${user.email} | Role: ${user.role}`);
        });
        console.log('─'.repeat(60));

        console.log('\n✅ All operational data has been deleted');
        console.log('✅ All ID sequences have been reset to 1');
        console.log('✅ Users can still log in with their existing credentials\n');

    } catch (error) {
        // Rollback on error
        await client.query('ROLLBACK');
        console.error('\n❌ Error clearing data:', error.message);
        console.error('Transaction rolled back - no data was deleted');
        throw error;
    } finally {
        client.release();
        await pool.end();
    }
}

// Run the script
clearAllDataExceptUsers()
    .then(() => {
        console.log('Script completed successfully!');
        process.exit(0);
    })
    .catch((error) => {
        console.error('Script failed:', error);
        process.exit(1);
    });
