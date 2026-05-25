/**
 * Migration Runner: Add Stock Synchronization Triggers
 * 
 * This script applies the stock sync triggers that automatically
 * update parts.stock_quantity when batches are created, updated, or deleted.
 */

const fs = require('fs');
const path = require('path');
const db = require('./config/database');

const runMigration = async () => {
    console.log('🚀 Starting Stock Sync Triggers Migration...\n');

    try {
        // Read the migration SQL file
        const migrationPath = path.join(__dirname, 'migrations', 'add_stock_sync_triggers.sql');
        const migrationSQL = fs.readFileSync(migrationPath, 'utf8');

        console.log('📄 Migration file loaded successfully');
        console.log('📍 Path:', migrationPath);
        console.log('');

        // Execute the migration within a transaction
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
                    event_object_table
                FROM information_schema.triggers
                WHERE trigger_name LIKE '%sync_stock%'
                ORDER BY trigger_name
            `);

            if (verifyResult.rows.length === 3) {
                console.log('✅ All 3 triggers created successfully:');
                verifyResult.rows.forEach(row => {
                    console.log(`   - ${row.trigger_name} (${row.event_manipulation} on ${row.event_object_table})`);
                });
            } else {
                throw new Error(`Expected 3 triggers, found ${verifyResult.rows.length}`);
            }

            console.log('');

            // Verify functions were created
            console.log('🔍 Verifying functions...');
            const functionsResult = await client.query(`
                SELECT routine_name
                FROM information_schema.routines
                WHERE routine_name LIKE '%sync_part_stock%'
                ORDER BY routine_name
            `);

            if (functionsResult.rows.length === 3) {
                console.log('✅ All 3 functions created successfully:');
                functionsResult.rows.forEach(row => {
                    console.log(`   - ${row.routine_name}()`);
                });
            } else {
                throw new Error(`Expected 3 functions, found ${functionsResult.rows.length}`);
            }

            console.log('');

            // Sync existing data
            console.log('🔄 Synchronizing existing parts with batch totals...');
            const syncResult = await client.query(`
                UPDATE parts p
                SET stock_quantity = (
                    SELECT COALESCE(SUM(quantity_remaining), 0)
                    FROM part_batches pb
                    WHERE pb.part_id = p.id
                ),
                updated_at = CURRENT_TIMESTAMP
                WHERE EXISTS (
                    SELECT 1 FROM part_batches WHERE part_id = p.id
                )
            `);

            console.log(`✅ Synchronized ${syncResult.rowCount} parts with their batch totals\n`);

            // Verify data consistency
            console.log('🔍 Checking data consistency...');
            const consistencyCheck = await client.query(`
                SELECT 
                    p.id,
                    p.part_code,
                    p.part_name,
                    p.stock_quantity as parts_quantity,
                    COALESCE(SUM(pb.quantity_remaining), 0) as batches_total
                FROM parts p
                LEFT JOIN part_batches pb ON p.id = pb.part_id
                GROUP BY p.id, p.part_code, p.part_name, p.stock_quantity
                HAVING p.stock_quantity != COALESCE(SUM(pb.quantity_remaining), 0)
            `);

            if (consistencyCheck.rows.length === 0) {
                console.log('✅ All parts are consistent with their batch totals\n');
            } else {
                console.log(`⚠️  Found ${consistencyCheck.rows.length} inconsistencies:`);
                consistencyCheck.rows.forEach(row => {
                    console.log(`   - ${row.part_code}: parts=${row.parts_quantity}, batches=${row.batches_total}`);
                });
                console.log('');
            }
        });

        console.log('✨ Migration completed successfully!\n');
        console.log('📝 Summary:');
        console.log('   - 3 trigger functions created');
        console.log('   - 3 triggers attached to part_batches table');
        console.log('   - Existing data synchronized');
        console.log('   - parts.stock_quantity will now auto-sync with batches\n');

        process.exit(0);
    } catch (error) {
        console.error('❌ Migration failed:', error.message);
        console.error('');
        console.error('Stack trace:', error.stack);
        console.error('');
        console.error('💡 To rollback, run the following SQL:');
        console.error('   DROP TRIGGER IF EXISTS trigger_sync_stock_on_batch_insert ON part_batches;');
        console.error('   DROP TRIGGER IF EXISTS trigger_sync_stock_on_batch_update ON part_batches;');
        console.error('   DROP TRIGGER IF EXISTS trigger_sync_stock_on_batch_delete ON part_batches;');
        console.error('   DROP FUNCTION IF EXISTS sync_part_stock_on_batch_insert();');
        console.error('   DROP FUNCTION IF EXISTS sync_part_stock_on_batch_update();');
        console.error('   DROP FUNCTION IF EXISTS sync_part_stock_on_batch_delete();');
        process.exit(1);
    }
};

// Run the migration
runMigration();
