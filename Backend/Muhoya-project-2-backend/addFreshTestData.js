/**
 * Add Fresh Test Data with Different Part Code
 * 
 * Uses part code "TEST-BP-1500" to avoid conflicts
 */

const db = require('./config/database');

const addFreshData = async () => {
    console.log('📦 Adding Fresh Test Data\n');
    console.log('='.repeat(60));

    try {
        await db.transaction(async (client) => {
            // Check if test part already exists
            const existing = await client.query(`
                SELECT id FROM parts WHERE part_code = 'TEST-BP-1500'
            `);

            if (existing.rows.length > 0) {
                console.log('\n⚠️  Test part already exists. Deleting...\n');
                await client.query(`DELETE FROM parts WHERE part_code = 'TEST-BP-1500'`);
            }

            // Create fresh part
            console.log('1️⃣  Creating Test Part: Brake Pads\n');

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
                'TEST-BP-1500',  // Different code to avoid conflicts
                'Test brake pads for FIFO testing',
                10000,
                11000,
                12000,
                0,
                5,
                'solid'
            ]);

            const part = partResult.rows[0];
            console.log(`✅ Part Created: ${part.part_name}`);
            console.log(`   Code: ${part.part_code}`);
            console.log(`   ID: ${part.id}`);

            // Add OLD batch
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

            // Add NEW batch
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

            // Verify
            const finalPart = await client.query('SELECT * FROM parts WHERE id = $1', [part.id]);
            const updated = finalPart.rows[0];

            const batches = await client.query(`
                SELECT batch_number, quantity_remaining, buying_price, date_of_purchase
                FROM part_batches WHERE part_id = $1
                ORDER BY date_of_purchase ASC
            `, [part.id]);

            console.log('\n4️⃣  Final State\n');
            console.log('Part Details:');
            console.log(`├─ Name: ${updated.part_name}`);
            console.log(`├─ Code: ${updated.part_code} 👈 Use this in frontend`);
            console.log(`└─ Stock: ${updated.stock_quantity} units`);
            console.log('');
            console.log('Current Prices:');
            console.log(`├─ Buying: KSh ${parseFloat(updated.buying_price).toLocaleString()}`);
            console.log(`├─ Selling (Clients): KSh ${parseFloat(updated.selling_price_clients).toLocaleString()}`);
            console.log(`└─ Selling (Orgs): KSh ${parseFloat(updated.selling_price_organizations).toLocaleString()}`);
            console.log('');
            console.log('Batches (FIFO order):');
            batches.rows.forEach((b, idx) => {
                const marker = idx === 0 ? '👈 OLDEST (used FIRST)' : '';
                console.log(`${idx + 1}. ${b.batch_number} ${marker}`);
                console.log(`   ├─ Qty: ${parseFloat(b.quantity_remaining)} units`);
                console.log(`   ├─ Price: KSh ${parseFloat(b.buying_price).toLocaleString()}`);
                console.log(`   └─ Date: ${b.date_of_purchase}`);
            });

            console.log('\n' + '='.repeat(60));
            console.log('\n✨ Test Data Ready!\n');
            console.log('📋 Summary:');
            console.log(`   Part: ${updated.part_name}`);
            console.log(`   Code: ${updated.part_code} 👈 IMPORTANT`);
            console.log('   Total: 5 units (1 @ 10k + 4 @ 20k)');
            console.log('');
            console.log('🧪 Test Now:');
            console.log('   1. Go to frontend');
            console.log('   2. Create service');
            console.log(`   3. Search for: "${updated.part_name}" or "${updated.part_code}"`);
            console.log('   4. Try 2 units → Should REJECT ❌');
            console.log('   5. Try 1 unit → Should WORK ✅');
            console.log('   6. Check prices → Should update to 20,000 ✅');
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

addFreshData();
