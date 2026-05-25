/**
 * Inspect All Tables
 * 
 * This script shows all tables in the database and their row counts
 */

const db = require('./config/database');

const inspect = async () => {
    console.log('🔍 Database Inspection\n');
    console.log('='.repeat(70));

    try {
        await db.transaction(async (client) => {
            // Get all tables
            console.log('\n📊 All Tables in Database:\n');

            const tables = await client.query(`
                SELECT table_name
                FROM information_schema.tables
                WHERE table_schema = 'public'
                AND table_type = 'BASE TABLE'
                ORDER BY table_name
            `);

            if (tables.rows.length === 0) {
                console.log('No tables found!\n');
                throw new Error('NO_TABLES');
            }

            console.log(`Found ${tables.rows.length} tables:\n`);

            const tableData = [];

            for (const table of tables.rows) {
                const tableName = table.table_name;

                try {
                    // Get row count
                    const countResult = await client.query(`SELECT COUNT(*) FROM ${tableName}`);
                    const count = parseInt(countResult.rows[0].count);

                    tableData.push({
                        name: tableName,
                        count: count
                    });
                } catch (error) {
                    tableData.push({
                        name: tableName,
                        count: 'ERROR'
                    });
                }
            }

            // Sort by count (descending)
            tableData.sort((a, b) => {
                if (a.count === 'ERROR') return 1;
                if (b.count === 'ERROR') return -1;
                return b.count - a.count;
            });

            // Display table data
            tableData.forEach((t, idx) => {
                const icon = t.count > 0 ? '📦' : '📭';
                const countStr = t.count === 'ERROR' ? 'ERROR' : t.count.toString().padStart(6);
                console.log(`${icon} ${(idx + 1).toString().padStart(2)}. ${t.name.padEnd(30)} ${countStr} rows`);
            });

            console.log('\n' + '='.repeat(70));

            // Show tables with data
            const tablesWithData = tableData.filter(t => t.count > 0 && t.count !== 'ERROR');

            if (tablesWithData.length > 0) {
                console.log('\n⚠️  Tables with Data:\n');

                for (const table of tablesWithData) {
                    console.log(`\n📦 ${table.name} (${table.count} rows):`);
                    console.log('─'.repeat(70));

                    try {
                        // Get sample data (first 5 rows)
                        const sampleData = await client.query(`
                            SELECT * FROM ${table.name} LIMIT 5
                        `);

                        if (sampleData.rows.length > 0) {
                            // Get column names
                            const columns = Object.keys(sampleData.rows[0]);

                            sampleData.rows.forEach((row, idx) => {
                                console.log(`\nRow ${idx + 1}:`);
                                columns.forEach(col => {
                                    let value = row[col];
                                    if (value === null) value = 'NULL';
                                    else if (typeof value === 'object') value = JSON.stringify(value);
                                    else value = value.toString();

                                    // Truncate long values
                                    if (value.length > 50) value = value.substring(0, 47) + '...';

                                    console.log(`  ${col}: ${value}`);
                                });
                            });

                            if (table.count > 5) {
                                console.log(`\n... and ${table.count - 5} more rows`);
                            }
                        }
                    } catch (error) {
                        console.log(`  Error reading data: ${error.message}`);
                    }
                }

                console.log('\n' + '='.repeat(70));
                console.log('\n💡 To delete data from these tables, you can run:');
                console.log('   node wipeAllDataKeepUsers.js\n');

            } else {
                console.log('\n✅ All tables are empty (except possibly users)!\n');
            }

            console.log('='.repeat(70) + '\n');

            throw new Error('INSPECTION_COMPLETE');
        });
    } catch (error) {
        if (error.message !== 'INSPECTION_COMPLETE' && error.message !== 'NO_TABLES') {
            console.error('\n❌ Error:', error.message);
            console.error(error.stack);
        }
    }

    process.exit(0);
};

inspect();
