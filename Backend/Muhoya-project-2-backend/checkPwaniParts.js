/**
 * Check what Pwani Oil parts actually exist in the database
 */

const db = require('./config/database');

const check = async () => {
  console.log('\n🔍 Checking Pwani Oil Parts...\n');

  try {
    const client = await db.pool.connect();

    try {
      const result = await client.query(`
        SELECT p.id, p.part_code, p.part_name, p.stock_quantity, p.buying_price, p.selling_price_min,
               COALESCE(SUM(pb.quantity_remaining), 0) as batch_stock
        FROM parts p
        LEFT JOIN part_batches pb ON p.id = pb.part_id
        WHERE p.part_code LIKE 'PRT-%'
        GROUP BY p.id, p.part_code, p.part_name, p.stock_quantity, p.buying_price, p.selling_price_min
        ORDER BY p.part_code
      `);

      console.log(`Found ${result.rows.length} parts:\n`);
      
      result.rows.forEach(part => {
        console.log(`${part.part_code} - ${part.part_name}`);
        console.log(`  Stock: ${part.stock_quantity} | Batch Stock: ${part.batch_stock}`);
        console.log(`  Buying: KES ${part.buying_price} | Selling: KES ${part.selling_price_min}`);
        console.log('');
      });

    } finally {
      client.release();
    }

    process.exit(0);
  } catch (err) {
    console.error('❌ Check failed:', err.message);
    process.exit(1);
  }
};

check();
