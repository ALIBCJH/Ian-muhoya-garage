/**
 * Seed Script: Walk-in Clients Services (Historical Data)
 * 
 * Creates service records from the profit sheets with:
 * - Proper FIFO stock deduction
 * - Accurate cost and profit tracking
 * - Service parts linkage
 */

const db = require('./config/database');

// ─── SERVICE DATA FROM PROFIT SHEETS ─────────────────────────────────────────

const SERVICES = [
  // OCTOBER 2025 - Charity
  {
    date: '2025-10-30',
    vehicle_reg: null, // Walk-in, no vehicle
    client_name: 'Charity',
    description: 'Insulating tape purchase',
    parts: [
      { part_code: 'PRT-IT', quantity: 1, selling_price: 50 },  // Insulating Tape
    ],
    labour_cost: 0,
    payment_method: 'cash',
    status: 'completed',
  },

  // NOVEMBER 2025 - Charity
  {
    date: '2025-11-05',
    vehicle_reg: null,
    client_name: 'Charity',
    description: 'Super glue purchase',
    parts: [
      { part_code: 'PRT-SG', quantity: 1, selling_price: 50 },  // Super Glue
    ],
    labour_cost: 0,
    payment_method: 'cash',
    status: 'completed',
  },

  // NOVEMBER 2025 - Bishop Waruingi (KBT 698J) - First Service
  {
    date: '2025-11-05',
    vehicle_reg: 'KBT 698J',
    description: 'Rack ends and steering dust boot replacement',
    parts: [
      { part_code: 'PRT-RE', quantity: 2, selling_price: 3000 },   // Rack Ends (2 units)
      { part_code: 'PRT-SDB', quantity: 1, selling_price: 800 },   // Steering Dust Boot
    ],
    labour_cost: 1000,
    payment_method: 'cash',
    status: 'completed',
  },

  // NOVEMBER 2025 - Bishop Waruingi (KBT 698J) - Second Service
  {
    date: '2025-11-06',
    vehicle_reg: 'KBT 698J',
    description: 'Filters replacement - fuel, cabin, and air',
    parts: [
      { part_code: 'PRT-FF', quantity: 1, selling_price: 550 },    // Fuel Filter
      { part_code: 'PRT-CF', quantity: 1, selling_price: 700 },    // Cabin Filter
      { part_code: 'PRT-AF', quantity: 1, selling_price: 650 },    // Air Filter
    ],
    labour_cost: 500,
    payment_method: 'cash',
    status: 'completed',
  },

  // NOVEMBER 2025 - Bishop Waruingi (KBT 698J) - Third Service
  {
    date: '2025-11-07',
    vehicle_reg: 'KBT 698J',
    description: 'Stud and wheel nut replacement',
    parts: [
      { part_code: 'PRT-STD', quantity: 1, selling_price: 250 },   // Stud
      { part_code: 'PRT-VWN', quantity: 1, selling_price: 150 },   // Vehicle Wheel Nut
    ],
    labour_cost: 0,
    payment_method: 'cash',
    status: 'completed',
  },

  // NOVEMBER 2025 - Hasbah Limited
  {
    date: '2025-11-10',
    vehicle_reg: null,
    client_name: 'Hasbah Limited',
    description: 'Riveting service',
    parts: [],
    labour_cost: 150,
    payment_method: 'cash',
    status: 'completed',
  },

  // NOVEMBER 2025 - Bishop Waruingi (KBT 698J) - Fourth Service
  {
    date: '2025-11-12',
    vehicle_reg: 'KBT 698J',
    description: 'Timing belt replacement',
    parts: [
      { part_code: 'PRT-TB97', quantity: 1, selling_price: 5000 },  // Timing Belt 97R25
    ],
    labour_cost: 500,
    payment_method: 'cash',
    status: 'completed',
  },

  // NOVEMBER 2025 - Duncan
  {
    date: '2025-11-28',
    vehicle_reg: null,
    client_name: 'Duncan',
    description: 'Rear panel service',
    parts: [],
    labour_cost: 200,
    payment_method: 'cash',
    status: 'completed',
  },

  // NOVEMBER 2025 - Johnson Muhoro
  {
    date: '2025-11-28',
    vehicle_reg: null,
    client_name: 'Johnson Muhoro',
    description: 'Parking and clear painting',
    parts: [],
    labour_cost: 500,
    payment_method: 'cash',
    status: 'completed',
  },

  // DECEMBER 2025 - Charity
  {
    date: '2025-12-01',
    vehicle_reg: null,
    client_name: 'Charity',
    description: 'Bulb T5 12V purchase',
    parts: [
      { part_code: 'PRT-BT5', quantity: 2, selling_price: 10 },  // Bulb T5 12V (2 units)
    ],
    labour_cost: 0,
    payment_method: 'cash',
    status: 'completed',
  },

  // DECEMBER 2025 - Bishop Waruingi (KBT 698J) - Fifth Service
  {
    date: '2025-12-03',
    vehicle_reg: 'KBT 698J',
    description: 'Brake pads replacement - rear and front clips',
    parts: [
      { part_code: 'PRT-RBP', quantity: 1, selling_price: 1800 },  // Rear Brake Pads
      { part_code: 'PRT-FBPC', quantity: 1, selling_price: 1000 }, // Front Brake Pad Clips
    ],
    labour_cost: 500,
    payment_method: 'cash',
    status: 'completed',
  },

  // DECEMBER 2025 - Benson (KDV 970Y) - First Service
  {
    date: '2025-12-03',
    vehicle_reg: 'KDV 970Y',
    description: 'WD40 application and premise service',
    parts: [
      { part_code: 'PRT-WD40', quantity: 1, selling_price: 450 },  // WD40
    ],
    labour_cost: 1500, // 250 premise + 1250 labor
    payment_method: 'cash',
    status: 'completed',
  },

  // DECEMBER 2025 - Benson (KDV 970Y) - Second Service
  {
    date: '2025-12-05',
    vehicle_reg: 'KDV 970Y',
    description: 'Plastic number plates installation',
    parts: [
      { part_code: 'PRT-PNP', quantity: 1, selling_price: 1200 },  // Plastic Number Plates
    ],
    labour_cost: 300,
    payment_method: 'cash',
    status: 'completed',
  },

  // JANUARY 2026 - Karuri
  {
    date: '2026-01-09',
    vehicle_reg: null,
    client_name: 'Karuri',
    description: 'Insulating black tape purchase',
    parts: [
      { part_code: 'PRT-IT', quantity: 1, selling_price: 50 },  // Insulating Tape
    ],
    labour_cost: 0,
    payment_method: 'cash',
    status: 'completed',
  },

  // JANUARY 2026 - Bishop Waruingi (KBT 698J) - First Service
  {
    date: '2026-01-12',
    vehicle_reg: 'KBT 698J',
    description: 'Battery terminal replacement',
    parts: [
      { part_code: 'PRT-BT', quantity: 1, selling_price: 350 },  // Battery Terminal
    ],
    labour_cost: 0,
    payment_method: 'cash',
    status: 'completed',
  },

  // JANUARY 2026 - Bishop Waruingi (KBT 698J) - Second Service (Debt Repayment)
  {
    date: '2026-01-14',
    vehicle_reg: 'KBT 698J',
    description: 'Debt repayment for previous services',
    parts: [],
    labour_cost: 0,
    payment_method: 'cash',
    status: 'completed',
    notes: 'Debt repayment: KES 5,170 (Profit: KES 2,585)',
  },

  // JANUARY 2026 - Benson (KDV 970Y) - First Service
  {
    date: '2026-01-17',
    vehicle_reg: 'KDV 970Y',
    description: 'Oil filter and air filter replacement',
    parts: [
      { part_code: 'PRT-OF', quantity: 1, selling_price: 400 },   // Oil Filter
      { part_code: 'PRT-AF17801', quantity: 1, selling_price: 650 },  // Air Filter 17801-31130
    ],
    labour_cost: 500,
    payment_method: 'cash',
    status: 'completed',
  },

  // JANUARY 2026 - Bishop Waruingi (KBT 698J) - Third Service
  {
    date: '2026-01-17',
    vehicle_reg: 'KBT 698J',
    description: 'Apply diff cock silicone',
    parts: [],
    labour_cost: 200,
    payment_method: 'cash',
    status: 'completed',
  },

  // JANUARY 2026 - Bishop Waruingi (KBT 698J) - Fourth Service
  {
    date: '2026-01-27',
    vehicle_reg: 'KBT 698J',
    description: 'Labour for fitting brake discs and ball joint',
    parts: [],
    labour_cost: 1000, // 500 for brake discs + 500 for ball joint
    payment_method: 'cash',
    status: 'completed',
  },

  // JANUARY 2026 - Benson (KDV 970Y) - Second Service
  {
    date: '2026-01-27',
    vehicle_reg: 'KDV 970Y',
    description: 'Brake check up',
    parts: [],
    labour_cost: 300,
    payment_method: 'cash',
    status: 'completed',
  },

  // JANUARY 2026 - Client (Fielder)
  {
    date: '2026-01-28',
    vehicle_reg: null,
    client_name: 'Walk-in Client',
    description: 'Painting of rear face - Fielder',
    parts: [],
    labour_cost: 800,
    payment_method: 'cash',
    status: 'completed',
  },
];

