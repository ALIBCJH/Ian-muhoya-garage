/**
 * Delete Parts with NULL Stock
 * 
 * Removes all parts that have NULL stock_quantity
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

const deleteNullStock = async () => {
  console.log('\n🗑️  Delete Parts with NULL Stock\n');
  console.log('='.repeat(70));

  let client;
  try {
    client = await pool.connect();
    console.log('✅ Connected!\n');

    // Find parts with NULL stock
    const nullStockResult = await client.query(`
      SELECT 
        p.id,
        p.part_code,
        p.part_name,
        p.part_type,
        p.stock_quantity,
        COALESCE(batch_count.count, 0) as batch_count,
        COALESCE(service_count.count, 0) as service_count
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
      WHERE p.stock_quantity IS NULL
      ORDER BY p.part_name
    `);

    if (nullStockResult.rows.length === 0) {
      console.log('✅ No parts with NULL stock found!\n');
      await pool.end();
      return;
    }

    console.log(`Found ${nullStockResult.rows.length} parts with NULL stock:\n`);

    nullStockResult.rows.forEach((part, idx) => {
      console.log(`${idx + 1}. ${part.part_name} (${part.part_code})`);
      console.log(`   Stock: NULL | Type: ${part.part_type}`);
      console.log(`   Batches: ${part.batch_count} | Services: ${part.service_count}`);
      console.log('');
    });

    console.log('─'.repeat(70));
    console.log(`\n⚠️  This will delete ${nullStockResult.rows.length} parts with NULL stock.\n`);

    // Delete without confirmation since these are clearly invalid
    console.log('🗑️  Deleting parts with NULL stock...\n');

    const partIds = nullStockResult.rows.map(p => p.id);

    // Delete service_parts entries
    const deleteServiceParts = await client.query(`
      DELETE FROM service_parts
      WHERE part_id = ANY($1)
      RETURNING id
    `, [partIds]);
    console.log(`   ✅ Deleted ${deleteServiceParts.rows.length} service_parts entries`);

    // Delete batches
    const deleteBatches = await client.query(`
      DELETE FROM part_batches
      WHERE part_id = ANY($1)
      RETURNING id
    `, [partIds]);
    console.log(`   ✅ Deleted ${deleteBatches.rows.length} batches`);

    // Delete parts
    const deleteParts = await client.query(`
      DELETE FROM parts
      WHERE id = ANY($1)
      RETURNING id, part_code, part_name
    `, [partIds]);
    console.log(`   ✅ Deleted ${deleteParts.rows.length} parts\n`);

    console.log('='.repeat(70));
    console.log('\n✅ CLEANUP COMPLETE!\n');
    console.log(`Parts with NULL stock deleted: ${deleteParts.rows.length}\n`);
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

deleteNullStock();
