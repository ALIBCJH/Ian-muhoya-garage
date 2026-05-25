const db = require('./config/database');

async function cleanupOrphanParts() {
  console.log('🧹 Cleaning up orphan parts with residual stock');
  console.log('='.repeat(60));

  try {
    console.log('\n🔌 Waking up database connection...');
    await db.wakeUpDatabase(5);

    // Find all parts that still have stock > 0
    const partsWithStock = await db.query(
      `SELECT id, part_name, part_code, stock_quantity FROM parts WHERE stock_quantity > 0`
    );

    if (partsWithStock.rows.length === 0) {
      console.log('\n✅ No parts with residual stock found. Nothing to do.');
      return;
    }

    console.log(`\nFound ${partsWithStock.rows.length} part(s) with stock > 0:\n`);

    let deletedCount = 0;
    let zeroedCount = 0;

    for (const part of partsWithStock.rows) {
      // Check if this part is referenced in any service
      const usageCheck = await db.query(
        `SELECT COUNT(*) as count FROM service_parts WHERE part_id = $1`,
        [part.id]
      );
      const usageCount = parseInt(usageCheck.rows[0].count);

      if (usageCount === 0) {
        // No service history — safe to delete entirely
        await db.query(`DELETE FROM parts WHERE id = $1`, [part.id]);
        console.log(`   🗑️  DELETED  "${part.part_name}" (${part.part_code}) — no service history`);
        deletedCount++;
      } else {
        // Has service records — just zero out the residual stock
        await db.query(`UPDATE parts SET stock_quantity = 0 WHERE id = $1`, [part.id]);
        console.log(`   ✅ ZEROED   "${part.part_name}" (${part.part_code}) — used in ${usageCount} service(s)`);
        zeroedCount++;
      }
    }

    console.log('\n' + '='.repeat(60));
    console.log('✅ CLEANUP COMPLETE');
    console.log('='.repeat(60));
    console.log(`   Parts deleted (no history): ${deletedCount}`);
    console.log(`   Parts zeroed  (has history): ${zeroedCount}`);
    console.log('='.repeat(60));

  } catch (error) {
    console.error('\n❌ Error:', error.message);
    console.error(error.stack);
  } finally {
    await db.pool.end();
  }
}

cleanupOrphanParts();
