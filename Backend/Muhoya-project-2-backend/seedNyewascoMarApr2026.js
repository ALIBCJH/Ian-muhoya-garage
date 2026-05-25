const db = require('./config/database');

// ─── SERVICE DATA FROM NYEWASCO PROFIT SHEET: MAR & APR 2026 ─────────────────
// Note: No February 2026 sheet exists for Nyewasco

const services = [

  // ════════════════════════════════════════════════════════════════════════════
  // MARCH 2026
  // ════════════════════════════════════════════════════════════════════════════

  // Mar 10 - KDA 210V (Lawrence, Hilux Vigo) — engine service
  {
    date: '2026-03-10',
    vehicle_reg: 'KDA 210V',
    driver: 'LAWRENCE',
    vehicle_type: 'TOYOTA HILUX VIGO',
    description: 'Diesel engine oil change, filters, brake adjustment, and labour',
    items: [
      { name: 'DIESEL TOYOTA ENGINE OIL', type: 'part', quantity: 8, buying: 4071.2, selling: 6850 },
      { name: 'ENGINE OIL FILTER', type: 'part', quantity: 1, buying: 200, selling: 950 },
      { name: 'ENGINE DIESEL FILTER', type: 'part', quantity: 1, buying: 450, selling: 1700 },
      { name: 'ENGINE AIR ELEMENT', type: 'part', quantity: 1, buying: 500, selling: 2200 },
      { name: 'SERVICE AND BRAKE ADJUSTMENT', type: 'labour', quantity: 1, buying: 0, selling: 600 },
      { name: 'LABOUR CHARGE', type: 'labour', quantity: 3, buying: 0, selling: 1500 },
    ]
  },

  // Mar 11 - KDA 210V (Lawrence, Hilux Vigo) — tyres and bulbs
  {
    date: '2026-03-11',
    vehicle_reg: 'KDA 210V',
    driver: 'LAWRENCE',
    vehicle_type: 'TOYOTA HILUX VIGO',
    description: 'Installation of new tyres, wheel balancing, brake light bulbs, indicator bulb',
    items: [
      { name: 'INSTALLATION OF NEW TYRES', type: 'labour', quantity: 4, buying: 800, selling: 2000 },
      { name: 'WHEEL BALANCING', type: 'labour', quantity: 4, buying: 800, selling: 2000 },
      { name: 'R.H.S AND L.H.S BRAKE LIGHT BULBS', type: 'part', quantity: 2, buying: 60, selling: 600 },
      { name: 'L.H.S INDICATOR BULB', type: 'part', quantity: 1, buying: 30, selling: 300 },
    ]
  },

  // Mar 12 - KCQ 106H (Mwaniki, Toyota Corolla) — tyres
  {
    date: '2026-03-12',
    vehicle_reg: 'KCQ 106H',
    driver: 'MWANIKI',
    vehicle_type: 'TOYOTA COROLLA',
    description: 'Installation of new tyres and wheel balancing',
    items: [
      { name: 'INSTALLATION OF NEW TYRES', type: 'labour', quantity: 4, buying: 800, selling: 2000 },
      { name: 'WHEEL BALANCING', type: 'labour', quantity: 4, buying: 1200, selling: 2500 },
    ]
  },

  // ════════════════════════════════════════════════════════════════════════════
  // APRIL 2026
  // ════════════════════════════════════════════════════════════════════════════

  // Apr 7 - KMDB 366E (Mwaura, Boxer 150CC Motorbike) — new vehicle
  {
    date: '2026-04-07',
    vehicle_reg: 'KMDB 366E',
    driver: 'MWAURA',
    vehicle_type: 'BOXER 150CC',
    description: 'Speedometer cable replacement and labour',
    items: [
      { name: 'SPEEDOMETER CABLE', type: 'part', quantity: 1, buying: 500, selling: 1200 },
      { name: 'TRANSPORT', type: 'labour', quantity: 1, buying: 200, selling: 0 },
      { name: 'LABOUR CHARGE', type: 'labour', quantity: 1, buying: 0, selling: 500 },
    ]
  },

  // Apr 7 - KCG 683X (Antony, Toyota Hilux Double Cab) — engine service
  {
    date: '2026-04-07',
    vehicle_reg: 'KCG 683X',
    driver: 'ANTONY',
    vehicle_type: 'TOYOTA HILUX DOUBLE CAB',
    description: 'Diesel engine oil change, filters, brake pads, brake service, and labour',
    items: [
      { name: 'DIESEL TOYOTA ENGINE OIL', type: 'part', quantity: 8, buying: 4071.2, selling: 5905 },
      { name: 'ENGINE OIL FILTER 03002', type: 'part', quantity: 1, buying: 200, selling: 950 },
      { name: 'ENGINE AIR FILTER 0C010', type: 'part', quantity: 1, buying: 500, selling: 2200 },
      { name: 'ENGINE DIESEL FILTER', type: 'part', quantity: 1, buying: 450, selling: 1700 },
      { name: 'A/C CABIN FILTER 06050', type: 'part', quantity: 1, buying: 300, selling: 2500 },
      { name: 'SET FRONT BRAKE PADS', type: 'part', quantity: 1, buying: 1800, selling: 3233 },
      { name: 'SERVICE AND ADJUST REAR BRAKES', type: 'labour', quantity: 1, buying: 0, selling: 862 },
      { name: 'LABOUR CHARGE', type: 'labour', quantity: 3, buying: 0, selling: 1500 },
    ]
  },

  // Apr 10 - KBU 210L (Antony, Isuzu D-Max) — engine service + brakes
  {
    date: '2026-04-10',
    vehicle_reg: 'KBU 210L',
    driver: 'ANTONY',
    vehicle_type: 'ISUZU D-MAX',
    description: 'Engine oil change, filters, brake pads, brake linings, and labour',
    items: [
      { name: 'TOYOTA ENGINE OIL', type: 'part', quantity: 5.5, buying: 2860, selling: 4700 },
      { name: 'ENGINE DIESEL FILTER', type: 'part', quantity: 1, buying: 450, selling: 1700 },
      { name: 'ENGINE OIL FILTER', type: 'part', quantity: 1, buying: 200, selling: 950 },
      { name: 'ENGINE AIR FILTER', type: 'part', quantity: 1, buying: 500, selling: 2200 },
      { name: 'SET FRONT BRAKE PADS', type: 'part', quantity: 1, buying: 1550, selling: 3500 },
      { name: 'SET REAR BRAKE LININGS', type: 'part', quantity: 1, buying: 900, selling: 4200 },
      { name: 'LABOUR CHARGE', type: 'labour', quantity: 4, buying: 0, selling: 2000 },
    ]
  },

  // Apr 11 - KCW 020U (John, Toyota Prado J150) — engine service + rear brakes
  {
    date: '2026-04-11',
    vehicle_reg: 'KCW 020U',
    driver: 'JOHN',
    vehicle_type: 'TOYOTA PRADO J150',
    description: 'Synthetic engine oil change, filters, rear brake pads, and labour',
    items: [
      { name: 'SYNTHETIC ENGINE OIL', type: 'part', quantity: 7.5, buying: 5132.25, selling: 8250 },
      { name: 'ENGINE OIL FILTER', type: 'part', quantity: 1, buying: 200, selling: 950 },
      { name: 'ENGINE AIR FILTER', type: 'part', quantity: 1, buying: 500, selling: 2200 },
      { name: 'ENGINE DIESEL FILTER', type: 'part', quantity: 1, buying: 450, selling: 1700 },
      { name: 'CABIN A/C FILTER 06050', type: 'part', quantity: 1, buying: 300, selling: 3450 },
      { name: 'SET REAR BRAKE PADS', type: 'part', quantity: 1, buying: 1276, selling: 5600 },
      { name: 'LABOUR CHARGE', type: 'labour', quantity: 1, buying: 0, selling: 1500 },
    ]
  },
];

