/**
 * Check and Seed Script: Nyewasco
 * 
 * 1. Checks if Nyewasco data exists
 * 2. Seeds only missing data (organization, vehicles, parts)
 */

const db = require('./config/database');

// ─── DATA ────────────────────────────────────────────────────────────────────

const ORG = {
  name: 'Nyewasco',
  contact_person: 'Fleet Manager',
  phone: '',
  email: '',
  address: '',
};

const VEHICLES = [
  { registration_number: 'KCG 683X', make_model: 'Toyota D/Cab', vehicle_type: 'Pickup', driver_name: '' },
  { registration_number: 'KMEI 224E', make_model: 'Boxer Motorcycle', vehicle_type: 'Motorcycle', driver_name: '' },
  { registration_number: 'KMGM 750Z', make_model: 'Motorcycle', vehicle_type: 'Motorcycle', driver_name: '' },
  { registration_number: 'KDA 210V', make_model: 'Toyota Hilux Vigo', vehicle_type: 'Pickup', driver_name: '' },
  { registration_number: 'KBU 209L', make_model: 'Isuzu D-Max', vehicle_type: 'Pickup', driver_name: 'John/Lawrence' },
];

// Parts extracted from the profit sheets
const PARTS = [
  { part_name: 'Two Way Seat Belt',              part_code: 'PRT-TWSB',  buying_price: 0,     selling_price_min: 1600,  part_type: 'solid' },
  { part_name: 'Cargo Beds PVC Cover',           part_code: 'PRT-CBPC',  buying_price: 0,     selling_price_min: 6000,  part_type: 'solid' },
  { part_name: 'Shell Engine Oil',               part_code: 'PRT-SEO',   buying_price: 0,     selling_price_min: 500,   part_type: 'liquid', litres: 1 },
  { part_name: 'Engine Oil Filter',              part_code: 'PRT-EOF',   buying_price: 165,   selling_price_min: 900,   part_type: 'solid' },
  { part_name: 'Air Cleaner',                    part_code: 'PRT-AC',    buying_price: 0,     selling_price_min: 300,   part_type: 'solid' },
  { part_name: 'Engine Air Filter',              part_code: 'PRT-EAF',   buying_price: 600,   selling_price_min: 1600,  part_type: 'solid' },
  { part_name: 'Speedometer Cable',              part_code: 'PRT-SPC',   buying_price: 0,     selling_price_min: 450,   part_type: 'solid' },
  { part_name: 'Front Rackends (Set)',           part_code: 'PRT-FRE',   buying_price: 0,     selling_price_min: 3000,  part_type: 'solid' },
  { part_name: 'Front Shock Bushes (Set)',       part_code: 'PRT-FSB',   buying_price: 0,     selling_price_min: 1500,  part_type: 'solid' },
  { part_name: 'Lower Arm Bushes (Set)',         part_code: 'PRT-LAB',   buying_price: 0,     selling_price_min: 2000,  part_type: 'solid' },
  { part_name: 'Headlight Bulb',                 part_code: 'PRT-HLB',   buying_price: 0,     selling_price_min: 800,   part_type: 'solid' },
  { part_name: 'Fan Belt',                       part_code: 'PRT-FB',    buying_price: 0,     selling_price_min: 5250,  part_type: 'solid' },
  { part_name: 'Rackends (Set)',                 part_code: 'PRT-RE',    buying_price: 0,     selling_price_min: 6000,  part_type: 'solid' },
  { part_name: 'Rear Half Shaft Bearing',        part_code: 'PRT-RHSB',  buying_price: 4200,  selling_price_min: 7200,  part_type: 'solid' },
  { part_name: 'Rear Half Shaft Seal',           part_code: 'PRT-RHSS',  buying_price: 850,   selling_price_min: 3200,  part_type: 'solid' },
  { part_name: 'CC Diff Oil 85W140',             part_code: 'PRT-CDO',   buying_price: 200,   selling_price_min: 1001,  part_type: 'liquid', litres: 1 },
  { part_name: 'Power Steering Belt A-35',       part_code: 'PRT-PSB',   buying_price: 300,   selling_price_min: 790,   part_type: 'solid' },
  { part_name: 'Brake Fluid',                    part_code: 'PRT-BF',    buying_price: 440,   selling_price_min: 800,   part_type: 'liquid', litres: 1 },
  { part_name: 'Diesel Shell Engine Oil',        part_code: 'PRT-DSEO',  buying_price: 3900,  selling_price_min: 6000,  part_type: 'liquid', litres: 7.5 },
  { part_name: 'Engine Diesel Filter',           part_code: 'PRT-EDF',   buying_price: 250,   selling_price_min: 1300,  part_type: 'solid' },
];

