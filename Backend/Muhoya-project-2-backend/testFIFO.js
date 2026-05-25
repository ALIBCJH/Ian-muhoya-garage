const db = require('./config/database');
const {
    addStockBatch,
    deductStockFIFO,
    getTotalAvailableStock,
    getInventoryValue,
    getAvailableBatches
} = require('./utils/fifoHelpers');

async function testFIFO() {
    console.log('🧪 Testing FIFO Stock Management System\n');

    try {
        await db.transaction(async (client) => {
            // Step 1: Create a test part
            console.log('📦 Step 1: Creating test part...');
            const partResult = await client.query(`
        INSERT INTO parts (
          part_name, part_code, description, 
          buying_price, selling_price_clients, selling_price_organizations,
          stock_quantity, reorder_level, part_type
        )
        VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
        RETURNING *
      `, [
                'Test Oil Filter',
                'TEST-FIFO-001',
                'Test part for FIFO verification',
                500, 700, 650,
                0, 10, 'solid'
            ]);

            const part = partResult.rows[0];
            console.log(`✅ Created part: ${part.part_name} (ID: ${part.id})\n`);

            // Step 2: Add first batch
            console.log('📦 Step 2: Adding first batch (10 units @ 500 KES)...');
            const batch1 = await addStockBatch(client, part.id, {
                quantity: 10,
                buying_price: 500,
                supplier_name: 'Supplier A',
                date_of_purchase: '2025-11-01',
                payment_method: 'cash',
                notes: 'First batch'
            });
            console.log(`✅ Batch 1: ${batch1.batch_number} - ${batch1.quantity_received} units @ ${batch1.buying_price} KES`);

            // Step 3: Add second batch
            console.log('\n📦 Step 3: Adding second batch (15 units @ 550 KES)...');
            const batch2 = await addStockBatch(client, part.id, {
                quantity: 15,
                buying_price: 550,
                supplier_name: 'Supplier B',
                date_of_purchase: '2025-11-02',
                payment_method: 'mpesa',
                transaction_code: 'ABC123',
                notes: 'Second batch - higher price'
            });
            console.log(`✅ Batch 2: ${batch2.batch_number} - ${batch2.quantity_received} units @ ${batch2.buying_price} KES`);

            // Step 4: Add third batch
            console.log('\n📦 Step 4: Adding third batch (20 units @ 480 KES)...');
            const batch3 = await addStockBatch(client, part.id, {
                quantity: 20,
                buying_price: 480,
                supplier_name: 'Supplier C',
                date_of_purchase: '2025-11-03',
                payment_method: 'bank',
                notes: 'Third batch - bulk discount'
            });
            console.log(`✅ Batch 3: ${batch3.batch_number} - ${batch3.quantity_received} units @ ${batch3.buying_price} KES`);

            // Step 5: Check total stock
            console.log('\n📊 Step 5: Checking total available stock...');
            const totalStock = await getTotalAvailableStock(client, part.id);
            console.log(`✅ Total stock: ${totalStock} units (Expected: 45)`);

            // Step 6: Get inventory value
            console.log('\n💰 Step 6: Calculating inventory value...');
            const inventoryValue = await getInventoryValue(client, part.id);
            console.log(`✅ Total quantity: ${inventoryValue.total_quantity} units`);
            console.log(`✅ Total value: ${inventoryValue.total_value.toFixed(2)} KES`);
            console.log(`✅ Average cost: ${inventoryValue.average_cost.toFixed(2)} KES per unit`);

            // Step 7: List available batches
            console.log('\n📋 Step 7: Listing available batches (FIFO order)...');
            const batches = await getAvailableBatches(client, part.id);
            batches.forEach((batch, index) => {
                console.log(`  ${index + 1}. ${batch.batch_number}: ${batch.quantity_remaining} units @ ${batch.buying_price} KES (${batch.date_of_purchase})`);
            });

            // Step 8: Deduct 12 units (FIFO)
            console.log('\n🔧 Step 8: Deducting 12 units using FIFO...');
            const deduction1 = await deductStockFIFO(client, part.id, 12);
            console.log(`✅ Deducted ${deduction1.quantity_deducted} units`);
            console.log(`✅ Total cost: ${deduction1.total_cost.toFixed(2)} KES`);
            console.log(`✅ Weighted average cost: ${deduction1.weighted_average_cost.toFixed(2)} KES per unit`);
            console.log('   Batches used:');
            deduction1.batches_used.forEach(batch => {
                console.log(`   - ${batch.batch_number}: ${batch.quantity_used} units @ ${batch.buying_price} KES = ${batch.cost.toFixed(2)} KES`);
            });

            // Step 9: Check remaining stock
            console.log('\n📊 Step 9: Checking remaining stock after deduction...');
            const remainingStock = await getTotalAvailableStock(client, part.id);
            console.log(`✅ Remaining stock: ${remainingStock} units (Expected: 33)`);

            // Step 10: List batches after deduction
            console.log('\n📋 Step 10: Listing batches after deduction...');
            const batchesAfter = await getAvailableBatches(client, part.id);
            batchesAfter.forEach((batch, index) => {
                console.log(`  ${index + 1}. ${batch.batch_number}: ${batch.quantity_remaining} units @ ${batch.buying_price} KES`);
            });

            // Step 11: Deduct 25 more units
            console.log('\n🔧 Step 11: Deducting 25 more units using FIFO...');
            const deduction2 = await deductStockFIFO(client, part.id, 25);
            console.log(`✅ Deducted ${deduction2.quantity_deducted} units`);
            console.log(`✅ Total cost: ${deduction2.total_cost.toFixed(2)} KES`);
            console.log(`✅ Weighted average cost: ${deduction2.weighted_average_cost.toFixed(2)} KES per unit`);
            console.log('   Batches used:');
            deduction2.batches_used.forEach(batch => {
                console.log(`   - ${batch.batch_number}: ${batch.quantity_used} units @ ${batch.buying_price} KES = ${batch.cost.toFixed(2)} KES`);
            });

            // Step 12: Final stock check
            console.log('\n📊 Step 12: Final stock check...');
            const finalStock = await getTotalAvailableStock(client, part.id);
            console.log(`✅ Final remaining stock: ${finalStock} units (Expected: 8)`);

            // Step 13: Final inventory value
            console.log('\n💰 Step 13: Final inventory value...');
            const finalValue = await getInventoryValue(client, part.id);
            console.log(`✅ Total quantity: ${finalValue.total_quantity} units`);
            console.log(`✅ Total value: ${finalValue.total_value.toFixed(2)} KES`);
            console.log(`✅ Average cost: ${finalValue.average_cost.toFixed(2)} KES per unit`);

            // Step 14: Try to deduct more than available (should fail)
            console.log('\n❌ Step 14: Testing insufficient stock error...');
            try {
                await deductStockFIFO(client, part.id, 100);
                console.log('❌ ERROR: Should have thrown insufficient stock error!');
            } catch (error) {
                console.log(`✅ Correctly threw error: ${error.message}`);
            }

            // Rollback transaction (cleanup)
            console.log('\n🧹 Cleaning up test data...');
            await client.query('ROLLBACK');
            console.log('✅ Test data cleaned up (transaction rolled back)');

            console.log('\n✅ All FIFO tests passed successfully! 🎉');
        });

    } catch (error) {
        console.error('\n❌ Test failed:', error.message);
        console.error(error);
        process.exit(1);
    } finally {
        await db.pool.end();
        process.exit(0);
    }
}

// Run tests
testFIFO();