// ─── CLEANUP ──────────────────────────────────────────────────────────────────

async function cleanupNyewascoMarApr2026(organizationId) {
  console.log('\n🧹 Cleaning up existing Nyewasco Mar/Apr 2026 services...\n');

  try {
    const vehiclesResult = await db.query(
      `SELECT id, registration_number FROM vehicles WHERE organization_id = $1`,
      [organizationId]
    );

    if (vehiclesResult.rows.length === 0) {
      console.log('   No vehicles found for cleanup.');
      return { servicesDeleted: 0, partsRestored: 0 };
    }

    const vehicleIds = vehiclesResult.rows.map(v => v.id);

    const servicesResult = await db.query(`
      SELECT id FROM service_records
      WHERE vehicle_id = ANY($1::int[])
        AND service_date >= '2026-03-01'
        AND service_date < '2026-05-01'
    `, [vehicleIds]);

    if (servicesResult.rows.length === 0) {
      console.log('   No Mar-Apr 2026 services found for cleanup.');
      return { servicesDeleted: 0, partsRestored: 0 };
    }

    const serviceIds = servicesResult.rows.map(s => s.id);

    const partsResult = await db.query(`
      SELECT sp.part_id, SUM(CEIL(sp.quantity)) as total_quantity
      FROM service_parts sp
      WHERE sp.service_id = ANY($1::int[])
      GROUP BY sp.part_id
    `, [serviceIds]);

    let partsRestored = 0;
    for (const row of partsResult.rows) {
      await db.query(
        `UPDATE parts SET stock_quantity = stock_quantity + $1 WHERE id = $2`,
        [row.total_quantity, row.part_id]
      );
      partsRestored++;
    }

    await db.query(`DELETE FROM service_parts WHERE service_id = ANY($1::int[])`, [serviceIds]);

    const deleteResult = await db.query(
      `DELETE FROM service_records WHERE id = ANY($1::int[])`,
      [serviceIds]
    );

    console.log(`   ✅ Deleted ${deleteResult.rowCount} services`);
    console.log(`   ✅ Restored stock for ${partsRestored} parts`);

    return { servicesDeleted: deleteResult.rowCount, partsRestored };

  } catch (error) {
    console.error('   ❌ Cleanup error:', error.message);
    throw error;
  }
}