// ─── HELPERS ─────────────────────────────────────────────────────────────────

/**
 * FIFO Stock Deduction Helper
 */
async function deductStockFIFO(client, partId, quantityNeeded) {
  const batchesResult = await client.query(`
    SELECT id, quantity_remaining, buying_price, date_of_purchase
    FROM part_batches
    WHERE part_id = $1 AND quantity_remaining > 0
    ORDER BY date_of_purchase ASC, id ASC
  `, [partId]);

  if (batchesResult.rows.length === 0) {
    throw new Error(`No stock available for part ID ${partId}`);
  }

  let remainingQty = quantityNeeded;
  let totalCost = 0;

  for (const batch of batchesResult.rows) {
    if (remainingQty <= 0) break;

    const qtyFromBatch = Math.min(remainingQty, batch.quantity_remaining);
    const costFromBatch = qtyFromBatch * batch.buying_price;

    await client.query(`
      UPDATE part_batches
      SET quantity_remaining = quantity_remaining - $1
      WHERE id = $2
    `, [qtyFromBatch, batch.id]);

    totalCost += costFromBatch;
    remainingQty -= qtyFromBatch;
  }

  if (remainingQty > 0) {
    throw new Error(`Insufficient stock for part ID ${partId}. Needed: ${quantityNeeded}, Available: ${quantityNeeded - remainingQty}`);
  }

  return totalCost / quantityNeeded;
}

