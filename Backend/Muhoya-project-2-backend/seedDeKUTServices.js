/**
 * Seed Script: Dedan Kimathi University Services (Historical Data)
 * 
 * Creates service records from the profit sheets with:
 * - Proper FIFO stock deduction
 * - Accurate cost and profit tracking
 * - Service parts linkage
 */

const db = require('./config/database');

// ─── SERVICE DATA FROM PROFIT SHEETS ─────────────────────────────────────────

const SERVICES = [
  // SEPTEMBER 2025 - KBJ 256V
  {
    date: '2025-09-09',
    vehicle_reg: 'KBJ 256V',
    description: 'Brake adjustment and bleeding',
    parts: [],
    labour_cost: 1300, // 800 + 500
    payment_method: 'debit',
    status: 'completed',
  },

  // SEPTEMBER 2025 - KBR 704U
  {
    date: '2025-09-04',
    vehicle_reg: 'KBR 704U',
    description: 'Brake service, nozzle pipe replacement, and recovery',
    parts: [
      { part_code: 'PRT-NDP', quantity: 1, selling_price: 3400 },  // No.3 Nozzle Diesel Pipe
    ],
    labour_cost: 2000, // 500 + 500 + 1000 (recovery)
    payment_method: 'debit',
    status: 'completed',
  },

  // SEPTEMBER 2025 - KMFB 112R (Tuktuk)
  {
    date: '2025-09-03',
    vehicle_reg: 'KMFB 112R',
    description: 'Speed cable replacement',
    parts: [
      { part_code: 'PRT-SC', quantity: 1, selling_price: 1050 },  // Speed Cable
    ],
    labour_cost: 350,
    payment_method: 'debit',
    status: 'completed',
  },

  // SEPTEMBER 2025 - KBQ 439D
  {
    date: '2025-09-10',
    vehicle_reg: 'KBQ 439D',
    description: 'Clutch master cylinder replacement and brake service',
    parts: [
      { part_code: 'PRT-CMC', quantity: 1, selling_price: 5950 },  // Clutch Master Cylinder
      { part_code: 'PRT-BF', quantity: 1, selling_price: 850 },    // Brake Fluid
    ],
    labour_cost: 1000,
    payment_method: 'debit',
    status: 'completed',
  },

  // SEPTEMBER 2025 - KBG 009C
  {
    date: '2025-09-20',
    vehicle_reg: 'KBG 009C',
    description: 'Lighting system repair and brake adjustment',
    parts: [
      { part_code: 'PRT-SB', quantity: 1, selling_price: 1360 },   // Sealed Beam
      { part_code: 'PRT-DB', quantity: 2, selling_price: 200 },    // Double Bulb (2 units)
      { part_code: 'PRT-SBL', quantity: 2, selling_price: 200 },   // Single Bulb (2 units)
    ],
    labour_cost: 3800, // 2800 brake adjustment + 1000 labor
    payment_method: 'debit',
    status: 'completed',
  },

  // SEPTEMBER 2025 - KBB 474S
  {
    date: '2025-09-20',
    vehicle_reg: 'KBB 474S',
    description: 'Battery terminal repair and clutch adjustment',
    parts: [
      { part_code: 'PRT-BT', quantity: 1, selling_price: 550 },    // Battery Terminal
    ],
    labour_cost: 1500, // Clutch adjustment
    payment_method: 'debit',
    status: 'completed',
  },

  // OCTOBER 2025 - KBQ 439D
  {
    date: '2025-10-31',
    vehicle_reg: 'KBQ 439D',
    description: 'Timing belt replacement',
    parts: [
      { part_code: 'PRT-TB', quantity: 1, selling_price: 9520 },   // Timing Belt
    ],
    labour_cost: 1000,
    payment_method: 'credit',
    status: 'completed',
  },

  // NOVEMBER 2025 - KAY 367V (Bus)
  {
    date: '2025-11-07',
    vehicle_reg: 'KAY 367V',
    description: 'Bus vehicle inspection preparation - safety equipment and lighting',
    parts: [
      { part_code: 'PRT-RW', quantity: 1, selling_price: 400 },    // Reflector White
      { part_code: 'PRT-RR', quantity: 1, selling_price: 400 },    // Reflector Red
      { part_code: 'PRT-RS', quantity: 1, selling_price: 2400 },   // Reflector Strip
      { part_code: 'PRT-CB', quantity: 1, selling_price: 3140 },   // Chevrons Big
      { part_code: 'PRT-SB24', quantity: 2, selling_price: 100 },  // Single Bulb 24V (2 units)
      { part_code: 'PRT-SBT', quantity: 1, selling_price: 5400 },  // Safety Belt
      { part_code: 'PRT-BH', quantity: 1, selling_price: 200 },    // Bulb Holder
      { part_code: 'PRT-LNS', quantity: 1, selling_price: 2000 },  // Lenses
    ],
    labour_cost: 2000, // Prepare bus for inspection
    payment_method: 'debit',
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

// ─── MAIN ─────────────────────────────────────────────────────────────────────

const seedServices = async () => {
  console.log('\n🚗 Seeding Dedan Kimathi University Service Records...\n');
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
        console.log('   Please run seedDeKUT.js first to create these parts.\n');
        process.exit(1);
      }
      
      console.log('\n✅ All parts exist. Proceeding with service seeding...\n');
      console.log('='.repeat(70));

      let servicesCreated = 0;
      let servicesSkipped = 0;

      for (const svc of SERVICES) {
        console.log(`\n📅 Processing service: ${svc.date} - ${svc.vehicle_reg}`);

        // Get Vehicle ID
        const vehicleResult = await client.query(
          `SELECT id FROM vehicles WHERE registration_number = $1`,
          [svc.vehicle_reg]
        );

        if (vehicleResult.rows.length === 0) {
          console.log(`   ❌ Vehicle ${svc.vehicle_reg} not found, skipping.`);
          servicesSkipped++;
          continue;
        }

        const vehicleId = vehicleResult.rows[0].id;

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
          `Profit: KES ${profit.toFixed(2)} | Parts Cost: KES ${partsCost.toFixed(2)}`,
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
      console.log('✨ Dedan Kimathi University service records seeded successfully!\n');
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