// ─── MAIN ─────────────────────────────────────────────────────────────────────

async function seedNyewascoMarApr2026() {
  console.log('🌱 Seeding Nyewasco March & April 2026 Services');
  console.log('='.repeat(70));

  try {
    console.log('\n🔌 Waking up database connection...');
    await db.wakeUpDatabase(5);

    // 1. Find Nyewasco organization
    console.log('\n1️⃣  Finding Nyewasco organization...\n');
    const orgResult = await db.query(
      `SELECT id, name FROM organizations WHERE name ILIKE '%nyewasco%'`
    );

    if (orgResult.rows.length === 0) {
      console.log('❌ Nyewasco organization not found. Please run the base seed first.');
      return;
    }

    const organization = orgResult.rows[0];
    console.log(`✅ Found: ${organization.name} (ID: ${organization.id})`);

    // 2. Cleanup existing Mar-Apr 2026 services
    const cleanup = await cleanupNyewascoMarApr2026(organization.id);

    let successCount = 0;
    let skippedCount = 0;

    // 3. Process each service
    for (let i = 0; i < services.length; i++) {
      const serviceData = services[i];
      console.log(`\n${'='.repeat(70)}`);
      console.log(`SERVICE ${i + 1} of ${services.length}: ${serviceData.vehicle_reg} - ${serviceData.date}`);
      console.log('='.repeat(70));

      // Find or create vehicle
      let vehicleResult = await db.query(
        `SELECT id, registration_number FROM vehicles WHERE registration_number = $1`,
        [serviceData.vehicle_reg]
      );

      let vehicleId;
      if (vehicleResult.rows.length === 0) {
        console.log(`   Creating vehicle: ${serviceData.vehicle_reg}...`);
        const newVehicle = await db.query(`
          INSERT INTO vehicles (registration_number, make_model, vehicle_type, organization_id)
          VALUES ($1, $2, $3, $4) RETURNING id, registration_number
        `, [serviceData.vehicle_reg, serviceData.vehicle_type, 'Vehicle', organization.id]);
        vehicleId = newVehicle.rows[0].id;
        console.log(`   ✅ Created vehicle (ID: ${vehicleId})`);
      } else {
        vehicleId = vehicleResult.rows[0].id;
        console.log(`   ✅ Found vehicle (ID: ${vehicleId})`);
      }

      // Check if service already exists
      const existingService = await db.query(
        `SELECT id FROM service_records WHERE vehicle_id = $1 AND service_date = $2`,
        [vehicleId, serviceData.date]
      );

      if (existingService.rows.length > 0) {
        console.log(`   ⚠️  Service already exists — SKIPPING`);
        skippedCount++;
        continue;
      }

      // Calculate totals
      const partsItems = serviceData.items.filter(item => item.type === 'part');
      const labourItems = serviceData.items.filter(item => item.type === 'labour');

      const partsCost = partsItems.reduce((sum, item) => sum + ((item.selling || 0) * item.quantity), 0);
      const labourCost = labourItems.reduce((sum, item) => sum + ((item.selling || 0) * item.quantity), 0);
      const totalAmount = partsCost + labourCost;

      console.log(`   Parts:  KES ${partsCost.toLocaleString()}`);
      console.log(`   Labour: KES ${labourCost.toLocaleString()}`);
      console.log(`   Total:  KES ${totalAmount.toLocaleString()}`);

      // Upsert parts
      const partIds = {};
      for (const item of partsItems) {
        let partResult = await db.query(
          `SELECT id, stock_quantity FROM parts WHERE UPPER(part_name) = UPPER($1)`,
          [item.name]
        );

        let partId;
        const stockQty = Math.ceil(item.quantity);

        if (partResult.rows.length === 0) {
          const newPart = await db.query(`
            INSERT INTO parts (part_name, part_code, stock_quantity, reorder_level, buying_price, selling_price_min, selling_price_max)
            VALUES ($1, $2, $3, $4, $5, $6, $7) RETURNING id
          `, [
            item.name,
            `NYW-${item.name.substring(0, 3).toUpperCase()}-${Date.now()}`,
            stockQty,
            5,
            item.buying,
            item.selling || 0,
            item.selling || 0,
          ]);
          partId = newPart.rows[0].id;
          console.log(`   ✅ Created part: ${item.name}`);
        } else {
          partId = partResult.rows[0].id;
          const currentStock = parseInt(partResult.rows[0].stock_quantity) || 0;
          await db.query(
            `UPDATE parts SET stock_quantity = $1 WHERE id = $2`,
            [currentStock + stockQty, partId]
          );
          console.log(`   ✅ Found part: ${item.name}`);
        }
        partIds[item.name] = partId;
      }

      // Create service record
      const serviceResult = await db.query(`
        INSERT INTO service_records (vehicle_id, service_date, description, labour_cost, parts_total, total_amount, status, payment_method, mechanic_name)
        VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9) RETURNING id
      `, [
        vehicleId,
        serviceData.date,
        serviceData.description,
        labourCost,
        partsCost,
        totalAmount,
        'completed',
        'credit',
        serviceData.driver || 'Nyewasco Driver',
      ]);

      const serviceId = serviceResult.rows[0].id;

      // Link parts to service and deduct stock
      for (const item of partsItems) {
        const partId = partIds[item.name];
        const subtotal = item.quantity * (item.selling || 0);
        const stockQty = Math.ceil(item.quantity);

        await db.query(`
          INSERT INTO service_parts (service_id, part_id, quantity, unit_price, subtotal)
          VALUES ($1, $2, $3, $4, $5)
        `, [serviceId, partId, item.quantity, item.selling || 0, subtotal]);

        await db.query(
          `UPDATE parts SET stock_quantity = stock_quantity - $1 WHERE id = $2`,
          [stockQty, partId]
        );
      }

      console.log(`   ✅ Service created (ID: ${serviceId})`);
      successCount++;
    }

    console.log('\n' + '='.repeat(70));
    console.log('✅ SEEDING COMPLETE!');
    console.log('='.repeat(70));
    console.log(`\n📊 Summary:`);
    console.log(`   Organization:    ${organization.name}`);
    console.log(`   Services Deleted (cleanup): ${cleanup.servicesDeleted}`);
    console.log(`   Parts Restored (cleanup):   ${cleanup.partsRestored}`);
    console.log(`   Services Created: ${successCount}`);
    console.log(`   Services Skipped: ${skippedCount}`);
    console.log(`   Total Processed:  ${services.length}`);
    console.log('='.repeat(70));

  } catch (error) {
    console.error('\n❌ Error:', error.message);
    console.error(error.stack);
  } finally {
    await db.pool.end();
  }
}

seedNyewascoMarApr2026();
