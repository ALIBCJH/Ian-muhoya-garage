/**
 * Reset and Add Fresh Test Data
 * 
 * This script:
 * 1. Deletes existing part with code 1500
 * 2. Adds fresh test data with proper batches
 */

const db = require('./config/database');

const resetAndAdd = async () => {
    console.log('🔄 Reset and Add Fresh Test Data\n');
    console.log('='.repeat(60));

    try {
        await db.transaction(async (client) => {
            // Step 1: Delete existing part
            console.log('\n1️⃣  Deleting Existing Part (Code: 1500)\n');

            const deleteResult = await client.query(`
                DELETE FROM parts WHERE part_code = '1500'
                RETURNING part_name
            `);

            if (deleteResult.rows.length > 0) {
                console.log(`✅ Deleted: ${deleteResult.rows[0].part_name}`);
            } else {
                console.log('ℹ️  No existing part found');
            }

            // Step 2: Create fresh part
            console.log('\n2️⃣  Creating Fresh Part: Brake Pads\n');

            const partResult = await client.query(`
                INSERT INTO parts (
                    part_name, part_code, description,
                    buying_price, selling_price_clients, selling_price_organizations,
                    stock_quantity, reorder_level, part_type
                )
                VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
                RETURNING *
            `, [
                'Brake Pads',
                '1500',
                'Toyota brake pads for FIFO testing',
                10000,  // Initial buying price
                11000,  // Selling to clients (10% markup)
                12000,  // Selling to orgs (20% markup)
                0,      // Will be updated by trigger
                5,
                'solid'
            ]);

            const part = partResult.rows[0];
            console.log(`✅ Part Created: ${part.part_name} (ID: ${part.id})`);

            // Step 3: Add OLD batch
            console.log('\n3️⃣  Adding OLD Batch (Lower Price)\n');

            await client.query(`
                INSERT INTO part_batches (
                    part_id, batch_number, quantity_received, quantity_remaining,
                    buying_price, supplier_name, date_of_purchase,
                    payment_method, transaction_code, notes
                )
                VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
            `, [
                part.id,
                'BATCH-OLD-2025-01-15',
                1,      // 1 unit
                1,
                10000,  // OLD price
                'Old Supplier Ltd',
                '2025-01-15',  // OLD date
                'cash',
                'TXN-OLD-001',
                'Old stock - lower price'
            ]);

            console.log('✅ OLD Batch Added:');
            console.log('   ├─ Quantity: 1 unit');
            console.log('   ├─ Price: KSh 10,000');
            console.log('   ├─ Date: 2025-01-15 (OLD)');
            console.log('   └─ Supplier: Old Supplier Ltd');

            // Step 4: Add NEW batch
            console.log('\n4️⃣  Adding NEW Batch (Higher Price)\n');

            await client.query(`
                INSERT INTO part_batches (
                    part_id, batch_number, quantity_received, quantity_remaining,
                    buying_price, supplier_name, date_of_purchase,
                    payment_method, transaction_code, notes
                )
                VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
            `, [
                part.id,
                'BATCH-NEW-2025-11-04',
                4,      // 4 units
                4,
                20000,  // NEW higher price (2x)
                'New Supplier Co',
                '2025-11-04',  // NEW date
                'mpesa',
                'TXN-NEW-002',
                'New stock - higher price'
            ]);

            console.log('✅ NEW Batch Added:');
            console.log('   ├─ Quantity: 4 units');
            console.log('   ├─ Price: KSh 20,000 (2x higher!)');
            console.log('   ├─ Date: 2025-11-04 (NEW)');
            console.log('   └─ Supplier: New Supplier Co');

            // Step 5: Verify final state
            console.log('\n5️⃣  Final State\n');

            const finalPart = await client.query('SELECT * FROM parts WHERE id = $1', [part.id]);
            const updated = finalPart.rows[0];

            const batches = await client.query(`
                SELECT batch_number, quantity_remaining, buying_price, date_of_purchase
                FROM part_batches
                WHERE part_id = $1
                ORDER BY date_of_purchase ASC
            `, [part.id]);

            console.log('Part Details:');
            console.log(`├─ Name: ${updated.part_name}`);
            console.log(`├─ Code: ${updated.part_code}`);
            console.log(`└─ Stock: ${updated.stock_quantity} units`);
            console.log('');
            console.log('Current Prices:');
            console.log(`├─ Buying: KSh ${parseFloat(updated.buying_price).toLocaleString()}`);
            console.log(`├─ Selling (Clients): KSh ${parseFloat(updated.selling_price_clients).toLocaleString()}`);
            console.log(`└─ Selling (Orgs): KSh ${parseFloat(updated.selling_price_organizations).toLocaleString()}`);
            console.log('');
            console.log('Batches (FIFO order):');
            batches.rows.forEach((b, idx) => {
                const marker = idx === 0 ? '👈 OLDEST (will be used FIRST)' : '';
                console.log(`${idx + 1}. ${b.batch_number} ${marker}`);
                console.log(`   ├─ Quantity: ${parseFloat(b.quantity_remaining)} units`);
                console.log(`   ├─ Price: KSh ${parseFloat(b.buying_price).toLocaleString()}`);
                console.log(`   └─ Date: ${b.date_of_purchase}`);
            });

            console.log('\n' + '='.repeat(60));
            console.log('\n✨ Fresh Test Data Ready!\n');
            console.log('📋 Summary:');
            console.log('   Part: Brake Pads (Code: 1500)');
            console.log('   Total Stock: 5 units (1 old + 4 new)');
            console.log('   Current Price: KSh 10,000 (oldest batch)');
            console.log('');
            console.log('   Batch 1: 1 unit @ KSh 10,000 (Jan 15) 👈 OLD');
            console.log('   Batch 2: 4 units @ KSh 20,000 (Nov 4) 👈 NEW');
            console.log('');
            console.log('🧪 Test Scenarios:');
            console.log('');
            console.log('   ❌ Scenario 1: Use 2 units');
            console.log('      → Should REJECT (spans 2 batches with different prices)');
            console.log('      → Error: "Cannot use 2 units. Would use stock from 2 batches..."');
            console.log('');
            console.log('   ✅ Scenario 2: Use 1 unit');
            console.log('      → Should ALLOW (uses only old batch)');
            console.log('      → Old batch depleted');
            console.log('      → Prices update to 20,000');
            console.log('');
            console.log('   ✅ Scenario 3: After depletion, use 2 units');
            console.log('      → Should ALLOW (only new batch remains)');
            console.log('      → No warning');
            console.log('');
            console.log('🎯 Go to frontend and test now!');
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

resetAndAdd();
