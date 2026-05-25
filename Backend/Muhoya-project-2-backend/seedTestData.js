/**
 * seedTestData.js
 * 
 * Seeds realistic test data into the Neon DB:
 *   - 2 clients
 *   - 2 vehicles (one per client)
 *   - 3 parts (2 solid, 1 liquid) with batches
 *   - 2 service records with parts used
 * 
 * Run: node seedTestData.js
 */

require('dotenv').config();
const { Pool } = require('pg');

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: { rejectUnauthorized: false }
});

async function seed() {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    console.log('🌱 Starting seed...\n');

    // ─── 1. CLIENTS ───────────────────────────────────────────────
    console.log('→ Inserting clients...');
    const clientRes = await client.query(`
      INSERT INTO clients (name, phone, email, address)
      VALUES
        ('John Kamau', '0712345678', 'john.kamau@email.com', 'Nairobi, Kenya'),
        ('Mary Wanjiku', '0723456789', 'mary.wanjiku@email.com', 'Thika, Kenya')
      ON CONFLICT DO NOTHING
      RETURNING id, name
    `);
    const clients = clientRes.rows;
    console.log('  Clients:', clients.map(c => `${c.id}: ${c.name}`).join(', '));

    // If clients already existed, fetch them
    let clientIds = clients.map(c => c.id);
    if (clientIds.length < 2) {
      const existing = await client.query(`SELECT id FROM clients ORDER BY id LIMIT 2`);
      clientIds = existing.rows.map(r => r.id);
    }

    // ─── 2. VEHICLES ──────────────────────────────────────────────
    console.log('→ Inserting vehicles...');
    const vehicleRes = await client.query(`
      INSERT INTO vehicles (registration_number, make_model, vehicle_type, year, color, client_id)
      VALUES
        ('KCA 123A', 'Toyota Corolla', 'Saloon', 2018, 'Silver', $1),
        ('KBZ 456B', 'Nissan Note', 'Hatchback', 2020, 'White', $2)
      ON CONFLICT (registration_number) DO NOTHING
      RETURNING id, registration_number
    `, [clientIds[0], clientIds[1]]);
    let vehicleIds = vehicleRes.rows.map(r => r.id);
    console.log('  Vehicles:', vehicleRes.rows.map(v => `${v.id}: ${v.registration_number}`).join(', '));

    if (vehicleIds.length < 2) {
      const existing = await client.query(`SELECT id FROM vehicles ORDER BY id LIMIT 2`);
      vehicleIds = existing.rows.map(r => r.id);
    }

    // ─── 3. PARTS ─────────────────────────────────────────────────
    console.log('→ Inserting parts...');

    // Part 1 — Solid: Oil Filter
    let oilFilterId;
    const existingOilFilter = await client.query(`SELECT id FROM parts WHERE part_code = 'OF-001' LIMIT 1`);
    if (existingOilFilter.rows.length > 0) {
      oilFilterId = existingOilFilter.rows[0].id;
      console.log(`  Oil Filter already exists (id: ${oilFilterId})`);
    } else {
      const p1 = await client.query(`
        INSERT INTO parts (part_name, part_code, description, buying_price, selling_price_min, selling_price_max, stock_quantity, reorder_level, part_type)
        VALUES ('Oil Filter', 'OF-001', 'Standard oil filter for petrol engines', 350, 550, 650, 0, 5, 'solid')
        RETURNING id
      `);
      oilFilterId = p1.rows[0].id;
      console.log(`  Created Oil Filter (id: ${oilFilterId})`);
    }

    // Part 2 — Solid: Brake Pads (Front)
    let brakePadsId;
    const existingBrakePads = await client.query(`SELECT id FROM parts WHERE part_code = 'BP-F01' LIMIT 1`);
    if (existingBrakePads.rows.length > 0) {
      brakePadsId = existingBrakePads.rows[0].id;
      console.log(`  Brake Pads already exists (id: ${brakePadsId})`);
    } else {
      const p2 = await client.query(`
        INSERT INTO parts (part_name, part_code, description, buying_price, selling_price_min, selling_price_max, stock_quantity, reorder_level, part_type)
        VALUES ('Front Brake Pads', 'BP-F01', 'Front brake pads - fits Toyota/Nissan', 800, 1200, 1500, 0, 4, 'solid')
        RETURNING id
      `);
      brakePadsId = p2.rows[0].id;
      console.log(`  Created Front Brake Pads (id: ${brakePadsId})`);
    }

    // Part 3 — Liquid: Engine Oil
    let engineOilId;
    const existingEngineOil = await client.query(`SELECT id FROM parts WHERE part_code = 'EO-15W40' LIMIT 1`);
    if (existingEngineOil.rows.length > 0) {
      engineOilId = existingEngineOil.rows[0].id;
      console.log(`  Engine Oil already exists (id: ${engineOilId})`);
    } else {
      const p3 = await client.query(`
        INSERT INTO parts (part_name, part_code, description, buying_price, selling_price_min, selling_price_max, part_type, litres)
        VALUES ('Engine Oil 15W40', 'EO-15W40', 'Petrol engine oil 15W40', 500, 700, 800, 'liquid', 4)
        RETURNING id
      `);
      engineOilId = p3.rows[0].id;
      console.log(`  Created Engine Oil (id: ${engineOilId})`);
    }

    // ─── 4. PART BATCHES ──────────────────────────────────────────
    console.log('→ Inserting part batches...');

    const batchNum = () => `BATCH-${new Date().toISOString().split('T')[0]}-${Math.random().toString(36).substr(2,5).toUpperCase()}`;

    // Check if batches already exist before inserting
    const checkBatch = async (partId) => {
      const r = await client.query(`SELECT COUNT(*) as c FROM part_batches WHERE part_id = $1`, [partId]);
      return parseInt(r.rows[0].c) > 0;
    };

    if (!(await checkBatch(oilFilterId))) {
      await client.query(`
        INSERT INTO part_batches (part_id, batch_number, quantity_received, quantity_remaining, buying_price, supplier_name, date_of_purchase, payment_method)
        VALUES ($1, $2, 20, 20, 350, 'AutoParts Kenya Ltd', '2026-01-10', 'Mpesa')
      `, [oilFilterId, batchNum()]);
      // Sync stock_quantity
      await client.query(`UPDATE parts SET stock_quantity = 20 WHERE id = $1`, [oilFilterId]);
      console.log(`  Batch added for Oil Filter (20 units)`);
    }

    if (!(await checkBatch(brakePadsId))) {
      // Two batches at different prices to test FIFO
      await client.query(`
        INSERT INTO part_batches (part_id, batch_number, quantity_received, quantity_remaining, buying_price, supplier_name, date_of_purchase, payment_method)
        VALUES ($1, $2, 10, 10, 800, 'Brakes & More Ltd', '2026-01-05', 'Bank')
      `, [brakePadsId, batchNum()]);
      await client.query(`
        INSERT INTO part_batches (part_id, batch_number, quantity_received, quantity_remaining, buying_price, supplier_name, date_of_purchase, payment_method)
        VALUES ($1, $2, 10, 10, 850, 'Brakes & More Ltd', '2026-02-01', 'Mpesa')
      `, [brakePadsId, batchNum()]);
      await client.query(`UPDATE parts SET stock_quantity = 20 WHERE id = $1`, [brakePadsId]);
      console.log(`  2 batches added for Brake Pads (10 + 10 units)`);
    }

    if (!(await checkBatch(engineOilId))) {
      await client.query(`
        INSERT INTO part_batches (part_id, batch_number, quantity_received, quantity_remaining, buying_price, supplier_name, date_of_purchase, payment_method)
        VALUES ($1, $2, 20, 20, 500, 'CFAO Toyota Kenya', '2026-01-07', 'Bank')
      `, [engineOilId, batchNum()]);
      console.log(`  Batch added for Engine Oil (20 litres)`);
    }

    // ─── 5. SERVICE RECORDS ───────────────────────────────────────
    console.log('→ Inserting service records...');

    // Service 1: Oil change + oil filter for vehicle 1
    const svc1 = await client.query(`
      INSERT INTO service_records (
        vehicle_id, service_date, description, labour_cost, parts_total,
        total_amount, status, payment_method, kilometre_in, kilometre_out, notes
      )
      VALUES ($1, '2026-03-15', 'Full service - oil change and filter replacement', 500, 1250, 1750, 'completed', 'Mpesa', 45200, 45210, 'Customer requested synthetic oil')
      RETURNING id
    `, [vehicleIds[0]]);
    const svc1Id = svc1.rows[0].id;

    // Deduct from oil filter batch (2 units)
    await client.query(`
      UPDATE part_batches SET quantity_remaining = quantity_remaining - 2
      WHERE part_id = $1 AND quantity_remaining > 0
      ORDER BY date_of_purchase ASC LIMIT 1
    `, [oilFilterId]);
    await client.query(`UPDATE parts SET stock_quantity = stock_quantity - 2 WHERE id = $1`, [oilFilterId]);

    // Deduct from engine oil batch (4 litres)
    await client.query(`
      UPDATE part_batches SET quantity_remaining = quantity_remaining - 4
      WHERE part_id = $1 AND quantity_remaining > 0
      ORDER BY date_of_purchase ASC LIMIT 1
    `, [engineOilId]);

    await client.query(`
      INSERT INTO service_parts (service_id, part_id, quantity, unit_price, buying_price, subtotal, part_type)
      VALUES
        ($1, $2, 2, 550, 350, 1100, 'solid'),
        ($1, $3, 4, 700, 500, 2800, 'liquid')
    `, [svc1Id, oilFilterId, engineOilId]);

    console.log(`  Service 1 created (id: ${svc1Id}) — oil change for ${vehicleIds[0]}`);

    // Service 2: Brake pad replacement for vehicle 2
    const svc2 = await client.query(`
      INSERT INTO service_records (
        vehicle_id, service_date, description, labour_cost, parts_total,
        total_amount, status, payment_method, kilometre_in, kilometre_out, notes
      )
      VALUES ($1, '2026-03-20', 'Front brake pad replacement', 800, 2400, 3200, 'completed', 'Cash', 32100, 32105, 'Pads were worn to metal')
      RETURNING id
    `, [vehicleIds[1]]);
    const svc2Id = svc2.rows[0].id;

    // Deduct from brake pads batch (FIFO — oldest first, 3 units)
    await client.query(`
      UPDATE part_batches SET quantity_remaining = quantity_remaining - 3
      WHERE part_id = $1 AND quantity_remaining > 0
      ORDER BY date_of_purchase ASC LIMIT 1
    `, [brakePadsId]);
    await client.query(`UPDATE parts SET stock_quantity = stock_quantity - 3 WHERE id = $1`, [brakePadsId]);

    await client.query(`
      INSERT INTO service_parts (service_id, part_id, quantity, unit_price, buying_price, subtotal, part_type)
      VALUES ($1, $2, 3, 1200, 800, 3600, 'solid')
    `, [svc2Id, brakePadsId]);

    console.log(`  Service 2 created (id: ${svc2Id}) — brake pads for ${vehicleIds[1]}`);

    await client.query('COMMIT');
    console.log('\n✅ Seed complete!\n');

    // Summary
    console.log('─── Summary ───────────────────────────────');
    const partsSummary = await pool.query(`SELECT part_name, part_code, stock_quantity, part_type FROM parts WHERE part_code IN ('OF-001','BP-F01','EO-15W40')`);
    partsSummary.rows.forEach(p => console.log(`  ${p.part_name} (${p.part_code}): ${p.stock_quantity ?? 'N/A'} ${p.part_type === 'liquid' ? 'L' : 'pcs'} remaining`));
    console.log('───────────────────────────────────────────\n');

  } catch (err) {
    await client.query('ROLLBACK');
    console.error('❌ Seed failed:', err.message);
    console.error(err.stack);
  } finally {
    client.release();
    pool.end();
  }
}

seed();
