/**
 * Delete Seeded Parts
 * 
 * Removes all parts that were added during the seeding process.
 * This includes:
 * - All PRT- prefix parts (seeded inventory)
 * - Parts with specific codes from seeding (AC-HIACE, BP-PROBOX, etc.)
 * - Low stock alert parts (87139-05050, WB-LHS-F01)
 * - Generic oil parts (OIL-CASTROL, OIL-GENERIC, etc.)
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

const deleteSeededParts = async () => {
  console.log('\n🗑️  Delete Seeded Parts\n');
  console.log('='.repeat(70));

  let client;
  try {
    console.log('Connecting to database...');
    client = await pool.connect();
    console.log('✅ Connected!\n');

    // Find all seeded parts
    console.log('🔍 Finding seeded parts...\n');
    
    const seededPartsResult = await client.query(`
      SELECT 
        p.id,
        p.part_code,
        p.part_name,
        p.stock_quantity,
        p.part_type,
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
      WHERE 
        p.part_code LIKE 'PRT-%' OR
        p.part_code LIKE 'OIL-%' OR
        p.part_code LIKE 'FLUID-%' OR
        p.part_code LIKE 'BP-%' OR
        p.part_code LIKE 'AC-%' OR
        p.part_code LIKE 'FF-%' OR
        p.part_code LIKE 'EO-%' OR
        p.part_code LIKE 'SDO-%' OR
        p.part_code LIKE 'SEO-%' OR
        p.part_code LIKE 'BULB-%' OR
        p.part_code LIKE 'WB-%' OR
        p.part_code IN ('87139-05050', '90915-03002', '17801-21650')
      ORDER BY p.part_code
    `);

    if (seededPartsResult.rows.length === 0) {
      console.log('✅ No seeded parts found!\n');
      rl.close();
      await pool.end();
      return;
    }

    console.log(`Found ${seededPartsResult.rows.length} seeded parts:\n`);

    // Group by usage
    const usedParts = seededPartsResult.rows.filter(p => p.service_count > 0);
    const unusedParts = seededPartsResult.rows.filter(p => p.service_count === 0);

    console.log(`   ✅ Used in services: ${usedParts.length}`);
    console.log(`   ❌ Never used: ${unusedParts.length}\n`);

    // Show sample of parts to be deleted
    console.log('📋 Sample of parts to be deleted:\n');
    seededPartsResult.rows.slice(0, 20).forEach((part, idx) => {
      const usageIcon = part.service_count > 0 ? '✅' : '❌';
      console.log(`   ${idx + 1}. ${usageIcon} ${part.part_name} (${part.part_code})`);
      console.log(`      Stock: ${part.stock_quantity} | Batches: ${part.batch_count} | Services: ${part.service_count}`);
    });

    if (seededPartsResult.rows.length > 20) {
      console.log(`   ... and ${seededPartsResult.rows.length - 20} more parts\n`);
    }

    console.log('\n' + '─'.repeat(70));
    console.log(`\n⚠️  WARNING: This will permanently delete ${seededPartsResult.rows.length} parts!\n`);
    console.log('This includes:');
    console.log(`   • ${usedParts.length} parts that HAVE been used in services`);
    console.log(`   • ${unusedParts.length} parts that have NEVER been used`);
    console.log(`   • All their batches`);
    console.log(`   • Links to service records (service_parts entries)\n`);
    console.log('⚠️  Services will remain but will show no parts used.\n');

    const confirm = await question('Do you want to delete ALL seeded parts? (yes/no): ');

    if (confirm.toLowerCase() !== 'yes' && confirm.toLowerCase() !== 'y') {
      console.log('\n❌ Cancelled. No parts were deleted.\n');
      rl.close();
      await pool.end();
      return;
    }

    // Delete process
    console.log('\n🗑️  Deleting seeded parts...\n');

    const partIds = seededPartsResult.rows.map(p => p.id);

    // Step 1: Delete service_parts entries
    console.log('   1️⃣  Deleting service_parts entries...');
    const deleteServiceParts = await client.query(`
      DELETE FROM service_parts
      WHERE part_id = ANY($1)
      RETURNING id
    `, [partIds]);
    console.log(`      ✅ Deleted ${deleteServiceParts.rows.length} service_parts entries`);

    // Step 2: Delete batches
    console.log('   2️⃣  Deleting part batches...');
    const deleteBatches = await client.query(`
      DELETE FROM part_batches
      WHERE part_id = ANY($1)
      RETURNING id
    `, [partIds]);
    console.log(`      ✅ Deleted ${deleteBatches.rows.length} batches`);

    // Step 3: Delete parts
    console.log('   3️⃣  Deleting parts...');
    const deleteParts = await client.query(`
      DELETE FROM parts
      WHERE id = ANY($1)
      RETURNING id, part_code, part_name
    `, [partIds]);
    console.log(`      ✅ Deleted ${deleteParts.rows.length} parts\n`);

    // Summary
    console.log('='.repeat(70));
    console.log('\n✅ CLEANUP COMPLETE!\n');
    console.log('📊 Deletion Summary:');
    console.log(`   Parts Deleted: ${deleteParts.rows.length}`);
    console.log(`   Batches Deleted: ${deleteBatches.rows.length}`);
    console.log(`   Service Links Removed: ${deleteServiceParts.rows.length}\n`);

    // Show remaining parts
    const remainingResult = await client.query(`
      SELECT 
        COUNT(*) as total,
        COUNT(*) FILTER (WHERE stock_quantity > 0) as in_stock,
        COUNT(*) FILTER (WHERE stock_quantity = 0) as out_of_stock
      FROM parts
    `);

    const remaining = remainingResult.rows[0];
    console.log('📦 Remaining Inventory:');
    console.log(`   Total Parts: ${remaining.total}`);
    console.log(`   In Stock: ${remaining.in_stock}`);
    console.log(`   Out of Stock: ${remaining.out_of_stock}\n`);

    console.log('💡 Note: Service records remain intact but will show no parts used.');
    console.log('   You can now add your real inventory parts.\n');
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

deleteSeededParts();
