const db = require('./config/database');

async function deleteAllServices() {
  console.log('🗑️  Delete All Service Records');
  console.log('='.repeat(70));
  console.log('⚠️  This will delete ALL services but keep:');
  console.log('   ✅ Organizations');
  console.log('   ✅ Clients');
  console.log('   ✅ Vehicles');
  console.log('   ✅ Parts (stock will be reset)');
  console.log('='.repeat(70));

  try {
    // 1. Get count of services
    console.log('\n1️⃣  Counting existing services...\n');
    const serviceCount = await db.query('SELECT COUNT(*) FROM service_records');
    const totalServices = parseInt(serviceCount.rows[0].count);
    
    console.log(`   Found ${totalServices} service records to delete`);

    if (totalServices === 0) {
      console.log('\n✅ No services to delete. Database is already clean.');
      return;
    }

    // 2. Get service_parts count
    const servicePartsCount = await db.query('SELECT COUNT(*) FROM service_parts');
    const totalServiceParts = parseInt(servicePartsCount.rows[0].count);
    console.log(`   Found ${totalServiceParts} service_parts entries to delete`);

    // 3. Show sample of services to be deleted
    console.log('\n📋 Sample of services to be deleted:\n');
    const sampleServices = await db.query(`
      SELECT 
        sr.id,
        sr.service_date,
        sr.total_amount,
        v.registration_number,
        COALESCE(o.name, c.name) as owner
      FROM service_records sr
      JOIN vehicles v ON sr.vehicle_id = v.id
      LEFT JOIN organizations o ON v.organization_id = o.id
      LEFT JOIN clients c ON v.client_id = c.id
      ORDER BY sr.service_date DESC
      LIMIT 10
    `);

    sampleServices.rows.forEach((s, i) => {
      console.log(`   ${i + 1}. ${s.registration_number} (${s.owner})`);
      console.log(`      Date: ${new Date(s.service_date).toLocaleDateString()}`);
      console.log(`      Amount: KES ${parseFloat(s.total_amount).toLocaleString()}`);
    });

    console.log('\n' + '='.repeat(70));
    console.log('⚠️  WARNING: This action cannot be undone!');
    console.log('='.repeat(70));
    console.log('\nStarting deletion in 3 seconds...');
    
    // Wait 3 seconds
    await new Promise(resolve => setTimeout(resolve, 3000));

    // 4. Delete in transaction
    console.log('\n2️⃣  Deleting service records...\n');
    
    await db.transaction(async (client) => {
      // Delete service_parts first (foreign key constraint)
      console.log('   🔧 Deleting service_parts entries...');
      const servicePartsResult = await client.query('DELETE FROM service_parts RETURNING id');
      console.log(`   ✅ Deleted ${servicePartsResult.rows.length} service_parts entries`);

      // Delete service_records
      console.log('   📋 Deleting service_records...');
      const servicesResult = await client.query('DELETE FROM service_records RETURNING id');
      console.log(`   ✅ Deleted ${servicesResult.rows.length} service records`);

      // Reset parts stock to 0 (since all services are deleted)
      console.log('   📦 Resetting parts stock to 0...');
      const partsResult = await client.query('UPDATE parts SET stock_quantity = 0 RETURNING id');
      console.log(`   ✅ Reset stock for ${partsResult.rows.length} parts`);
    });

    // 5. Verify deletion
    console.log('\n3️⃣  Verifying deletion...\n');
    
    const remainingServices = await db.query('SELECT COUNT(*) FROM service_records');
    const remainingServiceParts = await db.query('SELECT COUNT(*) FROM service_parts');
    
    console.log(`   Service records remaining: ${remainingServices.rows[0].count}`);
    console.log(`   Service parts remaining: ${remainingServiceParts.rows[0].count}`);

    // 6. Check what's left
    console.log('\n4️⃣  Checking remaining data...\n');
    
    const orgCount = await db.query('SELECT COUNT(*) FROM organizations');
    const clientCount = await db.query('SELECT COUNT(*) FROM clients');
    const vehicleCount = await db.query('SELECT COUNT(*) FROM vehicles');
    const partCount = await db.query('SELECT COUNT(*) FROM parts');
    
    console.log(`   ✅ Organizations: ${orgCount.rows[0].count}`);
    console.log(`   ✅ Clients: ${clientCount.rows[0].count}`);
    console.log(`   ✅ Vehicles: ${vehicleCount.rows[0].count}`);
    console.log(`   ✅ Parts: ${partCount.rows[0].count} (all stock reset to 0)`);

    console.log('\n' + '='.repeat(70));
    console.log('✅ DELETION COMPLETE!');
    console.log('='.repeat(70));
    console.log('\n📊 Summary:');
    console.log(`   Services Deleted: ${totalServices}`);
    console.log(`   Service Parts Deleted: ${totalServiceParts}`);
    console.log(`   Organizations Kept: ${orgCount.rows[0].count}`);
    console.log(`   Clients Kept: ${clientCount.rows[0].count}`);
    console.log(`   Vehicles Kept: ${vehicleCount.rows[0].count}`);
    console.log(`   Parts Kept: ${partCount.rows[0].count} (stock reset)`);
    console.log('\n💡 Database is now ready for January 2026 data entry!');
    console.log('='.repeat(70));

  } catch (error) {
    console.error('\n❌ Error:', error.message);
    console.error(error);
  } finally {
    await db.pool.end();
  }
}

deleteAllServices();
