const db = require('./config/database');

async function checkOrgs() {
  try {
    const result = await db.query(`
      SELECT id, name FROM organizations 
      ORDER BY name
    `);

    console.log('\n📋 Organizations in database:\n');
    console.log('='.repeat(70));
    result.rows.forEach(org => {
      console.log(`ID: ${org.id.toString().padEnd(5)} | ${org.name}`);
    });
    console.log('='.repeat(70));
    console.log(`\nTotal: ${result.rows.length} organizations\n`);

    // Search for Pinefrost specifically
    const pinefrost = await db.query(`
      SELECT id, name FROM organizations 
      WHERE name ILIKE '%pine%' OR name ILIKE '%frost%'
    `);

    if (pinefrost.rows.length > 0) {
      console.log('\n🔍 Pinefrost-related organizations:\n');
      pinefrost.rows.forEach(org => {
        console.log(`ID: ${org.id} | ${org.name}`);
      });
    }

  } catch (error) {
    console.error('Error:', error.message);
    console.error(error);
  } finally {
    await db.pool.end();
  }
}

checkOrgs();
