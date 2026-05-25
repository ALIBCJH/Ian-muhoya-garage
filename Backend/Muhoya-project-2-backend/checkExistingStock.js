/**
 * Check Existing Stock for Part Code 1500
 */

const db = require('./config/database');

const checkStock = async () => {
    console.log('🔍 Checking Existing Stock for Part Code 1500\n');
    console.log('='.repeat(60));

    try {
        await db.transaction(async (client) => {
            // Find part
            const partResult = await client.query(`
                SELECT * FROM parts WHERE part_code = '1500'
            `);

            if (partResult.rows.length === 0) {
                console.log('\n❌ No part found with code 1500\n');
                return;
            }

            const part = partResult.rows[0];

            console.log('\n✅ Part Found:\n');
            console.log(`Name: ${part.part_name}`);
            console.log(`Code: ${part.part_code}`);
            console.log(`ID: ${part.id}`);
            console.log('');
            console.log('Current Prices:');
            console.log(`├─ Buying: KSh ${parseFloat(part.buying_price).toLocaleString()}`);
            console.log(`├─ Selling (Clients): KSh ${parseFloat(part.selling_price_clients).toLocaleString()}`);
            console.log(`├─ Selling (Organizations): KSh ${parseFloat(part.selling_price_organizations).toLocaleString()}`);
            console.log(`└─ Stock Quantity: ${part.stock_quantity} units`);
            console.log('');

            // Get batches
            const batchesResult = await client.query(`
                SELECT 
                    batch_number,
                    quantity_received,
                    quantity_remaining,
                    buying_price,
                    date_of_purchase,
                    supplier_name
                FROM part_batches
                WHERE part_id = $1
                ORDER BY date_of_purchase ASC, id ASC
            `, [part.id]);

            if (batchesResult.rows.length === 0) {
                console.log('⚠️  No batches found for this part!\n');
                console.log('This means the part exists but has no batch history.');
                console.log('You should delete this part and run the test script again.\n');
            } else {
                console.log(`Batches (${batchesResult.rows.length} total):\n`);

                batchesResult.rows.forEach((b, idx) => {
                    const isActive = parseFloat(b.quantity_remaining) > 0;
                    const status = isActive ? '✅ Active' : '❌ Depleted';
                    const marker = idx === 0 && isActive ? '👈 OLDEST (will be used first)' : '';

                    console.log(`${idx + 1}. ${b.batch_number} ${status} ${marker}`);
                    console.log(`   ├─ Received: ${parseFloat(b.quantity_received)} units`);
                    console.log(`   ├─ Remaining: ${parseFloat(b.quantity_remaining)} units`);
                    console.log(`   ├─ Price: KSh ${parseFloat(b.buying_price).toLocaleString()}`);
                    console.log(`   ├─ Date: ${b.date_of_purchase}`);
                    console.log(`   └─ Supplier: ${b.supplier_name || 'N/A'}`);
                    console.log('');
                });

                // Check if multiple batches with different prices
                const activeBatches = batchesResult.rows.filter(b => parseFloat(b.quantity_remaining) > 0);
                const uniquePrices = [...new Set(activeBatches.map(b => parseFloat(b.buying_price)))];

                console.log('Analysis:');
                console.log(`├─ Active batches: ${activeBatches.length}`);
                console.log(`├─ Unique prices: ${uniquePrices.length}`);
                console.log(`└─ Different prices: ${uniquePrices.length > 1 ? 'YES ✅' : 'NO'}`);
                console.log('');

                if (uniquePrices.length > 1) {
                    console.log('🎯 Perfect for FIFO testing!');
                    console.log('   This part has multiple batches with different prices.');
                    console.log('');
                    console.log('Test Scenarios:');

                    // Calculate how many units from first batch
                    const firstBatch = activeBatches[0];
                    const firstBatchQty = parseFloat(firstBatch.quantity_remaining);

                    console.log(`   1. Try using ${firstBatchQty + 1} units → Should REJECT ❌`);
                    console.log(`      (Would span multiple batches with different prices)`);
                    console.log('');
                    console.log(`   2. Try using ${firstBatchQty} unit(s) → Should WORK ✅`);
                    console.log(`      (Uses only oldest batch)`);
                    console.log('');
                    console.log(`   3. After depletion, prices should update to: KSh ${parseFloat(activeBatches[1].buying_price).toLocaleString()}`);
                } else if (activeBatches.length > 1) {
                    console.log('ℹ️  Multiple batches but SAME price');
                    console.log('   FIFO will work but won\'t reject multi-batch usage.');
                } else {
                    console.log('ℹ️  Only one active batch');
                    console.log('   Need to add another batch with different price to test FIFO rejection.');
                }
            }

            console.log('\n' + '='.repeat(60));
            console.log('\n💡 Options:\n');
            console.log('1. Test with existing data (if multiple batches with different prices)');
            console.log('2. Delete this part and run addBothStocks.js again');
            console.log('3. Add a new batch with different price to existing part');
            console.log('');
            console.log('To delete this part:');
            console.log('   DELETE FROM parts WHERE part_code = \'1500\';');
            console.log('');
            console.log('='.repeat(60) + '\n');

            throw new Error('CHECK_COMPLETE');
        });
    } catch (error) {
        if (error.message !== 'CHECK_COMPLETE') {
            console.error('\n❌ Error:', error.message);
        }
    }

    process.exit(0);
};

checkStock();
