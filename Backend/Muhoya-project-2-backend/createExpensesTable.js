require('dotenv').config();
const { Pool } = require('pg');

// Create a new pool with your database credentials from .env
const pool = new Pool({
    host: process.env.DB_HOST,
    port: process.env.DB_PORT,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME,
});

async function createExpensesTable() {
    const client = await pool.connect();

    try {
        console.log('🚀 Creating expenses table...\n');
        console.log(`Database: ${process.env.DB_NAME}`);
        console.log(`User: ${process.env.DB_USER}\n`);

        // Create expenses table
        console.log('Step 1: Creating expenses table...');
        await client.query(`
      CREATE TABLE IF NOT EXISTS expenses (
        id SERIAL PRIMARY KEY,
        expense_name VARCHAR(255) NOT NULL,
        amount DECIMAL(10, 2) NOT NULL CHECK (amount > 0),
        payment_date DATE NOT NULL,
        description TEXT,
        created_by INTEGER REFERENCES users(id),
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);
        console.log('✅ Table "expenses" created successfully\n');

        // Create indexes
        console.log('Step 2: Creating indexes...');
        await client.query('CREATE INDEX IF NOT EXISTS idx_expenses_payment_date ON expenses(payment_date)');
        console.log('✅ Index "idx_expenses_payment_date" created');

        await client.query('CREATE INDEX IF NOT EXISTS idx_expenses_created_by ON expenses(created_by)');
        console.log('✅ Index "idx_expenses_created_by" created\n');

        // Create trigger function
        console.log('Step 3: Creating trigger function...');
        await client.query(`
      CREATE OR REPLACE FUNCTION update_expenses_updated_at()
      RETURNS TRIGGER AS $$
      BEGIN
        NEW.updated_at = CURRENT_TIMESTAMP;
        RETURN NEW;
      END;
      $$ LANGUAGE plpgsql
    `);
        console.log('✅ Function "update_expenses_updated_at" created\n');

        // Drop existing trigger if exists and create new one
        console.log('Step 4: Creating trigger...');
        await client.query('DROP TRIGGER IF EXISTS trigger_update_expenses_updated_at ON expenses');
        await client.query(`
      CREATE TRIGGER trigger_update_expenses_updated_at
        BEFORE UPDATE ON expenses
        FOR EACH ROW
        EXECUTE FUNCTION update_expenses_updated_at()
    `);
        console.log('✅ Trigger "trigger_update_expenses_updated_at" created\n');

        // Verify table was created
        const result = await client.query(`
      SELECT table_name 
      FROM information_schema.tables 
      WHERE table_schema = 'public' 
      AND table_name = 'expenses'
    `);

        if (result.rows.length > 0) {
            console.log('🎉 SUCCESS! Expenses table is ready to use!\n');
            console.log('You can now:');
            console.log('1. Restart your backend server');
            console.log('2. Navigate to /expenses in your app (admin only)');
            console.log('3. Start tracking expenses\n');
        } else {
            console.log('⚠️  Warning: Table may not have been created properly');
        }

    } catch (error) {
        console.error('❌ Error creating expenses table:', error.message);
        console.error('\nFull error:', error);
        process.exit(1);
    } finally {
        client.release();
        await pool.end();
    }
}

createExpensesTable();
