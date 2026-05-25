const { Pool } = require('pg');
const fs = require('fs');
const path = require('path');
const readline = require('readline');

// Database configuration
const pool = new Pool({
    user: process.env.DB_USER || 'postgres',
    host: process.env.DB_HOST || 'localhost',
    database: process.env.DB_NAME || 'your_database_name',
    password: process.env.DB_PASSWORD || 'your_password',
    port: process.env.DB_PORT || 5432,
});

const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout
});

function question(query) {
    return new Promise(resolve => rl.question(query, resolve));
}

async function clearData() {
    console.log('\n' + '='.repeat(60));
    console.log('⚠️  WARNING: DATA DELETION SCRIPT');
    console.log('='.repeat(60));
    console.log('\nThis script will DELETE ALL business data including:');
    console.log('  - Service records');
    console.log('  - Parts inventory');
    console.log('  - Vehicles');
    console.log('  - Clients');
    console.log('  - Organizations');
    console.log('  - Financial records');
    console.log('\n✅ User accounts will be PRESERVED\n');
    console.log('='.repeat(60));

    // First confirmation
    const confirm1 = await question('\nDo you have a backup? (yes/no): ');
    if (confirm1.toLowerCase() !== 'yes') {
        console.log('\n❌ Please create a backup first!');
        console.log('Run: pg_dump -U username -d database_name > backup.sql\n');
        rl.close();
        process.exit(0);
    }

    // Second confirmation
    const confirm2 = await question('\nType "DELETE ALL DATA" to confirm: ');
    if (confirm2 !== 'DELETE ALL DATA') {
        console.log('\n❌ Confirmation failed. No data was deleted.\n');
        rl.close();
        process.exit(0);
    }

    // Final confirmation
    const confirm3 = await question('\nAre you absolutely sure? This cannot be undone! (yes/no): ');
    if (confirm3.toLowerCase() !== 'yes') {
        console.log('\n❌ Operation cancelled. No data was deleted.\n');
        rl.close();
        process.exit(0);
    }

    console.log('\n' + '='.repeat(60));
    console.log('🗑️  Starting data deletion...');
    console.log('='.repeat(60) + '\n');

    try {
        // Read the SQL file
        const sqlPath = path.join(__dirname, 'clear_all_data_except_users.sql');
        const sql = fs.readFileSync(sqlPath, 'utf8');

        // Execute the SQL
        console.log('Executing deletion script...');
        await pool.query(sql);

        console.log('\n✅ Data deletion completed successfully!\n');
        console.log('='.repeat(60));
        console.log('VERIFICATION RESULTS:');
        console.log('='.repeat(60) + '\n');

        // Show verification results
        const result = await pool.query(`
      SELECT 'Users (PRESERVED)' as table_name, COUNT(*) as count FROM users
      UNION ALL
      SELECT 'Service Records', COUNT(*) FROM service_records
      UNION ALL
      SELECT 'Parts', COUNT(*) FROM parts
      UNION ALL
      SELECT 'Vehicles', COUNT(*) FROM vehicles
      UNION ALL
      SELECT 'Clients', COUNT(*) FROM clients
      UNION ALL
      SELECT 'Organizations', COUNT(*) FROM organizations
      ORDER BY table_name
    `);

        result.rows.forEach(row => {
            const icon = row.table_name.includes('PRESERVED') ? '✅' :
                row.count === '0' ? '✅' : '⚠️';
            console.log(`${icon} ${row.table_name}: ${row.count}`);
        });

        console.log('\n' + '='.repeat(60));
        console.log('✅ All business data has been cleared!');
        console.log('✅ User accounts have been preserved!');
        console.log('='.repeat(60) + '\n');

    } catch (error) {
        console.error('\n❌ Error during data deletion:');
        console.error(error.message);
        console.log('\n⚠️  Some data may have been deleted.');
        console.log('⚠️  Restore from backup if needed.\n');
        process.exit(1);
    } finally {
        rl.close();
        await pool.end();
    }
}

// Run the script
clearData().catch(error => {
    console.error('Fatal error:', error);
    process.exit(1);
});
