const db = require('./config/database');

// ─── SERVICE DATA FROM WALK-IN PROFIT SHEET: FEB, MAR, APR 2026 ───────────────

const ALL_SERVICES = [

  // ════════════════════════════════════════════════════════════════════════════
  // FEBRUARY 2026
  // ════════════════════════════════════════════════════════════════════════════

  {
    date: '2026-02-02',
    vehicle_reg: 'KBT 698J',
    vehicle_type: 'TOYOTA PRADO J120',
    client: 'BISHOP WARUINGI',
    description: 'Engine oil change, air and oil filters, cabin filter, fuel filter, and labour',
    payment_method: 'cash',
    items: [
      { name: 'TOYOTA ENGINE OIL', type: 'part', quantity: 7, buying: 3567.655, selling: 3850 },
      { name: 'ENGINE AIR FILTER', type: 'part', quantity: 1, buying: 500, selling: 650 },
      { name: 'ENGINE OIL FILTER 030006', type: 'part', quantity: 1, buying: 0, selling: 0 },
      { name: 'CABIN A/C FILTER', type: 'part', quantity: 1, buying: 300, selling: 700 },
      { name: 'FUEL FILTER', type: 'part', quantity: 1, buying: 450, selling: 550 },
      { name: 'LABOUR CHARGE', type: 'labour', quantity: 1, buying: 0, selling: 500 },
    ]
  },

  {
    date: '2026-02-03',
    vehicle_reg: null,
    client: 'CHARITY',
    description: 'Castrol engine oil, oil filter, and parking bulbs purchase',
    payment_method: 'cash',
    items: [
      { name: 'CASTROL ENGINE OIL', type: 'part', quantity: 4, buying: 1770, selling: 2000 },
      { name: 'ENGINE OIL FILTER (OLD D-MAX)', type: 'part', quantity: 1, buying: 220, selling: 400 },
      { name: 'PARKING BULBS', type: 'part', quantity: 2, buying: 10, selling: 50 },
    ]
  },

  {
    date: '2026-02-04',
    vehicle_reg: null,
    client: 'MBIRERI',
    description: 'Painting of front, rear, and left side - Harrier',
    payment_method: 'cash',
    items: [
      { name: 'PAINTING OF FRONT REAR AND LEFT SIDE', type: 'labour', quantity: 1, buying: 0, selling: 600 },
    ]
  },

  {
    date: '2026-02-06',
    vehicle_reg: null,
    client: 'Walk-in Client',
    description: 'Grinder service',
    payment_method: 'cash',
    items: [
      { name: 'GRINDER SERVICE', type: 'labour', quantity: 1, buying: 0, selling: 200 },
    ]
  },

  {
    date: '2026-02-06',
    vehicle_reg: null,
    client: 'SUNNY',
    description: 'Grinder service',
    payment_method: 'cash',
    items: [
      { name: 'GRINDER SERVICE', type: 'labour', quantity: 1, buying: 0, selling: 50 },
    ]
  },

  {
    date: '2026-02-16',
    vehicle_reg: null,
    client: 'CHARITY',
    description: 'Rivets purchase (10 pcs)',
    payment_method: 'cash',
    items: [
      { name: 'RIVETS', type: 'part', quantity: 10, buying: 13, selling: 40 },
    ]
  },

  {
    date: '2026-02-16',
    vehicle_reg: null,
    client: 'Walk-in Client',
    description: 'Rivets purchase (3 pcs)',
    payment_method: 'cash',
    items: [
      { name: 'RIVETS', type: 'part', quantity: 3, buying: 13, selling: 60 },
    ]
  },

  {
    date: '2026-02-17',
    vehicle_reg: null,
    client: 'DAVY',
    description: 'Buffing service - Subaru Forester',
    payment_method: 'cash',
    items: [
      { name: 'BUFFING', type: 'labour', quantity: 1, buying: 0, selling: 500 },
    ]
  },

  {
    date: '2026-02-27',
    vehicle_reg: null,
    client: 'DAKTARI',
    description: "Copper washer 14' purchase - Nissan Note",
    payment_method: 'cash',
    items: [
      { name: "COPPER WASHER 14'", type: 'part', quantity: 1, buying: 9, selling: 30 },
    ]
  },

  // ════════════════════════════════════════════════════════════════════════════
  // MARCH 2026
  // ════════════════════════════════════════════════════════════════════════════

  {
    date: '2026-03-03',
    vehicle_reg: null,
    client: 'CHARITY',
    description: 'Brake fluid purchase',
    payment_method: 'cash',
    items: [
      { name: 'BRAKE FLUID', type: 'part', quantity: 0.5, buying: 440, selling: 700 },
    ]
  },

  {
    date: '2026-03-03',
    vehicle_reg: 'KBA 641Q',
    vehicle_type: 'TOYOTA CARINA',
    client: 'UNCLE MWANGI',
    description: 'Engine overhaul - piston ring, bearings, gaskets, con rod, belt, engine oil, and labour',
    payment_method: 'cash',
    items: [
      { name: 'PISTON RING', type: 'part', quantity: 1, buying: 3000, selling: 3000 },
      { name: 'THRUST WASHERS', type: 'part', quantity: 1, buying: 900, selling: 900 },
      { name: 'OVERHAUL GASKET', type: 'part', quantity: 1, buying: 4000, selling: 4000 },
      { name: 'CONE BEARING', type: 'part', quantity: 1, buying: 1500, selling: 1500 },
      { name: 'MAIN BEARING', type: 'part', quantity: 1, buying: 2200, selling: 2200 },
      { name: 'CON ROD', type: 'part', quantity: 1, buying: 3500, selling: 3500 },
      { name: 'BELT', type: 'part', quantity: 1, buying: 1000, selling: 1000 },
      { name: 'TOYOTA ENGINE OIL', type: 'part', quantity: 4, buying: 2038.5, selling: 2400 },
      { name: 'TRANSPORT', type: 'labour', quantity: 1, buying: 300, selling: 300 },
      { name: 'BEN (ASSISTANT)', type: 'labour', quantity: 1, buying: 500, selling: 500 },
      { name: 'LABOUR CHARGE', type: 'labour', quantity: 1, buying: 0, selling: 10000 },
    ]
  },

  {
    date: '2026-03-07',
    vehicle_reg: 'KBT 698J',
    vehicle_type: 'TOYOTA PRADO J120',
    client: 'BISHOP WARUINGI',
    description: 'Bulb holders, bulbs, and silicon replacement, and labour',
    payment_method: 'cash',
    items: [
      { name: 'BULB HOLDERS', type: 'part', quantity: 3, buying: 600, selling: 600 },
      { name: 'BULB T10', type: 'part', quantity: 2, buying: 10, selling: 100 },
      { name: 'SINGLE BULB', type: 'part', quantity: 3, buying: 90, selling: 300 },
      { name: 'DOUBLE BULB', type: 'part', quantity: 1, buying: 30, selling: 100 },
      { name: 'SILICON', type: 'part', quantity: 1, buying: 250, selling: 400 },
      { name: 'KARURI LABOUR', type: 'labour', quantity: 1, buying: 500, selling: 500 },
    ]
  },

  {
    date: '2026-03-09',
    vehicle_reg: 'KDV 970Y',
    vehicle_type: 'TOYOTA HARRIER GR',
    client: 'BENSON',
    description: 'Synthetic engine oil change, oil filter replacement, and labour',
    payment_method: 'cash',
    items: [
      { name: 'TOYOTA SYNTHETIC ENGINE OIL', type: 'part', quantity: 1, buying: 4834, selling: 5000 },
      { name: 'OIL FILTER 31090', type: 'part', quantity: 1, buying: 250, selling: 400 },
      { name: 'LABOUR CHARGE', type: 'labour', quantity: 1, buying: 0, selling: 250 },
    ]
  },

  {
    date: '2026-03-11',
    vehicle_reg: null,
    client: 'MBIRERI',
    description: 'Painting of final coat and clear - Nissan Murano',
    payment_method: 'cash',
    items: [
      { name: 'PAINTING OF FINAL COAT AND CLEAR', type: 'labour', quantity: 1, buying: 0, selling: 1100 },
    ]
  },

  {
    date: '2026-03-11',
    vehicle_reg: null,
    client: 'CHARITY',
    description: 'Grinding service',
    payment_method: 'cash',
    items: [
      { name: 'GRINDING', type: 'labour', quantity: 1, buying: 0, selling: 20 },
    ]
  },

  {
    date: '2026-03-18',
    vehicle_reg: null,
    client: 'KANANU',
    description: 'Buffing service - Toyota Premio',
    payment_method: 'cash',
    items: [
      { name: 'BUFFING', type: 'labour', quantity: 1, buying: 0, selling: 500 },
    ]
  },

  {
    date: '2026-03-26',
    vehicle_reg: 'KBT 698J',
    vehicle_type: 'TOYOTA PRADO J120',
    client: 'BISHOP WARUINGI',
    description: 'Engine oil change, filters replacement, diagnostics, transport, and labour',
    payment_method: 'cash',
    items: [
      { name: 'TOYOTA ENGINE OIL', type: 'part', quantity: 6, buying: 3053.4, selling: 3360 },
      { name: 'ENGINE AIR FILTER 30040', type: 'part', quantity: 1, buying: 700, selling: 700 },
      { name: 'ENGINE OIL FILTER 030006', type: 'part', quantity: 1, buying: 300, selling: 350 },
      { name: 'CABIN A/C FILTER', type: 'part', quantity: 1, buying: 300, selling: 700 },
      { name: 'FUEL FILTER', type: 'part', quantity: 1, buying: 450, selling: 550 },
      { name: 'LABOUR CHARGE', type: 'labour', quantity: 1, buying: 0, selling: 500 },
      { name: 'DIAGNOSTICS', type: 'labour', quantity: 1, buying: 0, selling: 200 },
      { name: 'TRANSPORT', type: 'labour', quantity: 1, buying: 100, selling: 100 },
    ]
  },

  {
    date: '2026-03-26',
    vehicle_reg: null,
    client: 'DAVY',
    description: 'Bumper painting',
    payment_method: 'cash',
    items: [
      { name: 'BUMPER PAINTING', type: 'labour', quantity: 1, buying: 0, selling: 200 },
    ]
  },

  {
    date: '2026-03-27',
    vehicle_reg: null,
    client: 'MAURICE',
    description: 'Paint job - Nissan Xtrail',
    payment_method: 'cash',
    items: [
      { name: 'PAINT JOB', type: 'labour', quantity: 1, buying: 0, selling: 300 },
    ]
  },

  {
    date: '2026-03-28',
    vehicle_reg: null,
    client: 'CHARITY',
    description: 'Parking bulbs purchase (3 pcs)',
    payment_method: 'cash',
    items: [
      { name: 'PARKING BULBS', type: 'part', quantity: 3, buying: 15, selling: 150 },
    ]
  },

  {
    date: '2026-03-28',
    vehicle_reg: null,
    client: 'MAURICE',
    description: '2 bumpers painting - Subaru',
    payment_method: 'cash',
    items: [
      { name: '2 BUMPERS PAINTING', type: 'labour', quantity: 2, buying: 0, selling: 500 },
    ]
  },

  {
    date: '2026-03-30',
    vehicle_reg: null,
    client: 'MBUTHIA',
    description: 'Grinding service',
    payment_method: 'cash',
    items: [
      { name: 'GRINDING', type: 'labour', quantity: 1, buying: 0, selling: 150 },
    ]
  },

  {
    date: '2026-03-31',
    vehicle_reg: null,
    client: 'CHARITY',
    description: 'Rivets purchase (13 pcs)',
    payment_method: 'cash',
    items: [
      { name: 'RIVETS', type: 'part', quantity: 13, buying: 16.9, selling: 65 },
    ]
  },

  // ════════════════════════════════════════════════════════════════════════════
  // APRIL 2026
  // ════════════════════════════════════════════════════════════════════════════

  {
    date: '2026-04-02',
    vehicle_reg: null,
    client: 'PROF KIONI',
    description: 'Rubbing compound purchase',
    payment_method: 'cash',
    items: [
      { name: 'RUBBING COMPOUND', type: 'part', quantity: 1, buying: 0, selling: 670 },
    ]
  },

  {
    date: '2026-04-03',
    vehicle_reg: null,
    client: 'CHARITY',
    description: 'Grease purchase',
    payment_method: 'cash',
    items: [
      { name: 'GREASE', type: 'part', quantity: 1, buying: 0, selling: 300 },
    ]
  },

  {
    date: '2026-04-03',
    vehicle_reg: null,
    client: 'NANCY (PROF KIONI)',
    description: 'Rear L.H.S headlight replacement and rear bumper painting - Toyota Corolla Axio 2019',
    payment_method: 'cash',
    items: [
      { name: 'REAR L.H.S HEADLIGHT', type: 'part', quantity: 1, buying: 25500, selling: 32000 },
      { name: 'PAINTING REAR BUMPER', type: 'labour', quantity: 1, buying: 4500, selling: 4500 },
    ]
  },

  {
    date: '2026-04-03',
    vehicle_reg: 'KDA 978U',
    vehicle_type: 'TOYOTA PROBOX NEW',
    client: 'JOY/CECILY',
    description: 'Repainting of L.H.S panels',
    payment_method: 'cash',
    items: [
      { name: 'REPAINTING OF L.H.S PANELS', type: 'labour', quantity: 1, buying: 14500, selling: 15500 },
    ]
  },

  {
    date: '2026-04-07',
    vehicle_reg: 'KBT 698J',
    vehicle_type: 'TOYOTA PRADO J120',
    client: 'BISHOP WARUINGI',
    description: 'Vehicle check up',
    payment_method: 'cash',
    items: [
      { name: 'CHECK UP', type: 'labour', quantity: 1, buying: 0, selling: 300 },
    ]
  },

  {
    date: '2026-04-10',
    vehicle_reg: null,
    client: 'MWANGI',
    description: 'Steering service - Toyota Premio',
    payment_method: 'cash',
    items: [
      { name: 'STEERING SERVICE', type: 'labour', quantity: 1, buying: 0, selling: 500 },
    ]
  },

  {
    date: '2026-04-14',
    vehicle_reg: 'KDV 970Y',
    vehicle_type: 'TOYOTA HARRIER GR',
    client: 'BENSON',
    description: 'Synthetic engine oil change, oil filter, cabin filter, and labour',
    payment_method: 'cash',
    items: [
      { name: 'TOYOTA SYNTHETIC ENGINE OIL', type: 'part', quantity: 1, buying: 3236.4, selling: 3350 },
      { name: 'OIL FILTER 31090', type: 'part', quantity: 1, buying: 250, selling: 400 },
      { name: 'CABIN A/C FILTER', type: 'part', quantity: 1, buying: 300, selling: 700 },
      { name: 'LABOUR CHARGE', type: 'labour', quantity: 1, buying: 0, selling: 700 },
    ]
  },

  {
    date: '2026-04-24',
    vehicle_reg: 'KDV 970Y',
    vehicle_type: 'TOYOTA HARRIER GR',
    client: 'BENSON',
    description: 'Vehicle check up',
    payment_method: 'cash',
    items: [
      { name: 'CHECK UP', type: 'labour', quantity: 1, buying: 0, selling: 300 },
    ]
  },
];

