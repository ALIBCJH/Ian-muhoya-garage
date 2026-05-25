require('dotenv').config();
const db = require('./config/database');

async function viewDatabase() {
    try {
        console.log('\n🗄️  DATABASE STRUCTURE AND DATA\n');
        console.log('='.repeat(80));
        console.log(`Database: ${process.env.DB_NAME || 'garage_db'}`);
        console.log('='.repeat(80));

        // Get all tables
        const tablesResult = await db.query(`
      SELECT table_name 
      FROM information_schema.tables 
      WHERE table_schema = 'public' 
      AND table_type = 'BASE TABLE'
      ORDER BY table_name
    `);

        const tables = tablesResult.rows.map(row => row.table_name);

        for (const tableName of tables) {
            console.log(`\n\n📋 TABLE: ${tableName.toUpperCase()}`);
            console.log('-'.repeat(80));

            // Get column information
            const columnsResult = await db.query(`
        SELECT 
          column_name, 
          data_type, 
          character_maximum_length,
          is_nullable,
          column_default
        FROM information_schema.columns 
        WHERE table_name = $1 
        ORDER BY ordinal_position
      `, [tableName]);

            console.log('\n📊 COLUMNS:');
            columnsResult.rows.forEach(col => {
                const nullable = col.is_nullable === 'YES' ? 'NULL' : 'NOT NULL';
                const length = col.character_maximum_length ? `(${col.character_maximum_length})` : '';
                const defaultVal = col.column_default ? ` DEFAULT ${col.column_default}` : '';
                console.log(`   • ${col.column_name}: ${col.data_type}${length} ${nullable}${defaultVal}`);
            });

            // Get row count
            const countResult = await db.query(`SELECT COUNT(*) FROM ${tableName}`);
            const rowCount = parseInt(countResult.rows[0].count);
            console.log(`\n📈 TOTAL ROWS: ${rowCount}`);

            // Get sample data (first 5 rows)
            if (rowCount > 0) {
                const dataResult = await db.query(`SELECT * FROM ${tableName} LIMIT 5`);
                console.log('\n📝 SAMPLE DATA (First 5 rows):');

                if (dataResult.rows.length > 0) {
                    // Display as a formatted table
                    console.table(dataResult.rows);
                }
            } else {
                console.log('\n⚠️  No data in this table');
            }

            // Get indexes
            const indexResult = await db.query(`
        SELECT indexname, indexdef 
        FROM pg_indexes 
        WHERE tablename = $1 
        AND schemaname = 'public'
      `, [tableName]);

            if (indexResult.rows.length > 0) {
                console.log('\n🔍 INDEXES:');
                indexResult.rows.forEach(idx => {
                    console.log(`   • ${idx.indexname}`);
                });
            }

            // Get foreign keys
            const fkResult = await db.query(`
        SELECT
          tc.constraint_name,
          kcu.column_name,
          ccu.table_name AS foreign_table_name,
          ccu.column_name AS foreign_column_name
        FROM information_schema.table_constraints AS tc
        JOIN information_schema.key_column_usage AS kcu
          ON tc.constraint_name = kcu.constraint_name
        JOIN information_schema.constraint_column_usage AS ccu
          ON ccu.constraint_name = tc.constraint_name
        WHERE tc.constraint_type = 'FOREIGN KEY'
          AND tc.table_name = $1
      `, [tableName]);

            if (fkResult.rows.length > 0) {
                console.log('\n🔗 FOREIGN KEYS:');
                fkResult.rows.forEach(fk => {
                    console.log(`   • ${fk.column_name} → ${fk.foreign_table_name}(${fk.foreign_column_name})`);
                });
            }
        }

        // Summary
        console.log('\n\n' + '='.repeat(80));
        console.log('📊 DATABASE SUMMARY');
        console.log('='.repeat(80));
        console.log(`Total Tables: ${tables.length}`);

        for (const tableName of tables) {
            const countResult = await db.query(`SELECT COUNT(*) FROM ${tableName}`);
            const rowCount = parseInt(countResult.rows[0].count);
            console.log(`   • ${tableName}: ${rowCount} rows`);
        }

        console.log('\n✅ Database view completed!\n');
        process.exit(0);
    } catch (error) {
        console.error('\n❌ Error viewing database:', error.message);
        console.error(error);
        process.exit(1);
    }
}

viewDatabase();
