/**
 * Remove Unused Parts
 * 
 * Identifies and removes parts that:
 * - Have never been used in any service
 * - Have 0 stock quantity
 * - Have no batches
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
const readline = require('readline');

const rl = readline.createInterface({
  input: process.stdin,
  output: process.stdout
});

const question = (query) => new Promise((resolve) => rl.question(query, resolve));

const removeUnused = async () => {
  console.log('\n🗑️  Remove Unused Parts Tool\n');
  console.log('='.repeat(70));

  let client;
  try {
    console.log('Connecting to database...');
    client = await pool.connect();
    console.log('✅ Connected!\n');

    // Find parts that have never been used
    console.log('🔍 Finding unused parts...\n');
    
    const unusedPartsResult = await client.query(`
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
      WHERE 
        p.stock_quantity = 0
        AND COALESCE(service_count.count, 0) = 0
        AND COALESCE(batch_count.count, 0) = 0
      ORDER BY p.part_name
    `);

    if (unusedPartsResult.rows.length === 0) {
      console.log('✅ No unused parts found! All parts have either stock or service history.\n');
      rl.close();
      await pool.end();
      return;
    }

    console.log(`Found ${unusedPartsResult.rows.length} unused parts:\n`);
    console.log('─'.repeat(70));

    // Display unused parts
    unusedPartsResult.rows.forEach((part, idx) => {
      console.log(`${idx + 1}. ${part.part_name}`);
      console.log(`   Code: ${part.part_code}`);
      console.log(`   Type: ${part.part_type}`);
      console.log(`   Stock: ${part.stock_quantity}`);
      console.log(`   Batches: ${part.batch_count}`);
      console.log(`   Services: ${part.service_count}`);
      console.log(`   Created: ${new Date(part.created_at).toLocaleDateString()}`);
      console.log('');
    });

    console.log('─'.repeat(70));
    console.log(`\n⚠️  WARNING: This will permanently delete ${unusedPartsResult.rows.length} parts!\n`);
    console.log('These parts have:');
    console.log('  • Zero stock quantity');
    console.log('  • No batches');
    console.log('  • Never been used in any service\n');

    const confirm = await question('Do you want to delete these parts? (yes/no): ');

    if (confirm.toLowerCase() !== 'yes' && confirm.toLowerCase() !== 'y') {
      console.log('\n❌ Cancelled. No parts were deleted.\n');
      rl.close();
      await pool.end();
      return;
    }

    // Delete the unused parts
    console.log('\n🗑️  Deleting unused parts...\n');

    const partIds = unusedPartsResult.rows.map(p => p.id);
    
    const deleteResult = await client.query(`
      DELETE FROM parts
      WHERE id = ANY($1)
      RETURNING id, part_code, part_name
    `, [partIds]);

    console.log(`✅ Successfully deleted ${deleteResult.rows.length} parts:\n`);
    
    deleteResult.rows.forEach((part, idx) => {
      console.log(`   ${idx + 1}. ${part.part_name} (${part.part_code})`);
    });

    // Show summary
    console.log('\n' + '='.repeat(70));
    console.log('\n📊 SUMMARY\n');
    console.log(`   Parts Deleted: ${deleteResult.rows.length}`);
    console.log(`   Parts Remaining: Check stock inventory\n`);

    // Show remaining parts count
    const remainingResult = await client.query(`
      SELECT 
        COUNT(*) as total,
        COUNT(*) FILTER (WHERE stock_quantity > 0) as in_stock,
        COUNT(*) FILTER (WHERE stock_quantity = 0) as out_of_stock
      FROM parts
    `);

    const remaining = remainingResult.rows[0];
    console.log(`   Total Parts: ${remaining.total}`);
    console.log(`   In Stock: ${remaining.in_stock}`);
    console.log(`   Out of Stock: ${remaining.out_of_stock}\n`);

    console.log('='.repeat(70) + '\n');

  } catch (err) {
    console.error('\n❌ Error:', err.message);
    console.error(err.stack);
  } finally {
    if (client) {
      client.release();
    }
    rl.close();
    await pool.end();
  }
};

removeUnused();
