require('dotenv').config();
const db = require('./config/database');

async function runExpensesMigration() {
    try {
        console.log('🚀 Starting expenses table migration...');

        // Create expenses table
        await db.query(`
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
        console.log('✅ Table created: expenses');

        // Create indexes
        await db.query('CREATE INDEX IF NOT EXISTS idx_expenses_payment_date ON expenses(payment_date)');
        console.log('✅ Index created: idx_expenses_payment_date');

        await db.query('CREATE INDEX IF NOT EXISTS idx_expenses_created_by ON expenses(created_by)');
        console.log('✅ Index created: idx_expenses_created_by');

        // Create trigger function
        await db.query(`
      CREATE OR REPLACE FUNCTION update_expenses_updated_at()
      RETURNS TRIGGER AS $$
      BEGIN
        NEW.updated_at = CURRENT_TIMESTAMP;
        RETURN NEW;
      END;
      $$ LANGUAGE plpgsql
    `);
        console.log('✅ Function created: update_expenses_updated_at');

        // Create trigger
        await db.query(`
      DROP TRIGGER IF EXISTS trigger_update_expenses_updated_at ON expenses;
      CREATE TRIGGER trigger_update_expenses_updated_at
        BEFORE UPDATE ON expenses
        FOR EACH ROW
        EXECUTE FUNCTION update_expenses_updated_at()
    `);
        console.log('✅ Trigger created: trigger_update_expenses_updated_at');

        console.log('\n🎉 Expenses table migration completed successfully!');
        process.exit(0);
    } catch (error) {
        console.error('❌ Migration failed:', error.message);
        console.error(error);
        process.exit(1);
    }
}

runExpensesMigration();
