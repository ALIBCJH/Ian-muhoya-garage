/**
 * List Remaining Parts
 * 
 * Shows all parts that remain in the database after cleanup
 */

const { Pool } = require('pg');
require('dotenv').config();

const poolConfig = process.env.DATABASE_URL
  ? {
      connectionString: process.env.DATABASE_URL,
      ssl: process.env.NODE_ENV === 'production' ? { rejectUnauthorized: false } : false,
      connectionTimeoutMillis: 30000,
    }
  : {
      host: process.env.DB_HOST || 'localhost',
      port: process.env.DB_PORT || 5432,
      user: process.env.DB_USER || 'postgres',
      password: process.env.DB_PASSWORD,
      database: process.env.DB_NAME || 'muhoya_garage',
      connectionTimeoutMillis: 30000,
    };

const pool = new Pool(poolConfig);

const listParts = async () => {
  console.log('\n📋 Remaining Parts in Database\n');
  console.log('='.repeat(70));

  let client;
  try {
    client = await pool.connect();
    console.log('✅ Connected!\n');

    const partsResult = await client.query(`
      SELECT 
        p.id,
        p.part_code,
        p.part_name,
        p.part_type,
        p.stock_quantity,
        COALESCE(batch_count.count, 0) as batch_count,
        COALESCE(service_count.count, 0) as service_count,
        p.created_at
      FROM parts p
      LEFT JOIN (
        SELECT part_id, COUNT(*) as count
        FROM part_batches
        GROUP BY part_id
      ) batch_count ON p.id = batch_count.part_id
      LEFT JOIN (
        SELECT part_id, COUNT(*) as count
        FROM service_parts
        GROUP BY part_id
      ) service_count ON p.id = service_count.part_id
      ORDER BY 
        CASE WHEN p.stock_quantity > 0 THEN 0 ELSE 1 END,
        p.part_name
    `);

    console.log(`Found ${partsResult.rows.length} parts:\n`);

    // Group by stock status
    const inStock = partsResult.rows.filter(p => p.stock_quantity > 0);
    const outOfStock = partsResult.rows.filter(p => p.stock_quantity === 0 || p.stock_quantity === null);

    console.log(`📊 Summary:`);
    console.log(`   In Stock: ${inStock.length}`);
    console.log(`   Out of Stock: ${outOfStock.length}\n`);

    console.log('─'.repeat(70));

    if (inStock.length > 0) {
      console.log('\n✅ IN STOCK PARTS:\n');
      inStock.forEach((part, idx) => {
        console.log(`${idx + 1}. ${part.part_name}`);
        console.log(`   Code: ${part.part_code}`);
        console.log(`   Stock: ${part.stock_quantity} | Type: ${part.part_type}`);
        console.log(`   Batches: ${part.batch_count} | Services: ${part.service_count}`);
        console.log(`   Created: ${new Date(part.created_at).toLocaleDateString()}`);
        console.log('');
      });
    }

    console.log('─'.repeat(70));

    if (outOfStock.length > 0) {
      console.log('\n❌ OUT OF STOCK PARTS:\n');
      outOfStock.slice(0, 30).forEach((part, idx) => {
        console.log(`${idx + 1}. ${part.part_name}`);
        console.log(`   Code: ${part.part_code}`);
        console.log(`   Stock: ${part.stock_quantity || 0} | Type: ${part.part_type}`);
        console.log(`   Batches: ${part.batch_count} | Services: ${part.service_count}`);
        console.log(`   Created: ${new Date(part.created_at).toLocaleDateString()}`);
        console.log('');
      });

      if (outOfStock.length > 30) {
        console.log(`... and ${outOfStock.length - 30} more out of stock parts\n`);
      }
    }

    console.log('='.repeat(70) + '\n');

  } catch (err) {
    console.error('\n❌ Error:', err.message);
    console.error(err.stack);
  } finally {
    if (client) {
      client.release();
    }
    await pool.end();
  }
};

listParts();
