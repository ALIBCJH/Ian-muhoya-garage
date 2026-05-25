const { Pool } = require('pg');
require('dotenv').config();

const pool = new Pool({
    host: process.env.DB_HOST,
    port: process.env.DB_PORT,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME,
});

async function viewClientsTable() {
    const client = await pool.connect();

    try {
        console.log('🔍 Fetching clients table data...\n');

        // Get table structure
        const structureQuery = `
      SELECT 
        column_name, 
        data_type, 
        character_maximum_length,
        is_nullable,
        column_default
      FROM information_schema.columns
      WHERE table_name = 'clients'
      ORDER BY ordinal_position;
    `;

        const structure = await client.query(structureQuery);

        console.log('📋 TABLE STRUCTURE:');
        console.log('==================');
        structure.rows.forEach(col => {
            console.log(`  ${col.column_name.padEnd(25)} | ${col.data_type.padEnd(20)} | Nullable: ${col.is_nullable}`);
        });

        // Get all clients
        const dataQuery = 'SELECT * FROM clients ORDER BY id';
        const data = await client.query(dataQuery);

        console.log('\n📊 TABLE DATA:');
        console.log('==============');
        console.log(`Total Clients: ${data.rows.length}\n`);

        if (data.rows.length === 0) {
            console.log('⚠️  No clients found in the table');
        } else {
            data.rows.forEach((row, index) => {
                console.log(`\n--- Client #${index + 1} (ID: ${row.id}) ---`);
                Object.keys(row).forEach(key => {
                    let value = row[key];
                    if (value instanceof Date) {
                        value = value.toISOString();
                    }
                    console.log(`  ${key.padEnd(20)}: ${value}`);
                });
            });
        }

        // Get count by any relevant grouping
        const countQuery = 'SELECT COUNT(*) as total FROM clients';
        const count = await client.query(countQuery);

        console.log('\n\n📈 SUMMARY:');
        console.log('===========');
        console.log(`Total Records: ${count.rows[0].total}`);

    } catch (error) {
        console.error('❌ Error:', error.message);
        console.error(error);
    } finally {
        client.release();
        await pool.end();
    }
}

viewClientsTable();
