const { Pool } = require('pg');
require('dotenv').config();

const pool = new Pool({
    host: process.env.DB_HOST,
    port: process.env.DB_PORT,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME,
});

async function addKilometreColumns() {
    const client = await pool.connect();

    try {
        console.log('🚀 Starting migration: Add kilometre_in and kilometre_out columns...\n');

        // Check if columns already exist
        const checkQuery = `
            SELECT column_name 
            FROM information_schema.columns 
            WHERE table_name = 'service_records' 
            AND column_name IN ('kilometre_in', 'kilometre_out');
        `;
        const existing = await client.query(checkQuery);

        if (existing.rows.length > 0) {
            console.log('⚠️  Columns already exist:');
            existing.rows.forEach(row => console.log(`   - ${row.column_name}`));
            console.log('\n✅ Migration not needed - columns already present');
            return;
        }

        // Add the columns
        await client.query('BEGIN');

        console.log('📝 Adding kilometre_in column...');
        await client.query(`
            ALTER TABLE service_records 
            ADD COLUMN kilometre_in INTEGER;
        `);

        console.log('📝 Adding kilometre_out column...');
        await client.query(`
            ALTER TABLE service_records 
            ADD COLUMN kilometre_out INTEGER;
        `);

        console.log('🔒 Adding constraint: kilometre_out >= kilometre_in...');
        await client.query(`
            ALTER TABLE service_records 
            ADD CONSTRAINT check_kilometre_out_greater_than_in 
            CHECK (kilometre_out IS NULL OR kilometre_in IS NULL OR kilometre_out >= kilometre_in);
        `);

        await client.query('COMMIT');

        console.log('\n✅ Migration completed successfully!');
        console.log('\n📊 Verifying columns...');

        const verify = await client.query(`
            SELECT column_name, data_type, is_nullable 
            FROM information_schema.columns 
            WHERE table_name = 'service_records' 
            AND column_name IN ('kilometre_in', 'kilometre_out')
            ORDER BY ordinal_position;
        `);

        console.log('\nAdded columns:');
        verify.rows.forEach(row => {
            console.log(`  ✓ ${row.column_name} (${row.data_type}, nullable: ${row.is_nullable})`);
        });

    } catch (error) {
        await client.query('ROLLBACK');
        console.error('❌ Migration failed:', error.message);
        throw error;
    } finally {
        client.release();
        await pool.end();
    }
}

addKilometreColumns()
    .then(() => {
        console.log('\n🎉 All done!');
        process.exit(0);
    })
    .catch((error) => {
        console.error('\n💥 Error:', error);
        process.exit(1);
    });
