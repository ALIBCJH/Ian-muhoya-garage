const db = require('./config/database');

// ─── SERVICE DATA FROM PWANI OIL PROFIT SHEET: FEB, MAR, APR 2026 ────────────

const services = [

  // ════════════════════════════════════════════════════════════════════════════
  // FEBRUARY 2026
  // ════════════════════════════════════════════════════════════════════════════

  // Feb 14 - KCH 610U (Daniel) — major service
  {
    date: '2026-02-14',
    vehicle_reg: 'KCH 610U',
    driver: 'DANIEL',
    vehicle_type: 'PROBOX OLD',
    description: 'Engine oil change, filters, brake linings, spark plugs, shaft boot, ball joints, press work, grease, and labour',
    items: [
      { name: 'TOYOTA ENGINE OIL',           type: 'part',   quantity: 4,   buying: 2038.25, selling: 2600 },
      { name: 'ENGINE OIL FILTER',           type: 'part',   quantity: 1,   buying: 130,     selling: 730  },
      { name: 'ENGINE AIR FILTER',           type: 'part',   quantity: 1,   buying: 150,     selling: 820  },
      { name: 'CASTROL ENGINE OIL TOP UP',   type: 'part',   quantity: 1,   buying: 465,     selling: 650  },
      { name: 'SET REAR BRAKE LININGS',      type: 'part',   quantity: 1,   buying: 2030,    selling: 3200 },
      { name: 'SET SPARK PLUGS',             type: 'part',   quantity: 1,   buying: 2000,    selling: 3500 },
      { name: 'DUST/SHAFT BOOT',             type: 'part',   quantity: 1,   buying: 750,     selling: 1350 },
      { name: 'SET BALL JOINTS',             type: 'part',   quantity: 1,   buying: 0,       selling: 6000 },
      { name: 'STABILIZER LINK',             type: 'part',   quantity: 1,   buying: 350,     selling: 0    },
      { name: 'SET ARM BUSHES',              type: 'part',   quantity: 1,   buying: 1600,    selling: 0    },
      { name: 'PRESS WORK',                  type: 'labour', quantity: 1,   buying: 400,     selling: 1200 },
      { name: '1/2KG OF GREASE',             type: 'part',   quantity: 0.5, buying: 300,     selling: 500  },
      { name: 'TRANSPORT',                   type: 'labour', quantity: 2,   buying: 200,     selling: 0    },
      { name: 'LABOUR CHARGE',               type: 'labour', quantity: 1,   buying: 0,       selling: 2000 },
    ]
  },

  // Feb 16 - KCH 610U (Daniel) — reflectors and chevrons
  {
    date: '2026-02-16',
    vehicle_reg: 'KCH 610U',
    driver: 'DANIEL',
    vehicle_type: 'PROBOX OLD',
    description: 'Chevrons, white reflectors, and red reflectors installation',
    items: [
      { name: 'CHEVRONS (SMALL)',     type: 'part', quantity: 1, buying: 200, selling: 800 },
      { name: 'SET WHITE REFLECTORS', type: 'part', quantity: 1, buying: 20,  selling: 250 },
      { name: 'SET RED REFLECTORS',   type: 'part', quantity: 1, buying: 20,  selling: 250 },
    ]
  },

  // Feb 24 - KDA 510Y (Ng'ang'a) — drive shaft and gearbox
  {
    date: '2026-02-24',
    vehicle_reg: 'KDA 510Y',
    driver: "NG'ANG'A",
    vehicle_type: 'PROBOX NEW',
    description: 'Drive shaft cross bearing, inner CV, rear gearbox mounting, and labour',
    items: [
      { name: 'DRIVE SHAFT CROSS BEARING', type: 'part',   quantity: 1, buying: 1400, selling: 2380 },
      { name: 'R.H.S INNER CV',            type: 'part',   quantity: 1, buying: 1300, selling: 2200 },
      { name: 'REAR GEARBOX MOUNTING',     type: 'part',   quantity: 1, buying: 1800, selling: 3050 },
      { name: 'TRANSPORT',                 type: 'labour', quantity: 1, buying: 100,  selling: 0    },
      { name: 'LABOUR CHARGE',             type: 'labour', quantity: 2, buying: 0,    selling: 1000 },
    ]
  },

  // Feb 26 - KDA 510Y (Ng'ang'a) — oil change + brake service
  {
    date: '2026-02-26',
    vehicle_reg: 'KDA 510Y',
    driver: "NG'ANG'A",
    vehicle_type: 'PROBOX NEW',
    description: 'Engine oil change, filters, brake pads, spark plugs, diagnosis, and labour',
    items: [
      { name: 'TOYOTA ENGINE OIL',            type: 'part',   quantity: 4, buying: 2038.25, selling: 2600 },
      { name: 'ENGINE OIL FILTER',            type: 'part',   quantity: 1, buying: 200,     selling: 730  },
      { name: 'ENGINE AIR FILTER',            type: 'part',   quantity: 1, buying: 160,     selling: 820  },
      { name: 'CABIN A/C FILTER',             type: 'part',   quantity: 1, buying: 300,     selling: 900  },
      { name: 'SET FRONT BRAKE PADS',         type: 'part',   quantity: 1, buying: 780,     selling: 2800 },
      { name: 'SERVICE AND ADJUST REAR BRAKES', type: 'labour', quantity: 1, buying: 0,     selling: 600  },
      { name: 'SET SPARK PLUGS',              type: 'part',   quantity: 1, buying: 2000,    selling: 4800 },
      { name: 'DIAGNOSIS',                    type: 'labour', quantity: 1, buying: 0,       selling: 2000 },
      { name: 'RADIATOR CAP',                 type: 'part',   quantity: 1, buying: 1000,    selling: 1000 },
      { name: 'LABOUR CHARGE',                type: 'labour', quantity: 1, buying: 0,       selling: 1500 },
    ]
  },

  // Feb 26 - KCX 424Q (Steve) — oil change + safety + mounting
  {
    date: '2026-02-26',
    vehicle_reg: 'KCX 424Q',
    driver: 'STEVE',
    vehicle_type: 'PROBOX OLD',
    description: 'Engine oil change, filters, chevrons, reflectors, engine mounting, shock absorber mounting, and labour',
    items: [
      { name: 'TOYOTA ENGINE OIL',               type: 'part',   quantity: 4, buying: 2038.25, selling: 2600 },
      { name: 'ENGINE OIL FILTER',               type: 'part',   quantity: 1, buying: 130,     selling: 730  },
      { name: 'ENGINE AIR FILTER',               type: 'part',   quantity: 1, buying: 150,     selling: 820  },
      { name: 'ENGINE COOLANT TOP UP',           type: 'part',   quantity: 1, buying: 200,     selling: 1000 },
      { name: 'SET CHEVRONS',                    type: 'part',   quantity: 1, buying: 200,     selling: 800  },
      { name: 'SET RED REFLECTORS',              type: 'part',   quantity: 1, buying: 20,      selling: 250  },
      { name: 'SET WHITE REFLECTORS',            type: 'part',   quantity: 1, buying: 20,      selling: 250  },
      { name: 'BRAKE LIGHT BULB',                type: 'part',   quantity: 1, buying: 100,     selling: 200  },
      { name: 'REAR ENGINE MOUNTING',            type: 'part',   quantity: 1, buying: 1400,    selling: 3400 },
      { name: 'L.H.S SHOCK ABSORBER MOUNTING',  type: 'part',   quantity: 1, buying: 3300,    selling: 5600 },
      { name: 'LABOUR CHARGE',                   type: 'labour', quantity: 1, buying: 0,       selling: 2000 },
    ]
  },

  // ════════════════════════════════════════════════════════════════════════════
  // MARCH 2026
  // ════════════════════════════════════════════════════════════════════════════

  // Mar 16 - KCX 424Q (Steve) — brake pads
  {
    date: '2026-03-16',
    vehicle_reg: 'KCX 424Q',
    driver: 'STEVE',
    vehicle_type: 'PROBOX OLD',
    description: 'Set front brake pads replacement',
    items: [
      { name: 'SET FRONT BRAKE PADS', type: 'part', quantity: 1, buying: 870, selling: 2800 },
    ]
  },

  // Mar 21 - KDR 051Z (Levis) — water pump + coolant
  {
    date: '2026-03-21',
    vehicle_reg: 'KDR 051Z',
    driver: 'LEVIS',
    vehicle_type: 'PROBOX NEW',
    description: 'Water pump replacement, coolant top up, transport, and labour',
    items: [
      { name: 'WATER PUMP',    type: 'part',   quantity: 1, buying: 4200, selling: 6000 },
      { name: 'COOLANT TOP UP', type: 'part',  quantity: 1, buying: 200,  selling: 1000 },
      { name: 'TRANSPORT',     type: 'labour', quantity: 2, buying: 600,  selling: 0    },
      { name: 'LABOUR CHARGE', type: 'labour', quantity: 1, buying: 0,    selling: 500  },
    ]
  },

  // Mar 23 - KCH 610U (Daniel) — oil sump repair
  {
    date: '2026-03-23',
    vehicle_reg: 'KCH 610U',
    driver: 'DANIEL',
    vehicle_type: 'PROBOX OLD',
    description: 'Oil sump leakage repair with silicon 999',
    items: [
      { name: 'OIL SUMP LEAKAGE REPAIR', type: 'labour', quantity: 1, buying: 0,   selling: 2000 },
      { name: 'SILICON 999',             type: 'part',   quantity: 1, buying: 700, selling: 0    },
    ]
  },

  // Mar 31 - KCW 494V (Annah) — comprehensive service (merged with big arm bushes same date)
  {
    date: '2026-03-31',
    vehicle_reg: 'KCW 494V',
    driver: 'ANNAH',
    vehicle_type: 'PROBOX OLD',
    description: 'Engine oil change, filters, brake service, arm bushes, coil spring, wiper blades, power steering belt, wind breakers, and labour',
    items: [
      { name: 'TOYOTA ENGINE OIL',              type: 'part',   quantity: 4, buying: 2038.25, selling: 2600 },
      { name: 'ENGINE OIL FILTER',              type: 'part',   quantity: 1, buying: 130,     selling: 730  },
      { name: 'ENGINE AIR FILTER',              type: 'part',   quantity: 1, buying: 150,     selling: 820  },
      { name: 'SERVICE AND ADJUST REAR BRAKES', type: 'labour', quantity: 1, buying: 0,       selling: 600  },
      { name: 'SET SMALL ARM BUSHES',           type: 'part',   quantity: 1, buying: 1200,    selling: 2250 },
      { name: 'PRESS WORK',                     type: 'labour', quantity: 1, buying: 800,     selling: 1000 },
      { name: 'SET REAR COIL SPRING',           type: 'part',   quantity: 1, buying: 3500,    selling: 6800 },
      { name: 'FRONT HEADLIGHT BULB',           type: 'part',   quantity: 1, buying: 0,       selling: 200  },
      { name: 'SET WIPER BLADES',               type: 'part',   quantity: 1, buying: 700,     selling: 1000 },
      { name: 'POWER STEERING BELT',            type: 'part',   quantity: 1, buying: 500,     selling: 700  },
      { name: 'SET WIND BREAKERS',              type: 'part',   quantity: 1, buying: 2500,    selling: 3400 },
      { name: 'SET BIG ARM BUSHES',             type: 'part',   quantity: 1, buying: 1800,    selling: 3500 },
      { name: 'TRANSPORT',                      type: 'labour', quantity: 2, buying: 130,     selling: 0    },
      { name: 'LABOUR CHARGE',                  type: 'labour', quantity: 1, buying: 0,       selling: 2000 },
    ]
  },

  // ════════════════════════════════════════════════════════════════════════════
  // APRIL 2026
  // ════════════════════════════════════════════════════════════════════════════

  // Apr 21 - KDR 051Z (Levis) — oil change + brake linings
  {
    date: '2026-04-21',
    vehicle_reg: 'KDR 051Z',
    driver: 'LEVIS',
    vehicle_type: 'PROBOX NEW',
    description: 'Engine oil change, filters, cabin filter, rear brake linings, and labour',
    items: [
      { name: 'TOYOTA ENGINE OIL',      type: 'part',   quantity: 4, buying: 1771.4, selling: 2600 },
      { name: 'ENGINE OIL FILTER',      type: 'part',   quantity: 1, buying: 200,    selling: 820  },
      { name: 'ENGINE AIR FILTER',      type: 'part',   quantity: 1, buying: 160,    selling: 730  },
      { name: 'CABIN A/C FILTER',       type: 'part',   quantity: 1, buying: 300,    selling: 900  },
      { name: 'SET REAR BRAKE LININGS', type: 'part',   quantity: 1, buying: 2030,   selling: 3200 },
      { name: 'LABOUR CHARGE',          type: 'labour', quantity: 1, buying: 0,      selling: 1000 },
    ]
  },

  // Apr 21 - KCH 610U (Daniel) — comprehensive service
  {
    date: '2026-04-21',
    vehicle_reg: 'KCH 610U',
    driver: 'DANIEL',
    vehicle_type: 'PROBOX OLD',
    description: 'Engine oil change, filters, brake pads, disc skimming, engine mounting, arm bushes, spark plugs, radiator, chevrons, reflectors, and labour',
    items: [
      { name: 'TOYOTA ENGINE OIL',              type: 'part',   quantity: 4, buying: 2035.25, selling: 2600 },
      { name: 'ENGINE OIL FILTER',              type: 'part',   quantity: 1, buying: 130,     selling: 820  },
      { name: 'ENGINE AIR FILTER',              type: 'part',   quantity: 1, buying: 150,     selling: 730  },
      { name: 'SET FRONT BRAKE PADS',           type: 'part',   quantity: 1, buying: 870,     selling: 2800 },
      { name: 'FRONT BRAKE DISC SKIMMING',      type: 'labour', quantity: 1, buying: 1400,    selling: 3400 },
      { name: 'SERVICE AND ADJUST REAR BRAKES', type: 'labour', quantity: 1, buying: 0,       selling: 600  },
      { name: 'R.H.S ENGINE MOUNTING',          type: 'part',   quantity: 1, buying: 2300,    selling: 4250 },
      { name: 'SET STABILIZER LINK',            type: 'part',   quantity: 1, buying: 350,     selling: 2800 },
      { name: 'SET BIG ARM BUSHES',             type: 'part',   quantity: 1, buying: 1800,    selling: 3500 },
      { name: 'SET SMALL ARM BUSHES',           type: 'part',   quantity: 1, buying: 1200,    selling: 2750 },
      { name: 'PRESS WORK',                     type: 'labour', quantity: 1, buying: 800,     selling: 2050 },
      { name: 'ALTERNATOR BELT',                type: 'part',   quantity: 1, buying: 500,     selling: 850  },
      { name: 'RESCUE AT NARUMORO',             type: 'labour', quantity: 1, buying: 250,     selling: 1000 },
      { name: 'THERMOSENSOR',                   type: 'part',   quantity: 1, buying: 1000,    selling: 2550 },
      { name: 'FUN WIRING',                     type: 'labour', quantity: 1, buying: 0,       selling: 1000 },
      { name: 'SET CHEVRONS',                   type: 'part',   quantity: 1, buying: 200,     selling: 800  },
      { name: 'SET WHITE REFLECTORS',           type: 'part',   quantity: 1, buying: 20,      selling: 250  },
      { name: 'SET RED REFLECTORS',             type: 'part',   quantity: 1, buying: 20,      selling: 250  },
      { name: 'TRANSPORT',                      type: 'labour', quantity: 2, buying: 210,     selling: 0    },
      { name: 'LABOUR CHARGE',                  type: 'labour', quantity: 1, buying: 0,       selling: 3000 },
      { name: 'DISCOUNT',                       type: 'labour', quantity: 1, buying: 0,       selling: -500 },
    ]
  },

  // Apr 21 - KDA 510Y (Ng'ang'a) — oil change + brake service
  {
    date: '2026-04-21',
    vehicle_reg: 'KDA 510Y',
    driver: "NG'ANG'A",
    vehicle_type: 'PROBOX NEW',
    description: 'Engine oil change, filters, cabin filter, rear brake service, and labour',
    items: [
      { name: 'TOYOTA ENGINE OIL',              type: 'part',   quantity: 4,   buying: 1771.4, selling: 2600 },
      { name: 'ENGINE OIL FILTER',              type: 'part',   quantity: 1,   buying: 200,    selling: 730  },
      { name: 'ENGINE AIR FILTER',              type: 'part',   quantity: 1,   buying: 160,    selling: 820  },
      { name: 'CABIN A/C FILTER',               type: 'part',   quantity: 1,   buying: 300,    selling: 900  },
      { name: 'SERVICE AND ADJUST REAR BRAKES', type: 'labour', quantity: 1,   buying: 0,      selling: 600  },
      { name: 'LABOUR CHARGE',                  type: 'labour', quantity: 1,   buying: 0,      selling: 500  },
    ]
  },
];

