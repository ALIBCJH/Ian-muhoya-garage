const db = require('./config/database');

// ─── DATA ────────────────────────────────────────────────────────────────────

const ORG = {
  name: 'Spread Masters',
  contact_person: 'Fleet Manager',
  phone: '',
  email: '',
  address: '',
};

// Vehicles extracted from March & April 2026 profit sheets
const VEHICLES = [
  { registration_number: 'KCZ 878G', make_model: 'Mazda Bongo', vehicle_type: 'Van',    driver_name: 'ANTHONY' },
  { registration_number: 'KCY 585F', make_model: 'Mazda Bongo', vehicle_type: 'Van',    driver_name: 'JOHN'    },
  { registration_number: 'KAV 018V', make_model: 'Isuzu D Max', vehicle_type: 'Pickup', driver_name: 'NICHOLAS' },
];

// ─── MAIN ─────────────────────────────────────────────────────────────────────

const checkAndSeed = async () => {
  console.log('\n🔍 Checking and Seeding Spread Masters data...\n');
  console.log('='.repeat(70));

  try {
    console.log('\n🔌 Waking up database connection...');
    await db.wakeUpDatabase(5);

    await db.transaction(async (client) => {

      // ── 1. Check/Create Organization ─────────────────────────────────────
      console.log('\n1️⃣  Checking organization: Spread Masters\n');

      const existingOrg = await client.query(
        `SELECT id FROM organizations WHERE LOWER(name) = LOWER($1)`,
        [ORG.name]
      );

      let orgId;
      if (existingOrg.rows.length > 0) {
        orgId = existingOrg.rows[0].id;
        console.log(`   ⚠️  Already exists (id=${orgId}), skipping creation.`);
      } else {
        const orgResult = await client.query(
          `INSERT INTO organizations (name, contact_person, phone, email, address)
           VALUES ($1, $2, $3, $4, $5) RETURNING id`,
          [ORG.name, ORG.contact_person, ORG.phone, ORG.email, ORG.address]
        );
        orgId = orgResult.rows[0].id;
        console.log(`   ✅ Created organization: ${ORG.name} (id=${orgId})`);
      }

      // ── 2. Check/Add Vehicles ────────────────────────────────────────────
      console.log('\n2️⃣  Checking vehicles...\n');

      let vehiclesAdded   = 0;
      let vehiclesSkipped = 0;

      // Check if driver_name column exists (once, outside the loop)
      const colCheck = await client.query(`
        SELECT column_name FROM information_schema.columns
        WHERE table_name = 'vehicles' AND column_name = 'driver_name'
      `);
      const hasDriverName = colCheck.rows.length > 0;

      for (const v of VEHICLES) {
        const existing = await client.query(
          `SELECT id FROM vehicles WHERE registration_number = $1`,
          [v.registration_number]
        );

        if (existing.rows.length > 0) {
          console.log(`   ⚠️  ${v.registration_number} already exists, skipping.`);
          vehiclesSkipped++;
          continue;
        }

        let vehicleResult;
        if (hasDriverName) {
          vehicleResult = await client.query(
            `INSERT INTO vehicles (registration_number, make_model, vehicle_type, year, organization_id, driver_name)
             VALUES ($1, $2, $3, $4, $5, $6) RETURNING id`,
            [v.registration_number, v.make_model, v.vehicle_type, 2020, orgId, v.driver_name]
          );
        } else {
          vehicleResult = await client.query(
            `INSERT INTO vehicles (registration_number, make_model, vehicle_type, year, organization_id)
             VALUES ($1, $2, $3, $4, $5) RETURNING id`,
            [v.registration_number, v.make_model, v.vehicle_type, 2020, orgId]
          );
        }

        console.log(`   ✅ ${v.registration_number} — ${v.make_model} (id=${vehicleResult.rows[0].id})`);
        vehiclesAdded++;
      }

      // ── 3. Summary ───────────────────────────────────────────────────────
      console.log('\n' + '='.repeat(70));
      console.log('✨ Spread Masters check and seed complete!\n');
      console.log(`   Organization: ${ORG.name} (ID: ${orgId})`);
      console.log(`   Vehicles:     ${vehiclesAdded} added, ${vehiclesSkipped} already existed`);
      console.log('='.repeat(70) + '\n');
      console.log('▶️  Next steps:');
      console.log('   node seedSpreadMastersMar2026.js   — seed March 2026 services');
      console.log('   node seedSpreadMastersApr2026.js   — seed April 2026 services');
      console.log('');
    });

    process.exit(0);
  } catch (err) {
    console.error('\n❌ Check and seed failed:', err.message);
    console.error(err.stack);
    process.exit(1);
  }
};

checkAndSeed();
