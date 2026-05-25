const db = require('./config/database');
const { addStockBatch } = require('./utils/fifoHelpers');

/**
 * Migrate existing stock in parts table to part_batches table
 * This creates an initial batch for each part that has stock
 */
async function migrateExistingStock() {
    console.log('🚀 Starting migration of existing stock to batches...\n');

    try {
        // Check if part_batches table exists
        const tableCheck = await db.query(`
      SELECT EXISTS (
        SELECT FROM information_schema.tables 
        WHERE table_schema = 'public' 
        AND table_name = 'part_batches'
      );
    `);

        if (!tableCheck.rows[0].exists) {
            console.error('❌ part_batches table does not exist!');
            console.log('Please run: node runPartBatchesMigration.js first');
            process.exit(1);
        }

        // Get all parts with stock
        const partsResult = await db.query(`
      SELECT * FROM parts 
      WHERE stock_quantity > 0
      ORDER BY id
    `);

        const parts = partsResult.rows;
        console.log(`📦 Found ${parts.length} parts with stock to migrate\n`);

        if (parts.length === 0) {
            console.log('✅ No parts with stock to migrate. Migration complete!');
            process.exit(0);
        }

        let successCount = 0;
        let errorCount = 0;

        for (const part of parts) {
            try {
                console.log(`Processing: ${part.part_name} (${part.part_code})`);
                console.log(`  Current stock: ${part.stock_quantity} units`);

                // Check if batches already exist for this part
                const existingBatches = await db.query(
                    'SELECT COUNT(*) as count FROM part_batches WHERE part_id = $1',
                    [part.id]
                );

                if (parseInt(existingBatches.rows[0].count) > 0) {
                    console.log(`  ⚠️  Skipping - already has ${existingBatches.rows[0].count} batch(es)\n`);
                    continue;
                }

                // Create initial batch
                await db.transaction(async (client) => {
                    const batch = await addStockBatch(client, part.id, {
                        quantity: parseFloat(part.stock_quantity),
                        buying_price: parseFloat(part.buying_price || 0),
                        supplier_name: part.supplier_name || 'Unknown',
                        date_of_purchase: part.date_of_purchase || new Date().toISOString().split('T')[0],
                        payment_method: part.payment_method || null,
                        transaction_code: part.transaction_code || null,
                        notes: 'Migrated from existing stock'
                    });

                    console.log(`  ✅ Created batch: ${batch.batch_number}`);
                    console.log(`     Quantity: ${batch.quantity_received} units @ ${batch.buying_price} KES\n`);
                });

                successCount++;
            } catch (error) {
                console.error(`  ❌ Error migrating ${part.part_name}:`, error.message);
                errorCount++;
            }
        }

        console.log('\n' + '='.repeat(60));
        console.log('Migration Summary:');
        console.log('='.repeat(60));
        console.log(`✅ Successfully migrated: ${successCount} parts`);
        if (errorCount > 0) {
            console.log(`❌ Failed: ${errorCount} parts`);
        }
        console.log('='.repeat(60));

        // Verify migration
        console.log('\n🔍 Verifying migration...');
        const verifyResult = await db.query(`
      SELECT 
        COUNT(DISTINCT p.id) as parts_count,
        COUNT(pb.id) as batches_count,
        SUM(p.stock_quantity) as total_parts_stock,
        SUM(pb.quantity_remaining) as total_batches_stock
      FROM parts p
      LEFT JOIN part_batches pb ON p.part_id = pb.part_id
      WHERE p.stock_quantity > 0
    `);

        const verify = verifyResult.rows[0];
        console.log(`Parts with stock: ${verify.parts_count}`);
        console.log(`Total batches created: ${verify.batches_count}`);
        console.log(`Total stock in parts table: ${verify.total_parts_stock || 0}`);
        console.log(`Total stock in batches table: ${verify.total_batches_stock || 0}`);

        if (parseFloat(verify.total_parts_stock || 0) === parseFloat(verify.total_batches_stock || 0)) {
            console.log('\n✅ Migration verified successfully! Stock quantities match.\n');
        } else {
            console.log('\n⚠️  Warning: Stock quantities do not match. Please review.\n');
        }

        process.exit(0);
    } catch (error) {
        console.error('\n❌ Migration failed:', error.message);
        console.error(error);
        process.exit(1);
    }
}

// Run migration
migrateExistingStock();
