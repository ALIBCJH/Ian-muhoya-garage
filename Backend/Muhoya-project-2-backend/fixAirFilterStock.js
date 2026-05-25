/**
 * Fix Air Filter Stock Issue
 * 
 * PRT-AF has duplicate batches causing incorrect stock total
 */

const { Pool } = require('pg');
require('dotenv').config();

// Create a pool with longer timeout
const poolConfig = process.env.DATABASE_URL
  ? {
      connectionString: process.env.DATABASE_URL,
      ssl: process.env.NODE_ENV === 'production' ? { rejectUnauthorized: false } : false,
      connectionTimeoutMillis: 30000, // 30 seconds
      idleTimeoutMillis: 30000,
    }
  : {
      host: process.env.DB_HOST || 'localhost',
      port: process.env.DB_PORT || 5432,
      user: process.env.DB_USER || 'postgres',
      password: process.env.DB_PASSWORD,
      database: process.env.DB_NAME || 'muhoya_garage',
      connectionTimeoutMillis: 30000, // 30 seconds
      idleTimeoutMillis: 30000,
    };

const pool = new Pool(poolConfig);

const fix = async () => {
  console.log('\n🔧 Fixing Air Filter Stock...\n');
  console.log('='.repeat(70));

  let client;
  try {
    console.log('Connecting to database...');
    client = await pool.connect();
    console.log('✅ Connected!\n');

    try {
      // Check current state
      console.log('\n📊 Current State:\n');
      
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
        WHERE part_id = (SELECT id FROM parts WHERE part_code = 'PRT-AF')
        ORDER BY created_at ASC
      `);

      console.log(`Found ${batchesResult.rows.length} batches:\n`);
      batchesResult.rows.forEach((batch, idx) => {
        console.log(`${idx + 1}. ${batch.batch_number}`);
        console.log(`   Received: ${batch.quantity_received} | Remaining: ${batch.quantity_remaining}`);
        console.log(`   Price: KES ${batch.buying_price}`);
        console.log(`   Date: ${batch.date_of_purchase}`);
        console.log(`   Created: ${batch.created_at}`);
        console.log('');
      });

      // Calculate correct stock
      const correctStock = batchesResult.rows.reduce((sum, b) => 
        sum + parseFloat(b.quantity_remaining), 0
      );

      console.log(`Total batch stock: ${correctStock}`);
      console.log('');

      // Update parts.stock_quantity
      console.log('🔧 Updating stock_quantity...\n');
      
      await client.query(`
        UPDATE parts
        SET stock_quantity = $1
        WHERE part_code = 'PRT-AF'
      `, [Math.round(correctStock)]);

      console.log(`✅ Updated PRT-AF stock_quantity to ${Math.round(correctStock)}`);

      // Verify
      const verifyResult = await client.query(`
        SELECT stock_quantity FROM parts WHERE part_code = 'PRT-AF'
      `);

      console.log(`\n✅ Verified: stock_quantity = ${verifyResult.rows[0].stock_quantity}\n`);
      console.log('='.repeat(70) + '\n');

    } catch (err) {
      console.error('\n❌ Query failed:', err.message);
      throw err;
    } finally {
      if (client) {
        client.release();
      }
    }

    await pool.end();
    process.exit(0);
  } catch (err) {
    console.error('\n❌ Failed:', err.message);
    if (err.message.includes('timeout')) {
      console.error('\n💡 Database connection timeout. Please check:');
      console.error('   1. Is PostgreSQL running? (sudo systemctl start postgresql)');
      console.error('   2. Check .env file for correct DB credentials');
      console.error('   3. Verify database exists: psql -l');
    }
    await pool.end();
    process.exit(1);
  }
};

fix();
