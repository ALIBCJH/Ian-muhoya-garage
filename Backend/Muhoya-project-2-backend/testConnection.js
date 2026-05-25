/**
 * Test Database Connection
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

const test = async () => {
  console.log('\n🔍 Testing Database Connection...\n');
  console.log('Using:', process.env.DATABASE_URL ? 'DATABASE_URL (Neon)' : 'Local PostgreSQL');
  console.log('');

  try {
    console.log('Attempting connection...');
    const client = await pool.connect();
    console.log('✅ Connected successfully!\n');

    // Test query
    const result = await client.query('SELECT NOW(), version()');
    console.log('Server Time:', result.rows[0].now);
    console.log('PostgreSQL Version:', result.rows[0].version.split(',')[0]);
    console.log('');

    // Check database
    const dbResult = await client.query('SELECT current_database()');
    console.log('Current Database:', dbResult.rows[0].current_database);
    console.log('');

    client.release();
    await pool.end();
    
    console.log('✅ Connection test passed!\n');
    process.exit(0);
  } catch (err) {
    console.error('❌ Connection failed:', err.message);
    console.error('');
    
    if (err.message.includes('timeout')) {
      console.error('💡 Possible causes:');
      console.error('   • Neon database is paused (takes ~1-2 seconds to wake up)');
      console.error('   • Network connectivity issues');
      console.error('   • Firewall blocking connection');
      console.error('');
      console.error('💡 Try:');
      console.error('   • Run the script again (Neon auto-wakes on connection)');
      console.error('   • Check your internet connection');
      console.error('   • Visit Neon dashboard to verify database status');
    }
    
    await pool.end();
    process.exit(1);
  }
};

test();
