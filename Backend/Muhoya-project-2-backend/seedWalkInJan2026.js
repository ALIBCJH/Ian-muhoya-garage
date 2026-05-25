const db = require('./config/database');

// Walk-in Clients January 2026 Services
const services = [
  // Service 1: Jan 9 - Karuri
  {
    date: '2026-01-09',
    client_name: 'Karuri',
    vehicle_reg: null,
    vehicle_type: 'N/A',
    description: 'Insulating black tape purchase',
    items: [
      { name: 'INSULATING BLACK TAPE', type: 'part', quantity: 1, buying: 38, selling: 50 }
    ]
  },
  // Service 2: Jan 12 - Bishop Waruingi (KBT 698J)
  {
    date: '2026-01-12',
    client_name: 'Bishop Waruingi',
    vehicle_reg: 'KBT 698J',
    vehicle_type: 'PRADO J120',
    description: 'Battery terminal replacement',
    items: [
      { name: 'BATTERY TERMINAL', type: 'part', quantity: 1, buying: 250, selling: 350 }
    ]
  },
  // Service 3: Jan 14 - Bishop Waruingi (KBT 698J) - Debt Repayment
  {
    date: '2026-01-14',
    client_name: 'Bishop Waruingi',
    vehicle_reg: 'KBT 698J',
    vehicle_type: 'PRADO J120',
    description: 'Debt repayment for previous services',
    items: [
      { name: 'DEBT REPAYMENT', type: 'labour', quantity: 1, buying: 2585, selling: 5170 }
    ]
  },
  // Service 4: Jan 17 - Benson (KDV 970Y)
  {
    date: '2026-01-17',
    client_name: 'Benson',
    vehicle_reg: 'KDV 970Y',
    vehicle_type: 'TOYOTA HARRIER GR',
    description: 'Oil filter, air filter replacement and labour',
    items: [
      { name: 'OIL FILTER', type: 'part', quantity: 1, buying: 250, selling: 400 },
      { name: 'AIR FILTER (17801-31130)', type: 'part', quantity: 1, buying: 650, selling: 650 },
      { name: 'LABOUR CHARGE', type: 'labour', quantity: 1, buying: 0, selling: 500 }
    ]
  },
  // Service 5: Jan 17 - Bishop Waruingi (KBT 698J)
  {
    date: '2026-01-17',
    client_name: 'Bishop Waruingi',
    vehicle_reg: 'KBT 698J',
    vehicle_type: 'PRADO J120',
    description: 'Apply diff cock silicone',
    items: [
      { name: 'APPLY DIFF COCK SILICONE', type: 'labour', quantity: 1, buying: 0, selling: 200 }
    ]
  },
  // Service 6: Jan 27 - Bishop Waruingi (KBT 698J)
  {
    date: '2026-01-27',
    client_name: 'Bishop Waruingi',
    vehicle_reg: 'KBT 698J',
    vehicle_type: 'PRADO J120',
    description: 'Labour for fitting brake discs and ball joint',
    items: [
      { name: 'LABOUR FOR FITTING BRAKE DISCS', type: 'labour', quantity: 1, buying: 0, selling: 500 },
      { name: 'LABOUR FOR FITTING BALL JOINT', type: 'labour', quantity: 1, buying: 0, selling: 500 }
    ]
  },
  // Service 7: Jan 27 - Benson (KDV 970Y)
  {
    date: '2026-01-27',
    client_name: 'Benson',
    vehicle_reg: 'KDV 970Y',
    vehicle_type: 'TOYOTA HARRIER GR',
    description: 'Brake check up',
    items: [
      { name: 'BRAKE CHECK UP', type: 'labour', quantity: 1, buying: 0, selling: 300 }
    ]
  },
  // Service 8: Jan 28 - Walk-in Client (Fielder)
  {
    date: '2026-01-28',
    client_name: 'Walk-in Client',
    vehicle_reg: null,
    vehicle_type: 'FIELDER',
    description: 'Painting of rear face',
    items: [
      { name: 'PAINTING OF REAR FACE', type: 'labour', quantity: 1, buying: 0, selling: 800 }
    ]
  }
];

