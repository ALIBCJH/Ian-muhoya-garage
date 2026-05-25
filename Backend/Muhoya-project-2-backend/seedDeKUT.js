/**
 * Seed Script: Dedan Kimathi University (DeKUT)
 * 
 * Adds:
 *  1. Dedan Kimathi University organization
 *  2. Their vehicles from Sept-Nov 2025 profit sheets
 *  3. Parts/purchases seen in the profit sheets
 */

const db = require('./config/database');

// ─── DATA ────────────────────────────────────────────────────────────────────

const ORG = {
  name: 'Dedan Kimathi University',
  contact_person: 'Fleet Manager',
  phone: '',
  email: '',
  address: '',
};

const VEHICLES = [
  { registration_number: 'KBJ 256V', make_model: 'Unknown', vehicle_type: 'Unknown', driver_name: '' },
  { registration_number: 'KBR 704U', make_model: 'Unknown', vehicle_type: 'Unknown', driver_name: '' },
  { registration_number: 'KMFB 112R', make_model: 'Tuktuk', vehicle_type: 'Tuktuk', driver_name: '' },
  { registration_number: 'KBQ 439D', make_model: 'Toyota Hilux', vehicle_type: 'Pickup', driver_name: '' },
  { registration_number: 'KBG 009C', make_model: 'Unknown', vehicle_type: 'Unknown', driver_name: '' },
  { registration_number: 'KBB 474S', make_model: 'Unknown', vehicle_type: 'Unknown', driver_name: '' },
  { registration_number: 'KAY 367V', make_model: 'Bus', vehicle_type: 'Bus', driver_name: '' },
];

// Parts extracted from the profit sheets (buying_price from sheet, selling_price_min = selling price)
// Format: { part_name, part_code, buying_price, selling_price_min, part_type }
const PARTS = [
  { part_name: 'No.3 Nozzle Diesel Pipe',      part_code: 'PRT-NDP',   buying_price: 2500,   selling_price_min: 3400,  part_type: 'solid' },
  { part_name: 'Speed Cable',                  part_code: 'PRT-SC',    buying_price: 600,    selling_price_min: 1050,  part_type: 'solid' },
  { part_name: 'Clutch Master Cylinder',       part_code: 'PRT-CMC',   buying_price: 3500,   selling_price_min: 5950,  part_type: 'solid' },
  { part_name: 'Brake Fluid',                  part_code: 'PRT-BF',    buying_price: 0,      selling_price_min: 850,   part_type: 'liquid', litres: 1 },
  { part_name: 'Sealed Beam',                  part_code: 'PRT-SB',    buying_price: 800,    selling_price_min: 1360,  part_type: 'solid' },
  { part_name: 'Double Bulb',                  part_code: 'PRT-DB',    buying_price: 60,     selling_price_min: 200,   part_type: 'solid' },
  { part_name: 'Single Bulb',                  part_code: 'PRT-SBL',   buying_price: 60,     selling_price_min: 200,   part_type: 'solid' },
  { part_name: 'Battery Terminal',             part_code: 'PRT-BT',    buying_price: 150,    selling_price_min: 550,   part_type: 'solid' },
  { part_name: 'Timing Belt',                  part_code: 'PRT-TB',    buying_price: 5500,   selling_price_min: 9520,  part_type: 'solid' },
  { part_name: 'Reflector White',              part_code: 'PRT-RW',    buying_price: 50,     selling_price_min: 400,   part_type: 'solid' },
  { part_name: 'Reflector Red',                part_code: 'PRT-RR',    buying_price: 50,     selling_price_min: 400,   part_type: 'solid' },
  { part_name: 'Reflector Strip',              part_code: 'PRT-RS',    buying_price: 150,    selling_price_min: 2400,  part_type: 'solid' },
  { part_name: 'Chevrons Big',                 part_code: 'PRT-CB',    buying_price: 450,    selling_price_min: 3140,  part_type: 'solid' },
  { part_name: 'Single Bulb 24V',              part_code: 'PRT-SB24',  buying_price: 60,     selling_price_min: 100,   part_type: 'solid' },
  { part_name: 'Safety Belt',                  part_code: 'PRT-SBT',   buying_price: 2400,   selling_price_min: 5400,  part_type: 'solid' },
  { part_name: 'Rivets',                       part_code: 'PRT-RV',    buying_price: 100,    selling_price_min: 0,     part_type: 'solid' },
  { part_name: 'Bulb Holder',                  part_code: 'PRT-BH',    buying_price: 100,    selling_price_min: 200,   part_type: 'solid' },
  { part_name: 'Lenses',                       part_code: 'PRT-LNS',   buying_price: 0,      selling_price_min: 2000,  part_type: 'solid' },
];

// ─── HELPERS ─────────────────────────────────────────────────────────────────

function batchNumber(partCode) {
  return `BATCH-${partCode}-DEKUT-2025`;
}

// ─── MAIN ─────────────────────────────────────────────────────────────────────

const seed = async () => {
  console.log('\n🚀 Seeding Dedan Kimathi University data...\n');

  try {
    await db.transaction(async (client) => {

      // ── 1. Organization ──────────────────────────────────────────────────
      console.log('1️⃣  Creating organization: Dedan Kimathi University');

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

        console.log(`   ✅ ${v.registration_number} — ${v.make_model} id=${vehicleResult.rows[0].id}`);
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
              'DeKUT Supplier',
              '2025-09-01',
              'cash',
              'Initial stock from DeKUT profit sheet',
            ]
          );
        }

        console.log(`   ✅ ${p.part_name} (${p.part_code})`);
      }

      console.log('\n' + '='.repeat(60));
      console.log('✨ Dedan Kimathi University data seeded successfully!\n');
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
