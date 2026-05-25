/**
 * Check Script: Dedan Kimathi University Data
 * 
 * Checks for existing DeKUT data in the database:
 *  - Organizations matching "Dedan Kimathi" or "DeKUT"
 *  - Vehicles with DeKUT registration numbers
 *  - Parts that might be duplicates
 */

const db = require('./config/database');

// DeKUT vehicle plates from the profit sheet
const DEKUT_VEHICLES = [
  'KBJ 256V',
  'KBR 704U',
  'KMFB 112R',
  'KBQ 439D',
  'KBG 009C',
  'KBB 474S',
  'KAY 367V',
];

// DeKUT parts from the profit sheet
const DEKUT_PARTS = [
  'PRT-NDP',   // No.3 Nozzle Diesel Pipe
  'PRT-SC',    // Speed Cable
  'PRT-CMC',   // Clutch Master Cylinder
  'PRT-BF',    // Brake Fluid
  'PRT-SB',    // Sealed Beam
  'PRT-DB',    // Double Bulb
  'PRT-SBL',   // Single Bulb
  'PRT-BT',    // Battery Terminal
  'PRT-TB',    // Timing Belt
  'PRT-RW',    // Reflector White
  'PRT-RR',    // Reflector Red
  'PRT-RS',    // Reflector Strip
  'PRT-CB',    // Chevrons Big
  'PRT-SB24',  // Single Bulb 24V
  'PRT-SBT',   // Safety Belt
  'PRT-RV',    // Rivets
  'PRT-BH',    // Bulb Holder
  'PRT-LNS',   // Lenses
];