// ─── CLEANUP ──────────────────────────────────────────────────────────────────

async function cleanupPwaniOilFebMarApr2026(organizationId) {
  console.log('\n🧹 Cleaning up existing Pwani Oil Feb/Mar/Apr 2026 services...\n');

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

async function seedPwaniOilFebMarApr2026() {
  console.log('🌱 Seeding Pwani Oil Products February, March & April 2026 Services');
  console.log('='.repeat(70));

  try {
    console.log('\n🔌 Waking up database connection...');
    await db.wakeUpDatabase(5);

    // 1. Find Pwani Oil organization
    console.log('\n1️⃣  Finding Pwani Oil Products organization...\n');
    const orgResult = await db.query(
      `SELECT id, name FROM organizations WHERE name ILIKE '%pwani%oil%'`
    );

    if (orgResult.rows.length === 0) {
      console.log('❌ Pwani Oil Products organization not found. Please run the base seed first.');
      return;
    }

    const organization = orgResult.rows[0];
    console.log(`✅ Found: ${organization.name} (ID: ${organization.id})`);

    // 2. Cleanup existing Feb-Apr 2026 services
    const cleanup = await cleanupPwaniOilFebMarApr2026(organization.id);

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
        `SELECT id FROM vehicles WHERE registration_number = $1`,
        [serviceData.vehicle_reg]
      );

      let vehicleId;
      if (vehicleResult.rows.length === 0) {
        console.log(`   Creating vehicle: ${serviceData.vehicle_reg}...`);
        const newVehicle = await db.query(`
          INSERT INTO vehicles (registration_number, make_model, vehicle_type, organization_id)
          VALUES ($1, $2, $3, $4) RETURNING id
        `, [serviceData.vehicle_reg, serviceData.vehicle_type, 'Vehicle', organization.id]);
        vehicleId = newVehicle.rows[0].id;
        console.log(`   ✅ Created vehicle (ID: ${vehicleId})`);
      } else {
        vehicleId = vehicleResult.rows[0].id;
        console.log(`   ✅ Found vehicle (ID: ${vehicleId})`);
      }

      // Check for duplicate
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
      const partsItems  = serviceData.items.filter(item => item.type === 'part');
      const labourItems = serviceData.items.filter(item => item.type === 'labour');

      const partsCost  = partsItems.reduce((sum, item)  => sum + ((item.selling || 0) * item.quantity), 0);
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
            `PWN-${item.name.substring(0, 3).toUpperCase()}-${Date.now()}`,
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
        serviceData.driver || 'Pwani Oil Driver',
      ]);

      const serviceId = serviceResult.rows[0].id;

      // Link parts to service and deduct stock
      for (const item of partsItems) {
        const partId  = partIds[item.name];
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

seedPwaniOilFebMarApr2026();