// ─── HELPERS ─────────────────────────────────────────────────────────────────

function batchNumber(partCode) {
  return `BATCH-${partCode}-NYEWASCO-2025`;
}

// ─── MAIN ─────────────────────────────────────────────────────────────────────

const checkAndSeed = async () => {
  console.log('\n🔍 Checking and Seeding Nyewasco data...\n');
  console.log('='.repeat(70));

  try {
    await db.transaction(async (client) => {

      // ── 1. Check/Create Organization ─────────────────────────────────────
      console.log('\n1️⃣  Checking organization: Nyewasco\n');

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
        console.log(`   ✅ Created (id=${orgId})`);
      }

      // ── 2. Check/Add Vehicles ────────────────────────────────────────────
      console.log('\n2️⃣  Checking vehicles...\n');

      let vehiclesAdded = 0;
      let vehiclesSkipped = 0;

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

        // Check if driver_name column exists
        const colCheck = await client.query(`
          SELECT column_name FROM information_schema.columns
          WHERE table_name = 'vehicles' AND column_name = 'driver_name'
        `);

        let vehicleResult;
        if (colCheck.rows.length > 0) {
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

      // ── 3. Check/Add Parts ───────────────────────────────────────────────
      console.log('\n3️⃣  Checking parts and stock batches...\n');

      let partsAdded = 0;
      let partsSkipped = 0;

      for (const p of PARTS) {
        const existing = await client.query(
          `SELECT id FROM parts WHERE LOWER(part_code) = LOWER($1)`,
          [p.part_code]
        );

        if (existing.rows.length > 0) {
          console.log(`   ⚠️  ${p.part_name} (${p.part_code}) already exists, skipping.`);
          partsSkipped++;
          continue;
        }

        // Insert part
        const partResult = await client.query(
          `INSERT INTO parts (part_name, part_code, buying_price, selling_price_min, selling_price_max,
            stock_quantity, reorder_level, part_type, litres)
           VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
           RETURNING id`,
          [
            p.part_name,
            p.part_code,
            p.buying_price,
            p.selling_price_min,
            p.selling_price_min,
            p.part_type === 'liquid' ? null : 0,
            p.part_type === 'liquid' ? null : 5,
            p.part_type,
            p.litres || null,
          ]
        );

        const partId = partResult.rows[0].id;

        // Insert initial batch only if buying_price > 0
        if (p.buying_price > 0) {
          const qty = p.part_type === 'liquid' ? (p.litres || 1) : 1;
          await client.query(
            `INSERT INTO part_batches (part_id, batch_number, quantity_received, quantity_remaining,
               buying_price, supplier_name, date_of_purchase, payment_method, notes)
             VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)`,
            [
              partId,
              batchNumber(p.part_code),
              qty,
              qty,
              p.buying_price,
              'Nyewasco Supplier',
              '2025-10-01',
              'cash',
              'Initial stock from Nyewasco profit sheet',
            ]
          );
        }

        console.log(`   ✅ ${p.part_name} (${p.part_code})`);
        partsAdded++;
      }

      // ── 4. Summary ───────────────────────────────────────────────────────
      console.log('\n' + '='.repeat(70));
      console.log('✨ Nyewasco check and seed complete!\n');
      console.log(`   Organization: ${ORG.name} (ID: ${orgId})`);
      console.log(`   Vehicles: ${vehiclesAdded} added, ${vehiclesSkipped} already existed`);
      console.log(`   Parts: ${partsAdded} added, ${partsSkipped} already existed`);
      console.log('='.repeat(70) + '\n');
    });

    process.exit(0);
  } catch (err) {
    console.error('\n❌ Check and seed failed:', err.message);
    console.error(err.stack);
    process.exit(1);
  }
};

checkAndSeed();
