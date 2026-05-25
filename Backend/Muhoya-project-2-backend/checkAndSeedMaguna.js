/**
 * Check and Seed Script: Maguna
 * 
 * 1. Checks if Maguna data exists
 * 2. Seeds only missing data (organization, vehicles, parts)
 */

const db = require('./config/database');

// ─── DATA ────────────────────────────────────────────────────────────────────

const ORG = {
  name: 'Maguna',
  contact_person: 'Fleet Manager',
  phone: '',
  email: '',
  address: '',
};

const VEHICLES = [
  { registration_number: 'KDB 139F', make_model: 'Toyota Probox', vehicle_type: 'Van', driver_name: 'Joshua' },
];

// Parts extracted from the profit sheets
const PARTS = [
  { part_name: 'Shell Engine Oil',        part_code: 'PRT-SEO',   buying_price: 2056.25, selling_price_min: 2668,  part_type: 'liquid', litres: 4 },
  { part_name: 'Air Filter',              part_code: 'PRT-AF',    buying_price: 160,     selling_price_min: 820,   part_type: 'solid' },
  { part_name: 'Oil Filter',              part_code: 'PRT-OF',    buying_price: 130,     selling_price_min: 730,   part_type: 'solid' },
  { part_name: 'Brake Lining',            part_code: 'PRT-BL',    buying_price: 2030,    selling_price_min: 3200,  part_type: 'solid' },
  { part_name: 'Brake Pads',              part_code: 'PRT-BP',    buying_price: 2800,    selling_price_min: 2800,  part_type: 'solid' },
];

// ─── HELPERS ─────────────────────────────────────────────────────────────────

function batchNumber(partCode) {
  return `BATCH-${partCode}-MAGUNA-2025`;
}

// ─── MAIN ─────────────────────────────────────────────────────────────────────

const checkAndSeed = async () => {
  console.log('\n🔍 Checking and Seeding Maguna data...\n');
  console.log('='.repeat(70));

  try {
    await db.transaction(async (client) => {

      // ── 1. Check/Create Organization ─────────────────────────────────────
      console.log('\n1️⃣  Checking organization: Maguna\n');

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

        console.log(`   ✅ ${v.registration_number} — ${v.make_model} (driver: ${v.driver_name}) id=${vehicleResult.rows[0].id}`);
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

        // Insert initial batch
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
            'Maguna Supplier',
            '2025-10-01',
            'cash',
            'Initial stock from Maguna profit sheet',
          ]
        );

        console.log(`   ✅ ${p.part_name} (${p.part_code})`);
        partsAdded++;
      }

      // ── 4. Summary ───────────────────────────────────────────────────────
      console.log('\n' + '='.repeat(70));
      console.log('✨ Maguna check and seed complete!\n');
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
