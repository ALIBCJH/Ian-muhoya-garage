const db = require('./config/database');

// Nyewasco January 2026 Services
const services = [
  // Service 1: Jan 8 - KCQ 106H
  {
    date: '2026-01-08',
    vehicle_reg: 'KCQ 106H',
    driver: 'MWANIKI',
    vehicle_type: 'TOYOTA COROLLA',
    description: 'Engine oil change, filters replacement, and labour',
    items: [
      { name: 'TOYOTA ENGINE OIL', type: 'part', quantity: 4, buying: 2016, selling: 2600 },
      { name: 'ENGINE OIL FILTER', type: 'part', quantity: 1, buying: 200, selling: 950 },
      { name: 'ENGINE AIR FILTER', type: 'part', quantity: 1, buying: 160, selling: 1850 },
      { name: 'CABIN A/C FILTER', type: 'part', quantity: 1, buying: 300, selling: 2000 },
      { name: 'TRANSPORT FROM TOWN', type: 'labour', quantity: 1, buying: 100, selling: 0 },
      { name: 'LABOUR CHARGE', type: 'labour', quantity: 1, buying: 0, selling: 1000 }
    ]
  },
  // Service 2: Jan 10 - KCQ 106H
  {
    date: '2026-01-10',
    vehicle_reg: 'KCQ 106H',
    driver: 'MWANIKI',
    vehicle_type: 'TOYOTA COROLLA',
    description: 'Bendix replacement and labour',
    items: [
      { name: 'BENDIX', type: 'part', quantity: 1, buying: 2600, selling: 6000 },
      { name: 'LABOUR CHARGE', type: 'labour', quantity: 1, buying: 700, selling: 1000 }
    ]
  },
  // Service 3: Jan 20 - KCW 020U
  {
    date: '2026-01-20',
    vehicle_reg: 'KCW 020U',
    driver: 'JOHN',
    vehicle_type: 'TOYOTA PRADO',
    description: 'Synthetic engine oil change, filters replacement, and labour',
    items: [
      { name: 'SYNTHETIC ENGINE OIL', type: 'part', quantity: 7.5, buying: 5790, selling: 8250 },
      { name: 'ENGINE OIL FILTER', type: 'part', quantity: 1, buying: 165, selling: 2100 },
      { name: 'ENGINE AIR FILTER', type: 'part', quantity: 1, buying: 500, selling: 2900 },
      { name: 'ENGINE DIESEL FILTER', type: 'part', quantity: 1, buying: 450, selling: 2500 },
      { name: 'CABIN A/C FILTER 06050', type: 'part', quantity: 1, buying: 300, selling: 3450 },
      { name: 'LABOUR CHARGE', type: 'labour', quantity: 1, buying: 0, selling: 500 }
    ]
  },
  // Service 4: Jan 22 - KBU 209L (Major Service)
  {
    date: '2026-01-22',
    vehicle_reg: 'KBU 209L',
    driver: 'WAWERU',
    vehicle_type: 'ISUZU D-MAX SA',
    description: 'Major service - brake disc scheming, bushes, bearings, shocks, cables, alignment, press work, welding, and labour',
    items: [
      { name: 'R.H.S BRAKE DISC SCHEMING', type: 'part', quantity: 1, buying: 700, selling: 1450 },
      { name: 'L.H.S UPPER ARM BUSHES', type: 'part', quantity: 2, buying: 2000, selling: 2610 },
      { name: 'L.H.S DUST BOOT', type: 'part', quantity: 1, buying: 650, selling: 1015 },
      { name: 'FRONT INNER BEARINGS', type: 'part', quantity: 1, buying: 850, selling: 4350 },
      { name: 'FRONT OUTTER BEARINGS', type: 'part', quantity: 1, buying: 0, selling: 2900 },
      { name: 'FRONT SHOCK ABSORBERS', type: 'part', quantity: 1, buying: 0, selling: 5075 },
      { name: 'REAR SHOCK ABSORBERS', type: 'part', quantity: 1, buying: 3800, selling: 3625 },
      { name: 'SET HAND BRAKE CABLE', type: 'part', quantity: 1, buying: 0, selling: 9430 },
      { name: 'L.H.S REAR BRAKE BULB', type: 'part', quantity: 1, buying: 0, selling: 250 },
      { name: 'SET RACK END', type: 'part', quantity: 1, buying: 5000, selling: 8500 },
      { name: 'SET BRAKE PADS', type: 'part', quantity: 1, buying: 0, selling: 3625 },
      { name: 'SET BRAKE LINNINGS', type: 'part', quantity: 1, buying: 0, selling: 5510 },
      { name: 'WHEEL ALIGNMENT', type: 'labour', quantity: 1, buying: 0, selling: 2500 },
      { name: 'PRESS WORK', type: 'labour', quantity: 1, buying: 400, selling: 1500 },
      { name: 'BALL JOINT', type: 'part', quantity: 1, buying: 2000, selling: 4000 },
      { name: 'GREASING', type: 'labour', quantity: 1, buying: 0, selling: 800 },
      { name: 'WELDING OF UPPER ARM', type: 'labour', quantity: 1, buying: 150, selling: 810 },
      { name: 'TRANSPORT FROM TOWN', type: 'labour', quantity: 1, buying: 200, selling: 0 },
      { name: 'LABOUR CHARGE', type: 'labour', quantity: 1, buying: 0, selling: 4000 }
    ]
  },
  // Service 5: Jan 30 - KCQ 106H
  {
    date: '2026-01-30',
    vehicle_reg: 'KCQ 106H',
    driver: 'MWANIKI',
    vehicle_type: 'TOYOTA COROLLA',
    description: 'Tinting of all mirrors',
    items: [
      { name: 'TINTING OF ALL MIRRORS', type: 'labour', quantity: 1, buying: 5000, selling: 8500 }
    ]
  }
];

