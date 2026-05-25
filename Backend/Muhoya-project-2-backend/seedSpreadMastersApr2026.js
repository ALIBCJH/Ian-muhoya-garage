const db = require('./config/database');

// ─── SERVICE DATA FROM SPREAD MASTERS PROFIT SHEET: APRIL 2026 ───────────────

const services = [

  // ════════════════════════════════════════════════════════════════════════════
  // APRIL 2026
  // ════════════════════════════════════════════════════════════════════════════

  // Apr 4 - KCY 585F (John, Mazda Bongo) — brakes, studs, oil top-up, bushes
  {
    date: '2026-04-04',
    vehicle_reg: 'KCY 585F',
    driver: 'JOHN',
    vehicle_type: 'MAZDA BONGO',
    description: 'Front brake pads, rear brake service, front stud and nut, brake light bulb, oil top-up, shock absorber bushes, and labour',
    items: [
      { name: 'SET FRONT BRAKE PADS',                    type: 'part',   quantity: 1, buying: 1700, selling: 2850 },
      { name: 'SERVICE AND ADJUST REAR BRAKE PADS',      type: 'labour', quantity: 1, buying: 0,    selling: 600  },
      { name: 'REPLACE FRONT R.H.S VEHICLE STUD AND NUT', type: 'part',  quantity: 1, buying: 150,  selling: 300  },
      { name: 'L.H.S REAR BRAKE LIGHT BULB',             type: 'part',   quantity: 1, buying: 30,   selling: 200  },
      { name: 'TOYOTA ENGINE OIL 1LTR',                  type: 'part',   quantity: 1, buying: 509,  selling: 650  },
      { name: 'SET SHOCK ABSORBER BUSHES',               type: 'part',   quantity: 1, buying: 120,  selling: 400  },
      { name: 'LABOUR CHARGE',                           type: 'labour', quantity: 3, buying: 0,    selling: 500  },
    ]
  },

  // Apr 8 - KAV 018V (Nicholas, Isuzu D Max) — sump guard weld, bolts
  {
    date: '2026-04-08',
    vehicle_reg: 'KAV 018V',
    driver: 'NICHOLAS',
    vehicle_type: 'ISUZU D MAX',
    description: 'Welding of vehicle sump guard, installation of bolts and nuts',
    items: [
      { name: 'WELDING OF VEHICLE SUMP GUARD',  type: 'labour', quantity: 1, buying: 300, selling: 700 },
      { name: 'INSTALLATION OF BOLTS AND NUTS', type: 'part',   quantity: 1, buying: 200, selling: 300 },
    ]
  },

  // Apr 13 - KAV 018V (Nicholas, Isuzu D Max) — wiper blades, door window, labour
  {
    date: '2026-04-13',
    vehicle_reg: 'KAV 018V',
    driver: 'NICHOLAS',
    vehicle_type: 'ISUZU D MAX',
    description: 'Set wiper blades, repair passenger door window, and labour',
    items: [
      { name: 'SET WIPER BLADES',               type: 'part',   quantity: 1, buying: 700, selling: 1300 },
      { name: 'REPAIR PASSENGER DOOR WINDOW',   type: 'labour', quantity: 1, buying: 150, selling: 800  },
      { name: 'TRANSPORT',                      type: 'labour', quantity: 1, buying: 100, selling: 0    },
      { name: 'LABOUR CHARGE',                  type: 'labour', quantity: 1, buying: 0,   selling: 500  },
    ]
  },

  // Apr 14 - KCZ 878G (Nicholas, Mazda Bongo) — brakes, dampers, tie rods, gear shaft, lower arms, engine seal, bushes, alignment
  {
    date: '2026-04-14',
    vehicle_reg: 'KCZ 878G',
    driver: 'NICHOLAS',
    vehicle_type: 'MAZDA BONGO',
    description: 'Front brake pads, front dampers, tie rods, gear selector shaft, welding lower arms, rear engine seal, rubber ring bushes, wheel alignment, and labour',
    items: [
      { name: 'SET FRONT BRAKE PADS',                   type: 'part',   quantity: 1, buying: 1700, selling: 2850  },
      { name: 'SET FRONT DAMPERS',                      type: 'part',   quantity: 1, buying: 1400, selling: 2400  },
      { name: 'SET TIE RODS',                           type: 'part',   quantity: 1, buying: 3500, selling: 5950  },
      { name: 'GEAR SELECTOR SHAFT',                    type: 'part',   quantity: 1, buying: 6000, selling: 10000 },
      { name: 'WELDING OF TWO LOWER ARMS',              type: 'labour', quantity: 2, buying: 10,   selling: 375   },
      { name: 'REPLACE REAR ENGINE SEAL',               type: 'part',   quantity: 1, buying: 2500, selling: 5000  },
      { name: 'RUBBER RING BUSHES',                     type: 'part',   quantity: 8, buying: 50,   selling: 100   },
      { name: 'WHEEL ALIGNMENT AND CAMBER ADJUSTMENT',  type: 'labour', quantity: 2, buying: 425,  selling: 2000  },
      { name: 'TRANSPORT FROM NAIROBI',                 type: 'labour', quantity: 1, buying: 400,  selling: 0     },
      { name: 'LABOUR CHARGE',                          type: 'labour', quantity: 5, buying: 0,    selling: 500   },
    ]
  },

  // Apr 20 - KAV 018V (Theresia, Isuzu D Max) — headlight wiring and lens wash
  {
    date: '2026-04-20',
    vehicle_reg: 'KAV 018V',
    driver: 'THERESIA',
    vehicle_type: 'ISUZU D MAX',
    description: 'Wiring of front headlight bulb and washing of R.H.S headlight lens',
    items: [
      { name: 'WIRING OF FRONT HEADLIGHT BULB',   type: 'labour', quantity: 1, buying: 0, selling: 500 },
      { name: 'WASHING OF R.H.S HEADLIGHT LENSE', type: 'labour', quantity: 1, buying: 0, selling: 800 },
    ]
  },

];

