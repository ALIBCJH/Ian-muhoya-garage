/**
 * Keep Only Used Parts
 * 
 * Deletes all parts that have NEVER been used in any service.
 * Keeps only parts that have service history.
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

const keepOnlyUsed = async () => {
  console.log('\n🗑️  Keep Only Used Parts - Delete Unused Inventory\n');
  console.log('='.repeat(70));

  let client;
  try {
    console.log('Connecting to database...');
    client = await pool.connect();
    console.log('✅ Connected!\n');

    // Find parts that have NEVER been used in any service
    console.log('🔍 Analyzing parts usage...\n');
    
    const analysisResult = await client.query(`
      SELECT 
        p.id,
        p.part_code,
        p.part_name,
        p.part_type,
        p.stock_quantity,
        COALESCE(service_count.count, 0) as service_count,
        COALESCE(service_count.total_qty, 0) as total_qty_used
      FROM parts p
      LEFT JOIN (
        SELECT 
          part_id, 
          COUNT(*) as count,
          SUM(quantity) as total_qty
        FROM service_parts
        GROUP BY part_id
      ) service_count ON p.id = service_count.part_id
      ORDER BY 
        CASE WHEN service_count.count > 0 THEN 0 ELSE 1 END,
        p.part_name
    `);

    const usedParts = analysisResult.rows.filter(p => p.service_count > 0);
    const unusedParts = analysisResult.rows.filter(p => p.service_count === 0);

    console.log('📊 ANALYSIS RESULTS:\n');
    console.log(`   ✅ Parts with service history: ${usedParts.length}`);
    console.log(`   ❌ Parts never used: ${unusedParts.length}`);
    console.log(`   📦 Total parts: ${analysisResult.rows.length}\n`);

    if (unusedParts.length === 0) {
      console.log('✅ All parts have been used! Nothing to delete.\n');
      rl.close();
      await pool.end();
      return;
    }

    console.log('─'.repeat(70));
    console.log('\n✅ PARTS TO KEEP (Used in services):\n');
    
    usedParts.slice(0, 20).forEach((part, idx) => {
      console.log(`   ${idx + 1}. ${part.part_name} (${part.part_code})`);
      console.log(`      Stock: ${part.stock_quantity} | Used in ${part.service_count} service(s) | Total qty: ${part.total_qty_used}`);
    });
    
    if (usedParts.length > 20) {
      console.log(`   ... and ${usedParts.length - 20} more parts\n`);
    }

    console.log('\n─'.repeat(70));
    console.log('\n❌ PARTS TO DELETE (Never used):\n');
    
    unusedParts.slice(0, 30).forEach((part, idx) => {
      console.log(`   ${idx + 1}. ${part.part_name} (${part.part_code})`);
      console.log(`      Stock: ${part.stock_quantity} | Services: 0`);
    });
    
    if (unusedParts.length > 30) {
      console.log(`   ... and ${unusedParts.length - 30} more parts\n`);
    }

    console.log('\n─'.repeat(70));
    console.log(`\n⚠️  WARNING: This will permanently delete ${unusedParts.length} parts!\n`);
    console.log('These parts have NEVER been used in any service.');
    console.log(`Only ${usedParts.length} parts with service history will remain.\n`);

    const confirm = await question('Do you want to delete all unused parts? (yes/no): ');

    if (confirm.toLowerCase() !== 'yes' && confirm.toLowerCase() !== 'y') {
      console.log('\n❌ Cancelled. No parts were deleted.\n');
      rl.close();
      await pool.end();
      return;
    }

    // Delete unused parts and their batches
    console.log('\n🗑️  Deleting unused parts and their batches...\n');

    const unusedPartIds = unusedParts.map(p => p.id);
    
    // First delete batches for unused parts
    const deleteBatchesResult = await client.query(`
      DELETE FROM part_batches
      WHERE part_id = ANY($1)
      RETURNING id, part_id
    `, [unusedPartIds]);

    console.log(`   🗑️  Deleted ${deleteBatchesResult.rows.length} batches`);

    // Then delete the parts
    const deletePartsResult = await client.query(`
      DELETE FROM parts
      WHERE id = ANY($1)
      RETURNING id, part_code, part_name, stock_quantity
    `, [unusedPartIds]);

    console.log(`   🗑️  Deleted ${deletePartsResult.rows.length} parts\n`);

    // Show summary
    console.log('='.repeat(70));
    console.log('\n✅ CLEANUP COMPLETE!\n');
    console.log(`   Parts Deleted: ${deletePartsResult.rows.length}`);
    console.log(`   Batches Deleted: ${deleteBatchesResult.rows.length}`);
    console.log(`   Parts Remaining: ${usedParts.length}\n`);

    // Calculate stock value of deleted parts
    const deletedStockValue = deletePartsResult.rows.reduce((sum, p) => 
      sum + parseFloat(p.stock_quantity || 0), 0
    );
    console.log(`   Stock Quantity Removed: ${deletedStockValue.toFixed(2)} units\n`);

    // Show final inventory stats
    const finalStatsResult = await client.query(`
      SELECT 
        COUNT(*) as total_parts,
        COUNT(*) FILTER (WHERE stock_quantity > 0) as in_stock,
        COUNT(*) FILTER (WHERE stock_quantity = 0) as out_of_stock,
        SUM(stock_quantity) as total_stock_qty
      FROM parts
    `);

    const stats = finalStatsResult.rows[0];
    console.log('📊 FINAL INVENTORY:\n');
    console.log(`   Total Parts: ${stats.total_parts}`);
    console.log(`   In Stock: ${stats.in_stock}`);
    console.log(`   Out of Stock: ${stats.out_of_stock}`);
    console.log(`   Total Stock Quantity: ${parseFloat(stats.total_stock_qty || 0).toFixed(2)} units\n`);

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

keepOnlyUsed();
