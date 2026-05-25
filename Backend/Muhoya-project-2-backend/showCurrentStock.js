/**
 * Show Current Stock Status
 * 
 * This script shows all parts with multiple batches and different prices
 */

const db = require('./config/database');

const showStock = async () => {
    console.log('📊 Current Stock Status\n');
    console.log('='.repeat(70));

    try {
        await db.transaction(async (client) => {
            // Find all parts with multiple batches
            console.log('\n🔍 Finding Parts with Multiple Batches...\n');

            const partsWithBatches = await client.query(`
                SELECT 
                    p.id,
                    p.part_code,
                    p.part_name,
                    p.buying_price,
                    p.selling_price_clients,
                    p.selling_price_organizations,
                    p.stock_quantity,
                    COUNT(pb.id) as batch_count,
                    COUNT(CASE WHEN pb.quantity_remaining > 0 THEN 1 END) as active_batches
                FROM parts p
                LEFT JOIN part_batches pb ON p.id = pb.part_id
                GROUP BY p.id
                HAVING COUNT(pb.id) > 0
                ORDER BY p.part_code
            `);

            if (partsWithBatches.rows.length === 0) {
                console.log('❌ No parts with batches found!\n');
                console.log('Run: node resetAndAddTestData.js to add test data\n');
                throw new Error('NO_DATA');
            }

            console.log(`✅ Found ${partsWithBatches.rows.length} part(s) with batches\n`);
            console.log('='.repeat(70) + '\n');

            // Show details for each part
            for (const part of partsWithBatches.rows) {
                console.log(`📦 Part: ${part.part_name} (Code: ${part.part_code})`);
                console.log('─'.repeat(70));
                console.log('');
                console.log('Current Status:');
                console.log(`├─ Total Stock: ${part.stock_quantity} units`);
                console.log(`├─ Total Batches: ${part.batch_count}`);
                console.log(`└─ Active Batches: ${part.active_batches}`);
                console.log('');
                console.log('Current Prices:');
                console.log(`├─ Buying Price: KSh ${parseFloat(part.buying_price).toLocaleString()}`);
                console.log(`├─ Selling (Clients): KSh ${parseFloat(part.selling_price_clients).toLocaleString()}`);
                console.log(`└─ Selling (Organizations): KSh ${parseFloat(part.selling_price_organizations).toLocaleString()}`);
                console.log('');

                // Get batches for this part
                const batches = await client.query(`
                    SELECT 
                        batch_number,
                        quantity_received,
                        quantity_remaining,
                        buying_price,
                        date_of_purchase,
                        supplier_name,
                        created_at
                    FROM part_batches
                    WHERE part_id = $1
                    ORDER BY date_of_purchase ASC, id ASC
                `, [part.id]);

                console.log(`Batches (${batches.rows.length} total, FIFO order):`);
                console.log('');

                batches.rows.forEach((batch, idx) => {
                    const isActive = parseFloat(batch.quantity_remaining) > 0;
                    const status = isActive ? '✅ Active' : '❌ Depleted';
                    const isOldest = idx === 0 && isActive;
                    const marker = isOldest ? '👈 OLDEST (will be used FIRST)' : '';

                    console.log(`${idx + 1}. ${batch.batch_number} ${status} ${marker}`);
                    console.log(`   ├─ Received: ${parseFloat(batch.quantity_received)} units`);
                    console.log(`   ├─ Remaining: ${parseFloat(batch.quantity_remaining)} units`);
                    console.log(`   ├─ Price: KSh ${parseFloat(batch.buying_price).toLocaleString()}`);
                    console.log(`   ├─ Date: ${batch.date_of_purchase}`);
                    console.log(`   └─ Supplier: ${batch.supplier_name || 'N/A'}`);
                    console.log('');
                });

                // Analyze batches
                const activeBatches = batches.rows.filter(b => parseFloat(b.quantity_remaining) > 0);
                const uniquePrices = [...new Set(activeBatches.map(b => parseFloat(b.buying_price)))];

                console.log('Analysis:');
                console.log(`├─ Active Batches: ${activeBatches.length}`);
                console.log(`├─ Unique Prices: ${uniquePrices.length}`);
                console.log(`└─ Has Different Prices: ${uniquePrices.length > 1 ? 'YES ✅' : 'NO'}`);
                console.log('');

                if (uniquePrices.length > 1) {
                    console.log('🎯 FIFO Test Scenarios:');
                    console.log('');

                    const oldestBatch = activeBatches[0];
                    const oldestQty = parseFloat(oldestBatch.quantity_remaining);
                    const oldestPrice = parseFloat(oldestBatch.buying_price);

                    const nextBatch = activeBatches[1];
                    const nextPrice = parseFloat(nextBatch.buying_price);

                    console.log(`   ❌ Scenario 1: Try using ${oldestQty + 1} units`);
                    console.log(`      → Should REJECT`);
                    console.log(`      → Reason: Would span 2 batches with different prices`);
                    console.log(`      → Batch 1: ${oldestQty} units @ KSh ${oldestPrice.toLocaleString()}`);
                    console.log(`      → Batch 2: 1 unit @ KSh ${nextPrice.toLocaleString()}`);
                    console.log('');

                    console.log(`   ✅ Scenario 2: Try using ${oldestQty} unit(s)`);
                    console.log(`      → Should ALLOW`);
                    console.log(`      → Uses only oldest batch @ KSh ${oldestPrice.toLocaleString()}`);
                    console.log(`      → After: Prices update to KSh ${nextPrice.toLocaleString()}`);
                    console.log('');

                    console.log(`   ✅ Scenario 3: After depletion, use any quantity`);
                    console.log(`      → Should ALLOW (only one batch remains)`);
                    console.log(`      → No warning`);
                    console.log('');
                } else if (activeBatches.length > 1) {
                    console.log('ℹ️  Multiple batches but SAME price');
                    console.log('   → FIFO will work but won\'t reject multi-batch usage');
                    console.log('   → All batches have price: KSh ' + uniquePrices[0].toLocaleString());
                    console.log('');
                } else if (activeBatches.length === 1) {
                    console.log('ℹ️  Only ONE active batch');
                    console.log('   → No FIFO rejection (single batch)');
                    console.log('   → Add another batch with different price to test');
                    console.log('');
                } else {
                    console.log('⚠️  NO active batches (all depleted)');
                    console.log('   → Add new stock to test');
                    console.log('');
                }

                console.log('='.repeat(70) + '\n');
            }

            // Summary
            const partsWithDifferentPrices = partsWithBatches.rows.filter(p => p.active_batches > 1);

            console.log('📋 Summary:\n');
            console.log(`Total parts with batches: ${partsWithBatches.rows.length}`);
            console.log(`Parts ready for FIFO testing: ${partsWithDifferentPrices.length}`);
            console.log('');

            if (partsWithDifferentPrices.length > 0) {
                console.log('✅ You have parts ready for testing!');
                console.log('   Go to frontend and create a service with these parts.');
            } else {
                console.log('⚠️  No parts with multiple active batches found.');
                console.log('   Run: node resetAndAddTestData.js to add test data');
            }
            console.log('');
            console.log('='.repeat(70) + '\n');

            throw new Error('DISPLAY_COMPLETE');
        });
    } catch (error) {
        if (error.message !== 'DISPLAY_COMPLETE' && error.message !== 'NO_DATA') {
            console.error('\n❌ Error:', error.message);
            console.error(error.stack);
        }
    }

    process.exit(0);
};

showStock();