async function cleanupNyewascoJan2026(organizationId) {
  console.log('\n🧹 Cleaning up existing Nyewasco January 2026 services...\n');

  try {
    // Get all Nyewasco vehicles
    const vehiclesResult = await db.query(`
      SELECT id, registration_number FROM vehicles 
      WHERE organization_id = $1
    `, [organizationId]);

    if (vehiclesResult.rows.length === 0) {
      console.log('   No vehicles found for cleanup.');
      return { servicesDeleted: 0, partsRestored: 0 };
    }

    const vehicleIds = vehiclesResult.rows.map(v => v.id);
    console.log(`   Found ${vehicleIds.length} vehicles`);

    // Get services from January 2026
    const servicesResult = await db.query(`
      SELECT id, vehicle_id, service_date 
      FROM service_records 
      WHERE vehicle_id = ANY($1::int[])
        AND service_date >= '2026-01-01'
        AND service_date < '2026-02-01'
    `, [vehicleIds]);

    if (servicesResult.rows.length === 0) {
      console.log('   No January 2026 services found for cleanup.');
      return { servicesDeleted: 0, partsRestored: 0 };
    }

    const serviceIds = servicesResult.rows.map(s => s.id);
    console.log(`   Found ${serviceIds.length} services to delete`);

    // Restore stock quantities before deleting
    const partsResult = await db.query(`
      SELECT sp.part_id, SUM(CEIL(sp.quantity)) as total_quantity
      FROM service_parts sp
      WHERE sp.service_id = ANY($1::int[])
      GROUP BY sp.part_id
    `, [serviceIds]);

    let partsRestored = 0;
    for (const row of partsResult.rows) {
      await db.query(`
        UPDATE parts 
        SET stock_quantity = stock_quantity + $1 
        WHERE id = $2
      `, [row.total_quantity, row.part_id]);
      partsRestored++;
    }

    // Delete service_parts entries
    await db.query(`
      DELETE FROM service_parts 
      WHERE service_id = ANY($1::int[])
    `, [serviceIds]);

    // Delete service records
    const deleteResult = await db.query(`
      DELETE FROM service_records 
      WHERE id = ANY($1::int[])
    `, [serviceIds]);

    console.log(`   ✅ Deleted ${deleteResult.rowCount} services`);
    console.log(`   ✅ Restored stock for ${partsRestored} parts`);

    return { 
      servicesDeleted: deleteResult.rowCount, 
      partsRestored 
    };

  } catch (error) {
    console.error('   ❌ Cleanup error:', error.message);
    throw error;
  }
}

