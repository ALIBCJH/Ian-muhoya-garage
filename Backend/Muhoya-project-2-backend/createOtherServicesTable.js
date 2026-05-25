#!/usr/bin/env node

/**
 * Create Other Services Table
 * Uses the same database configuration as the main application
 */

const db = require('./config/database');

const createTableSQL = `
-- Create other_services table
CREATE TABLE IF NOT EXISTS other_services (
    id SERIAL PRIMARY KEY,
    service_name VARCHAR(255) NOT NULL,
    service_date DATE NOT NULL DEFAULT CURRENT_DATE,
    offered_by VARCHAR(100) NOT NULL,
    offered_to VARCHAR(100) NOT NULL,
    payment_amount DECIMAL(10, 2) NOT NULL DEFAULT 0,
    payment_method VARCHAR(50),
    payment_reference VARCHAR(100),
    description TEXT,
    notes TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Create indexes for better query performance
CREATE INDEX IF NOT EXISTS idx_other_services_date ON other_services(service_date);
CREATE INDEX IF NOT EXISTS idx_other_services_offered_by ON other_services(offered_by);
CREATE INDEX IF NOT EXISTS idx_other_services_offered_to ON other_services(offered_to);

-- Add trigger for updated_at (only if the function exists)
DO $$
BEGIN
    IF EXISTS (SELECT 1 FROM pg_proc WHERE proname = 'update_updated_at_column') THEN
        DROP TRIGGER IF EXISTS update_other_services_updated_at ON other_services;
        CREATE TRIGGER update_other_services_updated_at 
        BEFORE UPDATE ON other_services 
        FOR EACH ROW 
        EXECUTE FUNCTION update_updated_at_column();
    END IF;
END $$;

-- Add comments
COMMENT ON TABLE other_services IS 'Services not related to vehicle maintenance - All amounts in Kenyan Shillings (KSh)';
COMMENT ON COLUMN other_services.service_name IS 'Name of the service offered';
COMMENT ON COLUMN other_services.service_date IS 'Date when the service was provided';
COMMENT ON COLUMN other_services.offered_by IS 'Person or entity providing the service';
COMMENT ON COLUMN other_services.offered_to IS 'Person or entity receiving the service';
COMMENT ON COLUMN other_services.payment_amount IS 'Amount paid for the service in KSh';
`;

async function createTable() {
    try {
        console.log('🔄 Connecting to database...\n');

        // Test connection
        await db.query('SELECT NOW()');
        console.log('✅ Database connection successful\n');

        // Check if table exists
        const checkTable = await db.query(`
      SELECT EXISTS (
        SELECT FROM information_schema.tables 
        WHERE table_schema = 'public' 
        AND table_name = 'other_services'
      );
    `);

        if (checkTable.rows[0].exists) {
            console.log('⚠️  Table "other_services" already exists');
            console.log('   Skipping creation...\n');
        } else {
            console.log('🔄 Creating "other_services" table...\n');

            // Execute the SQL
            await db.query(createTableSQL);

            console.log('✅ Table "other_services" created successfully!\n');
        }

        // Verify table structure
        const columns = await db.query(`
      SELECT column_name, data_type, is_nullable
      FROM information_schema.columns
      WHERE table_name = 'other_services'
      ORDER BY ordinal_position;
    `);

        console.log('📋 Table structure:');
        console.log('─────────────────────────────────────────────────────────');
        columns.rows.forEach(col => {
            console.log(`   ${col.column_name.padEnd(20)} ${col.data_type.padEnd(20)} ${col.is_nullable === 'NO' ? 'NOT NULL' : 'NULL'}`);
        });
        console.log('─────────────────────────────────────────────────────────\n');

        // Check indexes
        const indexes = await db.query(`
      SELECT indexname
      FROM pg_indexes
      WHERE tablename = 'other_services';
    `);

        console.log('🔍 Indexes:');
        console.log('─────────────────────────────────────────────────────────');
        indexes.rows.forEach(idx => {
            console.log(`   ${idx.indexname}`);
        });
        console.log('─────────────────────────────────────────────────────────\n');

        console.log('🎉 Migration completed successfully!');
        console.log('');
        console.log('Next steps:');
        console.log('  1. Start your backend server: npm start');
        console.log('  2. Test the API: node testOtherServices.js');
        console.log('  3. Access frontend: http://localhost:5173/other-services');
        console.log('');

        process.exit(0);

    } catch (error) {
        console.error('❌ Migration failed:', error.message);
        console.error('');
        console.error('Troubleshooting:');
        console.error('  1. Check your .env file for correct database credentials');
        console.error('  2. Ensure PostgreSQL is running');
        console.error('  3. Verify database exists: psql -l');
        console.error('  4. Check user permissions');
        console.error('');
        console.error('Full error:', error);
        process.exit(1);
    }
}

// Run the migration
createTable();