/**
 * Get or create a dummy vehicle for walk-in clients without vehicles
 */
async function getOrCreateDummyVehicle(client, clientName) {
  const dummyReg = `WALKIN-${clientName.toUpperCase().replace(/\s+/g, '-')}`;
  
  // Check if dummy vehicle exists
  let vehicleResult = await client.query(
    `SELECT id FROM vehicles WHERE registration_number = $1`,
    [dummyReg]
  );

  if (vehicleResult.rows.length > 0) {
    return vehicleResult.rows[0].id;
  }

  // Get client's organization ID
  const orgResult = await client.query(
    `SELECT id FROM organizations WHERE LOWER(name) = LOWER($1)`,
    [clientName]
  );

  if (orgResult.rows.length === 0) {
    throw new Error(`Organization not found for client: ${clientName}`);
  }

  const orgId = orgResult.rows[0].id;

  // Create dummy vehicle
  vehicleResult = await client.query(
    `INSERT INTO vehicles (registration_number, make_model, vehicle_type, year, organization_id)
     VALUES ($1, $2, $3, $4, $5) RETURNING id`,
    [dummyReg, 'Walk-in Purchase', 'N/A', 2020, orgId]
  );

  console.log(`   ℹ️  Created dummy vehicle ${dummyReg} for walk-in client`);
  return vehicleResult.rows[0].id;
}

// ─── MAIN ─────────────────────────────────────────────────────────────────────

