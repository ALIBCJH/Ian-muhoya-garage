/**
 * Add Old Stock - Step 1
 * 
 * This script adds the initial/old stock for testing FIFO.
 * Run this first, then run addNewStock.js
 */

const db = require('./config/database');

const addOldStock = async () => {
    console.log('📦 Adding OLD Stock (Step 1 of 2)\n');
    console.log('='.repeat(60));

    try {
        await db.transaction(async (client) => {
            // Create part with old stock
            console.log('\n1️⃣  Creating Part: Brake Pads\n');

            const partResult = await client.query(`
                INSERT INTO parts (
                    part_name, 
                    part_code, 
                    description,
                    buying_price, 
                    selling_price_clients, 
                    selling_price_organizations,
                    stock_quantity, 
                    reorder_level, 
                    part_type
                )
                VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
                RETURNING *
            `, [
                'Brake Pads',           // part_name
                '1500',                 // part_code (your example)
                'Toyota brake pads',    // description
                10000,                  // buying_price (old price)
                11000,                  // selling_price_clients (10% markup)
                12000,                  // selling_price_organizations (20% markup)
                0,                      // stock_quantity (will be updated by trigger)
                5,                      // reorder_level
                'solid'                 // part_type
            ]);

            const part = partResult.rows[0];

            console.log('✅ Part Created:');
            console.log(`   Name: ${part.part_name}`);
            console.log(`   Code: ${part.part_code}`);
            console.log(`   ID: ${part.id}`);
            console.log('');
            console.log('   Initial Prices:');
            console.log(`   ├─ Buying: KSh ${part.buying_price.toLocaleString()}`);
            console.log(`   ├─ Selling (Clients): KSh ${part.selling_price_clients.toLocaleString()}`);
            console.log(`   └─ Selling (Organizations): KSh ${part.selling_price_organizations.toLocaleString()}`);
            console.log('');

            // Add old stock batch
            console.log('2️⃣  Adding OLD Stock Batch\n');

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
                'BATCH-OLD-2025-01-15',
                1,                      // quantity_received (1 unit)
                1,                      // quantity_remaining
                10000,                  // buying_price (old price)
                'Old Supplier Ltd',
                '2025-01-15',          // old date
                'cash',
                'TXN-OLD-001',
                'Old stock - lower price'
            ]);

            console.log('✅ OLD Batch Created:');
            console.log('   Batch Number: BATCH-OLD-2025-01-15');
            console.log('   Quantity: 1 unit');
            console.log('   Price: KSh 10,000');
            console.log('   Date: 2025-01-15 (OLD)');
            console.log('   Supplier: Old Supplier Ltd');
            console.log('');

            // Check part after old batch
            const afterOldBatch = await client.query('SELECT * FROM parts WHERE id = $1', [part.id]);
            const updatedPart = afterOldBatch.rows[0];

            console.log('3️⃣  Part Status After OLD Batch\n');
            console.log('   Current Prices:');
            console.log(`   ├─ Buying: KSh ${updatedPart.buying_price.toLocaleString()}`);
            console.log(`   ├─ Selling (Clients): KSh ${updatedPart.selling_price_clients.toLocaleString()}`);
            console.log(`   ├─ Selling (Organizations): KSh ${updatedPart.selling_price_organizations.toLocaleString()}`);
            console.log(`   └─ Stock Quantity: ${updatedPart.stock_quantity} unit`);
            console.log('');

            // Show batches
            const batches = await client.query(`
                SELECT batch_number, quantity_remaining, buying_price, date_of_purchase
                FROM part_batches
                WHERE part_id = $1
                ORDER BY date_of_purchase ASC
            `, [part.id]);

            console.log('   Available Batches (FIFO order):');
            batches.rows.forEach((b, idx) => {
                console.log(`   ${idx + 1}. ${b.batch_number}`);
                console.log(`      ├─ Quantity: ${b.quantity_remaining} unit`);
                console.log(`      ├─ Price: KSh ${parseFloat(b.buying_price).toLocaleString()}`);
                console.log(`      └─ Date: ${b.date_of_purchase}`);
            });
            console.log('');

            console.log('='.repeat(60));
            console.log('\n✨ OLD Stock Added Successfully!\n');
            console.log('📋 Summary:');
            console.log(`   Part Code: ${part.part_code}`);
            console.log(`   Part Name: ${part.part_name}`);
            console.log(`   Total Stock: 1 unit`);
            console.log(`   Current Price: KSh 10,000`);
            console.log('');
            console.log('🎯 Next Steps:');
            console.log('   1. Run: node addNewStock.js');
            console.log('   2. This will add NEW stock with HIGHER price (KSh 20,000)');
            console.log('   3. Then test FIFO in the frontend');
            console.log('');
            console.log('='.repeat(60));
            console.log('');
        });

        process.exit(0);
    } catch (error) {
        console.error('\n❌ Error adding old stock:', error.message);
        console.error(error.stack);
        process.exit(1);
    }
};

// Run the script
addOldStock();
