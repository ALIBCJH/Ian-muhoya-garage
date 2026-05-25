const db = require('./config/database');

async function runMigration() {
    let client;
    try {
        console.log('🚀 Starting part_batches table migration...');

        // Get a client from the pool
        client = await db.pool.connect();

        // Create part_batches table
        console.log('📦 Creating part_batches table...');
        await client.query(`
      CREATE TABLE IF NOT EXISTS part_batches (
        id SERIAL PRIMARY KEY,
        part_id INTEGER NOT NULL REFERENCES parts(id) ON DELETE CASCADE,
        batch_number VARCHAR(50) NOT NULL,
        quantity_received DECIMAL(10, 2) NOT NULL CHECK (quantity_received > 0),
        quantity_remaining DECIMAL(10, 2) NOT NULL CHECK (quantity_remaining >= 0),
        buying_price DECIMAL(10, 2) NOT NULL,
        supplier_name VARCHAR(255),
        date_of_purchase DATE NOT NULL,
        payment_method VARCHAR(50),
        transaction_code VARCHAR(100),
        notes TEXT,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        CONSTRAINT check_remaining_not_exceed_received CHECK (quantity_remaining <= quantity_received)
      )
    `);
        console.log('✅ Table created');

        // Create indexes
        console.log('📇 Creating indexes...');
        await client.query('CREATE INDEX IF NOT EXISTS idx_part_batches_part_id ON part_batches(part_id)');
        await client.query('CREATE INDEX IF NOT EXISTS idx_part_batches_date ON part_batches(date_of_purchase)');
        await client.query('CREATE INDEX IF NOT EXISTS idx_part_batches_remaining ON part_batches(quantity_remaining)');
        console.log('✅ Indexes created');

        // Create trigger function
        console.log('⚙️  Creating trigger function...');
        await client.query(`
      CREATE OR REPLACE FUNCTION update_part_batches_updated_at()
      RETURNS TRIGGER AS $$
      BEGIN
        NEW.updated_at = CURRENT_TIMESTAMP;
        RETURN NEW;
      END;
      $$ LANGUAGE plpgsql
    `);
        console.log('✅ Trigger function created');

        // Create trigger
        console.log('⚙️  Creating trigger...');
        await client.query(`
      DROP TRIGGER IF EXISTS trigger_update_part_batches_updated_at ON part_batches
    `);
        await client.query(`
      CREATE TRIGGER trigger_update_part_batches_updated_at
        BEFORE UPDATE ON part_batches
        FOR EACH ROW
        EXECUTE FUNCTION update_part_batches_updated_at()
    `);
        console.log('✅ Trigger created');

        // Add comments
        console.log('📝 Adding table comments...');
        await client.query(`COMMENT ON TABLE part_batches IS 'Tracks individual batches of parts for FIFO inventory management'`);
        await client.query(`COMMENT ON COLUMN part_batches.batch_number IS 'Unique identifier for this batch (e.g., BATCH-2025-001)'`);
        await client.query(`COMMENT ON COLUMN part_batches.quantity_received IS 'Original quantity received in this batch'`);
        await client.query(`COMMENT ON COLUMN part_batches.quantity_remaining IS 'Current quantity remaining in this batch'`);
        await client.query(`COMMENT ON COLUMN part_batches.buying_price IS 'Cost per unit for this specific batch'`);
        console.log('✅ Comments added');

        // Create view
        console.log('👁️  Creating available_batches view...');
        await client.query(`
      CREATE OR REPLACE VIEW available_batches AS
      SELECT 
        pb.*,
        p.part_name,
        p.part_code,
        p.part_type
      FROM part_batches pb
      JOIN parts p ON pb.part_id = p.id
      WHERE pb.quantity_remaining > 0
      ORDER BY pb.date_of_purchase ASC, pb.id ASC
    `);
        await client.query(`COMMENT ON VIEW available_batches IS 'Shows all batches with remaining stock, ordered by FIFO (oldest first)'`);
        console.log('✅ View created');

        console.log('\n✅ part_batches table migration completed successfully!');
        console.log('📊 Verifying table structure...');

        // Verify the table was created
        const result = await client.query(`
      SELECT column_name, data_type, is_nullable
      FROM information_schema.columns
      WHERE table_name = 'part_batches'
      ORDER BY ordinal_position
    `);

        console.log('\n📋 part_batches table columns:');
        result.rows.forEach(col => {
            console.log(`  - ${col.column_name} (${col.data_type}) ${col.is_nullable === 'NO' ? 'NOT NULL' : ''}`);
        });

        console.log('\n🎉 Migration complete!\n');
        process.exit(0);
    } catch (error) {
        console.error('❌ Migration failed:', error.message);
        console.error(error);
        process.exit(1);
    } finally {
        if (client) client.release();
    }
}

runMigration();
