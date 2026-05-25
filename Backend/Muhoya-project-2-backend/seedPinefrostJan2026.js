const db = require('./config/database');

// Pinefrost January 2026 Services
const services = [
  // Service 1: Jan 6 - KDJ 425A
  {
    date: '2026-01-06',
    vehicle_reg: 'KDJ 425A',
    driver: 'KEN',
    vehicle_type: 'PROBOX NEW',
    description: 'Engine oil change, filters, brake pads, brake adjustment, and labour',
    items: [
      { name: 'SHELL ENGINE OIL', type: 'part', quantity: 4, buying: 2021, selling: 2600 },
      { name: 'ENGINE OIL FILTER', type: 'part', quantity: 1, buying: 200, selling: 820 },
      { name: 'ENGINE AIR FILTER', type: 'part', quantity: 1, buying: 160, selling: 730 },
      { name: 'CABIN A/C FILTER', type: 'part', quantity: 1, buying: 500, selling: 700 },
      { name: 'SET FRONT BRAKE PADS', type: 'part', quantity: 1, buying: 780, selling: 2800 },
      { name: 'REAR BRAKE ADJUSTMENT', type: 'labour', quantity: 1, buying: 0, selling: 600 },
      { name: 'REAR BRAKE LIGHT BULB', type: 'part', quantity: 1, buying: 100, selling: 200 },
      { name: 'LABOUR CHARGE', type: 'labour', quantity: 1, buying: 0, selling: 1000 }
    ]
  },
  // Service 2: Jan 8 - KDG 826N
  {
    date: '2026-01-08',
    vehicle_reg: 'KDG 826N',
    driver: '',
    vehicle_type: 'TOYOTA HIACE 9L',
    description: 'Brake light bulb and parking bulb replacement',
    items: [
      { name: 'BRAKE LIGHT BULB', type: 'part', quantity: 1, buying: 100, selling: 350 },
      { name: 'PARKING BULB', type: 'part', quantity: 1, buying: 50, selling: 180 }
    ]
  },
  // Service 3: Jan 31 - KDG 826N
  {
    date: '2026-01-31',
    vehicle_reg: 'KDG 826N',
    driver: 'JAMES',
    vehicle_type: 'TOYOTA HIACE 9L',
    description: 'Diesel engine oil change, filters, brake service, bulbs, caliper greasing, and labour',
    items: [
      { name: 'DIESEL SHELL ENGINE OIL', type: 'part', quantity: 7.5, buying: 3900, selling: 6000 },
      { name: 'ENGINE OIL FILTER', type: 'part', quantity: 1, buying: 165, selling: 750 },
      { name: 'ENGINE FUEL FILTER', type: 'part', quantity: 1, buying: 250, selling: 850 },
      { name: 'ENGINE AIR CLEANER', type: 'part', quantity: 1, buying: 0, selling: 1000 },
      { name: 'CABIN A/C FILTER', type: 'part', quantity: 1, buying: 500, selling: 900 },
      { name: 'SERVICE AND ADJUST REAR BRAKES', type: 'labour', quantity: 1, buying: 0, selling: 650 },
      { name: 'BRAKE LIGHT BULB', type: 'part', quantity: 1, buying: 100, selling: 350 },
      { name: 'PARKING BULB', type: 'part', quantity: 1, buying: 50, selling: 200 },
      { name: 'SERVICE CALIPERS (GREASING)', type: 'labour', quantity: 1, buying: 300, selling: 700 },
      { name: 'LABOUR CHARGE', type: 'labour', quantity: 2, buying: 500, selling: 1000 }
    ]
  }
];

async function cleanupPinefrostJan2026(organizationId) {
  console.log('\n🧹 Cleaning up existing Pinefrost January 2026 services...\n');

  try {
    // Get all Pinefrost vehicles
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

async function seedPinefrostJan2026() {
  console.log('🌱 Seeding Pinefrost January 2026 Services');
  console.log('='.repeat(70));

  try {
    // 1. Find Pinefrost organization
    console.log('\n1️⃣  Finding Pinefrost organization...\n');
    const orgResult = await db.query(`
      SELECT id, name FROM organizations 
      WHERE name ILIKE '%pine%frost%' OR name ILIKE 'pine frost'
    `);

    if (orgResult.rows.length === 0) {
      console.log('❌ Pinefrost organization not found.');
      return;
    }

    const organization = orgResult.rows[0];
    console.log(`✅ Found: ${organization.name} (ID: ${organization.id})`);

    // 2. Cleanup existing January 2026 services
    const cleanup = await cleanupPinefrostJan2026(organization.id);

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
            `PFT-${item.name.substring(0, 3).toUpperCase()}-${Date.now()}`,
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
        serviceData.driver || 'Pinefrost Driver'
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

seedPinefrostJan2026();