const check = async () => {
  console.log('\n🔍 Checking for existing Dedan Kimathi University data...\n');
  console.log('='.repeat(70));

  try {
    const client = await db.pool.connect();

    try {
      // ── 1. Check Organizations ──────────────────────────────────────────
      console.log('\n1️⃣  ORGANIZATIONS');
      console.log('-'.repeat(70));

      const orgsResult = await client.query(`
        SELECT id, name, contact_person, phone, email, created_at
        FROM organizations
        WHERE LOWER(name) LIKE '%dedan%' OR LOWER(name) LIKE '%kimathi%' OR LOWER(name) LIKE '%dekut%'
        ORDER BY created_at DESC
      `);

      if (orgsResult.rows.length === 0) {
        console.log('   ✅ No DeKUT organizations found - safe to seed');
      } else {
        console.log(`   ⚠️  Found ${orgsResult.rows.length} matching organization(s):\n`);
        orgsResult.rows.forEach((org, idx) => {
          console.log(`   ${idx + 1}. ID: ${org.id}`);
          console.log(`      Name: ${org.name}`);
          console.log(`      Contact: ${org.contact_person || 'N/A'}`);
          console.log(`      Phone: ${org.phone || 'N/A'}`);
          console.log(`      Created: ${org.created_at}`);
          console.log('');
        });
      }

      // ── 2. Check Vehicles ───────────────────────────────────────────────
      console.log('\n2️⃣  VEHICLES');
      console.log('-'.repeat(70));

      const vehiclesResult = await client.query(`
        SELECT v.id, v.registration_number, v.make_model, v.vehicle_type, 
               o.name as organization_name, v.created_at
        FROM vehicles v
        LEFT JOIN organizations o ON v.organization_id = o.id
        WHERE v.registration_number = ANY($1)
        ORDER BY v.registration_number
      `, [DEKUT_VEHICLES]);

      if (vehiclesResult.rows.length === 0) {
        console.log('   ✅ No DeKUT vehicles found - safe to seed');
      } else {
        console.log(`   ⚠️  Found ${vehiclesResult.rows.length} matching vehicle(s):\n`);
        vehiclesResult.rows.forEach((veh, idx) => {
          console.log(`   ${idx + 1}. ${veh.registration_number}`);
          console.log(`      ID: ${veh.id}`);
          console.log(`      Model: ${veh.make_model || 'N/A'}`);
          console.log(`      Type: ${veh.vehicle_type || 'N/A'}`);
          console.log(`      Organization: ${veh.organization_name || 'N/A'}`);
          console.log(`      Created: ${veh.created_at}`);
          console.log('');
        });
      }

      // ── 3. Check Parts ──────────────────────────────────────────────────
      console.log('\n3️⃣  PARTS');
      console.log('-'.repeat(70));

      const partsResult = await client.query(`
        SELECT id, part_name, part_code, buying_price, selling_price_min, 
               stock_quantity, part_type, created_at
        FROM parts
        WHERE part_code = ANY($1)
        ORDER BY part_code
      `, [DEKUT_PARTS]);

      if (partsResult.rows.length === 0) {
        console.log('   ✅ No DeKUT parts found - safe to seed');
      } else {
        console.log(`   ⚠️  Found ${partsResult.rows.length} matching part(s):\n`);
        partsResult.rows.forEach((part, idx) => {
          console.log(`   ${idx + 1}. ${part.part_code} - ${part.part_name}`);
          console.log(`      ID: ${part.id}`);
          console.log(`      Buying: KES ${part.buying_price}`);
          console.log(`      Selling: KES ${part.selling_price_min}`);
          console.log(`      Stock: ${part.stock_quantity || 0} ${part.part_type}`);
          console.log(`      Created: ${part.created_at}`);
          console.log('');
        });
      }

      // ── 4. Check Service Records ────────────────────────────────────────
      console.log('\n4️⃣  SERVICE RECORDS');
      console.log('-'.repeat(70));

      const servicesResult = await client.query(`
        SELECT sr.id, sr.service_date, v.registration_number, sr.total_amount, sr.created_at
        FROM service_records sr
        JOIN vehicles v ON sr.vehicle_id = v.id
        WHERE v.registration_number = ANY($1)
        ORDER BY sr.service_date DESC
        LIMIT 10
      `, [DEKUT_VEHICLES]);

      if (servicesResult.rows.length === 0) {
        console.log('   ✅ No service records found for DeKUT vehicles');
      } else {
        console.log(`   ⚠️  Found ${servicesResult.rows.length} service record(s) (showing last 10):\n`);
        servicesResult.rows.forEach((svc, idx) => {
          console.log(`   ${idx + 1}. Service ID: ${svc.id}`);
          console.log(`      Vehicle: ${svc.registration_number}`);
          console.log(`      Date: ${svc.service_date}`);
          console.log(`      Amount: KES ${svc.total_amount}`);
          console.log(`      Created: ${svc.created_at}`);
          console.log('');
        });
      }

      // ── 5. Summary ──────────────────────────────────────────────────────
      console.log('\n' + '='.repeat(70));
      console.log('📊 SUMMARY');
      console.log('='.repeat(70));
      console.log(`   Organizations: ${orgsResult.rows.length}`);
      console.log(`   Vehicles: ${vehiclesResult.rows.length} / ${DEKUT_VEHICLES.length}`);
      console.log(`   Parts: ${partsResult.rows.length} / ${DEKUT_PARTS.length}`);
      console.log(`   Service Records: ${servicesResult.rows.length}`);
      console.log('='.repeat(70));

      if (orgsResult.rows.length === 0 && vehiclesResult.rows.length === 0 && 
          partsResult.rows.length === 0 && servicesResult.rows.length === 0) {
        console.log('\n✅ Database is clean - safe to run seedDeKUT.js\n');
      } else {
        console.log('\n⚠️  Duplicates detected! Review the data above before seeding.');
        console.log('   You may need to delete existing records or skip seeding.\n');
      }

    } finally {
      client.release();
    }

    process.exit(0);
  } catch (err) {
    console.error('\n❌ Check failed:', err.message);
    console.error(err.stack);
    process.exit(1);
  }
};

check();