// ─── CLEANUP ──────────────────────────────────────────────────────────────────

async function cleanupSpreadMastersApr2026(organizationId) {
  console.log('\n🧹 Cleaning up existing Spread Masters April 2026 services...\n');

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
        AND service_date >= '2026-04-01'
        AND service_date < '2026-05-01'
    `, [vehicleIds]);

    if (servicesResult.rows.length === 0) {
      console.log('   No April 2026 services found for cleanup.');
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

async function seedSpreadMastersApr2026() {
  console.log('🌱 Seeding Spread Masters April 2026 Services');
  console.log('='.repeat(70));

  try {
    console.log('\n🔌 Waking up database connection...');
    await db.wakeUpDatabase(5);

    // 1. Find Spread Masters organization
    console.log('\n1️⃣  Finding Spread Masters organization...\n');
    const orgResult = await db.query(
      `SELECT id, name FROM organizations WHERE LOWER(name) = LOWER($1)`,
      ['SPREAD MASTERS']
    );

    if (orgResult.rows.length === 0) {
      console.log('❌ Spread Masters organization not found. Run: node checkAndSeedSpreadMasters.js');
      return;
    }

    const organization = orgResult.rows[0];
    console.log(`✅ Found: ${organization.name} (ID: ${organization.id})`);

    // 2. Cleanup existing April 2026 services
    const cleanup = await cleanupSpreadMastersApr2026(organization.id);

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

      const partsCost   = partsItems.reduce((sum, item)  => sum + ((item.selling || 0) * item.quantity), 0);
      const labourCost  = labourItems.reduce((sum, item) => sum + ((item.selling || 0) * item.quantity), 0);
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
            `SPM-${item.name.substring(0, 3).toUpperCase()}-${Date.now()}`,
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
        serviceData.driver,
      ]);

      const serviceId = serviceResult.rows[0].id;

      // Link parts to service and deduct stock
      for (const item of partsItems) {
        const partId   = partIds[item.name];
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
    console.log(`   Organization:               ${organization.name}`);
    console.log(`   Services Deleted (cleanup): ${cleanup.servicesDeleted}`);
    console.log(`   Parts Restored (cleanup):   ${cleanup.partsRestored}`);
    console.log(`   Services Created:           ${successCount}`);
    console.log(`   Services Skipped:           ${skippedCount}`);
    console.log(`   Total Processed:            ${services.length}`);
    console.log('='.repeat(70));

  } catch (error) {
    console.error('\n❌ Error:', error.message);
    console.error(error.stack);
  } finally {
    await db.pool.end();
  }
}

seedSpreadMastersApr2026();
