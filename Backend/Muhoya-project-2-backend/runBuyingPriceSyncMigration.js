/**
 * Migration Runner: Add Buying Price Sync Trigger
 * 
 * This script adds a trigger that automatically updates parts.buying_price
 * to reflect the oldest available batch (FIFO) whenever batches change.
 */

const fs = require('fs');
const path = require('path');
const db = require('./config/database');

const runMigration = async () => {
    console.log('🚀 Starting Buying Price Sync Trigger Migration...\n');

    try {
        // Read the migration SQL file
        const migrationPath = path.join(__dirname, 'migrations', 'add_buying_price_sync_trigger.sql');
        const migrationSQL = fs.readFileSync(migrationPath, 'utf8');

        console.log('📄 Migration file loaded successfully');
        console.log('📍 Path:', migrationPath);
        console.log('');

        // Execute the migration
        await db.transaction(async (client) => {
            console.log('⚙️  Executing migration...');
            await client.query(migrationSQL);
            console.log('✅ Migration executed successfully\n');

            // Verify triggers were created
            console.log('🔍 Verifying triggers...');
            const verifyResult = await client.query(`
                SELECT 
                    trigger_name,
                    event_manipulation,
                    action_timing
                FROM information_schema.triggers
                WHERE trigger_name LIKE '%buying_price%'
                ORDER BY trigger_name
            `);

            if (verifyResult.rows.length === 3) {
                console.log('✅ All 3 triggers created successfully:');
                verifyResult.rows.forEach(row => {
                    console.log(`   - ${row.trigger_name} (${row.action_timing} ${row.event_manipulation})`);
                });
            } else {
                throw new Error(`Expected 3 triggers, found ${verifyResult.rows.length}`);
            }

            console.log('');

            // Sync existing parts with their oldest batch prices
            console.log('🔄 Syncing existing parts with oldest batch prices...');
            const syncResult = await client.query(`
                UPDATE parts p
                SET buying_price = (
                    SELECT pb.buying_price
                    FROM part_batches pb
                    WHERE pb.part_id = p.id 
                      AND pb.quantity_remaining > 0
                    ORDER BY pb.date_of_purchase ASC, pb.id ASC
                    LIMIT 1
                ),
                updated_at = CURRENT_TIMESTAMP
                WHERE EXISTS (
                    SELECT 1 FROM part_batches 
                    WHERE part_id = p.id AND quantity_remaining > 0
                )
            `);

            console.log(`✅ Synced ${syncResult.rowCount} parts with their oldest batch prices\n`);

            // Verify sync worked
            console.log('🔍 Verifying sync...');
            const verifySync = await client.query(`
                SELECT 
                    p.id,
                    p.part_code,
                    p.part_name,
                    p.buying_price as parts_buying_price,
                    (
                        SELECT pb.buying_price
                        FROM part_batches pb
                        WHERE pb.part_id = p.id AND pb.quantity_remaining > 0
                        ORDER BY pb.date_of_purchase ASC, pb.id ASC
                        LIMIT 1
                    ) as oldest_batch_price
                FROM parts p
                WHERE EXISTS (
                    SELECT 1 FROM part_batches 
                    WHERE part_id = p.id AND quantity_remaining > 0
                )
                LIMIT 5
            `);

            if (verifySync.rows.length > 0) {
                console.log('Sample parts (showing first 5):');
                verifySync.rows.forEach(row => {
                    const match = row.parts_buying_price === row.oldest_batch_price;
                    const icon = match ? '✓' : '⚠️';
                    console.log(`   ${icon} ${row.part_code}: parts=${row.parts_buying_price}, oldest_batch=${row.oldest_batch_price}`);
                });
            }
        });

        console.log('\n✨ Migration completed successfully!\n');
        console.log('📝 Summary:');
        console.log('   - 3 triggers created for buying price sync');
        console.log('   - Existing parts synced with oldest batch prices');
        console.log('   - parts.buying_price will now auto-update when batches change\n');

        process.exit(0);
    } catch (error) {
        console.error('❌ Migration failed:', error.message);
        console.error('');
        console.error('Stack trace:', error.stack);
        console.error('');
        console.error('💡 To rollback, run the following SQL:');
        console.error('   DROP TRIGGER IF EXISTS trigger_sync_buying_price_on_batch_insert ON part_batches;');
        console.error('   DROP TRIGGER IF EXISTS trigger_sync_buying_price_on_batch_update ON part_batches;');
        console.error('   DROP TRIGGER IF EXISTS trigger_sync_buying_price_on_batch_delete ON part_batches;');
        console.error('   DROP FUNCTION IF EXISTS sync_buying_price_on_batch_change();');
        process.exit(1);
    }
};

// Run the migration
runMigration();
