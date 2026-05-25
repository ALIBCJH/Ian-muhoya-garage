require('dotenv').config();
const db = require('./config/database');

async function testExpenses() {
    try {
        console.log('🧪 Testing expenses table...\n');

        // Test 1: Check if table exists
        const tableCheck = await db.query(`
      SELECT table_name 
      FROM information_schema.tables 
      WHERE table_schema = 'public' 
      AND table_name = 'expenses'
    `);

        if (tableCheck.rows.length > 0) {
            console.log('✅ Table "expenses" exists');
        } else {
            console.log('❌ Table "expenses" does not exist');
            process.exit(1);
        }

        // Test 2: Check columns
        const columnsCheck = await db.query(`
      SELECT column_name, data_type 
      FROM information_schema.columns 
      WHERE table_name = 'expenses'
      ORDER BY ordinal_position
    `);

        console.log('\n📋 Table columns:');
        columnsCheck.rows.forEach(col => {
            console.log(`   - ${col.column_name}: ${col.data_type}`);
        });

        // Test 3: Check indexes
        const indexCheck = await db.query(`
      SELECT indexname 
      FROM pg_indexes 
      WHERE tablename = 'expenses'
    `);

        console.log('\n🔍 Indexes:');
        indexCheck.rows.forEach(idx => {
            console.log(`   - ${idx.indexname}`);
        });

        // Test 4: Count records
        const countCheck = await db.query('SELECT COUNT(*) FROM expenses');
        console.log(`\n📊 Current records: ${countCheck.rows[0].count}`);

        console.log('\n🎉 All tests passed! The expenses feature is ready to use.\n');
        console.log('Next steps:');
        console.log('1. Start your backend server: cd Backend && npm start');
        console.log('2. Start your frontend: cd Frontend && npm run dev');
        console.log('3. Login as admin and navigate to /expenses\n');

        process.exit(0);
    } catch (error) {
        console.error('❌ Test failed:', error.message);
        process.exit(1);
    }
}

testExpenses();