// ─── HELPERS ──────────────────────────────────────────────────────────────────

async function getWalkInOrgId() {
  const result = await db.query(
    `SELECT id FROM organizations WHERE LOWER(name) = 'walk-in client'`
  );
  if (result.rows.length > 0) return result.rows[0].id;

  const newOrg = await db.query(
    `INSERT INTO organizations (name, contact_person) VALUES ('Walk-in Client', 'Walk-in Client') RETURNING id`
  );
  console.log(`   ℹ️  Created "Walk-in Client" organization`);
  return newOrg.rows[0].id;
}

async function getOrCreateVehicle(reg, type, orgId) {
  const result = await db.query(
    `SELECT id FROM vehicles WHERE registration_number = $1`,
    [reg]
  );
  if (result.rows.length > 0) return result.rows[0].id;

  const newVehicle = await db.query(
    `INSERT INTO vehicles (registration_number, make_model, vehicle_type, organization_id)
     VALUES ($1, $2, $3, $4) RETURNING id`,
    [reg, type, 'Vehicle', orgId]
  );
  console.log(`   ℹ️  Created vehicle: ${reg}`);
  return newVehicle.rows[0].id;
}

async function getOrCreateDummyVehicle(clientName) {
  const dummyReg = `WALKIN-${clientName.toUpperCase().replace(/\s+/g, '-').replace(/[^A-Z0-9-]/g, '')}`;

  const existing = await db.query(
    `SELECT id FROM vehicles WHERE registration_number = $1`,
    [dummyReg]
  );
  if (existing.rows.length > 0) return existing.rows[0].id;

  const orgId = await getWalkInOrgId();

  const newVehicle = await db.query(
    `INSERT INTO vehicles (registration_number, make_model, vehicle_type, organization_id)
     VALUES ($1, $2, $3, $4) RETURNING id`,
    [dummyReg, 'Walk-in Purchase', 'N/A', orgId]
  );
  console.log(`   ℹ️  Created dummy vehicle: ${dummyReg}`);
  return newVehicle.rows[0].id;
}

