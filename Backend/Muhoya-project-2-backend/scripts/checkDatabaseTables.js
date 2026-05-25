const { pool } = require('../config/database');

/**
 * Script to check all tables in the database
 * Displays table names, column information, and row counts
 */

async function checkDatabaseTables() {
    console.log('\n========================================');
    console.log('DATABASE TABLES INSPECTION');
    console.log('========================================\n');

    const client = await pool.connect();

    try {
        // Get all tables in the public schema
        const tablesQuery = await client.query(`
      SELECT table_name 
      FROM information_schema.tables 
      WHERE table_schema = 'public' 
        AND table_type = 'BASE TABLE'
      ORDER BY table_name;
    `);

        const tables = tablesQuery.rows;

        console.log(`📊 Found ${tables.length} tables in the database\n`);

        // Loop through each table and get details
        for (const table of tables) {
            const tableName = table.table_name;

            console.log('━'.repeat(60));
            console.log(`📋 TABLE: ${tableName.toUpperCase()}`);
            console.log('━'.repeat(60));

            // Get column information
            const columnsQuery = await client.query(`
        SELECT 
          column_name,
          data_type,
          character_maximum_length,
          is_nullable,
          column_default
        FROM information_schema.columns
        WHERE table_schema = 'public' 
          AND table_name = $1
        ORDER BY ordinal_position;
      `, [tableName]);

            const columns = columnsQuery.rows;

            // Get row count
            const countQuery = await client.query(`SELECT COUNT(*) as count FROM ${tableName}`);
            const rowCount = countQuery.rows[0].count;

            console.log(`\n📊 Row Count: ${rowCount}`);
            console.log(`\n📝 Columns (${columns.length}):\n`);

            // Display columns in a formatted way
            columns.forEach((col, index) => {
                const nullable = col.is_nullable === 'YES' ? '(nullable)' : '(NOT NULL)';
                const maxLength = col.character_maximum_length ? `(${col.character_maximum_length})` : '';
                const defaultVal = col.column_default ? `DEFAULT: ${col.column_default}` : '';

                console.log(`  ${index + 1}. ${col.column_name}`);
                console.log(`     Type: ${col.data_type}${maxLength} ${nullable}`);
                if (defaultVal) {
                    console.log(`     ${defaultVal}`);
                }
            });

            // Get foreign key constraints
            const fkQuery = await client.query(`
        SELECT
          kcu.column_name,
          ccu.table_name AS foreign_table_name,
          ccu.column_name AS foreign_column_name
        FROM information_schema.table_constraints AS tc
        JOIN information_schema.key_column_usage AS kcu
          ON tc.constraint_name = kcu.constraint_name
          AND tc.table_schema = kcu.table_schema
        JOIN information_schema.constraint_column_usage AS ccu
          ON ccu.constraint_name = tc.constraint_name
          AND ccu.table_schema = tc.table_schema
        WHERE tc.constraint_type = 'FOREIGN KEY'
          AND tc.table_name = $1;
      `, [tableName]);

            if (fkQuery.rows.length > 0) {
                console.log(`\n🔗 Foreign Keys:\n`);
                fkQuery.rows.forEach((fk) => {
                    console.log(`  ${fk.column_name} → ${fk.foreign_table_name}.${fk.foreign_column_name}`);
                });
            }

            // Get indexes
            const indexQuery = await client.query(`
        SELECT
          indexname,
          indexdef
        FROM pg_indexes
        WHERE tablename = $1
          AND schemaname = 'public'
        ORDER BY indexname;
      `, [tableName]);

            if (indexQuery.rows.length > 0) {
                console.log(`\n📑 Indexes (${indexQuery.rows.length}):\n`);
                indexQuery.rows.forEach((idx) => {
                    console.log(`  ${idx.indexname}`);
                });
            }

            console.log('\n');
        }

        // Summary
        console.log('━'.repeat(60));
        console.log('📊 DATABASE SUMMARY');
        console.log('━'.repeat(60));
        console.log('\nTable Name                    | Row Count');
        console.log('-'.repeat(60));

        for (const table of tables) {
            const tableName = table.table_name;
            const countQuery = await client.query(`SELECT COUNT(*) as count FROM ${tableName}`);
            const rowCount = countQuery.rows[0].count;
            const paddedName = tableName.padEnd(30);
            console.log(`${paddedName}| ${rowCount}`);
        }

        console.log('\n========================================');
        console.log('✅ DATABASE INSPECTION COMPLETE');
        console.log('========================================\n');

    } catch (error) {
        console.error('\n❌ Error inspecting database:', error.message);
        throw error;
    } finally {
        client.release();
        await pool.end();
    }
}

// Run the script
checkDatabaseTables()
    .then(() => {
        console.log('Script completed successfully!');
        process.exit(0);
    })
    .catch((error) => {
        console.error('Script failed:', error);
        process.exit(1);
    });
