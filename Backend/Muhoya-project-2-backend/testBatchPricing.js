/**
 * Test Script: Batch Pricing Display
 * 
 * This script tests that the parts table shows the OLDEST batch price (FIFO)
 * not the latest batch price.
 */

const db = require('./config/database');

const testBatchPricing = async () => {
    console.log('🧪 Testing Batch Pricing Display\n');

    try {
        await db.transaction(async (client) => {
            // Step 1: Create a test part with initial stock
            console.log('📦 Step 1: Creating test part with initial stock...');
            const partResult = await client.query(`
                INSERT INTO parts (
                    part_name, part_code, buying_price, 
                    selling_price_clients, selling_price_organizations,
                    stock_quantity
                )
                VALUES ($1, $2, $3, $4, $5, $6)
                RETURNING *
            `, ['Test Brake Pads', 'TEST-BP-001', 45000, 50000, 52000, 0]);

            const part = partResult.rows[0];
            console.log(`✅ Part created: ${part.part_name} (ID: ${part.id})`);
            console.log(`   Initial buying_price: ${part.buying_price}`);
            console.log(`   Initial selling_price_clients: ${part.selling_price_clients}\n`);

            // Step 2: Add first batch (old stock)
            console.log('📦 Step 2: Adding first batch (old stock)...');
            await client.query(`
                INSERT INTO part_batches (
                    part_id, batch_number, quantity_received, quantity_remaining,
                    buying_price, date_of_purchase
                )
                VALUES ($1, $2, $3, $4, $5, $6)
            `, [part.id, 'BATCH-OLD-001', 1, 1, 45000, '2025-01-01']);

            console.log('✅ Batch 1 created: 1 unit @ 45,000 KES (Jan 1, 2025)\n');

            // Check parts table after first batch
            const afterBatch1 = await client.query('SELECT * FROM parts WHERE id = $1', [part.id]);
            console.log('📊 Parts table after Batch 1:');
            console.log(`   buying_price: ${afterBatch1.rows[0].buying_price}`);
            console.log(`   selling_price_clients: ${afterBatch1.rows[0].selling_price_clients}`);
            console.log(`   stock_quantity: ${afterBatch1.rows[0].stock_quantity}\n`);

            // Step 3: Add second batch (new stock with higher price)
            console.log('📦 Step 3: Adding second batch (new stock with higher price)...');
            await client.query(`
                INSERT INTO part_batches (
                    part_id, batch_number, quantity_received, quantity_remaining,
                    buying_price, date_of_purchase
                )
                VALUES ($1, $2, $3, $4, $5, $6)
            `, [part.id, 'BATCH-NEW-002', 4, 4, 50000, '2025-11-04']);

            console.log('✅ Batch 2 created: 4 units @ 50,000 KES (Nov 4, 2025)\n');

            // Check parts table after second batch
            const afterBatch2 = await client.query('SELECT * FROM parts WHERE id = $1', [part.id]);
            console.log('📊 Parts table after Batch 2:');
            console.log(`   buying_price: ${afterBatch2.rows[0].buying_price} ← Should be 45,000 (oldest batch)`);
            console.log(`   selling_price_clients: ${afterBatch2.rows[0].selling_price_clients} ← Should be 50,000 (unchanged)`);
            console.log(`   stock_quantity: ${afterBatch2.rows[0].stock_quantity}\n`);

            // Step 4: Verify batches in FIFO order
            console.log('📊 Step 4: Checking batches in FIFO order...');
            const batchesResult = await client.query(`
                SELECT batch_number, quantity_remaining, buying_price, date_of_purchase
                FROM part_batches
                WHERE part_id = $1 AND quantity_remaining > 0
                ORDER BY date_of_purchase ASC, id ASC
            `, [part.id]);

            console.log('Available batches (FIFO order):');
            batchesResult.rows.forEach((batch, idx) => {
                console.log(`   ${idx + 1}. ${batch.batch_number}: ${batch.quantity_remaining} units @ ${batch.buying_price} KES (${batch.date_of_purchase})`);
            });
            console.log('');

            // Step 5: Validation
            console.log('✅ Validation:');
            const finalPart = afterBatch2.rows[0];
            const oldestBatch = batchesResult.rows[0];

            if (parseFloat(finalPart.buying_price) === parseFloat(oldestBatch.buying_price)) {
                console.log('   ✓ buying_price matches oldest batch (FIFO) ✅');
            } else {
                console.log(`   ✗ buying_price (${finalPart.buying_price}) does NOT match oldest batch (${oldestBatch.buying_price}) ❌`);
            }

            if (parseFloat(finalPart.selling_price_clients) === 50000) {
                console.log('   ✓ selling_price_clients unchanged (50,000) ✅');
            } else {
                console.log(`   ✗ selling_price_clients changed to ${finalPart.selling_price_clients} ❌`);
            }

            if (parseFloat(finalPart.stock_quantity) === 5) {
                console.log('   ✓ stock_quantity correct (5 units) ✅');
            } else {
                console.log(`   ✗ stock_quantity incorrect (${finalPart.stock_quantity}) ❌`);
            }

            console.log('\n🎯 Expected Frontend Display:');
            console.log(`   Minimum: KSh ${parseFloat(finalPart.selling_price_clients).toFixed(2)}`);
            console.log(`   Cost: KSh ${parseFloat(finalPart.buying_price).toFixed(2)} (oldest batch)`);

            // Rollback transaction (cleanup)
            throw new Error('ROLLBACK - Test complete');
        });
    } catch (error) {
        if (error.message === 'ROLLBACK - Test complete') {
            console.log('\n✨ Test completed successfully! (Changes rolled back)\n');
        } else {
            console.error('\n❌ Test failed:', error.message);
            console.error(error.stack);
        }
    }

    process.exit(0);
};

// Run the test
testBatchPricing();
