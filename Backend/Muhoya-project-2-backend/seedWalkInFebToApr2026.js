const db = require('./config/database');

// Walk-in Clients February to April 2026 Services
const services = [
  // ==================== FEBRUARY 2026 ====================
  
  // Service 1: Feb 2 - Bishop Waruingi (KBT 698J)
  {
    date: '2026-02-02',
    client_name: 'Bishop Waruingi',
    vehicle_reg: 'KBT 698J',
    vehicle_type: 'PRADO J120',
    description: 'Toyota engine oil, filters replacement and labour',
    items: [
      { name: 'TOYOTA ENGINE OIL', type: 'part', quantity: 7, buying: 3568, selling: 3850 },
      { name: 'ENGINE AIR FILTER', type: 'part', quantity: 1, buying: 500, selling: 650 },
      { name: 'ENGINE OIL FILTER (030006)', type: 'part', quantity: 1, buying: 0, selling: 0 },
      { name: 'CABIN A/C FILTER', type: 'part', quantity: 1, buying: 300, selling: 700 },
      { name: 'FUEL FILTER', type: 'part', quantity: 1, buying: 450, selling: 550 },
      { name: 'LABOUR CHARGE', type: 'labour', quantity: 1, buying: 0, selling: 500 }
    ]
  },
  // Service 2: Feb 3 - Charity
  {
    date: '2026-02-03',
    client_name: 'Charity',
    vehicle_reg: null,
    vehicle_type: 'N/A',
    description: 'Castrol engine oil, oil filter and parking bulbs',
    items: [
      { name: 'CASTROL ENGINE OIL', type: 'part', quantity: 4, buying: 1770, selling: 2000 },
      { name: 'ENGINE OIL FILTER (OLD D-MAX)', type: 'part', quantity: 1, buying: 220, selling: 400 },
      { name: 'PARKING BULBS', type: 'part', quantity: 2, buying: 10, selling: 50 }
    ]
  },
  // Service 3: Feb 4 - Mbireri (Harrier)
  {
    date: '2026-02-04',
    client_name: 'Mbireri',
    vehicle_reg: null,
    vehicle_type: 'HARRIER',
    description: 'Painting of front rear and left side',
    items: [
      { name: 'PAINTING OF FRONT REAR AND LEFT SIDE', type: 'labour', quantity: 1, buying: 0, selling: 600 }
    ]
  },
  // Service 4: Feb 6 - Client (Grinder)
  {
    date: '2026-02-06',
    client_name: 'Walk-in Client',
    vehicle_reg: null,
    vehicle_type: 'N/A',
    description: 'Grinder service',
    items: [
      { name: 'GRINDER', type: 'labour', quantity: 1, buying: 0, selling: 200 }
    ]
  },
  // Service 5: Feb 6 - Sunny (Grinder)
  {
    date: '2026-02-06',
    client_name: 'Sunny',
    vehicle_reg: null,
    vehicle_type: 'N/A',
    description: 'Grinder service',
    items: [
      { name: 'GRINDER', type: 'labour', quantity: 1, buying: 0, selling: 50 }
    ]
  },
  // Service 6: Feb 16 - Charity (Rivets)
  {
    date: '2026-02-16',
    client_name: 'Charity',
    vehicle_reg: null,
    vehicle_type: 'N/A',
    description: 'Rivets purchase',
    items: [
      { name: 'RIVETS', type: 'part', quantity: 10, buying: 13, selling: 40 }
    ]
  },
  // Service 7: Feb 16 - Client (Rivets)
  {
    date: '2026-02-16',
    client_name: 'Walk-in Client',
    vehicle_reg: null,
    vehicle_type: 'N/A',
    description: 'Rivets purchase',
    items: [
      { name: 'RIVETS', type: 'part', quantity: 3, buying: 13, selling: 60 }
    ]
  },
  // Service 8: Feb 17 - Davy (Subaru Forester)
  {
    date: '2026-02-17',
    client_name: 'Davy',
    vehicle_reg: null,
    vehicle_type: 'SUBARU FORESTER',
    description: 'Buffing service',
    items: [
      { name: 'BUFFING', type: 'labour', quantity: 1, buying: 0, selling: 500 }
    ]
  },
  // Service 9: Feb 27 - Daktari (Nissan Note)
  {
    date: '2026-02-27',
    client_name: 'Daktari',
    vehicle_reg: null,
    vehicle_type: 'NISSAN NOTE',
    description: 'Copper washer 14 inch',
    items: [
      { name: 'COPPER WASHER 14', type: 'part', quantity: 1, buying: 9, selling: 30 }
    ]
  },

  // ==================== MARCH 2026 ====================
  
  // Service 1: Mar 3 - Charity
  {
    date: '2026-03-03',
    client_name: 'Charity',
    vehicle_reg: null,
    vehicle_type: 'N/A',
    description: 'Brake fluid purchase',
    items: [
      { name: 'BRAKE FLUID', type: 'part', quantity: 0.5, buying: 440, selling: 700 }
    ]
  },
  // Service 2: Mar 3 - Uncle Mwangi (KBA 641Q, Toyota Carina)
  {
    date: '2026-03-03',
    client_name: 'Uncle Mwangi',
    vehicle_reg: 'KBA 641Q',
    vehicle_type: 'TOYOTA CARINA',
    description: 'Major engine overhaul with parts and labour',
    items: [
      { name: 'PISTON RING SET', type: 'part', quantity: 1, buying: 3000, selling: 3000 },
      { name: 'THRUST WASHERS SET', type: 'part', quantity: 1, buying: 900, selling: 900 },
      { name: 'OVERHAUL GASKET SET', type: 'part', quantity: 1, buying: 4000, selling: 4000 },
      { name: 'CONE BEARING SET', type: 'part', quantity: 1, buying: 1500, selling: 1500 },
      { name: 'MAIN BEARING SET', type: 'part', quantity: 1, buying: 2200, selling: 2200 },
      { name: 'CON ROD', type: 'part', quantity: 1, buying: 3500, selling: 3500 },
      { name: 'BELT', type: 'part', quantity: 1, buying: 1000, selling: 1000 },
      { name: 'TRANSPORT', type: 'labour', quantity: 1, buying: 300, selling: 300 },
      { name: 'BEN', type: 'labour', quantity: 1, buying: 500, selling: 500 },
      { name: 'TOYOTA ENGINE OIL', type: 'part', quantity: 4, buying: 2039, selling: 2400 },
      { name: 'LABOUR CHARGE', type: 'labour', quantity: 1, buying: 0, selling: 10000 }
    ]
  },
  // Service 3: Mar 7 - Bishop Waruingi (KBT 698J)
  {
    date: '2026-03-07',
    client_name: 'Bishop Waruingi',
    vehicle_reg: 'KBT 698J',
    vehicle_type: 'PRADO J120',
    description: 'Bulb holders, bulbs and silicon',
    items: [
      { name: 'BULB HOLDERS', type: 'part', quantity: 3, buying: 600, selling: 600 },
      { name: 'BULB T10', type: 'part', quantity: 2, buying: 10, selling: 100 },
      { name: 'SINGLE BULB', type: 'part', quantity: 3, buying: 90, selling: 300 },
      { name: 'DOUBLE BULB', type: 'part', quantity: 1, buying: 30, selling: 100 },
      { name: 'SILICON', type: 'part', quantity: 1, buying: 250, selling: 400 },
      { name: 'KARURI LABOUR', type: 'labour', quantity: 1, buying: 500, selling: 500 }
    ]
  },
  // Service 4: Mar 9 - Benson (KDV 970Y)
  {
    date: '2026-03-09',
    client_name: 'Benson',
    vehicle_reg: 'KDV 970Y',
    vehicle_type: 'TOYOTA HARRIER GR',
    description: 'Toyota synthetic engine oil, oil filter and labour',
    items: [
      { name: 'TOYOTA SYNTHETIC ENGINE OIL', type: 'part', quantity: 1, buying: 4834, selling: 5000 },
      { name: 'OIL FILTER 31090', type: 'part', quantity: 1, buying: 250, selling: 400 },
      { name: 'LABOUR CHARGE', type: 'labour', quantity: 1, buying: 0, selling: 250 }
    ]
  },
  // Service 5: Mar 11 - Mbireri (Nissan Murano)
  {
    date: '2026-03-11',
    client_name: 'Mbireri',
    vehicle_reg: null,
    vehicle_type: 'NISSAN MURANO',
    description: 'Painting of final coat and clear',
    items: [
      { name: 'PAINTING OF FINAL COAT AND CLEAR', type: 'labour', quantity: 1, buying: 0, selling: 1100 }
    ]
  },
  // Service 6: Mar 11 - Charity
  {
    date: '2026-03-11',
    client_name: 'Charity',
    vehicle_reg: null,
    vehicle_type: 'N/A',
    description: 'Grinding service',
    items: [
      { name: 'GRINDING', type: 'labour', quantity: 1, buying: 0, selling: 20 }
    ]
  },
  // Service 7: Mar 18 - Kananu (Toyota Premio)
  {
    date: '2026-03-18',
    client_name: 'Kananu',
    vehicle_reg: null,
    vehicle_type: 'TOYOTA PREMIO',
    description: 'Buffing service',
    items: [
      { name: 'BUFFING', type: 'labour', quantity: 1, buying: 0, selling: 500 }
    ]
  },
  // Service 8: Mar 26 - Bishop Waruingi (KBT 698J)
  {
    date: '2026-03-26',
    client_name: 'Bishop Waruingi',
    vehicle_reg: 'KBT 698J',
    vehicle_type: 'PRADO J120',
    description: 'Engine service with diagnostics',
    items: [
      { name: 'TOYOTA ENGINE OIL', type: 'part', quantity: 6, buying: 3053, selling: 3360 },
      { name: 'ENGINE AIR FILTER 30040', type: 'part', quantity: 1, buying: 700, selling: 700 },
      { name: 'ENGINE OIL FILTER (030006)', type: 'part', quantity: 1, buying: 300, selling: 350 },
      { name: 'CABIN A/C FILTER', type: 'part', quantity: 1, buying: 300, selling: 700 },
      { name: 'FUEL FILTER', type: 'part', quantity: 1, buying: 450, selling: 550 },
      { name: 'LABOUR CHARGE', type: 'labour', quantity: 1, buying: 0, selling: 500 },
      { name: 'DIAGNOSTICS', type: 'labour', quantity: 1, buying: 0, selling: 200 },
      { name: 'TRANSPORT', type: 'labour', quantity: 1, buying: 100, selling: 100 }
    ]
  },
  // Service 9: Mar 26 - Davy
  {
    date: '2026-03-26',
    client_name: 'Davy',
    vehicle_reg: null,
    vehicle_type: 'N/A',
    description: 'Bumper painting',
    items: [
      { name: 'BUMPER PAINTING', type: 'labour', quantity: 1, buying: 0, selling: 200 }
    ]
  },
  // Service 10: Mar 27 - Maurice (Nissan Xtrail)
  {
    date: '2026-03-27',
    client_name: 'Maurice',
    vehicle_reg: null,
    vehicle_type: 'NISSAN XTRAIL',
    description: 'Paint job',
    items: [
      { name: 'PAINT JOB', type: 'labour', quantity: 1, buying: 0, selling: 300 }
    ]
  },
  // Service 11: Mar 28 - Charity
  {
    date: '2026-03-28',
    client_name: 'Charity',
    vehicle_reg: null,
    vehicle_type: 'N/A',
    description: 'Parking bulbs purchase',
    items: [
      { name: 'PARKING BULBS', type: 'part', quantity: 3, buying: 15, selling: 150 }
    ]
  },
  // Service 12: Mar 28 - Maurice (Subaru)
  {
    date: '2026-03-28',
    client_name: 'Maurice',
    vehicle_reg: null,
    vehicle_type: 'SUBARU',
    description: '2 bumpers service',
    items: [
      { name: '2 BUMPERS', type: 'labour', quantity: 2, buying: 0, selling: 500 }
    ]
  },
  // Service 13: Mar 30 - Mbuthia
  {
    date: '2026-03-30',
    client_name: 'Mbuthia',
    vehicle_reg: null,
    vehicle_type: 'N/A',
    description: 'Grinding service',
    items: [
      { name: 'GRINDING', type: 'labour', quantity: 1, buying: 0, selling: 150 }
    ]
  },
  // Service 14: Mar 31 - Charity
  {
    date: '2026-03-31',
    client_name: 'Charity',
    vehicle_reg: null,
    vehicle_type: 'N/A',
    description: 'Rivets purchase',
    items: [
      { name: 'RIVETS', type: 'part', quantity: 13, buying: 16.9, selling: 65 }
    ]
  },

  // ==================== APRIL 2026 ====================
  
  // Service 1: Apr 2 - Prof Kioni
  {
    date: '2026-04-02',
    client_name: 'Prof Kioni',
    vehicle_reg: null,
    vehicle_type: 'N/A',
    description: 'Rubbing compound',
    items: [
      { name: 'RUBBING COMPOUND', type: 'labour', quantity: 1, buying: 0, selling: 670 }
    ]
  },
  // Service 2: Apr 3 - Charity
  {
    date: '2026-04-03',
    client_name: 'Charity',
    vehicle_reg: null,
    vehicle_type: 'N/A',
    description: 'Grease purchase',
    items: [
      { name: 'GREASE', type: 'part', quantity: 1, buying: 0, selling: 300 }
    ]
  },
  // Service 3: Apr 3 - Nancy (Prof Kioni)
  {
    date: '2026-04-03',
    client_name: 'Nancy (Prof Kioni)',
    vehicle_reg: null,
    vehicle_type: 'TOYOTA COROLLA AXIO 2019',
    description: 'Rear L.H.S headlight and painting rear bumper',
    items: [
      { name: 'REAR L.H.S HEADLIGHT', type: 'part', quantity: 1, buying: 25500, selling: 32000 },
      { name: 'PAINTING REAR BUMPER', type: 'labour', quantity: 1, buying: 4500, selling: 4500 }
    ]
  },
  // Service 4: Apr 3 - Joy/Cecily (KDA 978U, Probox)
  {
    date: '2026-04-03',
    client_name: 'Joy/Cecily',
    vehicle_reg: 'KDA 978U',
    vehicle_type: 'PROBOX NEW',
    description: 'Repainting of L.H.S panels',
    items: [
      { name: 'REPAINTING OF L.H.S PANELS', type: 'labour', quantity: 1, buying: 14500, selling: 15500 }
    ]
  },
  // Service 5: Apr 7 - Bishop Waruingi (KBT 698J)
  {
    date: '2026-04-07',
    client_name: 'Bishop Waruingi',
    vehicle_reg: 'KBT 698J',
    vehicle_type: 'PRADO J120',
    description: 'Check up',
    items: [
      { name: 'CHECK UP', type: 'labour', quantity: 1, buying: 0, selling: 300 }
    ]
  },
  // Service 6: Apr 10 - Mwangi (Toyota Premio)
  {
    date: '2026-04-10',
    client_name: 'Mwangi',
    vehicle_reg: null,
    vehicle_type: 'TOYOTA PREMIO',
    description: 'Steering service',
    items: [
      { name: 'STEERING', type: 'labour', quantity: 1, buying: 0, selling: 500 }
    ]
  },
  // Service 7: Apr 14 - Benson (KDV 970Y)
  {
    date: '2026-04-14',
    client_name: 'Benson',
    vehicle_reg: 'KDV 970Y',
    vehicle_type: 'TOYOTA HARRIER GR',
    description: 'Toyota synthetic engine oil, filters and labour',
    items: [
      { name: 'TOYOTA SYNTHETIC ENGINE OIL', type: 'part', quantity: 1, buying: 3236, selling: 3350 },
      { name: 'OIL FILTER 31090', type: 'part', quantity: 1, buying: 250, selling: 400 },
      { name: 'CABIN A/C FILTER', type: 'part', quantity: 1, buying: 300, selling: 700 },
      { name: 'LABOUR CHARGE', type: 'labour', quantity: 1, buying: 0, selling: 700 }
    ]
  },
  // Service 8: Apr 24 - Benson (KDV 970Y)
  {
    date: '2026-04-24',
    client_name: 'Benson',
    vehicle_reg: 'KDV 970Y',
    vehicle_type: 'TOYOTA HARRIER GR',
    description: 'Check up',
    items: [
      { name: 'CHECK UP', type: 'labour', quantity: 1, buying: 0, selling: 300 }
    ]
  }
];

