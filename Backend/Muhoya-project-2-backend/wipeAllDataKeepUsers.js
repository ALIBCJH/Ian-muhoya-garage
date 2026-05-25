/**
 * Wipe ALL Data Except Users - Complete Version
 * 
 * This script deletes EVERYTHING except user authentication data.
 * Includes expenses, other_services, and all other tables.
 */

const db = require('./config/database');
const readline = require('readline');

const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout
});

const askConfirmation = () => {
    return new Promise((resolve) => {
        rl.question('\n⚠️  WARNING: This will DELETE ALL DATA except users!\n\nType "DELETE ALL DATA" to confirm: ', (answer) => {
            rl.close();
            resolve(answer === 'DELETE ALL DATA');
        });
    });
};

const wipeAll = async () => {
    console.log('🗑️  Complete Data Wipe - Keep Users Only\n');
    console.log('This will delete:');
    console.log('  ❌ All invoices and invoice items');
    console.log('  ❌ All service records and service parts');
    console.log('  ❌ All part batches and parts');
    console.log('  ❌ All vehicles');
    console.log('  ❌ All clients and organizations');
    console.log('  ❌ All expenses');
    console.log('  ❌ All other services');
    console.log('  ❌ All credit payments');
    console.log('');
    console.log('This will keep:');
    console.log('  ✅ All users (authentication data)');

    const confirmed = await askConfirmation();

    if (!confirmed) {
        console.log('\n❌ Operation cancelled. No data was deleted.\n');
        process.exit(0);
    }

    console.log('\n🚀 Starting complete data wipe...\n');

    try {
        await db.transaction(async (client) => {
            // Delete in correct order (respecting foreign keys)
            console.log('🗑️  Deleting data...\n');

            // 1. Invoice items
            console.log('  Deleting invoice_items...');
            const r1 = await client.query('DELETE FROM invoice_items');
            console.log(`    ✓ Deleted ${r1.rowCount} records`);

            // 2. Invoices
            console.log('  Deleting invoices...');
            const r2 = await client.query('DELETE FROM invoices');
            console.log(`    ✓ Deleted ${r2.rowCount} records`);

            // 3. Service parts
            console.log('  Deleting service_parts...');
            const r3 = await client.query('DELETE FROM service_parts');
            console.log(`    ✓ Deleted ${r3.rowCount} records`);

            // 4. Service records
            console.log('  Deleting service_records...');
            const r4 = await client.query('DELETE FROM service_records');
            console.log(`    ✓ Deleted ${r4.rowCount} records`);

            // 5. Part batches
            console.log('  Deleting part_batches...');
            const r5 = await client.query('DELETE FROM part_batches');
            console.log(`    ✓ Deleted ${r5.rowCount} records`);

            // 6. Parts
            console.log('  Deleting parts...');
            const r6 = await client.query('DELETE FROM parts');
            console.log(`    ✓ Deleted ${r6.rowCount} records`);

            // 7. Vehicles
            console.log('  Deleting vehicles...');
            const r7 = await client.query('DELETE FROM vehicles');
            console.log(`    ✓ Deleted ${r7.rowCount} records`);

            // 8. Clients
            console.log('  Deleting clients...');
            const r8 = await client.query('DELETE FROM clients');
            console.log(`    ✓ Deleted ${r8.rowCount} records`);

            // 9. Organizations
            console.log('  Deleting organizations...');
            const r9 = await client.query('DELETE FROM organizations');
            console.log(`    ✓ Deleted ${r9.rowCount} records`);

            // 10. Expenses (if table exists)
            try {
                console.log('  Deleting expenses...');
                const r10 = await client.query('DELETE FROM expenses');
                console.log(`    ✓ Deleted ${r10.rowCount} records`);
            } catch (e) {
                console.log('    ℹ️  Table not found or already empty');
            }

            // 11. Other services (if table exists)
            try {
                console.log('  Deleting other_services...');
                const r11 = await client.query('DELETE FROM other_services');
                console.log(`    ✓ Deleted ${r11.rowCount} records`);
            } catch (e) {
                console.log('    ℹ️  Table not found or already empty');
            }

            // 12. Credit payments (if table exists)
            try {
                console.log('  Deleting credit_payments...');
                const r12 = await client.query('DELETE FROM credit_payments');
                console.log(`    ✓ Deleted ${r12.rowCount} records`);
            } catch (e) {
                console.log('    ℹ️  Table not found or already empty');
            }

            // Keep users!
            const userCount = await client.query('SELECT COUNT(*) FROM users');
            console.log(`  Keeping users... ✅ (${userCount.rows[0].count} users preserved)`);

            // Reset sequences
            console.log('\n🔄 Resetting ID sequences...');

            const sequences = [
                'invoice_items_id_seq',
                'invoices_id_seq',
                'service_parts_id_seq',
                'service_records_id_seq',
                'part_batches_id_seq',
                'parts_id_seq',
                'vehicles_id_seq',
                'clients_id_seq',
                'organizations_id_seq'
            ];

            for (const seq of sequences) {
                try {
                    await client.query(`ALTER SEQUENCE ${seq} RESTART WITH 1`);
                } catch (e) {
                    // Sequence might not exist
                }
            }

            // Try to reset other sequences
            try {
                await client.query('ALTER SEQUENCE expenses_id_seq RESTART WITH 1');
            } catch (e) { }

            try {
                await client.query('ALTER SEQUENCE other_services_id_seq RESTART WITH 1');
            } catch (e) { }

            console.log('  ✓ Sequences reset');

            console.log('\n✨ Complete data wipe successful!\n');
            console.log('🔐 You can still log in with your existing credentials!\n');
        });

        process.exit(0);
    } catch (error) {
        console.error('\n❌ Error during wipe:', error.message);
        console.error(error.stack);
        console.error('\n⚠️  Transaction rolled back. No data was deleted.\n');
        process.exit(1);
    }
};

wipeAll();