const seedServices = async () => {
  console.log('\n🚗 Seeding Walk-in Clients Service Records...\n');
  console.log('='.repeat(70));

  try {
    await db.transaction(async (client) => {

      // Pre-check: Verify all parts exist
      console.log('\n🔍 Pre-check: Verifying all parts exist...\n');
      
      const allPartCodes = [...new Set(SERVICES.flatMap(s => s.parts.map(p => p.part_code)))];
      const missingParts = [];
      
      for (const partCode of allPartCodes) {
        const result = await client.query(
          `SELECT id, part_name, stock_quantity FROM parts WHERE part_code = $1`,
          [partCode]
        );
        
        if (result.rows.length === 0) {
          missingParts.push(partCode);
          console.log(`   ❌ Missing: ${partCode}`);
        } else {
          console.log(`   ✅ Found: ${partCode} - ${result.rows[0].part_name} (stock: ${result.rows[0].stock_quantity})`);
        }
      }
      
      if (missingParts.length > 0) {
        console.log(`\n❌ Cannot proceed. Missing ${missingParts.length} part(s): ${missingParts.join(', ')}`);
        console.log('   Please run checkAndSeedWalkIn.js first to create these parts.\n');
        process.exit(1);
      }
      
      console.log('\n✅ All parts exist. Proceeding with service seeding...\n');
      console.log('='.repeat(70));

      let servicesCreated = 0;
      let servicesSkipped = 0;

      for (const svc of SERVICES) {
        const identifier = svc.vehicle_reg || svc.client_name;
        console.log(`\n📅 Processing service: ${svc.date} - ${identifier}`);

        // Get Vehicle ID
        let vehicleId;
        if (svc.vehicle_reg) {
          const vehicleResult = await client.query(
            `SELECT id FROM vehicles WHERE registration_number = $1`,
            [svc.vehicle_reg]
          );

          if (vehicleResult.rows.length === 0) {
            console.log(`   ❌ Vehicle ${svc.vehicle_reg} not found, skipping.`);
            servicesSkipped++;
            continue;
          }
          vehicleId = vehicleResult.rows[0].id;
        } else {
          // Walk-in without vehicle - create dummy vehicle
          vehicleId = await getOrCreateDummyVehicle(client, svc.client_name);
        }

        // Check if service already exists
        const existingService = await client.query(`
          SELECT id FROM service_records
          WHERE vehicle_id = $1 AND service_date = $2 AND description = $3
        `, [vehicleId, svc.date, svc.description]);

        if (existingService.rows.length > 0) {
          console.log(`   ⚠️  Service already exists, skipping.`);
          servicesSkipped++;
          continue;
        }

        // Process Parts and Calculate Totals
        let partsTotal = 0;
        let partsCost = 0;
        const serviceParts = [];

        for (const part of svc.parts) {
          const partResult = await client.query(
            `SELECT id, part_name, part_type, litres FROM parts WHERE part_code = $1`,
            [part.part_code]
          );

          if (partResult.rows.length === 0) {
            console.log(`   ⚠️  Part ${part.part_code} not found, skipping part.`);
            continue;
          }

          const partData = partResult.rows[0];
          const partId = partData.id;

          try {
            const weightedAvgCost = await deductStockFIFO(client, partId, part.quantity);

            const subtotal = part.selling_price * part.quantity;
            const cost = weightedAvgCost * part.quantity;

            partsTotal += subtotal;
            partsCost += cost;

            serviceParts.push({
              part_id: partId,
              part_name: partData.part_name,
              quantity: part.quantity,
              unit_price: part.selling_price,
              subtotal: subtotal,
              buying_price: weightedAvgCost,
              part_type: partData.part_type,
            });

            // Update parts stock_quantity
            const stockCheck = await client.query(
              `SELECT stock_quantity FROM parts WHERE id = $1`,
              [partId]
            );
            
            if (stockCheck.rows[0].stock_quantity >= part.quantity) {
              await client.query(`
                UPDATE parts
                SET stock_quantity = stock_quantity - $1
                WHERE id = $2
              `, [part.quantity, partId]);
            } else {
              console.log(`   ⚠️  Insufficient stock for ${partData.part_name}`);
              throw new Error(`Insufficient stock for ${partData.part_name}`);
            }

            console.log(`   ✅ ${partData.part_name}: ${part.quantity} units @ KES ${part.selling_price} (cost: KES ${weightedAvgCost.toFixed(2)})`);

          } catch (error) {
            console.log(`   ❌ Error deducting stock for ${part.part_code}: ${error.message}`);
            throw error;
          }
        }

        const totalAmount = partsTotal + svc.labour_cost;
        const profit = totalAmount - partsCost;

        // Create Service Record
        const notes = svc.notes || `Profit: KES ${profit.toFixed(2)} | Parts Cost: KES ${partsCost.toFixed(2)}`;
        
        const serviceResult = await client.query(`
          INSERT INTO service_records (
            vehicle_id, service_date, description, labour_cost,
            parts_total, total_amount, status, payment_method, notes
          )
          VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
          RETURNING id
        `, [
          vehicleId,
          svc.date,
          svc.description,
          svc.labour_cost,
          partsTotal,
          totalAmount,
          svc.status,
          svc.payment_method,
          notes,
        ]);

        const serviceId = serviceResult.rows[0].id;

        // Create Service Parts Records
        for (const sp of serviceParts) {
          await client.query(`
            INSERT INTO service_parts (
              service_id, part_id, quantity, unit_price, subtotal, part_type
            )
            VALUES ($1, $2, $3, $4, $5, $6)
          `, [
            serviceId,
            sp.part_id,
            sp.quantity,
            sp.unit_price,
            sp.subtotal,
            sp.part_type,
          ]);
        }

        console.log(`   💰 Total: KES ${totalAmount} | Profit: KES ${profit.toFixed(2)}`);
        console.log(`   ✅ Service record created (ID: ${serviceId})`);
        servicesCreated++;
      }

      // Summary
      console.log('\n' + '='.repeat(70));
      console.log('✨ Walk-in clients service records seeded successfully!\n');
      console.log(`   Services Created: ${servicesCreated}`);
      console.log(`   Services Skipped: ${servicesSkipped}`);
      console.log('='.repeat(70) + '\n');
    });

    process.exit(0);
  } catch (err) {
    console.error('\n❌ Seed failed:', err.message);
    console.error(err.stack);
    process.exit(1);
  }
};

seedServices();