// ─── MAIN ─────────────────────────────────────────────────────────────────────

async function seedWalkInFebMarApr2026() {
  console.log('\n🌱 Seeding Walk-in Services: February, March & April 2026');
  console.log('='.repeat(70));

  let successCount = 0;
  let skippedCount = 0;

  try {
    // Wake up Neon serverless database before starting
    console.log('\n🔌 Waking up database connection...');
    await db.wakeUpDatabase(5);

    for (let i = 0; i < ALL_SERVICES.length; i++) {
      const svc = ALL_SERVICES[i];
      console.log(`\n${'='.repeat(70)}`);
      console.log(`SERVICE ${i + 1} of ${ALL_SERVICES.length}: ${svc.date} - ${svc.client}`);
      console.log('='.repeat(70));

      // Resolve vehicle ID — all walk-ins go under the single "Walk-in Client" org
      let vehicleId;
      if (svc.vehicle_reg) {
        const orgId = await getWalkInOrgId();
        vehicleId = await getOrCreateVehicle(svc.vehicle_reg, svc.vehicle_type, orgId);
      } else {
        vehicleId = await getOrCreateDummyVehicle(svc.client);
      }

      // Check for duplicate
      const existing = await db.query(
        `SELECT id FROM service_records WHERE vehicle_id = $1 AND service_date = $2 AND description = $3`,
        [vehicleId, svc.date, svc.description]
      );
      if (existing.rows.length > 0) {
        console.log(`   ⚠️  Service already exists — SKIPPING`);
        skippedCount++;
        continue;
      }

      // Separate parts and labour items
      const partsItems = svc.items.filter(item => item.type === 'part');
      const labourItems = svc.items.filter(item => item.type === 'labour');

      const partsCost = partsItems.reduce((sum, item) => sum + (item.selling * item.quantity), 0);
      const labourCost = labourItems.reduce((sum, item) => sum + (item.selling * item.quantity), 0);
      const totalAmount = partsCost + labourCost;

      console.log(`   Parts:  KES ${partsCost.toLocaleString()}`);
      console.log(`   Labour: KES ${labourCost.toLocaleString()}`);
      console.log(`   Total:  KES ${totalAmount.toLocaleString()}`);

      // Upsert parts into parts table
      const partIds = {};
      for (const item of partsItems) {
        let partResult = await db.query(
          `SELECT id, stock_quantity FROM parts WHERE UPPER(part_name) = UPPER($1)`,
          [item.name]
        );

        let partId;
        const stockQty = Math.ceil(item.quantity);

        if (partResult.rows.length === 0) {
          const prefix = svc.client.substring(0, 3).toUpperCase();
          const newPart = await db.query(
            `INSERT INTO parts (part_name, part_code, stock_quantity, reorder_level, buying_price, selling_price_min, selling_price_max)
             VALUES ($1, $2, $3, $4, $5, $6, $7) RETURNING id`,
            [item.name, `WLK-${prefix}-${Date.now()}`, stockQty, 5, item.buying, item.selling, item.selling]
          );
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
      const serviceResult = await db.query(
        `INSERT INTO service_records (vehicle_id, service_date, description, labour_cost, parts_total, total_amount, status, payment_method)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8) RETURNING id`,
        [vehicleId, svc.date, svc.description, labourCost, partsCost, totalAmount, 'completed', svc.payment_method]
      );
      const serviceId = serviceResult.rows[0].id;

      // Link parts to service and deduct stock
      for (const item of partsItems) {
        const partId = partIds[item.name];
        const subtotal = item.quantity * item.selling;
        const stockQty = Math.ceil(item.quantity);

        await db.query(
          `INSERT INTO service_parts (service_id, part_id, quantity, unit_price, subtotal) VALUES ($1, $2, $3, $4, $5)`,
          [serviceId, partId, item.quantity, item.selling, subtotal]
        );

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
    console.log(`   Services Created: ${successCount}`);
    console.log(`   Services Skipped: ${skippedCount}`);
    console.log(`   Total Processed:  ${ALL_SERVICES.length}`);
    console.log('='.repeat(70));

  } catch (error) {
    console.error('\n❌ Error:', error.message);
    console.error(error.stack);
  } finally {
    await db.pool.end();
  }
}

seedWalkInFebMarApr2026();
