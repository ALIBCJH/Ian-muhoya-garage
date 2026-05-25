/**
 * Seed Davis & Shirtliff Data
 * 
 * Organization: Davis & Shirtliff
 * Services: 1 service record
 */

const db = require('./config/database');

const seedDavisShirtliff = async () => {
  console.log('\n🌱 Seeding Davis & Shirtliff Data\n');
  console.log('='.repeat(70));

  try {
    await db.transaction(async (client) => {
      
      // ── STEP 1: Check if organization exists ────────────────────────────
      console.log('\n1️⃣  Checking organization...\n');
      
      let orgResult = await client.query(`
        SELECT id, name FROM organizations 
        WHERE UPPER(name) LIKE '%DAVIS%SHIRTLIFF%' OR UPPER(name) LIKE '%DAVIS & SHIRTLIFF%'
      `);

      let orgId;
      if (orgResult.rows.length > 0) {
        orgId = orgResult.rows[0].id;
        console.log(`   ✅ Organization exists: ${orgResult.rows[0].name} (ID: ${orgId})`);
      } else {
        // Create organization
        const insertOrg = await client.query(`
          INSERT INTO organizations (name, contact_person, phone, email, address)
          VALUES ($1, $2, $3, $4, $5)
          RETURNING id, name
        `, [
          'DAVIS & SHIRTLIFF',
          'Fleet Manager',
          'N/A',
          'fleet@davis-shirtliff.com',
          'Nairobi, Kenya'
        ]);
        orgId = insertOrg.rows[0].id;
        console.log(`   ✅ Created organization: ${insertOrg.rows[0].name} (ID: ${orgId})`);
      }

      // ── STEP 2: Check and create vehicle ────────────────────────────────
      console.log('\n2️⃣  Checking vehicle...\n');
      
      const vehicleReg = 'KCW 377Z';
      let vehicleResult = await client.query(`
        SELECT id, registration_number FROM vehicles 
        WHERE UPPER(registration_number) = UPPER($1)
      `, [vehicleReg]);

      let vehicleId;
      if (vehicleResult.rows.length > 0) {
        vehicleId = vehicleResult.rows[0].id;
        console.log(`   ✅ Vehicle exists: ${vehicleResult.rows[0].registration_number} (ID: ${vehicleId})`);
      } else {
        const insertVehicle = await client.query(`
          INSERT INTO vehicles (registration_number, make_model, vehicle_type, year, organization_id)
          VALUES ($1, $2, $3, $4, $5)
          RETURNING id, registration_number
        `, [vehicleReg, 'Fleet Vehicle', 'Truck', 2020, orgId]);
        vehicleId = insertVehicle.rows[0].id;
        console.log(`   ✅ Created vehicle: ${insertVehicle.rows[0].registration_number} (ID: ${vehicleId})`);
      }

      // ── STEP 3: Check if service already exists ─────────────────────────
      console.log('\n3️⃣  Checking existing services...\n');
      
      const existingService = await client.query(`
        SELECT id, service_date FROM service_records
        WHERE vehicle_id = $1 AND service_date = $2
      `, [vehicleId, '2025-11-07']);

      if (existingService.rows.length > 0) {
        console.log(`   ⚠️  Service already exists for ${vehicleReg} on 2025-11-07`);
        console.log(`   ℹ️  Skipping to avoid duplicates\n`);
        console.log('='.repeat(70));
        console.log('✅ Davis & Shirtliff data already seeded!\n');
        return;
      }

      // ── STEP 4: Create service record ───────────────────────────────────
      console.log('\n4️⃣  Creating service record...\n');
      
      const serviceDate = '2025-11-07';
      const description = 'Welding of chassis - Driver: PETER';
      const labourCost = 3460; // Welding machine (500) + Rods (240) + Electricity (200) + Welding labour (2500) = 3460
      const partsTotal = 0; // No parts from inventory used
      const totalAmount = 3460;
      const paymentMethod = 'credit'; // Assuming credit since it's an organization
      
      const serviceResult = await client.query(`
        INSERT INTO service_records (
          vehicle_id,
          service_date,
          description,
          labour_cost,
          parts_total,
          total_amount,
          status,
          payment_method,
          notes,
          created_by
        ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
        RETURNING id
      `, [
        vehicleId,
        serviceDate,
        description,
        labourCost,
        partsTotal,
        totalAmount,
        'completed',
        paymentMethod,
        'Profit: KES 1720.00 | Welding service: chassis repair with rods and electricity',
        1 // admin user
      ]);

      const serviceId = serviceResult.rows[0].id;
      console.log(`   ✅ Service record created (ID: ${serviceId})`);
      console.log(`   📅 Date: ${serviceDate}`);
      console.log(`   💰 Total: KES ${totalAmount.toLocaleString()}`);
      console.log(`   📝 Description: ${description}`);

      // ── STEP 5: Summary ──────────────────────────────────────────────────
      console.log('\n' + '='.repeat(70));
      console.log('✅ DAVIS & SHIRTLIFF SEEDING COMPLETE!\n');
      console.log('📊 Summary:');
      console.log(`   Organization: DAVIS & SHIRTLIFF (ID: ${orgId})`);
      console.log(`   Vehicles: 1 (${vehicleReg})`);
      console.log(`   Services: 1`);
      console.log(`   Total Revenue: KES ${totalAmount.toLocaleString()}`);
      console.log(`   Profit: KES 1,720.00`);
      console.log('');
      console.log('💡 Note: This was a welding service with no inventory parts used.');
      console.log('   All costs are labour/service charges.\n');
      console.log('='.repeat(70) + '\n');
    });

    process.exit(0);
  } catch (err) {
    console.error('\n❌ Seed failed:', err.message);
    console.error(err.stack);
    process.exit(1);
  }
};

seedDavisShirtliff();
