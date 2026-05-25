/**
 * Add Both Old and New Stock - Combined Script
 * 
 * This script adds both old and new stock in one go.
 */

const db = require('./config/database');

const addBothStocks = async () => {
    console.log('📦 Adding OLD and NEW Stock (Combined)\n');
    console.log('='.repeat(60));

    try {
        await db.transaction(async (client) => {
            // STEP 1: Create part with old stock
            console.log('\n1️⃣  Creating Part: Brake Pads (OLD Stock)\n');

            const partResult = await client.query(`
                INSERT INTO parts (
                    part_name, part_code, description,
                    buying_price, selling_price_clients, selling_price_organizations,
                    stock_quantity, reorder_level, part_type
                )
                VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
                RETURNING *
            `, [
                'Brake Pads', '1500', 'Toyota brake pads',
                10000, 11000, 12000, 0, 5, 'solid'
            ]);

            const part = partResult.rows[0];
            console.log(`✅ Part Created: ${part.part_name} (Code: ${part.part_code})`);

            // STEP 2: Add OLD batch
            console.log('\n2️⃣  Adding OLD Batch\n');

            await client.query(`
                INSERT INTO part_batches (
                    part_id, batch_number, quantity_received, quantity_remaining,
                    buying_price, supplier_name, date_of_purchase,
                    payment_method, transaction_code, notes
                )
                VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
            `, [
                part.id, 'BATCH-OLD-2025-01-15', 1, 1, 10000,
                'Old Supplier Ltd', '2025-01-15', 'cash', 'TXN-OLD-001',
                'Old stock - lower price'
            ]);

            console.log('✅ OLD Batch: 1 unit @ KSh 10,000 (Jan 15, 2025)');

            // STEP 3: Add NEW batch
            console.log('\n3️⃣  Adding NEW Batch\n');

            await client.query(`
                INSERT INTO part_batches (
                    part_id, batch_number, quantity_received, quantity_remaining,
                    buying_price, supplier_name, date_of_purchase,
                    payment_method, transaction_code, notes
                )
                VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
            `, [
                part.id, 'BATCH-NEW-2025-11-04', 4, 4, 20000,
                'New Supplier Co', '2025-11-04', 'mpesa', 'TXN-NEW-002',
                'New stock - higher price'
            ]);

            console.log('✅ NEW Batch: 4 units @ KSh 20,000 (Nov 4, 2025)');

            // STEP 4: Check final state
            const finalPart = await client.query('SELECT * FROM parts WHERE id = $1', [part.id]);
            const updated = finalPart.rows[0];

            const batches = await client.query(`
                SELECT batch_number, quantity_remaining, buying_price, date_of_purchase
                FROM part_batches
                WHERE part_id = $1
                ORDER BY date_of_purchase ASC
            `, [part.id]);

            console.log('\n4️⃣  Final Status\n');
            console.log('Part Prices:');
            console.log(`├─ Buying: KSh ${parseFloat(updated.buying_price).toLocaleString()}`);
            console.log(`├─ Selling (Clients): KSh ${parseFloat(updated.selling_price_clients).toLocaleString()}`);
            console.log(`├─ Selling (Orgs): KSh ${parseFloat(updated.selling_price_organizations).toLocaleString()}`);
            console.log(`└─ Stock: ${updated.stock_quantity} units\n`);

            console.log('Batches (FIFO order):');
            batches.rows.forEach((b, idx) => {
                const marker = idx === 0 ? '👈 OLDEST (used first)' : '';
                console.log(`${idx + 1}. ${b.batch_number} ${marker}`);
                console.log(`   ├─ Qty: ${parseFloat(b.quantity_remaining)} units`);
                console.log(`   ├─ Price: KSh ${parseFloat(b.buying_price).toLocaleString()}`);
                console.log(`   └─ Date: ${b.date_of_purchase}`);
            });

            console.log('\n' + '='.repeat(60));
            console.log('\n✨ Both Stocks Added Successfully!\n');
            console.log('📋 Summary:');
            console.log(`   Part: ${part.part_name} (Code: ${part.part_code})`);
            console.log(`   Total Stock: 5 units`);
            console.log(`   Current Price: KSh 10,000 (oldest batch)`);
            console.log('');
            console.log('🧪 Test Now:');
            console.log('   1. Go to frontend');
            console.log('   2. Create service with "Brake Pads" (1500)');
            console.log('   3. Try 2 units → Should REJECT ❌');
            console.log('   4. Try 1 unit → Should WORK ✅');
            console.log('   5. Check prices → Should update to 20,000 ✅');
            console.log('');
            console.log('='.repeat(60) + '\n');
        });

        process.exit(0);
    } catch (error) {
        console.error('\n❌ Error:', error.message);
        console.error(error.stack);
        process.exit(1);
    }
};

addBothStocks();
