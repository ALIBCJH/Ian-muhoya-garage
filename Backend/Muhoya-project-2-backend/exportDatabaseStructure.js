require('dotenv').config();
const fs = require('fs');
const db = require('./config/database');

async function exportDatabaseStructure() {
    try {
        console.log('🗄️  Exporting database structure...\n');

        let output = '';
        output += '='.repeat(80) + '\n';
        output += `DATABASE STRUCTURE: ${process.env.DB_NAME || 'garage_db'}\n`;
        output += `Generated: ${new Date().toLocaleString()}\n`;
        output += '='.repeat(80) + '\n\n';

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
            output += `\nTABLE: ${tableName}\n`;
            output += '-'.repeat(80) + '\n';

            // Get columns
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

            output += '\nColumns:\n';
            columnsResult.rows.forEach(col => {
                const nullable = col.is_nullable === 'YES' ? 'NULL' : 'NOT NULL';
                const length = col.character_maximum_length ? `(${col.character_maximum_length})` : '';
                const defaultVal = col.column_default ? ` DEFAULT ${col.column_default}` : '';
                output += `  - ${col.column_name}: ${col.data_type}${length} ${nullable}${defaultVal}\n`;
            });

            // Get row count
            const countResult = await db.query(`SELECT COUNT(*) FROM ${tableName}`);
            const rowCount = parseInt(countResult.rows[0].count);
            output += `\nTotal Rows: ${rowCount}\n`;

            // Get foreign keys
            const fkResult = await db.query(`
        SELECT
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
                output += '\nForeign Keys:\n';
                fkResult.rows.forEach(fk => {
                    output += `  - ${fk.column_name} → ${fk.foreign_table_name}(${fk.foreign_column_name})\n`;
                });
            }

            output += '\n';
        }

        // Summary
        output += '\n' + '='.repeat(80) + '\n';
        output += 'SUMMARY\n';
        output += '='.repeat(80) + '\n';
        output += `Total Tables: ${tables.length}\n\n`;

        for (const tableName of tables) {
            const countResult = await db.query(`SELECT COUNT(*) FROM ${tableName}`);
            const rowCount = parseInt(countResult.rows[0].count);
            output += `  ${tableName}: ${rowCount} rows\n`;
        }

        // Write to file
        const filename = `database_structure_${Date.now()}.txt`;
        fs.writeFileSync(filename, output);

        console.log(`✅ Database structure exported to: ${filename}\n`);
        console.log('Preview:\n');
        console.log(output);

        process.exit(0);
    } catch (error) {
        console.error('❌ Error:', error.message);
        console.error(error);
        process.exit(1);
    }
}

exportDatabaseStructure();
