/**
 * Wipe All Data Except Users
 * 
 * This script deletes all data from the database EXCEPT user authentication data.
 * Use this to reset the system to a clean state while keeping login credentials.
 * 
 * ⚠️ WARNING: This will permanently delete all data except users!
 * 
 * Usage: node wipeDataKeepUsers.js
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

const wipeData = async () => {
    console.log('🗑️  Data Wipe Script - Keep Users Only\n');
    console.log('This will delete:');
    console.log('  ❌ All invoices and invoice items');
    console.log('  ❌ All service records and service parts');
    console.log('  ❌ All part batches and parts');
    console.log('  ❌ All vehicles');
    console.log('  ❌ All clients and organizations');
    console.log('');
    console.log('This will keep:');
    console.log('  ✅ All users (authentication data)');

    const confirmed = await askConfirmation();

    if (!confirmed) {
        console.log('\n❌ Operation cancelled. No data was deleted.\n');
        process.exit(0);
    }

    console.log('\n🚀 Starting data wipe...\n');

    try {
        await db.transaction(async (client) => {
            // Count records before deletion
            console.log('📊 Counting records before deletion...');

            const counts = {};
            const tables = [
                'invoice_items',
                'invoices',
                'service_parts',
                'service_records',
                'part_batches',
                'parts',
                'vehicles',
                'clients',
                'organizations',
                'users'
            ];

            for (const table of tables) {
                const result = await client.query(`SELECT COUNT(*) FROM ${table}`);
                counts[table] = parseInt(result.rows[0].count);
            }

            console.log('\nCurrent record counts:');
            Object.entries(counts).forEach(([table, count]) => {
                console.log(`  ${table}: ${count}`);
            });

            // Delete data in correct order (respecting foreign key constraints)
            console.log('\n🗑️  Deleting data...\n');

            // 1. Invoice items (depends on invoices)
            console.log('  Deleting invoice_items...');
            const invoiceItemsResult = await client.query('DELETE FROM invoice_items');
            console.log(`    ✓ Deleted ${invoiceItemsResult.rowCount} invoice items`);

            // 2. Invoices (depends on service_records)
            console.log('  Deleting invoices...');
            const invoicesResult = await client.query('DELETE FROM invoices');
            console.log(`    ✓ Deleted ${invoicesResult.rowCount} invoices`);

            // 3. Service parts (depends on service_records and parts)
            console.log('  Deleting service_parts...');
            const servicePartsResult = await client.query('DELETE FROM service_parts');
            console.log(`    ✓ Deleted ${servicePartsResult.rowCount} service parts`);

            // 4. Service records (depends on vehicles)
            console.log('  Deleting service_records...');
            const serviceRecordsResult = await client.query('DELETE FROM service_records');
            console.log(`    ✓ Deleted ${serviceRecordsResult.rowCount} service records`);

            // 5. Part batches (depends on parts)
            console.log('  Deleting part_batches...');
            const partBatchesResult = await client.query('DELETE FROM part_batches');
            console.log(`    ✓ Deleted ${partBatchesResult.rowCount} part batches`);

            // 6. Parts (independent)
            console.log('  Deleting parts...');
            const partsResult = await client.query('DELETE FROM parts');
            console.log(`    ✓ Deleted ${partsResult.rowCount} parts`);

            // 7. Vehicles (depends on clients/organizations)
            console.log('  Deleting vehicles...');
            const vehiclesResult = await client.query('DELETE FROM vehicles');
            console.log(`    ✓ Deleted ${vehiclesResult.rowCount} vehicles`);

            // 8. Clients (independent)
            console.log('  Deleting clients...');
            const clientsResult = await client.query('DELETE FROM clients');
            console.log(`    ✓ Deleted ${clientsResult.rowCount} clients`);

            // 9. Organizations (independent)
            console.log('  Deleting organizations...');
            const organizationsResult = await client.query('DELETE FROM organizations');
            console.log(`    ✓ Deleted ${organizationsResult.rowCount} organizations`);

            // 10. Users - KEEP THEM!
            console.log('  Keeping users... ✅');
            console.log(`    ✓ Preserved ${counts.users} users`);

            // Reset sequences for auto-increment IDs (except users)
            console.log('\n🔄 Resetting ID sequences...');

            const sequenceResets = [
                'ALTER SEQUENCE invoice_items_id_seq RESTART WITH 1',
                'ALTER SEQUENCE invoices_id_seq RESTART WITH 1',
                'ALTER SEQUENCE service_parts_id_seq RESTART WITH 1',
                'ALTER SEQUENCE service_records_id_seq RESTART WITH 1',
                'ALTER SEQUENCE part_batches_id_seq RESTART WITH 1',
                'ALTER SEQUENCE parts_id_seq RESTART WITH 1',
                'ALTER SEQUENCE vehicles_id_seq RESTART WITH 1',
                'ALTER SEQUENCE clients_id_seq RESTART WITH 1',
                'ALTER SEQUENCE organizations_id_seq RESTART WITH 1'
                // NOT resetting users_id_seq - keep user IDs intact
            ];

            for (const sql of sequenceResets) {
                await client.query(sql);
            }
            console.log('  ✓ Sequences reset');

            // Verify final counts
            console.log('\n📊 Final record counts:');

            for (const table of tables) {
                const result = await client.query(`SELECT COUNT(*) FROM ${table}`);
                const finalCount = parseInt(result.rows[0].count);
                const icon = table === 'users' ? '✅' : (finalCount === 0 ? '✓' : '⚠️');
                console.log(`  ${icon} ${table}: ${finalCount}`);
            }

            console.log('\n✨ Data wipe completed successfully!\n');
            console.log('Summary:');
            console.log(`  ✅ Users preserved: ${counts.users}`);
            console.log(`  ❌ Organizations deleted: ${counts.organizations}`);
            console.log(`  ❌ Clients deleted: ${counts.clients}`);
            console.log(`  ❌ Vehicles deleted: ${counts.vehicles}`);
            console.log(`  ❌ Parts deleted: ${counts.parts}`);
            console.log(`  ❌ Part batches deleted: ${counts.part_batches}`);
            console.log(`  ❌ Service records deleted: ${counts.service_records}`);
            console.log(`  ❌ Service parts deleted: ${counts.service_parts}`);
            console.log(`  ❌ Invoices deleted: ${counts.invoices}`);
            console.log(`  ❌ Invoice items deleted: ${counts.invoice_items}`);
            console.log('\n🔐 You can still log in with your existing credentials!\n');
        });

        process.exit(0);
    } catch (error) {
        console.error('\n❌ Error during data wipe:', error.message);
        console.error(error.stack);
        console.error('\n⚠️  Transaction rolled back. No data was deleted.\n');
        process.exit(1);
    }
};

// Run the script
wipeData();
