/**
 * Seed Script: Pwani Oil Products
 * 
 * Adds:
 *  1. Pwani Oil Products organization
 *  2. Their vehicles (KCX 424Q, KDR 051Z, KCW 494V)
 *  3. Parts/purchases seen in the profit sheet
 */

const db = require('./config/database');

// ─── DATA ────────────────────────────────────────────────────────────────────

const ORG = {
  name: 'Pwani Oil Products',
  contact_person: 'Fleet Manager',
  phone: '',
  email: '',
  address: '',
};

const VEHICLES = [
  { registration_number: 'KCX 424Q', make_model: 'Toyota Probox', vehicle_type: 'Van', driver_name: 'Steve' },
  { registration_number: 'KDR 051Z', make_model: 'Toyota Probox', vehicle_type: 'Van', driver_name: 'Levis' },
  { registration_number: 'KCW 494V', make_model: 'Toyota Probox', vehicle_type: 'Van', driver_name: 'Ansah' },
];

// Parts extracted from the profit sheet (buying_price from sheet, selling_price_min = selling price)
// Format: { part_name, part_code, buying_price, selling_price_min, part_type }
const PARTS = [
  { part_name: 'Front Brake Pads',         part_code: 'PRT-FBP',   buying_price: 870,    selling_price_min: 2900,  part_type: 'solid' },
  { part_name: 'Water Pump',               part_code: 'PRT-WP',    buying_price: 4200,   selling_price_min: 6000,  part_type: 'solid' },
  { part_name: 'Coolant',                  part_code: 'PRT-CLT',   buying_price: 200,    selling_price_min: 1000,  part_type: 'liquid', litres: 1 },
  { part_name: 'Toyota Engine Oil 20W50',  part_code: 'PRT-TEO',   buying_price: 2030.75,selling_price_min: 3000,  part_type: 'liquid', litres: 4 },
  { part_name: 'Engine Oil Filter',        part_code: 'PRT-EOF',   buying_price: 150,    selling_price_min: 270,   part_type: 'solid' },
  { part_name: 'Engine Air Filter',        part_code: 'PRT-EAF',   buying_price: 150,    selling_price_min: 820,   part_type: 'solid' },
  { part_name: 'Small Arm Bushes (Set)',   part_code: 'PRT-SAB',   buying_price: 1250,   selling_price_min: 2250,  part_type: 'solid' },
  { part_name: 'Rear Coil Spring (Set)',   part_code: 'PRT-RCS',   buying_price: 3500,   selling_price_min: 5000,  part_type: 'solid' },
  { part_name: 'Front Headlight Bulb',     part_code: 'PRT-FHB',   buying_price: 0,      selling_price_min: 200,   part_type: 'solid' },
  { part_name: 'Wiper Blades (Set)',       part_code: 'PRT-WB',    buying_price: 700,    selling_price_min: 1000,  part_type: 'solid' },
  { part_name: 'Power Steering Belt',      part_code: 'PRT-PSB',   buying_price: 500,    selling_price_min: 700,   part_type: 'solid' },
  { part_name: 'Wind Breakers (Set)',      part_code: 'PRT-WBK',   buying_price: 2500,   selling_price_min: 3900,  part_type: 'solid' },
  { part_name: 'Silicon 990',              part_code: 'PRT-SIL',   buying_price: 700,    selling_price_min: 0,     part_type: 'solid' },
  { part_name: 'Big Arm Bushes (Set)',     part_code: 'PRT-BAB',   buying_price: 1800,   selling_price_min: 3500,  part_type: 'solid' },
];

// ─── HELPERS ─────────────────────────────────────────────────────────────────

function batchNumber(partCode) {
  return `BATCH-${partCode}-PWANI-2025`;
}

// ─── MAIN ─────────────────────────────────────────────────────────────────────

const seed = async () => {
  console.log('\n🚀 Seeding Pwani Oil Products data...\n');

  try {
    await db.transaction(async (client) => {

      // ── 1. Organization ──────────────────────────────────────────────────
      console.log('1️⃣  Creating organization: Pwani Oil Products');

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

      // ── 2. Vehicles ──────────────────────────────────────────────────────
      console.log('\n2️⃣  Adding vehicles...');

      for (const v of VEHICLES) {
        const existing = await client.query(
          `SELECT id FROM vehicles WHERE registration_number = $1`,
          [v.registration_number]
        );

        if (existing.rows.length > 0) {
          console.log(`   ⚠️  ${v.registration_number} already exists, skipping.`);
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

        console.log(`   ✅ ${v.registration_number} — ${v.make_model} (driver: ${v.driver_name}) id=${vehicleResult.rows[0].id}`);
      }

      // ── 3. Parts & initial batches ───────────────────────────────────────
      console.log('\n3️⃣  Adding parts and initial stock batches...');

      for (const p of PARTS) {
        const existing = await client.query(
          `SELECT id FROM parts WHERE LOWER(part_code) = LOWER($1)`,
          [p.part_code]
        );

        if (existing.rows.length > 0) {
          console.log(`   ⚠️  ${p.part_name} (${p.part_code}) already exists, skipping.`);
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
            p.selling_price_min,                          // max = min for now
            p.part_type === 'liquid' ? null : 0,
            p.part_type === 'liquid' ? null : 5,
            p.part_type,
            p.litres || null,
          ]
        );

        const partId = partResult.rows[0].id;

        // Insert initial batch only if buying_price > 0
        if (p.buying_price > 0) {
          // Use realistic quantities: 10 units for solid parts, actual litres for liquids
          const qty = p.part_type === 'liquid' ? (p.litres || 1) * 10 : 10;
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
              'Pwani Oil Supplier',
              '2025-07-01',  // Earlier date so services can use it
              'cash',
              'Initial stock from Pwani Oil profit sheet',
            ]
          );
        }

        console.log(`   ✅ ${p.part_name} (${p.part_code})`);
      }

      console.log('\n' + '='.repeat(60));
      console.log('✨ Pwani Oil Products data seeded successfully!\n');
      console.log(`   Org ID : ${orgId}`);
      console.log(`   Vehicles: ${VEHICLES.map(v => v.registration_number).join(', ')}`);
      console.log(`   Parts   : ${PARTS.length} items added`);
      console.log('='.repeat(60) + '\n');
    });

    process.exit(0);
  } catch (err) {
    console.error('\n❌ Seed failed:', err.message);
    console.error(err.stack);
    process.exit(1);
  }
};

seed();
