/**
 * FIFO Diagnostic Script
 * 
 * This script checks the current state of your FIFO implementation
 * and identifies what's not working.
 */

const db = require('./config/database');

const diagnose = async () => {
    console.log('🔍 FIFO System Diagnostic\n');
    console.log('='.repeat(60));

    try {
        await db.transaction(async (client) => {
            // 1. Check if triggers exist
            console.log('\n1️⃣  CHECKING TRIGGERS\n');

            const triggers = await client.query(`
                SELECT trigger_name, event_manipulation, event_object_table
                FROM information_schema.triggers
                WHERE event_object_table = 'part_batches'
                ORDER BY trigger_name
            `);

            if (triggers.rows.length === 0) {
                console.log('❌ NO TRIGGERS FOUND!');
                console.log('   You need to run: node runStockSyncTriggersMigration.js');
                console.log('   And: node runBuyingPriceSyncMigration.js\n');
            } else {
                console.log(`✅ Found ${triggers.rows.length} triggers:`);
                triggers.rows.forEach(t => {
                    console.log(`   - ${t.trigger_name} (${t.event_manipulation})`);
                });
                console.log('');
            }

            // 2. Check part_batches table structure
            console.log('2️⃣  CHECKING PART_BATCHES TABLE\n');

            const batchesExist = await client.query(`
                SELECT EXISTS (
                    SELECT FROM information_schema.tables 
                    WHERE table_name = 'part_batches'
                )
            `);

            if (batchesExist.rows[0].exists) {
                console.log('✅ part_batches table exists');

                const batchCount = await client.query('SELECT COUNT(*) FROM part_batches');
                console.log(`   Total batches: ${batchCount.rows[0].count}`);

                const activeBatches = await client.query('SELECT COUNT(*) FROM part_batches WHERE quantity_remaining > 0');
                console.log(`   Active batches: ${activeBatches.rows[0].count}\n`);
            } else {
                console.log('❌ part_batches table does NOT exist!');
                console.log('   You need to create it first.\n');
            }

            // 3. Check for parts with multiple batches
            console.log('3️⃣  CHECKING PARTS WITH MULTIPLE BATCHES\n');

            const multipleBatches = await client.query(`
                SELECT 
                    p.id,
                    p.part_code,
                    p.part_name,
                    p.buying_price as parts_buying_price,
                    p.selling_price_clients,
                    p.stock_quantity,
                    COUNT(pb.id) as batch_count,
                    SUM(pb.quantity_remaining) as total_batch_qty
                FROM parts p
                LEFT JOIN part_batches pb ON p.id = pb.part_id AND pb.quantity_remaining > 0
                GROUP BY p.id
                HAVING COUNT(pb.id) > 1
                ORDER BY COUNT(pb.id) DESC
                LIMIT 5
            `);

            if (multipleBatches.rows.length === 0) {
                console.log('ℹ️  No parts with multiple batches found');
                console.log('   This is normal if you just started.\n');
            } else {
                console.log(`Found ${multipleBatches.rows.length} parts with multiple batches:\n`);
                multipleBatches.rows.forEach(p => {
                    console.log(`   ${p.part_code} - ${p.part_name}`);
                    console.log(`   └─ ${p.batch_count} batches, Total qty: ${p.total_batch_qty}`);
                    console.log(`   └─ Parts table: buying=${p.parts_buying_price}, stock=${p.stock_quantity}\n`);
                });
            }

            // 4. Check for inconsistencies
            console.log('4️⃣  CHECKING FOR INCONSISTENCIES\n');

            const inconsistencies = await client.query(`
                SELECT 
                    p.id,
                    p.part_code,
                    p.part_name,
                    p.stock_quantity as parts_stock,
                    COALESCE(SUM(pb.quantity_remaining), 0) as batches_stock,
                    p.buying_price as parts_buying,
                    (
                        SELECT pb2.buying_price
                        FROM part_batches pb2
                        WHERE pb2.part_id = p.id AND pb2.quantity_remaining > 0
                        ORDER BY pb2.date_of_purchase ASC, pb2.id ASC
                        LIMIT 1
                    ) as oldest_batch_buying
                FROM parts p
                LEFT JOIN part_batches pb ON p.id = pb.part_id
                GROUP BY p.id
                HAVING 
                    p.stock_quantity != COALESCE(SUM(pb.quantity_remaining), 0)
                    OR (
                        p.buying_price != (
                            SELECT pb2.buying_price
                            FROM part_batches pb2
                            WHERE pb2.part_id = p.id AND pb2.quantity_remaining > 0
                            ORDER BY pb2.date_of_purchase ASC, pb2.id ASC
                            LIMIT 1
                        )
                        AND EXISTS (
                            SELECT 1 FROM part_batches pb3
                            WHERE pb3.part_id = p.id AND pb3.quantity_remaining > 0
                        )
                    )
                LIMIT 10
            `);

            if (inconsistencies.rows.length === 0) {
                console.log('✅ No inconsistencies found! All data is in sync.\n');
            } else {
                console.log(`⚠️  Found ${inconsistencies.rows.length} inconsistencies:\n`);
                inconsistencies.rows.forEach(p => {
                    console.log(`   ${p.part_code} - ${p.part_name}`);
                    if (p.parts_stock != p.batches_stock) {
                        console.log(`   └─ ❌ Stock mismatch: parts=${p.parts_stock}, batches=${p.batches_stock}`);
                    }
                    if (p.parts_buying != p.oldest_batch_buying && p.oldest_batch_buying) {
                        console.log(`   └─ ❌ Price mismatch: parts=${p.parts_buying}, oldest_batch=${p.oldest_batch_buying}`);
                    }
                    console.log('');
                });
            }

            // 5. Show sample part with batches
            console.log('5️⃣  SAMPLE PART WITH BATCHES\n');

            const samplePart = await client.query(`
                SELECT 
                    p.id,
                    p.part_code,
                    p.part_name,
                    p.buying_price,
                    p.selling_price_clients,
                    p.selling_price_organizations,
                    p.stock_quantity
                FROM parts p
                WHERE EXISTS (
                    SELECT 1 FROM part_batches WHERE part_id = p.id
                )
                LIMIT 1
            `);

            if (samplePart.rows.length > 0) {
                const part = samplePart.rows[0];
                console.log(`Part: ${part.part_code} - ${part.part_name}`);
                console.log(`├─ Buying Price: ${part.buying_price}`);
                console.log(`├─ Selling (Clients): ${part.selling_price_clients}`);
                console.log(`├─ Selling (Orgs): ${part.selling_price_organizations}`);
                console.log(`└─ Stock Quantity: ${part.stock_quantity}\n`);

                const batches = await client.query(`
                    SELECT 
                        batch_number,
                        quantity_received,
                        quantity_remaining,
                        buying_price,
                        date_of_purchase
                    FROM part_batches
                    WHERE part_id = $1
                    ORDER BY date_of_purchase ASC, id ASC
                `, [part.id]);

                console.log('Batches (FIFO order):');
                batches.rows.forEach((b, idx) => {
                    const status = b.quantity_remaining > 0 ? '✅ Active' : '❌ Depleted';
                    console.log(`${idx + 1}. ${b.batch_number} - ${status}`);
                    console.log(`   ├─ Received: ${b.quantity_received}`);
                    console.log(`   ├─ Remaining: ${b.quantity_remaining}`);
                    console.log(`   ├─ Price: ${b.buying_price}`);
                    console.log(`   └─ Date: ${b.date_of_purchase}`);
                });
                console.log('');
            } else {
                console.log('ℹ️  No parts with batches found yet.\n');
            }

            // 6. Recommendations
            console.log('='.repeat(60));
            console.log('\n📋 RECOMMENDATIONS\n');

            if (triggers.rows.length === 0) {
                console.log('🔴 CRITICAL: Run migrations first!');
                console.log('   1. node runStockSyncTriggersMigration.js');
                console.log('   2. node runBuyingPriceSyncMigration.js\n');
            } else if (inconsistencies.rows.length > 0) {
                console.log('🟡 WARNING: Data is out of sync!');
                console.log('   Run: node runBuyingPriceSyncMigration.js');
                console.log('   This will sync all existing data.\n');
            } else {
                console.log('🟢 GOOD: System looks healthy!');
                console.log('   Triggers are installed and data is in sync.\n');
            }

            console.log('='.repeat(60));
            console.log('');

            // Don't commit - just diagnose
            throw new Error('DIAGNOSTIC_COMPLETE');
        });
    } catch (error) {
        if (error.message !== 'DIAGNOSTIC_COMPLETE') {
            console.error('\n❌ Error during diagnostic:', error.message);
        }
    }

    process.exit(0);
};

// Run diagnostic
diagnose();
