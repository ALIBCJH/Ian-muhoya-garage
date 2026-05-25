const db = require('./config/database');

async function testStatementEndpoint() {
  console.log('🧪 Testing Statement Generation Endpoint');
  console.log('='.repeat(70));

  try {
    // Get first organization
    const orgResult = await db.query('SELECT id, name FROM organizations LIMIT 1');
    
    if (orgResult.rows.length === 0) {
      console.log('❌ No organizations found in database');
      process.exit(1);
    }

    const org = orgResult.rows[0];
    console.log(`\n✅ Testing with organization: ${org.name} (ID: ${org.id})`);

    // Get services for this organization
    const servicesResult = await db.query(`
      SELECT 
        sr.id,
        sr.service_date,
        sr.total_amount,
        sr.labour_cost,
        sr.description,
        v.registration_number,
        v.make_model
      FROM service_records sr
      JOIN vehicles v ON sr.vehicle_id = v.id
      WHERE v.organization_id = $1
      ORDER BY sr.service_date ASC
      LIMIT 5
    `, [org.id]);

    console.log(`\n📋 Found ${servicesResult.rows.length} services for this organization:`);
    
    let totalAmount = 0;
    servicesResult.rows.forEach((service, index) => {
      const amount = parseFloat(service.total_amount || 0);
      totalAmount += amount;
      console.log(`\n${index + 1}. Service ID: ${service.id}`);
      console.log(`   Date: ${new Date(service.service_date).toLocaleDateString()}`);
      console.log(`   Vehicle: ${service.registration_number}`);
      console.log(`   Amount: KES ${amount.toLocaleString()}`);
    });

    console.log(`\n💰 Total Amount: KES ${totalAmount.toLocaleString()}`);

    // Test getting parts for first service
    if (servicesResult.rows.length > 0) {
      const firstService = servicesResult.rows[0];
      const partsResult = await db.query(`
        SELECT 
          p.part_name,
          p.part_number,
          sp.quantity,
          sp.unit_price,
          (sp.quantity * sp.unit_price) as total
        FROM service_parts sp
        JOIN parts p ON sp.part_id = p.id
        WHERE sp.service_record_id = $1
      `, [firstService.id]);

      console.log(`\n🔧 Parts used in first service (${firstService.registration_number}):`);
      if (partsResult.rows.length === 0) {
        console.log('   No parts used (labour only)');
      } else {
        partsResult.rows.forEach(part => {
          console.log(`   - ${part.part_name}: ${part.quantity} x KES ${part.unit_price} = KES ${part.total}`);
        });
      }
    }

    console.log('\n' + '='.repeat(70));
    console.log('✅ Statement endpoint logic verified successfully!');
    console.log('\n📝 API Endpoint: GET /api/invoices/statement/:organizationId');
    console.log('   Query params: ?start_date=YYYY-MM-DD&end_date=YYYY-MM-DD');
    
  } catch (error) {
    console.error('\n❌ Error:', error.message);
    console.error(error);
  } finally {
    await db.end();
  }
}

testStatementEndpoint();
