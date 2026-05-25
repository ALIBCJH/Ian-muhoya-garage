const db = require('./config/database');

const list = async () => {
  try {
    const client = await db.pool.connect();
    
    const result = await client.query(`
      SELECT 
        v.registration_number,
        v.make_model,
        o.name as organization,
        c.name as client,
        COUNT(sr.id) as services
      FROM vehicles v
      LEFT JOIN organizations o ON v.organization_id = o.id
      LEFT JOIN clients c ON v.client_id = c.id
      LEFT JOIN service_records sr ON v.id = sr.vehicle_id
      GROUP BY v.id, v.registration_number, v.make_model, o.name, c.name
      ORDER BY v.registration_number
    `);

    console.log('\n📋 Vehicles in Database:\n');
    result.rows.forEach(v => {
      const owner = v.organization || v.client || 'Unknown';
      console.log(`   ${v.registration_number} - ${v.make_model || 'N/A'}`);
      console.log(`      Owner: ${owner} | Services: ${v.services}`);
    });
    console.log('');

    client.release();
    process.exit(0);
  } catch (err) {
    console.error('Error:', err.message);
    process.exit(1);
  }
};

list();
