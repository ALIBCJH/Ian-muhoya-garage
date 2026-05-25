/**
 * Sync Stock Quantities
 * 
 * Fixes mismatches between parts.stock_quantity and sum of batch quantities
 */

const db = require('./config/database');

const sync = async () => {
  console.log('\n🔄 Syncing Stock Quantities...\n');
  console.log('='.repeat(70));

  try {
    const client = await db.pool.connect();

    try {
      // Update all parts stock_quantity to match batch totals
      const result = await client.query(`
        UPDATE parts p
        SET stock_quantity = (
          SELECT COALESCE(SUM(pb.quantity_remaining), 0)
          FROM part_batches pb
          WHERE pb.part_id = p.id
        )
        WHERE p.part_code LIKE 'PRT-%'
        RETURNING p.part_code, p.part_name, p.stock_quantity
      `);

      console.log(`\n✅ Updated ${result.rows.length} parts:\n`);
      
      result.rows.forEach(part => {
        console.log(`   ${part.part_code} - ${part.part_name}: ${part.stock_quantity}`);
      });

      // Verify the sync
      console.log('\n' + '='.repeat(70));
      console.log('🔍 Verifying sync...\n');

      const verifyResult = await client.query(`
        SELECT 
          p.part_code,
          p.stock_quantity,
          COALESCE(SUM(pb.quantity_remaining), 0) as batch_stock
        FROM parts p
        LEFT JOIN part_batches pb ON p.id = pb.part_id
        WHERE p.part_code LIKE 'PRT-%'
        GROUP BY p.id, p.part_code, p.stock_quantity
        HAVING ABS(p.stock_quantity - COALESCE(SUM(pb.quantity_remaining), 0)) > 0.01
      `);

      if (verifyResult.rows.length === 0) {
        console.log('✅ All stock quantities are now in sync!\n');
      } else {
        console.log(`⚠️  Still ${verifyResult.rows.length} mismatches:\n`);
        verifyResult.rows.forEach(part => {
          console.log(`   ${part.part_code}: Stock=${part.stock_quantity}, Batch=${part.batch_stock}`);
        });
      }

      console.log('='.repeat(70) + '\n');

    } finally {
      client.release();
    }

    process.exit(0);
  } catch (err) {
    console.error('\n❌ Sync failed:', err.message);
    console.error(err.stack);
    process.exit(1);
  }
};

sync();