async function cleanupWalkInFebToApr2026() {
  console.log('\n🧹 Cleaning up existing Walk-in Feb-Apr 2026 services...\n');

  try {
    // Get all walk-in client organizations
    const orgsResult = await db.query(`
      SELECT id, name FROM organizations 
      WHERE name IN (
        'Bishop Waruingi', 'Charity', 'Mbireri', 'Walk-in Client', 'Sunny', 
        'Davy', 'Daktari', 'Uncle Mwangi', 'Benson', 'Kananu', 'Maurice', 
        'Mbuthia', 'Prof Kioni', 'Nancy (Prof Kioni)', 'Joy/Cecily', 'Mwangi'
      )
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
        OR registration_number IN ('KBT 698J', 'KDV 970Y', 'KBA 641Q', 'KDA 978U')
    `, [orgIds]);

    if (vehiclesResult.rows.length === 0) {
      console.log('   No vehicles found for cleanup.');
      return { servicesDeleted: 0, partsRestored: 0 };
    }

    const vehicleIds = vehiclesResult.rows.map(v => v.id);
    console.log(`   Found ${vehicleIds.length} vehicles`);

    // Get services from Feb-Apr 2026
    const servicesResult = await db.query(`
      SELECT id, vehicle_id, service_date 
      FROM service_records 
      WHERE vehicle_id = ANY($1::int[])
        AND service_date >= '2026-02-01'
        AND service_date < '2026-05-01'
    `, [vehicleIds]);

    if (servicesResult.rows.length === 0) {
      console.log('   No Feb-Apr 2026 services found for cleanup.');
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

async function seedWalkInFebToApr2026() {
  console.log('🌱 Seeding Walk-in Clients February to April 2026 Services');
  console.log('='.repeat(70));

  try {
    // Wake up database connection
    console.log('\n🔌 Waking up database connection...\n');
    await db.wakeUpDatabase();
    
    // Cleanup existing Feb-Apr 2026 services
    const cleanup = await cleanupWalkInFebToApr2026();

    let successCount = 0;
    let skippedCount = 0;

    // Process each service
    for (let i = 0; i < services.length; i++) {
      const serviceData = services[i];
      console.log(`\n${'='.repeat(70)}`);
      console.log(`SERVICE ${i + 1} of ${services.length}: ${serviceData.client_name} - ${serviceData.date}`);
      console.log('='.repeat(70));

      // Find or create organization
      let orgResult = await db.query(`
        SELECT id, name FROM organizations 
        WHERE name = $1
      `, [serviceData.client_name]);

      let orgId;
      if (orgResult.rows.length === 0) {
        console.log(`   Creating organization: ${serviceData.client_name}...`);
        const newOrg = await db.query(`
          INSERT INTO organizations (
            name, 
            contact_person, 
            phone, 
            email, 
            address
          ) VALUES ($1, $2, $3, $4, $5)
          RETURNING id, name
        `, [serviceData.client_name, serviceData.client_name, '', '', '']);
        
        orgId = newOrg.rows[0].id;
        console.log(`   ✅ Created organization (ID: ${orgId})`);
      } else {
        orgId = orgResult.rows[0].id;
        console.log(`   ✅ Found organization (ID: ${orgId})`);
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

seedWalkInFebToApr2026();