async function seedNyewascoJan2026() {
  console.log('🌱 Seeding Nyewasco January 2026 Services');
  console.log('='.repeat(70));

  try {
    // 1. Find Nyewasco organization
    console.log('\n1️⃣  Finding Nyewasco organization...\n');
    const orgResult = await db.query(`
      SELECT id, name FROM organizations 
      WHERE name ILIKE '%nyewasco%'
    `);

    if (orgResult.rows.length === 0) {
      console.log('❌ Nyewasco organization not found.');
      return;
    }

    const organization = orgResult.rows[0];
    console.log(`✅ Found: ${organization.name} (ID: ${organization.id})`);

    // 2. Cleanup existing January 2026 services
    const cleanup = await cleanupNyewascoJan2026(organization.id);

    let successCount = 0;
    let skippedCount = 0;

    // 3. Process each service
    for (let i = 0; i < services.length; i++) {
      const serviceData = services[i];
      console.log(`\n${'='.repeat(70)}`);
      console.log(`SERVICE ${i + 1} of ${services.length}: ${serviceData.vehicle_reg} - ${serviceData.date}`);
      console.log('='.repeat(70));

      // Find or create vehicle
      let vehicleResult = await db.query(`
        SELECT id, registration_number FROM vehicles 
        WHERE registration_number = $1
      `, [serviceData.vehicle_reg]);

      let vehicleId;
      if (vehicleResult.rows.length === 0) {
        console.log(`   Creating vehicle: ${serviceData.vehicle_reg}...`);
        const newVehicle = await db.query(`
          INSERT INTO vehicles (
            registration_number, 
            make_model, 
            vehicle_type, 
            organization_id
          ) VALUES ($1, $2, $3, $4)
          RETURNING id, registration_number
        `, [serviceData.vehicle_reg, serviceData.vehicle_type, 'Vehicle', organization.id]);
        
        vehicleId = newVehicle.rows[0].id;
        console.log(`   ✅ Created vehicle (ID: ${vehicleId})`);
      } else {
        vehicleId = vehicleResult.rows[0].id;
        console.log(`   ✅ Found vehicle (ID: ${vehicleId})`);
      }

      // Check if service already exists
      const existingService = await db.query(`
        SELECT id FROM service_records
        WHERE vehicle_id = $1 AND service_date = $2
      `, [vehicleId, serviceData.date]);

      if (existingService.rows.length > 0) {
        console.log(`   ⚠️  Service already exists - SKIPPING`);
        skippedCount++;
        continue;
      }

      // Calculate totals
      const partsItems = serviceData.items.filter(item => item.type === 'part');
      const labourItems = serviceData.items.filter(item => item.type === 'labour');
      
      const partsCost = partsItems.reduce((sum, item) => sum + (item.selling * item.quantity), 0);
      const labourCost = labourItems.reduce((sum, item) => sum + (item.selling * item.quantity), 0);
      const totalAmount = partsCost + labourCost;
      
      console.log(`   Parts: KES ${partsCost.toLocaleString()}`);
      console.log(`   Labour: KES ${labourCost.toLocaleString()}`);
      console.log(`   Total: KES ${totalAmount.toLocaleString()}`);

      // Create parts and update stock
      const partIds = {};
      for (const item of partsItems) {
        let partResult = await db.query(`
          SELECT id, part_name, stock_quantity FROM parts
          WHERE UPPER(part_name) = UPPER($1)
        `, [item.name]);

        let partId;
        // Round quantity to integer for stock (since stock_quantity is INTEGER)
        const stockQty = Math.ceil(item.quantity);
        
        if (partResult.rows.length === 0) {
          const newPart = await db.query(`
            INSERT INTO parts (
              part_name,
              part_code,
              stock_quantity,
              reorder_level,
              buying_price,
              selling_price_min,
              selling_price_max
            ) VALUES ($1, $2, $3, $4, $5, $6, $7)
            RETURNING id
          `, [
            item.name,
            `NYE-${item.name.substring(0, 3).toUpperCase()}-${Date.now()}`,
            stockQty,
            5,
            item.buying,
            item.selling,
            item.selling
          ]);
          partId = newPart.rows[0].id;
        } else {
          partId = partResult.rows[0].id;
          const currentStock = parseInt(partResult.rows[0].stock_quantity) || 0;
          const newStock = currentStock + stockQty;
          await db.query(`UPDATE parts SET stock_quantity = $1 WHERE id = $2`, [newStock, partId]);
        }
        partIds[item.name] = partId;
      }

      // Create service record
      const serviceResult = await db.query(`
        INSERT INTO service_records (
          vehicle_id,
          service_date,
          description,
          labour_cost,
          parts_total,
          total_amount,
          status,
          payment_method,
          mechanic_name
        ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
        RETURNING id
      `, [
        vehicleId,
        serviceData.date,
        serviceData.description,
        labourCost,
        partsCost,
        totalAmount,
        'completed',
        'credit',
        serviceData.driver || 'Nyewasco Driver'
      ]);

      const serviceId = serviceResult.rows[0].id;

      // Link parts to service
      for (const item of partsItems) {
        const partId = partIds[item.name];
        const subtotal = item.quantity * item.selling;
        const stockQty = Math.ceil(item.quantity);
        
        await db.query(`
          INSERT INTO service_parts (
            service_id,
            part_id,
            quantity,
            unit_price,
            subtotal
          ) VALUES ($1, $2, $3, $4, $5)
        `, [serviceId, partId, item.quantity, item.selling, subtotal]);

        await db.query(`
          UPDATE parts SET stock_quantity = stock_quantity - $1 WHERE id = $2
        `, [stockQty, partId]);
      }

      console.log(`   ✅ Service created (ID: ${serviceId})`);
      successCount++;
    }

    console.log('\n' + '='.repeat(70));
    console.log('✅ SEEDING COMPLETE!');
    console.log('='.repeat(70));
    console.log(`\n📊 Summary:`);
    console.log(`   Organization: ${organization.name}`);
    console.log(`   Cleanup - Services Deleted: ${cleanup.servicesDeleted}`);
    console.log(`   Cleanup - Parts Stock Restored: ${cleanup.partsRestored}`);
    console.log(`   Services Created: ${successCount}`);
    console.log(`   Services Skipped: ${skippedCount}`);
    console.log(`   Total Services: ${services.length}`);
    console.log('='.repeat(70));

  } catch (error) {
    console.error('\n❌ Error:', error.message);
    console.error(error);
  } finally {
    await db.pool.end();
  }
}

seedNyewascoJan2026();
