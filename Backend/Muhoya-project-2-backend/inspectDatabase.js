const db = require('./config/database');

const colors = {
    reset: '\x1b[0m',
    bright: '\x1b[1m',
    cyan: '\x1b[36m',
    green: '\x1b[32m',
    yellow: '\x1b[33m',
    blue: '\x1b[34m',
    magenta: '\x1b[35m',
};

async function inspectDatabase() {
    try {
        console.log(`\n${colors.bright}${colors.cyan}╔════════════════════════════════════════════════════════════╗${colors.reset}`);
        console.log(`${colors.bright}${colors.cyan}║          MUHOYA GARAGE DATABASE INSPECTION                 ║${colors.reset}`);
        console.log(`${colors.bright}${colors.cyan}╚════════════════════════════════════════════════════════════╝${colors.reset}\n`);

        // Get all tables
        const tablesResult = await db.query(`
      SELECT table_name 
      FROM information_schema.tables 
      WHERE table_schema = 'public' 
      AND table_type = 'BASE TABLE'
      ORDER BY table_name;
    `);

        const tables = tablesResult.rows.map(row => row.table_name);

        for (const tableName of tables) {
            // Get table structure
            const columnsResult = await db.query(`
        SELECT 
          column_name, 
          data_type, 
          character_maximum_length,
          column_default,
          is_nullable
        FROM information_schema.columns 
        WHERE table_name = $1
        ORDER BY ordinal_position;
      `, [tableName]);

            // Get row count
            const countResult = await db.query(`SELECT COUNT(*) as count FROM ${tableName}`);
            const rowCount = countResult.rows[0].count;

            // Print table header
            console.log(`${colors.bright}${colors.green}┌─ TABLE: ${tableName.toUpperCase()} ${colors.reset}${colors.yellow}(${rowCount} rows)${colors.reset}`);
            console.log(`${colors.green}├─────────────────────────────────────────────────────────────${colors.reset}`);

            // Print columns
            columnsResult.rows.forEach((col, index) => {
                const isLast = index === columnsResult.rows.length - 1;
                const prefix = isLast ? '└──' : '├──';
                const type = col.character_maximum_length
                    ? `${col.data_type}(${col.character_maximum_length})`
                    : col.data_type;
                const nullable = col.is_nullable === 'YES' ? 'NULL' : 'NOT NULL';
                const defaultVal = col.column_default ? ` DEFAULT ${col.column_default}` : '';

                console.log(`${colors.green}${prefix}${colors.reset} ${colors.bright}${col.column_name}${colors.reset}: ${colors.blue}${type}${colors.reset} ${colors.magenta}${nullable}${colors.reset}${defaultVal}`);
            });

            // If table has data, show sample
            if (parseInt(rowCount) > 0) {
                console.log(`\n${colors.yellow}   Sample Data (first 3 rows):${colors.reset}`);
                const sampleData = await db.query(`SELECT * FROM ${tableName} LIMIT 3`);

                if (sampleData.rows.length > 0) {
                    sampleData.rows.forEach((row, idx) => {
                        console.log(`${colors.cyan}   Row ${idx + 1}:${colors.reset}`);
                        Object.keys(row).forEach(key => {
                            let value = row[key];
                            if (value === null) value = 'NULL';
                            else if (typeof value === 'object') value = JSON.stringify(value);
                            else if (typeof value === 'string' && value.length > 50) value = value.substring(0, 47) + '...';
                            console.log(`      ${key}: ${value}`);
                        });
                    });
                }
            }

            console.log('\n');
        }

        // Summary
        console.log(`${colors.bright}${colors.cyan}╔════════════════════════════════════════════════════════════╗${colors.reset}`);
        console.log(`${colors.bright}${colors.cyan}║                    DATABASE SUMMARY                        ║${colors.reset}`);
        console.log(`${colors.bright}${colors.cyan}╚════════════════════════════════════════════════════════════╝${colors.reset}\n`);

        for (const tableName of tables) {
            const countResult = await db.query(`SELECT COUNT(*) as count FROM ${tableName}`);
            const count = countResult.rows[0].count;
            console.log(`${colors.green}${tableName.padEnd(25)}${colors.reset}: ${colors.yellow}${count} records${colors.reset}`);
        }

        console.log('\n');
        process.exit(0);
    } catch (error) {
        console.error(`${colors.bright}❌ Error:${colors.reset}`, error.message);
        process.exit(1);
    }
}

inspectDatabase();
