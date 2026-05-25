/**
 * Check and Seed Script: Walk-in Clients
 * 
 * 1. Checks if Walk-in client data exists
 * 2. Seeds only missing data (clients as organizations, vehicles, parts)
 */

const db = require('./config/database');

// ─── DATA ────────────────────────────────────────────────────────────────────

// Walk-in clients treated as individual organizations
const CLIENTS = [
  { name: 'Charity', contact_person: 'Charity', phone: '', email: '', address: '' },
  { name: 'Bishop Waruingi', contact_person: 'Bishop Waruingi', phone: '', email: '', address: '' },
  { name: 'Hasbah Limited', contact_person: 'Manager', phone: '', email: '', address: '' },
  { name: 'Duncan', contact_person: 'Duncan', phone: '', email: '', address: '' },
  { name: 'Johnson Muhoro', contact_person: 'Johnson Muhoro', phone: '', email: '', address: '' },
  { name: 'Benson', contact_person: 'Benson', phone: '', email: '', address: '' },
];

// Vehicles from walk-in clients
const VEHICLES = [
  { registration_number: 'KBT 698J', make_model: 'Toyota Prado J120', vehicle_type: 'SUV', client_name: 'Bishop Waruingi' },
  { registration_number: 'KDV 970Y', make_model: 'Toyota Harrier GR', vehicle_type: 'SUV', client_name: 'Benson' },
];

// Parts extracted from the profit sheets
const PARTS = [
  { part_name: 'Insulating Tape',              part_code: 'PRT-IT',    buying_price: 38,    selling_price_min: 50,    part_type: 'solid' },
  { part_name: 'Super Glue',                   part_code: 'PRT-SG',    buying_price: 18.33, selling_price_min: 50,    part_type: 'solid' },
  { part_name: 'Rack Ends',                    part_code: 'PRT-RE',    buying_price: 2500,  selling_price_min: 3000,  part_type: 'solid' },
  { part_name: 'Steering Dust Boot',           part_code: 'PRT-SDB',   buying_price: 750,   selling_price_min: 800,   part_type: 'solid' },
  { part_name: 'Fuel Filter',                  part_code: 'PRT-FF',    buying_price: 450,   selling_price_min: 550,   part_type: 'solid' },
  { part_name: 'Cabin Filter',                 part_code: 'PRT-CF',    buying_price: 0,     selling_price_min: 700,   part_type: 'solid' },
  { part_name: 'Air Filter',                   part_code: 'PRT-AF',    buying_price: 500,   selling_price_min: 650,   part_type: 'solid' },
  { part_name: 'Stud',                         part_code: 'PRT-STD',   buying_price: 200,   selling_price_min: 250,   part_type: 'solid' },
  { part_name: 'Vehicle Wheel Nut',            part_code: 'PRT-VWN',   buying_price: 150,   selling_price_min: 150,   part_type: 'solid' },
  { part_name: 'Timing Belt 97R25',            part_code: 'PRT-TB97',  buying_price: 4500,  selling_price_min: 5000,  part_type: 'solid' },
  { part_name: 'Bulb T5 12V',                  part_code: 'PRT-BT5',   buying_price: 10,    selling_price_min: 10,    part_type: 'solid' },
  { part_name: 'Rear Brake Pads (Set)',        part_code: 'PRT-RBP',   buying_price: 1276,  selling_price_min: 1800,  part_type: 'solid' },
  { part_name: 'Front Brake Pad Clips (Set)',  part_code: 'PRT-FBPC',  buying_price: 909,   selling_price_min: 1000,  part_type: 'solid' },
  { part_name: 'WD40',                         part_code: 'PRT-WD40',  buying_price: 230,   selling_price_min: 450,   part_type: 'solid' },
  { part_name: 'Oil Filter 17801-3090',        part_code: 'PRT-OF17',  buying_price: 0,     selling_price_min: 0,     part_type: 'solid' },
  { part_name: 'Toyota Synthetic Oil 5W40',    part_code: 'PRT-TSO',   buying_price: 0,     selling_price_min: 0,     part_type: 'liquid', litres: 5 },
  { part_name: 'Front Brake Pad (Set)',        part_code: 'PRT-FBP',   buying_price: 0,     selling_price_min: 0,     part_type: 'solid' },
  { part_name: 'Plastic Number Plates (Set)',  part_code: 'PRT-PNP',   buying_price: 1000,  selling_price_min: 1200,  part_type: 'solid' },
];

// ─── HELPERS ─────────────────────────────────────────────────────────────────

function batchNumber(partCode) {
  return `BATCH-${partCode}-WALKIN-2025`;
}

// ─── MAIN ─────────────────────────────────────────────────────────────────────

const checkAndSeed = async () => {
  console.log('\n🔍 Checking and Seeding Walk-in Clients data...\n');
  console.log('='.repeat(70));

  try {
    await db.transaction(async (client) => {

      // ── 1. Check/Create Client Organizations ─────────────────────────────
      console.log('\n1️⃣  Checking walk-in client organizations...\n');

      const clientOrgIds = {};
      let orgsAdded = 0;
      let orgsSkipped = 0;

      for (const clientOrg of CLIENTS) {
        const existingOrg = await client.query(
          `SELECT id FROM organizations WHERE LOWER(name) = LOWER($1)`,
          [clientOrg.name]
        );

        if (existingOrg.rows.length > 0) {
          clientOrgIds[clientOrg.name] = existingOrg.rows[0].id;
          console.log(`   ⚠️  ${clientOrg.name} already exists (id=${existingOrg.rows[0].id}), skipping.`);
          orgsSkipped++;
        } else {
          const orgResult = await client.query(
            `INSERT INTO organizations (name, contact_person, phone, email, address)
             VALUES ($1, $2, $3, $4, $5) RETURNING id`,
            [clientOrg.name, clientOrg.contact_person, clientOrg.phone, clientOrg.email, clientOrg.address]
          );
          clientOrgIds[clientOrg.name] = orgResult.rows[0].id;
          console.log(`   ✅ Created ${clientOrg.name} (id=${orgResult.rows[0].id})`);
          orgsAdded++;
        }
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

        const orgId = clientOrgIds[v.client_name];
        if (!orgId) {
          console.log(`   ❌ Client "${v.client_name}" not found, skipping vehicle ${v.registration_number}`);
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
            [v.registration_number, v.make_model, v.vehicle_type, 2020, orgId, '']
          );
        } else {
          vehicleResult = await client.query(
            `INSERT INTO vehicles (registration_number, make_model, vehicle_type, year, organization_id)
             VALUES ($1, $2, $3, $4, $5) RETURNING id`,
            [v.registration_number, v.make_model, v.vehicle_type, 2020, orgId]
          );
        }

        console.log(`   ✅ ${v.registration_number} — ${v.make_model} (owner: ${v.client_name}) id=${vehicleResult.rows[0].id}`);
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
              'Walk-in Supplier',
              '2025-10-01',
              'cash',
              'Initial stock from Walk-in profit sheet',
            ]
          );
        }

        console.log(`   ✅ ${p.part_name} (${p.part_code})`);
        partsAdded++;
      }

      // ── 4. Summary ───────────────────────────────────────────────────────
      console.log('\n' + '='.repeat(70));
      console.log('✨ Walk-in Clients check and seed complete!\n');
      console.log(`   Client Organizations: ${orgsAdded} added, ${orgsSkipped} already existed`);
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
