/**
 * Add New Stock - Step 2
 * 
 * This script adds NEW stock with the SAME part code but DIFFERENT (higher) price.
 * Run this AFTER addOldStock.js
 */

const db = require('./config/database');

const addNewStock = async () => {
    console.log('📦 Adding NEW Stock (Step 2 of 2)\n');
    console.log('='.repeat(60));

    try {
        await db.transaction(async (client) => {
            // Find existing part by code
            console.log('\n1️⃣  Finding Existing Part (Code: 1500)\n');

            const existingPart = await client.query(`
                SELECT * FROM parts 
                WHERE part_code = $1
            `, ['1500']);

            if (existingPart.rows.length === 0) {
                throw new Error('Part with code 1500 not found! Run addOldStock.js first.');
            }

            const part = existingPart.rows[0];

            console.log('✅ Part Found:');
            console.log(`   Name: ${part.part_name}`);
            console.log(`   Code: ${part.part_code}`);
            console.log(`   ID: ${part.id}`);
            console.log('');
            console.log('   Current Prices (Before NEW stock):');
            console.log(`   ├─ Buying: KSh ${parseFloat(part.buying_price).toLocaleString()}`);
            console.log(`   ├─ Selling (Clients): KSh ${parseFloat(part.selling_price_clients).toLocaleString()}`);
            console.log(`   ├─ Selling (Organizations): KSh ${parseFloat(part.selling_price_organizations).toLocaleString()}`);
            console.log(`   └─ Stock Quantity: ${part.stock_quantity} unit(s)`);
            console.log('');

            // Add new stock batch with HIGHER price
            console.log('2️⃣  Adding NEW Stock Batch (HIGHER PRICE)\n');

            await client.query(`
                INSERT INTO part_batches (
                    part_id, 
                    batch_number, 
                    quantity_received, 
                    quantity_remaining,
                    buying_price, 
                    supplier_name, 
                    date_of_purchase,
                    payment_method, 
                    transaction_code, 
                    notes
                )
                VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
            `, [
                part.id,
                'BATCH-NEW-2025-11-04',
                4,                      // quantity_received (4 units)
                4,                      // quantity_remaining
                20000,                  // buying_price (NEW HIGHER price - 2x)
                'New Supplier Co',
                '2025-11-04',          // new date (later)
                'mpesa',
                'TXN-NEW-002',
                'New stock - higher price'
            ]);

            console.log('✅ NEW Batch Created:');
            console.log('   Batch Number: BATCH-NEW-2025-11-04');
            console.log('   Quantity: 4 units');
            console.log('   Price: KSh 20,000 (2x higher!)');
            console.log('   Date: 2025-11-04 (NEW)');
            console.log('   Supplier: New Supplier Co');
            console.log('');

            // Check part after new batch
            const afterNewBatch = await client.query('SELECT * FROM parts WHERE id = $1', [part.id]);
            const updatedPart = afterNewBatch.rows[0];

            console.log('3️⃣  Part Status After NEW Batch\n');
            console.log('   Current Prices:');
            console.log(`   ├─ Buying: KSh ${parseFloat(updatedPart.buying_price).toLocaleString()}`);
            console.log(`   ├─ Selling (Clients): KSh ${parseFloat(updatedPart.selling_price_clients).toLocaleString()}`);
            console.log(`   ├─ Selling (Organizations): KSh ${parseFloat(updatedPart.selling_price_organizations).toLocaleString()}`);
            console.log(`   └─ Stock Quantity: ${updatedPart.stock_quantity} units`);
            console.log('');

            if (parseFloat(updatedPart.buying_price) === 10000) {
                console.log('   ✅ CORRECT: Buying price still 10,000 (oldest batch)');
            } else {
                console.log('   ⚠️  WARNING: Buying price changed! Should be 10,000 (oldest batch)');
            }
            console.log('');

            // Show all batches in FIFO order
            const batches = await client.query(`
                SELECT batch_number, quantity_remaining, buying_price, date_of_purchase
                FROM part_batches
                WHERE part_id = $1
                ORDER BY date_of_purchase ASC, id ASC
            `, [part.id]);

            console.log('   Available Batches (FIFO order):');
            batches.rows.forEach((b, idx) => {
                const isOldest = idx === 0;
                const marker = isOldest ? '👈 OLDEST (will be used first)' : '';
                console.log(`   ${idx + 1}. ${b.batch_number} ${marker}`);
                console.log(`      ├─ Quantity: ${parseFloat(b.quantity_remaining)} unit(s)`);
                console.log(`      ├─ Price: KSh ${parseFloat(b.buying_price).toLocaleString()}`);
                console.log(`      └─ Date: ${b.date_of_purchase}`);
            });
            console.log('');

            console.log('='.repeat(60));
            console.log('\n✨ NEW Stock Added Successfully!\n');
            console.log('📋 Summary:');
            console.log(`   Part Code: ${part.part_code}`);
            console.log(`   Part Name: ${part.part_name}`);
            console.log(`   Total Stock: ${updatedPart.stock_quantity} units (1 old + 4 new)`);
            console.log(`   Current Buying Price: KSh ${parseFloat(updatedPart.buying_price).toLocaleString()} (oldest batch)`);
            console.log('');
            console.log('   Batch 1 (OLD): 1 unit @ KSh 10,000 👈 Will be used FIRST');
            console.log('   Batch 2 (NEW): 4 units @ KSh 20,000');
            console.log('');
            console.log('🧪 Test Scenarios:');
            console.log('');
            console.log('   Scenario 1: Use 2 units');
            console.log('   ❌ Should REJECT - spans 2 batches with different prices');
            console.log('   Error: "Cannot use 2 units. Would use stock from 2 batches..."');
            console.log('');
            console.log('   Scenario 2: Use 1 unit');
            console.log('   ✅ Should ALLOW - uses only Batch 1 (old stock)');
            console.log('   Result: Batch 1 depleted, prices update to 20,000');
            console.log('');
            console.log('   Scenario 3: After using 1 unit, use 2 more');
            console.log('   ✅ Should ALLOW - only Batch 2 remains (single batch)');
            console.log('   Result: 2 units deducted from Batch 2');
            console.log('');
            console.log('🎯 Next Steps:');
            console.log('   1. Go to frontend');
            console.log('   2. Create a service');
            console.log('   3. Try to use 2 units → Should be REJECTED ❌');
            console.log('   4. Change to 1 unit → Should WORK ✅');
            console.log('   5. Check prices updated to 20,000 ✅');
            console.log('');
            console.log('='.repeat(60));
            console.log('');
        });

        process.exit(0);
    } catch (error) {
        console.error('\n❌ Error adding new stock:', error.message);

        if (error.message.includes('not found')) {
            console.error('\n💡 Tip: Run addOldStock.js first!\n');
        }

        console.error(error.stack);
        process.exit(1);
    }
};

// Run the script
addNewStock();
