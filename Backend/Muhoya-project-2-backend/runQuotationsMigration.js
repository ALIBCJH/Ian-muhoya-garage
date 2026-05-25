require('dotenv').config();
const fs = require('fs');
const path = require('path');
const db = require('./config/database');

async function runMigration() {
  const sql = fs.readFileSync(
    path.join(__dirname, 'database/migrations/create_quotations_tables.sql'),
    'utf8'
  );

  console.log('Running quotations migration...');
  try {
    await db.query(sql);
    console.log('Migration completed successfully.');
  } catch (err) {
    console.error('Migration failed:', err.message);
    process.exit(1);
  } finally {
    process.exit(0);
  }
}

runMigration();