async function cleanupWalkInJan2026() {
  console.log('\n🧹 Cleaning up existing Walk-in January 2026 services...\n');

  try {
    // Get all walk-in client organizations
    const orgsResult = await db.query(`
      SELECT id, name FROM organizations 
      WHERE name IN ('Karuri', 'Bishop Waruingi', 'Benson', 'Walk-in Client')
    `);

    if (orgsResult.rows.length === 0) {
      console.log('   No walk-in organizations found for cleanup.');
      return { servicesDeleted: 0, partsRestored: 0 };
    }

    const orgIds = orgsResult.rows.map(o => o.id);
    console.log(`   Found ${orgIds.length} walk-in organizations`);

    // Get vehicles for these organizations
    const vehiclesResult = await db.query(`
      SELECT id, registration_number FROM vehicles 
      WHERE organization_id = ANY($1::int[])
        OR registration_number IN ('KBT 698J', 'KDV 970Y')
    `, [orgIds]);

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

async function seedWalkInJan2026() {
  console.log('🌱 Seeding Walk-in Clients January 2026 Services');
  console.log('='.repeat(70));

  try {
    // Wake up database connection
    console.log('\n🔌 Waking up database connection...\n');
    await db.wakeUpDatabase();
    
    // Cleanup existing January 2026 services
    const cleanup = await cleanupWalkInJan2026();

    let successCount = 0;
    let skippedCount = 0;

    // Process each service
    for (let i = 0; i < services.length; i++) {
      const serviceData = services[i];
      console.log(`\n${'='.repeat(70)}`);
      console.log(`SERVICE ${i + 1} of ${services.length}: ${serviceData.client_name} - ${serviceData.date}`);
      console.log('='.repeat(70));

      // All walk-in clients belong to the single "Walk-in Client" org
      let orgResult = await db.query(`
        SELECT id FROM organizations WHERE LOWER(name) = 'walk-in client'
      `);

      let orgId;
      if (orgResult.rows.length === 0) {
        const newOrg = await db.query(`
          INSERT INTO organizations (name, contact_person) VALUES ('Walk-in Client', 'Walk-in Client')
          RETURNING id
        `);
        orgId = newOrg.rows[0].id;
        console.log(`   ✅ Created "Walk-in Client" organization (ID: ${orgId})`);
      } else {
        orgId = orgResult.rows[0].id;
        console.log(`   ✅ Using "Walk-in Client" org (ID: ${orgId})`);
      }

      // Find or create vehicle
      let vehicleId;
      if (serviceData.vehicle_reg) {
        let vehicleResult = await db.query(`
          SELECT id, registration_number FROM vehicles 
          WHERE registration_number = $1
        `, [serviceData.vehicle_reg]);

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
          `, [serviceData.vehicle_reg, serviceData.vehicle_type, 'Vehicle', orgId]);
          
          vehicleId = newVehicle.rows[0].id;
          console.log(`   ✅ Created vehicle (ID: ${vehicleId})`);
        } else {
          vehicleId = vehicleResult.rows[0].id;
          console.log(`   ✅ Found vehicle (ID: ${vehicleId})`);
        }
      } else {
        // Create dummy vehicle for walk-in without registration
        const dummyReg = `WALKIN-${serviceData.client_name.toUpperCase().replace(/\s+/g, '-')}-${serviceData.date}`;
        const newVehicle = await db.query(`
          INSERT INTO vehicles (
            registration_number, 
            make_model, 
            vehicle_type, 
            organization_id
          ) VALUES ($1, $2, $3, $4)
          RETURNING id, registration_number
        `, [dummyReg, 'Walk-in', serviceData.vehicle_type, orgId]);
        
        vehicleId = newVehicle.rows[0].id;
        console.log(`   ✅ Created walk-in vehicle (ID: ${vehicleId})`);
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
            `WALK-${item.name.substring(0, 3).toUpperCase()}-${Date.now()}`,
            stockQty,
            5,
            item.buying,
            item.selling,
            item.selling
          ]);
          partId = newPart.rows[0].id;
          console.log(`   ✅ Created part: ${item.name}`);
        } else {
          partId = partResult.rows[0].id;
          const currentStock = parseInt(partResult.rows[0].stock_quantity) || 0;
          const newStock = currentStock + stockQty;
          await db.query(`UPDATE parts SET stock_quantity = $1 WHERE id = $2`, [newStock, partId]);
          console.log(`   ✅ Updated stock for: ${item.name}`);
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
        'cash',
        serviceData.client_name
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

seedWalkInJan2026();
