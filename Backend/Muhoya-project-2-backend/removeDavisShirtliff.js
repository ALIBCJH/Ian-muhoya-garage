const db = require('./config/database');

async function removeDavisShirtliff() {
  console.log('🗑️  Remove Davis & Shirtliff Company');
  console.log('='.repeat(70));

  try {
    console.log('\n1️⃣  Finding Davis & Shirtliff organization...\n');
    
    const orgResult = await db.query(`
      SELECT id, name FROM organizations 
      WHERE name ILIKE '%davis%' OR name ILIKE '%shirtliff%'
    `);

    if (orgResult.rows.length === 0) {
      console.log('❌ Davis & Shirtliff organization not found');
      console.log('   Nothing to delete.');
      return;
    }

    const organization = orgResult.rows[0];
    console.log(`✅ Found: ${organization.name} (ID: ${organization.id})`);

    // Get vehicles
    console.log('\n2️⃣  Finding vehicles...\n');
    const vehiclesResult = await db.query(`
      SELECT id, registration_number, make_model 
      FROM vehicles 
      WHERE organization_id = $1
    `, [organization.id]);

    console.log(`   Found ${vehiclesResult.rows.length} vehicle(s):`);
    vehiclesResult.rows.forEach(v => {
      console.log(`   - ${v.registration_number} (${v.make_model})`);
    });

    if (vehiclesResult.rows.length === 0) {
      console.log('\n3️⃣  No vehicles found, proceeding to delete organization...\n');
    } else {
      // Get services for these vehicles
      console.log('\n3️⃣  Finding services for these vehicles...\n');
      const vehicleIds = vehiclesResult.rows.map(v => v.id);
      
      const servicesResult = await db.query(`
        SELECT id, service_date, total_amount, description
        FROM service_records 
        WHERE vehicle_id = ANY($1)
      `, [vehicleIds]);

      console.log(`   Found ${servicesResult.rows.length} service(s):`);
      servicesResult.rows.forEach(s => {
        console.log(`   - Service #${s.id} on ${new Date(s.service_date).toLocaleDateString()}: KES ${parseFloat(s.total_amount).toLocaleString()}`);
        if (s.description) {
          console.log(`     ${s.description}`);
        }
      });

      // Start deletion
      console.log('\n4️⃣  Starting deletion process...\n');
      
      await db.transaction(async (client) => {
        let deletedCount = {
          serviceParts: 0,
          otherExpenses: 0,
          services: 0,
          vehicles: 0,
          organization: 0
        };

        // Delete service_parts entries
        if (servicesResult.rows.length > 0) {
          const serviceIds = servicesResult.rows.map(s => s.id);
          
          console.log('   🔧 Deleting service parts...');
          const servicePartsResult = await client.query(`
            DELETE FROM service_parts 
            WHERE service_id = ANY($1)
            RETURNING id
          `, [serviceIds]);
          deletedCount.serviceParts = servicePartsResult.rows.length;
          console.log(`   ✅ Deleted ${deletedCount.serviceParts} service parts entries`);

          // Note: other_expenses table doesn't exist in schema, skipping
          deletedCount.otherExpenses = 0;

          // Delete service records
          console.log('   📋 Deleting service records...');
          const servicesDeleteResult = await client.query(`
            DELETE FROM service_records 
            WHERE vehicle_id = ANY($1)
            RETURNING id
          `, [vehicleIds]);
          deletedCount.services = servicesDeleteResult.rows.length;
          console.log(`   ✅ Deleted ${deletedCount.services} service records`);
        }

        // Delete vehicles
        console.log('   🚗 Deleting vehicles...');
        const vehiclesDeleteResult = await client.query(`
          DELETE FROM vehicles 
          WHERE organization_id = $1
          RETURNING id
        `, [organization.id]);
        deletedCount.vehicles = vehiclesDeleteResult.rows.length;
        console.log(`   ✅ Deleted ${deletedCount.vehicles} vehicles`);

        // Delete organization
        console.log('   🏢 Deleting organization...');
        const orgDeleteResult = await client.query(`
          DELETE FROM organizations 
          WHERE id = $1
          RETURNING id
        `, [organization.id]);
        deletedCount.organization = orgDeleteResult.rows.length;
        console.log(`   ✅ Deleted organization`);

        return deletedCount;
      });
    }

    console.log('\n' + '='.repeat(70));
    console.log('✅ DELETION COMPLETE!');
    console.log('='.repeat(70));
    console.log('\n📊 Summary:');
    console.log(`   Organization: ${organization.name}`);
    console.log(`   Vehicles Removed: ${vehiclesResult.rows.length}`);
    const serviceCount = vehiclesResult.rows.length > 0 ? (servicesResult?.rows?.length || 0) : 0;
    console.log(`   Services Removed: ${serviceCount}`);
    console.log('\n💡 Davis & Shirtliff has been completely removed from the system.');
    console.log('='.repeat(70));

  } catch (error) {
    console.error('\n❌ Error:', error.message);
    console.error(error);
  } finally {
    await db.pool.end();
  }
}

removeDavisShirtliff();
