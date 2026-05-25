const db = require('./config/database');

// ─── SERVICE DATA FROM TRUFOODS PROFIT SHEET: FEB, MAR, APR 2026 ─────────────

const services = [

  // ════════════════════════════════════════════════════════════════════════════
  // FEBRUARY 2026
  // ════════════════════════════════════════════════════════════════════════════

  // Feb 13 - KDA 687T (Gichuki)
  {
    date: '2026-02-13',
    vehicle_reg: 'KDA 687T',
    driver: 'GICHUKI',
    vehicle_type: 'PROBOX NEW',
    description: 'Ground wire rectification',
    items: [
      { name: 'GROUND WIRE RECTIFICATION', type: 'labour', quantity: 1, buying: 150, selling: 500 },
    ]
  },

  // Feb 20 - KDA 978U (Joy)
  {
    date: '2026-02-20',
    vehicle_reg: 'KDA 978U',
    driver: 'JOY',
    vehicle_type: 'PROBOX NEW',
    description: 'Engine oil change, filters, brake pads, mirror switch, spark plugs, gearbox seal, and labour',
    items: [
      { name: 'TOYOTA ENGINE OIL', type: 'part', quantity: 4, buying: 2024, selling: 2600 },
      { name: 'ENGINE OIL FILTER', type: 'part', quantity: 1, buying: 200, selling: 730 },
      { name: 'ENGINE AIR FILTER', type: 'part', quantity: 1, buying: 160, selling: 820 },
      { name: 'A/C CABIN FILTER', type: 'part', quantity: 1, buying: 300, selling: 900 },
      { name: 'SET FRONT BRAKE PADS', type: 'part', quantity: 1, buying: 750, selling: 2800 },
      { name: 'DRIVER MIRROR SWITCH', type: 'part', quantity: 1, buying: 0, selling: 4900 },
      { name: 'COIL RUBBERS', type: 'part', quantity: 4, buying: 800, selling: 0 },
      { name: 'SERVICE AND ADJUST REAR BRAKES', type: 'labour', quantity: 1, buying: 0, selling: 700 },
      { name: 'SET SPARK PLUGS', type: 'part', quantity: 1, buying: 2000, selling: 4800 },
      { name: 'GEAR BOX SHAFT SEAL', type: 'part', quantity: 1, buying: 700, selling: 1200 },
      { name: 'TRANSPORT', type: 'labour', quantity: 3, buying: 260, selling: 0 },
      { name: 'LABOUR CHARGE', type: 'labour', quantity: 3, buying: 0, selling: 1500 },
    ]
  },

  // ════════════════════════════════════════════════════════════════════════════
  // MARCH 2026
  // ════════════════════════════════════════════════════════════════════════════

  // Mar 14 - KCD 149Y (Murmi)
  {
    date: '2026-03-14',
    vehicle_reg: 'KCD 149Y',
    driver: 'MURMI',
    vehicle_type: 'PROBOX OLD',
    description: 'Engine oil change, filters, brake service, bushes, dust boot, press work, welding, and labour',
    items: [
      { name: 'TOYOTA ENGINE OIL', type: 'part', quantity: 4, buying: 2039, selling: 2600 },
      { name: 'ENGINE OIL FILTER', type: 'part', quantity: 1, buying: 0, selling: 730 },
      { name: 'ENGINE AIR FILTER', type: 'part', quantity: 1, buying: 0, selling: 820 },
      { name: 'SERVICE AND ADJUST REAR BRAKES', type: 'labour', quantity: 1, buying: 0, selling: 600 },
      { name: 'TWO BIG ARM BUSHES', type: 'part', quantity: 2, buying: 2000, selling: 3400 },
      { name: 'L.H.S OUTER DUST BOOT', type: 'part', quantity: 1, buying: 800, selling: 1200 },
      { name: 'STABILIZER D BUSH', type: 'part', quantity: 2, buying: 400, selling: 700 },
      { name: 'PRESS WORK', type: 'labour', quantity: 1, buying: 400, selling: 1000 },
      { name: 'GREASING', type: 'labour', quantity: 1, buying: 250, selling: 500 },
      { name: 'LABOUR CHARGE', type: 'labour', quantity: 1, buying: 0, selling: 1500 },
      { name: 'WELDING OF SUMP GUARD', type: 'labour', quantity: 1, buying: 200, selling: 500 },
      { name: 'TRANSPORT TO TOWN', type: 'labour', quantity: 2, buying: 60, selling: 0 },
    ]
  },

  // ════════════════════════════════════════════════════════════════════════════
  // APRIL 2026
  // ════════════════════════════════════════════════════════════════════════════

  // Apr 21 - KDA 978U (Joy)
  {
    date: '2026-04-21',
    vehicle_reg: 'KDA 978U',
    driver: 'JOY',
    vehicle_type: 'PROBOX NEW',
    description: 'CVT gear oil change, gearbox filter, solenoid, coil and spark plugs, radiator cover, coolant, and labour',
    items: [
      { name: 'TOYOTA CVT GEAR OIL', type: 'part', quantity: 4, buying: 3800, selling: 6000 },
      { name: 'GEARBOX OIL FILTER', type: 'part', quantity: 1, buying: 0, selling: 2000 },
      { name: 'GEARBOX MOTHERBOARD SOLENOID', type: 'part', quantity: 1, buying: 0, selling: 3500 },
      { name: 'SILICON', type: 'part', quantity: 1, buying: 700, selling: 850 },
      { name: 'REPLACE ENGINE COIL / SPARK PLUGS', type: 'part', quantity: 1, buying: 2000, selling: 4000 },
      { name: 'RADIATOR TOP COVER', type: 'part', quantity: 1, buying: 1700, selling: 2900 },
      { name: 'ENGINE COOLANT', type: 'part', quantity: 5, buying: 500, selling: 1750 },
      { name: 'LABOUR CHARGE', type: 'labour', quantity: 1, buying: 0, selling: 1500 },
    ]
  },
];

// ─── CLEANUP ──────────────────────────────────────────────────────────────────

async function cleanupTrufoodsFebMarApr2026(organizationId) {
  console.log('\n🧹 Cleaning up existing Trufoods Feb/Mar/Apr 2026 services...\n');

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
        AND service_date >= '2026-02-01'
        AND service_date < '2026-05-01'
    `, [vehicleIds]);

    if (servicesResult.rows.length === 0) {
      console.log('   No Feb-Apr 2026 services found for cleanup.');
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

async function seedTrufoodsFebMarApr2026() {
  console.log('🌱 Seeding Trufoods February, March & April 2026 Services');
  console.log('='.repeat(70));

  try {
    console.log('\n🔌 Waking up database connection...');
    await db.wakeUpDatabase(5);

    // 1. Find Trufoods organization
    console.log('\n1️⃣  Finding Trufoods organization...\n');
    const orgResult = await db.query(
      `SELECT id, name FROM organizations WHERE name ILIKE '%trufoods%'`
    );

    if (orgResult.rows.length === 0) {
      console.log('❌ Trufoods organization not found. Please run the base seed first.');
      return;
    }

    const organization = orgResult.rows[0];
    console.log(`✅ Found: ${organization.name} (ID: ${organization.id})`);

    // 2. Cleanup existing Feb-Apr 2026 services
    const cleanup = await cleanupTrufoodsFebMarApr2026(organization.id);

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
            `TRF-${item.name.substring(0, 3).toUpperCase()}-${Date.now()}`,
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
        serviceData.driver || 'Trufoods Driver',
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

seedTrufoodsFebMarApr2026();
