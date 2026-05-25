/**
 * Comprehensive Stock Diagnosis and Fix
 * 
 * Diagnoses and fixes all stock issues including:
 * - Duplicate batches
 * - Stock quantity mismatches
 * - Type conversion issues
 */

const { Pool } = require('pg');
require('dotenv').config();

const poolConfig = process.env.DATABASE_URL
  ? {
      connectionString: process.env.DATABASE_URL,
      ssl: process.env.NODE_ENV === 'production' ? { rejectUnauthorized: false } : false,
      connectionTimeoutMillis: 30000,
      idleTimeoutMillis: 30000,
    }
  : {
      host: process.env.DB_HOST || 'localhost',
      port: process.env.DB_PORT || 5432,
      user: process.env.DB_USER || 'postgres',
      password: process.env.DB_PASSWORD,
      database: process.env.DB_NAME || 'muhoya_garage',
      connectionTimeoutMillis: 30000,
      idleTimeoutMillis: 30000,
    };

const pool = new Pool(poolConfig);

const diagnose = async () => {
  console.log('\n🔍 Stock Diagnosis and Fix Tool\n');
  console.log('='.repeat(70));

  let client;
  try {
    console.log('Connecting to database...');
    client = await pool.connect();
    console.log('✅ Connected!\n');

    // ── STEP 1: Find all mismatches ──────────────────────────────────────
    console.log('1️⃣  Finding stock mismatches...\n');
    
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
      ORDER BY p.part_code
    `);

    if (mismatchResult.rows.length === 0) {
      console.log('✅ No mismatches found! All stock is in sync.\n');
      await client.release();
      await pool.end();
      process.exit(0);
    }

    console.log(`Found ${mismatchResult.rows.length} mismatch(es):\n`);

    // ── STEP 2: Analyze each mismatch ────────────────────────────────────
    for (const part of mismatchResult.rows) {
      console.log('─'.repeat(70));
      console.log(`\n❌ ${part.part_code} - ${part.part_name}`);
      console.log(`   Stock Quantity: ${part.stock_quantity}`);
      console.log(`   Batch Total: ${part.batch_stock}`);
      console.log(`   Difference: ${parseFloat(part.stock_quantity) - parseFloat(part.batch_stock)}`);
      console.log(`   Part Type: ${part.part_type}`);
      console.log(`   Batches: ${part.batch_count}`);
      console.log(`   Total Used: ${part.total_used}`);
      console.log('');

      // Get all batches for this part
      const batchesResult = await client.query(`
        SELECT 
          id,
          batch_number,
          quantity_received,
          quantity_remaining,
          buying_price,
          date_of_purchase,
          created_at
        FROM part_batches
        WHERE part_id = $1
        ORDER BY date_of_purchase ASC, created_at ASC
      `, [part.id]);

      console.log(`   📦 All Batches (${batchesResult.rows.length}):\n`);
      batchesResult.rows.forEach((batch, idx) => {
        console.log(`      ${idx + 1}. ${batch.batch_number}`);
        console.log(`         Received: ${batch.quantity_received} | Remaining: ${batch.quantity_remaining}`);
        console.log(`         Price: KES ${batch.buying_price} | Purchase: ${batch.date_of_purchase}`);
        console.log(`         Created: ${batch.created_at}`);
        console.log('');
      });

      // ── STEP 3: Check for duplicate batches ──────────────────────────
      const duplicateCheck = await client.query(`
        SELECT 
          batch_number,
          COUNT(*) as count,
          array_agg(id ORDER BY created_at) as batch_ids,
          array_agg(created_at ORDER BY created_at) as created_dates
        FROM part_batches
        WHERE part_id = $1
        GROUP BY batch_number
        HAVING COUNT(*) > 1
      `, [part.id]);

      if (duplicateCheck.rows.length > 0) {
        console.log(`   ⚠️  DUPLICATE BATCHES DETECTED!\n`);
        
        for (const dup of duplicateCheck.rows) {
          console.log(`      Batch: ${dup.batch_number}`);
          console.log(`      Count: ${dup.count}`);
          console.log(`      IDs: ${dup.batch_ids.join(', ')}`);
          console.log('');

          // Keep the oldest, delete the rest
          const [keepId, ...deleteIds] = dup.batch_ids;
          
          if (deleteIds.length > 0) {
            console.log(`      🗑️  Deleting duplicate batches: ${deleteIds.join(', ')}`);
            
            await client.query(`
              DELETE FROM part_batches
              WHERE id = ANY($1)
            `, [deleteIds]);
            
            console.log(`      ✅ Deleted ${deleteIds.length} duplicate(s)\n`);
          }
        }
      }

      // ── STEP 4: Recalculate and fix stock quantity ──────────────────
      console.log(`   🔧 Recalculating stock quantity...\n`);
      
      // Get fresh batch total after duplicate removal
      const freshBatchResult = await client.query(`
        SELECT COALESCE(SUM(quantity_remaining), 0) as total
        FROM part_batches
        WHERE part_id = $1
      `, [part.id]);

      const correctStock = parseFloat(freshBatchResult.rows[0].total);
      
      // Cast to integer for solid parts, keep decimal for liquids
      const fixedValue = part.part_type === 'solid' 
        ? Math.round(correctStock)
        : correctStock;
      
      console.log(`      Correct stock: ${correctStock}`);
      console.log(`      Fixed value: ${fixedValue} (${part.part_type})`);
      console.log('');

      // Update the stock quantity
      await client.query(`
        UPDATE parts
        SET stock_quantity = $1
        WHERE id = $2
      `, [fixedValue, part.id]);

      console.log(`   ✅ Fixed! Stock quantity updated to ${fixedValue}\n`);
    }

    // ── STEP 5: Final verification ───────────────────────────────────────
    console.log('='.repeat(70));
    console.log('\n5️⃣  Final Verification...\n');

    const finalCheck = await client.query(`
      SELECT 
        p.part_code,
        p.part_name,
        p.stock_quantity,
        COALESCE(SUM(pb.quantity_remaining), 0) as batch_stock,
        COUNT(pb.id) as batch_count
      FROM parts p
      LEFT JOIN part_batches pb ON p.id = pb.part_id
      WHERE p.part_code LIKE 'PRT-%'
      GROUP BY p.id, p.part_code, p.part_name, p.stock_quantity
      HAVING ABS(p.stock_quantity - COALESCE(SUM(pb.quantity_remaining), 0)) > 0.01
    `);

    if (finalCheck.rows.length === 0) {
      console.log('✅ All stock mismatches fixed!\n');
      console.log('   • Duplicate batches removed');
      console.log('   • Stock quantities synchronized');
      console.log('   • System ready for use\n');
    } else {
      console.log(`⚠️  Still ${finalCheck.rows.length} mismatch(es) remaining:\n`);
      finalCheck.rows.forEach(p => {
        console.log(`   ${p.part_code}: Stock=${p.stock_quantity}, Batch=${p.batch_stock}`);
      });
      console.log('');
    }

    console.log('='.repeat(70) + '\n');

  } catch (err) {
    console.error('\n❌ Failed:', err.message);
    
    if (err.message.includes('timeout')) {
      console.error('\n💡 Database connection timeout. Possible causes:');
      console.error('   • Neon database is paused (auto-wakes on connection)');
      console.error('   • Network connectivity issues');
      console.error('   • Try running the script again');
    } else {
      console.error('\nStack trace:');
      console.error(err.stack);
    }
  } finally {
    if (client) {
      client.release();
    }
    await pool.end();
  }
};

diagnose();
