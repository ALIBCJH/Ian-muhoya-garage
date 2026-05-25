/**
 * Add Test FIFO Data
 * 
 * This script adds test data to verify FIFO is working correctly.
 */

const db = require('./config/database');

const addTestData = async () => {
    console.log('🧪 Adding Test FIFO Data\n');

    try {
        await db.transaction(async (client) => {
            // Create test part
            console.log('1️⃣  Creating test part: Brake Pads\n');

            const partResult = await client.query(`
                INSERT INTO parts (
                    part_name, part_code, description,
                    buying_price, selling_price_clients, selling_price_organizations,
                    stock_quantity, reorder_level, part_type
                )
                VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
                RETURNING *
            `, [
                'Test Brake Pads',
                'TEST-BP-001',
                'Test brake pads for FIFO verification',
                2000,  // Initial buying price
                2200,  // Selling to clients (10% markup)
                2400,  // Selling to orgs (20% markup)
                0,     // Will be updated by trigger
                5,
                'solid'
            ]);

            const part = partResult.rows[0];
            console.log(`✅ Part created: ${part.part_name} (ID: ${part.id})`);
            console.log(`   Code: ${part.part_code}`);
            console.log(`   Initial prices: Buy=${part.buying_price}, Sell(C)=${part.selling_price_clients}, Sell(O)=${part.selling_price_organizations}\n`);

            // Add first batch (old stock - lower price)
            console.log('2️⃣  Adding Batch 1 (Old Stock)\n');

            await client.query(`
                INSERT INTO part_batches (
                    part_id, batch_number, quantity_received, quantity_remaining,
                    buying_price, supplier_name, date_of_purchase,
                    payment_method, transaction_code, notes
                )
                VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
            `, [
                part.id,
                'BATCH-OLD-001',
                1,  // 1 unit
                1,
                2000,  // Old price
                'Old Supplier',
                '2025-01-01',
                'cash',
                'TXN-001',
                'Old stock batch'
            ]);

            console.log('✅ Batch 1 created:');
            console.log('   - Quantity: 1 unit');
            console.log('   - Price: 2000 KES');
            console.log('   - Date: 2025-01-01\n');

            // Check part after first batch
            const afterBatch1 = await client.query('SELECT * FROM parts WHERE id = $1', [part.id]);
            console.log('📊 Part after Batch 1:');
            console.log(`   - buying_price: ${afterBatch1.rows[0].buying_price} (should be 2000)`);
            console.log(`   - selling_price_clients: ${afterBatch1.rows[0].selling_price_clients} (should be 2200)`);
            console.log(`   - stock_quantity: ${afterBatch1.rows[0].stock_quantity} (should be 1)\n`);

            // Add second batch (new stock - higher price)
            console.log('3️⃣  Adding Batch 2 (New Stock - Higher Price)\n');

            await client.query(`
                INSERT INTO part_batches (
                    part_id, batch_number, quantity_received, quantity_remaining,
                    buying_price, supplier_name, date_of_purchase,
                    payment_method, transaction_code, notes
                )
                VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
            `, [
                part.id,
                'BATCH-NEW-002',
                4,  // 4 units
                4,
                12000,  // New higher price (6x increase)
                'New Supplier',
                '2025-11-04',
                'mpesa',
                'TXN-002',
                'New stock batch'
            ]);

            console.log('✅ Batch 2 created:');
            console.log('   - Quantity: 4 units');
            console.log('   - Price: 12000 KES (6x increase)');
            console.log('   - Date: 2025-11-04\n');

            // Check part after second batch
            const afterBatch2 = await client.query('SELECT * FROM parts WHERE id = $1', [part.id]);
            console.log('📊 Part after Batch 2:');
            console.log(`   - buying_price: ${afterBatch2.rows[0].buying_price} (should still be 2000 - oldest batch)`);
            console.log(`   - selling_price_clients: ${afterBatch2.rows[0].selling_price_clients} (should still be 2200)`);
            console.log(`   - stock_quantity: ${afterBatch2.rows[0].stock_quantity} (should be 5)\n`);

            // Verify FIFO order
            console.log('4️⃣  Verifying FIFO Order\n');

            const batches = await client.query(`
                SELECT batch_number, quantity_remaining, buying_price, date_of_purchase
                FROM part_batches
                WHERE part_id = $1
                ORDER BY date_of_purchase ASC, id ASC
            `, [part.id]);

            console.log('Batches in FIFO order:');
            batches.rows.forEach((b, idx) => {
                console.log(`   ${idx + 1}. ${b.batch_number}: ${b.quantity_remaining} units @ ${b.buying_price} KES (${b.date_of_purchase})`);
            });
            console.log('');

            // Summary
            console.log('='.repeat(60));
            console.log('\n✨ Test Data Created Successfully!\n');
            console.log('📋 Summary:');
            console.log(`   Part: ${part.part_code} - ${part.part_name}`);
            console.log(`   Total Stock: 5 units (1 old + 4 new)`);
            console.log(`   Current Buying Price: ${afterBatch2.rows[0].buying_price} KES (oldest batch)`);
            console.log(`   Batch 1: 1 unit @ 2000 KES (will be used first - FIFO)`);
            console.log(`   Batch 2: 4 units @ 12000 KES (will be used after Batch 1)`);
            console.log('');
            console.log('🧪 Next Steps:');
            console.log('   1. Go to frontend and create a service');
            console.log('   2. Use 1 unit of this part');
            console.log('   3. Check if buying_price updates to 12000');
            console.log('   4. Check if selling prices update proportionally');
            console.log('');
            console.log('Expected after using 1 unit:');
            console.log('   - buying_price: 12000 (new oldest batch)');
            console.log('   - selling_price_clients: 13200 (12000 × 1.1)');
            console.log('   - selling_price_organizations: 14400 (12000 × 1.2)');
            console.log('   - stock_quantity: 4');
            console.log('');
            console.log('='.repeat(60));
            console.log('');
        });

        process.exit(0);
    } catch (error) {
        console.error('\n❌ Error adding test data:', error.message);
        console.error(error.stack);
        process.exit(1);
    }
};

// Run the script
addTestData();
