/**
 * Fix Air Filter Duplicate Batches
 * 
 * Deep investigation and fix for PRT-AF duplicate batch issue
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

const fix = async () => {
  console.log('\n🔧 Fixing Air Filter Duplicate Batches\n');
  console.log('='.repeat(70));

  let client;
  try {
    console.log('Connecting to database...');
    client = await pool.connect();
    console.log('✅ Connected!\n');

    // Get part ID
    const partResult = await client.query(`
      SELECT id, part_code, part_name, stock_quantity, part_type
      FROM parts
      WHERE part_code = 'PRT-AF'
    `);

    if (partResult.rows.length === 0) {
      console.log('❌ PRT-AF not found!\n');
      return;
    }

    const part = partResult.rows[0];
    console.log(`📦 Part: ${part.part_code} - ${part.part_name}`);
    console.log(`   Current Stock: ${part.stock_quantity}`);
    console.log(`   Type: ${part.part_type}\n`);

    // Get ALL batches without any filters
    console.log('🔍 Finding ALL batches (no filters)...\n');
    
    const allBatchesResult = await client.query(`
      SELECT 
        id,
        batch_number,
        quantity_received,
        quantity_remaining,
        buying_price,
        date_of_purchase,
        created_at,
        updated_at
      FROM part_batches
      WHERE part_id = $1
      ORDER BY id ASC
    `, [part.id]);

    console.log(`Found ${allBatchesResult.rows.length} total batches:\n`);
    
    allBatchesResult.rows.forEach((batch, idx) => {
      console.log(`${idx + 1}. ID: ${batch.id} | ${batch.batch_number}`);
      console.log(`   Received: ${batch.quantity_received} | Remaining: ${batch.quantity_remaining}`);
      console.log(`   Price: KES ${batch.buying_price}`);
      console.log(`   Purchase Date: ${batch.date_of_purchase}`);
      console.log(`   Created: ${batch.created_at}`);
      console.log(`   Updated: ${batch.updated_at}`);
      console.log('');
    });

    // Calculate actual total
    const actualTotal = allBatchesResult.rows.reduce((sum, b) => 
      sum + parseFloat(b.quantity_remaining), 0
    );

    console.log(`📊 Actual batch total: ${actualTotal}`);
    console.log(`📊 Stock quantity: ${part.stock_quantity}`);
    console.log(`📊 Difference: ${actualTotal - part.stock_quantity}\n`);

    // Check for duplicates by batch_number
    const duplicateCheck = await client.query(`
      SELECT 
        batch_number,
        COUNT(*) as count,
        array_agg(id ORDER BY created_at ASC) as batch_ids,
        array_agg(quantity_remaining ORDER BY created_at ASC) as quantities,
        array_agg(created_at ORDER BY created_at ASC) as dates
      FROM part_batches
      WHERE part_id = $1
      GROUP BY batch_number
      HAVING COUNT(*) > 1
    `, [part.id]);

    if (duplicateCheck.rows.length > 0) {
      console.log('⚠️  DUPLICATE BATCHES FOUND!\n');
      
      for (const dup of duplicateCheck.rows) {
        console.log(`   Batch Number: ${dup.batch_number}`);
        console.log(`   Duplicate Count: ${dup.count}`);
        console.log(`   IDs: ${dup.batch_ids.join(', ')}`);
        console.log(`   Quantities: ${dup.quantities.join(', ')}`);
        console.log(`   Dates: ${dup.dates.map(d => new Date(d).toISOString()).join(', ')}`);
        console.log('');

        // Keep the first (oldest), delete the rest
        const [keepId, ...deleteIds] = dup.batch_ids;
        
        console.log(`   ✅ Keeping batch ID: ${keepId}`);
        console.log(`   🗑️  Deleting batch IDs: ${deleteIds.join(', ')}\n`);

        if (deleteIds.length > 0) {
          const deleteResult = await client.query(`
            DELETE FROM part_batches
            WHERE id = ANY($1)
            RETURNING id, batch_number, quantity_remaining
          `, [deleteIds]);

          console.log(`   ✅ Deleted ${deleteResult.rows.length} duplicate batch(es):`);
          deleteResult.rows.forEach(b => {
            console.log(`      - ID ${b.id}: ${b.batch_number} (${b.quantity_remaining} units)`);
          });
          console.log('');
        }
      }
    } else {
      console.log('✅ No duplicate batch_numbers found\n');
    }

    // Recalculate stock after deletion
    console.log('🔧 Recalculating stock quantity...\n');
    
    const freshBatchResult = await client.query(`
      SELECT COALESCE(SUM(quantity_remaining), 0) as total
      FROM part_batches
      WHERE part_id = $1
    `, [part.id]);

    const correctStock = parseFloat(freshBatchResult.rows[0].total);
    const fixedValue = part.part_type === 'solid' 
      ? Math.round(correctStock)
      : correctStock;

    console.log(`   Correct stock: ${correctStock}`);
    console.log(`   Fixed value: ${fixedValue} (${part.part_type})\n`);

    // Update stock quantity
    await client.query(`
      UPDATE parts
      SET stock_quantity = $1
      WHERE id = $2
    `, [fixedValue, part.id]);

    console.log(`✅ Updated stock_quantity to ${fixedValue}\n`);

    // Final verification
    console.log('='.repeat(70));
    console.log('\n✅ VERIFICATION\n');

    const verifyBatches = await client.query(`
      SELECT 
        id,
        batch_number,
        quantity_remaining
      FROM part_batches
      WHERE part_id = $1
      ORDER BY date_of_purchase ASC, created_at ASC
    `, [part.id]);

    console.log(`Remaining batches: ${verifyBatches.rows.length}\n`);
    verifyBatches.rows.forEach((b, idx) => {
      console.log(`   ${idx + 1}. ${b.batch_number}: ${b.quantity_remaining} units`);
    });

    const verifyTotal = verifyBatches.rows.reduce((sum, b) => 
      sum + parseFloat(b.quantity_remaining), 0
    );

    const verifyStock = await client.query(`
      SELECT stock_quantity FROM parts WHERE id = $1
    `, [part.id]);

    console.log('');
    console.log(`   Batch Total: ${verifyTotal}`);
    console.log(`   Stock Quantity: ${verifyStock.rows[0].stock_quantity}`);
    console.log(`   Match: ${Math.abs(verifyTotal - verifyStock.rows[0].stock_quantity) < 0.01 ? '✅' : '❌'}\n`);

    console.log('='.repeat(70) + '\n');

  } catch (err) {
    console.error('\n❌ Failed:', err.message);
    console.error(err.stack);
  } finally {
    if (client) {
      client.release();
    }
    await pool.end();
  }
};

fix();
