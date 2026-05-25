/**
 * Restore Data from Backup
 * 
 * This script restores data from a backup file created by wipeDataWithBackup.js
 * 
 * Usage: node restoreFromBackup.js <backup-file-path>
 * Example: node restoreFromBackup.js backups/backup-before-wipe-2025-11-04T10-30-00-000Z.json
 */

const db = require('./config/database');
const fs = require('fs');
const path = require('path');

const restoreFromBackup = async () => {
    const backupFilePath = process.argv[2];

    if (!backupFilePath) {
        console.error('❌ Error: Please provide a backup file path');
        console.log('\nUsage: node restoreFromBackup.js <backup-file-path>');
        console.log('Example: node restoreFromBackup.js backups/backup-before-wipe-2025-11-04T10-30-00-000Z.json\n');
        process.exit(1);
    }

    const fullPath = path.isAbsolute(backupFilePath)
        ? backupFilePath
        : path.join(__dirname, backupFilePath);

    if (!fs.existsSync(fullPath)) {
        console.error(`❌ Error: Backup file not found: ${fullPath}\n`);
        process.exit(1);
    }

    console.log('📥 Restore Data from Backup\n');
    console.log(`Backup file: ${fullPath}\n`);

    try {
        // Read backup file
        const backupData = JSON.parse(fs.readFileSync(fullPath, 'utf8'));
        console.log(`Backup created: ${backupData.timestamp}\n`);

        await db.transaction(async (client) => {
            // Restore data in correct order (respecting foreign key constraints)
            const tables = [
                'organizations',
                'clients',
                'vehicles',
                'parts',
                'part_batches',
                'service_records',
                'service_parts',
                'invoices',
                'invoice_items'
            ];

            console.log('📊 Restoring data...\n');

            for (const table of tables) {
                const records = backupData.data[table] || [];

                if (records.length === 0) {
                    console.log(`  Skipping ${table} (no data)`);
                    continue;
                }

                console.log(`  Restoring ${table}...`);

                // Get column names from first record
                const columns = Object.keys(records[0]);
                const placeholders = columns.map((_, i) => `$${i + 1}`).join(', ');
                const columnNames = columns.join(', ');

                let restored = 0;
                for (const record of records) {
                    const values = columns.map(col => record[col]);

                    try {
                        await client.query(
                            `INSERT INTO ${table} (${columnNames}) VALUES (${placeholders})`,
                            values
                        );
                        restored++;
                    } catch (error) {
                        console.error(`    ⚠️  Error restoring record in ${table}:`, error.message);
                    }
                }

                console.log(`    ✓ Restored ${restored}/${records.length} records`);
            }

            // Update sequences to max ID + 1
            console.log('\n🔄 Updating ID sequences...');

            const sequenceUpdates = [
                { table: 'organizations', sequence: 'organizations_id_seq' },
                { table: 'clients', sequence: 'clients_id_seq' },
                { table: 'vehicles', sequence: 'vehicles_id_seq' },
                { table: 'parts', sequence: 'parts_id_seq' },
                { table: 'part_batches', sequence: 'part_batches_id_seq' },
                { table: 'service_records', sequence: 'service_records_id_seq' },
                { table: 'service_parts', sequence: 'service_parts_id_seq' },
                { table: 'invoices', sequence: 'invoices_id_seq' },
                { table: 'invoice_items', sequence: 'invoice_items_id_seq' }
            ];

            for (const { table, sequence } of sequenceUpdates) {
                const maxIdResult = await client.query(`SELECT MAX(id) as max_id FROM ${table}`);
                const maxId = maxIdResult.rows[0].max_id || 0;
                await client.query(`ALTER SEQUENCE ${sequence} RESTART WITH ${maxId + 1}`);
            }
            console.log('  ✓ Sequences updated');

            // Verify restoration
            console.log('\n📊 Final record counts:');

            for (const table of tables) {
                const result = await client.query(`SELECT COUNT(*) FROM ${table}`);
                const count = parseInt(result.rows[0].count);
                const expected = backupData.data[table]?.length || 0;
                const icon = count === expected ? '✓' : '⚠️';
                console.log(`  ${icon} ${table}: ${count}/${expected}`);
            }

            console.log('\n✨ Data restoration completed successfully!\n');
        });

        process.exit(0);
    } catch (error) {
        console.error('\n❌ Error during restoration:', error.message);
        console.error(error.stack);
        console.error('\n⚠️  Transaction rolled back. No data was restored.\n');
        process.exit(1);
    }
};

// Run the script
restoreFromBackup();
