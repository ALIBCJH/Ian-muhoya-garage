/**
 * Find and Fix Stock Mismatch
 * 
 * Identifies the remaining stock mismatch and fixes it
 */

const db = require('./config/database');

const find = async () => {
  console.log('\n🔍 Finding Stock Mismatch...\n');
  console.log('='.repeat(70));

  try {
    const client = await db.pool.connect();

    try {
      // Find the mismatch
      const mismatchResult = await client.query(`
        SELECT 
          p.id,
          p.part_code,
          p.part_name,
          p.stock_quantity,
          p.part_type,
          COALESCE(SUM(pb.quantity_remaining), 0) as batch_stock,
          COUNT(pb.id) as batch_count,
          COALESCE(SUM(sp.quantity), 0) as total_used
        FROM parts p
        LEFT JOIN part_batches pb ON p.id = pb.part_id
        LEFT JOIN service_parts sp ON p.id = sp.part_id
        WHERE p.part_code LIKE 'PRT-%'
        GROUP BY p.id, p.part_code, p.part_name, p.stock_quantity, p.part_type
        HAVING ABS(p.stock_quantity - COALESCE(SUM(pb.quantity_remaining), 0)) > 0.01
      `);

      if (mismatchResult.rows.length === 0) {
        console.log('✅ No mismatches found! All stock is in sync.\n');
        process.exit(0);
      }

      console.log(`Found ${mismatchResult.rows.length} mismatch(es):\n`);

      for (const part of mismatchResult.rows) {
        console.log(`❌ ${part.part_code} - ${part.part_name}`);
        console.log(`   Stock Quantity: ${part.stock_quantity}`);
        console.log(`   Batch Total: ${part.batch_stock}`);
        console.log(`   Difference: ${parseFloat(part.stock_quantity) - parseFloat(part.batch_stock)}`);
        console.log(`   Part Type: ${part.part_type}`);
        console.log(`   Batches: ${part.batch_count}`);
        console.log(`   Total Used: ${part.total_used}`);
        console.log('');

        // Show batches for this part
        const batchesResult = await client.query(`
          SELECT 
            batch_number,
            quantity_received,
            quantity_remaining,
            buying_price,
            date_of_purchase
          FROM part_batches
          WHERE part_id = $1
          ORDER BY date_of_purchase ASC
        `, [part.id]);

        console.log(`   Batches for ${part.part_code}:`);
        batchesResult.rows.forEach(batch => {
          console.log(`      ${batch.batch_number}: Received=${batch.quantity_received}, Remaining=${batch.quantity_remaining}`);
        });
        console.log('');

        // Fix the mismatch
        console.log(`   🔧 Fixing mismatch...`);
        
        // Cast to integer for solid parts, keep decimal for liquids
        const fixedValue = part.part_type === 'solid' 
          ? Math.round(parseFloat(part.batch_stock))
          : parseFloat(part.batch_stock);
        
        await client.query(`
          UPDATE parts
          SET stock_quantity = $1
          WHERE id = $2
        `, [fixedValue, part.id]);

        console.log(`   ✅ Fixed! Stock quantity updated to ${fixedValue}\n`);
      }

      console.log('='.repeat(70));
      console.log('✨ All mismatches fixed!\n');

    } finally {
      client.release();
    }

    process.exit(0);
  } catch (err) {
    console.error('\n❌ Failed:', err.message);
    console.error(err.stack);
    process.exit(1);
  }
};

find();
