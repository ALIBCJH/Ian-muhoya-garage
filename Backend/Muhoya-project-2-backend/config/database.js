const { Pool } = require('pg');
require('dotenv').config();

// Support both a full DATABASE_URL (online providers like Neon/Supabase/Railway)
// and individual DB_* fields (local development)
const poolConfig = process.env.DATABASE_URL
  ? {
      connectionString: process.env.DATABASE_URL,
      ssl: { rejectUnauthorized: false },
      min: parseInt(process.env.DB_POOL_MIN) || 2,
      max: parseInt(process.env.DB_POOL_MAX) || 10,
      idleTimeoutMillis: 30000,
      connectionTimeoutMillis: 60000, // Increased to 60 seconds for remote databases
      query_timeout: 60000, // Query timeout
      statement_timeout: 60000, // Statement timeout
    }
  : {
      host: process.env.DB_HOST || 'localhost',
      port: process.env.DB_PORT || 5432,
      user: process.env.DB_USER || 'postgres',
      password: process.env.DB_PASSWORD,
      database: process.env.DB_NAME || 'muhoya_garage',
      min: parseInt(process.env.DB_POOL_MIN) || 2,
      max: parseInt(process.env.DB_POOL_MAX) || 10,
      idleTimeoutMillis: 30000,
      connectionTimeoutMillis: 10000,
    };

const pool = new Pool(poolConfig);

// Test database connection
pool.on('connect', () => {
  console.log('✅ Connected to PostgreSQL database');
});

pool.on('error', (err) => {
  console.error('❌ Unexpected error on idle client', err);
  process.exit(-1);
});

// Helper function for transactions
const transaction = async (callback) => {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const result = await callback(client);
    await client.query('COMMIT');
    return result;
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
};

// Helper function to wake up database (for Neon/serverless databases)
const wakeUpDatabase = async (maxRetries = 5) => {
  for (let i = 0; i < maxRetries; i++) {
    try {
      console.log(`🔌 Attempting to connect to database (attempt ${i + 1}/${maxRetries})...`);
      const result = await pool.query('SELECT NOW()');
      console.log('✅ Database connection established:', result.rows[0].now);
      return true;
    } catch (error) {
      console.error(`❌ Connection attempt ${i + 1} failed:`, error.message);
      if (i < maxRetries - 1) {
        const waitTime = (i + 1) * 3000; // Progressive backoff: 3s, 6s, 9s, 12s
        console.log(`⏳ Waiting ${waitTime}ms before retry...`);
        await new Promise(resolve => setTimeout(resolve, waitTime));
      }
    }
  }
  throw new Error('Failed to connect to database after multiple attempts');
};

// Helper function for single queries
const query = async (text, params) => {
  const start = Date.now();
  try {
    const res = await pool.query(text, params);
    const duration = Date.now() - start;
    console.log('Query executed', { text, duration, rows: res.rowCount });
    return res;
  } catch (error) {
    console.error('Query error', { text, error: error.message });
    throw error;
  }
};

module.exports = {
  pool,
  query,
  transaction,
  wakeUpDatabase,
};
