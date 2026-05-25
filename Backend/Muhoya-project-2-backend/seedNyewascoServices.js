/**
 * Seed Script: Nyewasco Services (Historical Data)
 * 
 * Creates service records from the profit sheets with:
 * - Proper FIFO stock deduction
 * - Accurate cost and profit tracking
 * - Service parts linkage
 */

const db = require('./config/database');

// ─── SERVICE DATA FROM PROFIT SHEETS ─────────────────────────────────────────

const SERVICES = [
  // NOVEMBER 2025 - KBU 209L (First Service)
  {
    date: '2025-11-03',
    vehicle_reg: 'KBU 209L',
    description: 'Rear half shaft bearing replacement and press work',
    parts: [
      { part_code: 'PRT-RHSB', quantity: 1, selling_price: 7200 },  // Rear Half Shaft Bearing
    ],
    labour_cost: 1000, // 500 press work + 500 labor
    payment_method: 'credit',
    status: 'completed',
  },

  // NOVEMBER 2025 - KBU 209L (Second Service)
  {
    date: '2025-11-05',
    vehicle_reg: 'KBU 209L',
    description: 'Rear half shaft seal, diff oil top-up, power steering belt, brake service',
    parts: [
      { part_code: 'PRT-RHSS', quantity: 1, selling_price: 3200 },   // Rear Half Shaft Seal
      { part_code: 'PRT-CDO', quantity: 2.5, selling_price: 1001 },  // CC Diff Oil (2.5 litres)
      { part_code: 'PRT-PSB', quantity: 1, selling_price: 790 },     // Power Steering Belt
      { part_code: 'PRT-BF', quantity: 4, selling_price: 200 },      // Brake Fluid (4 litres)
    ],
    labour_cost: 500,
    payment_method: 'credit',
    status: 'completed',
  },

  // NOVEMBER 2025 - KDA 210V (First Service)
  {
    date: '2025-11-14',
    vehicle_reg: 'KDA 210V',
    description: 'Full service - diesel engine oil, filters, and bumper welding',
    parts: [
      { part_code: 'PRT-DSEO', quantity: 7.5, selling_price: 800 },  // Diesel Shell Engine Oil (7.5 litres @ 800 per litre = 6000)
      { part_code: 'PRT-EOF', quantity: 1, selling_price: 1200 },    // Engine Oil Filter
      { part_code: 'PRT-EAF', quantity: 1, selling_price: 1600 },    // Engine Air Filter
      { part_code: 'PRT-EDF', quantity: 1, selling_price: 1800 },    // Engine Diesel Filter
    ],
    labour_cost: 1095, // 595 bumper welding + 500 labor
    payment_method: 'credit',
    status: 'completed',
  },

  // NOVEMBER 2025 - KDA 210V (Second Service)
  {
    date: '2025-11-17',
    vehicle_reg: 'KDA 210V',
    description: 'Clutch adjustment',
    parts: [],
    labour_cost: 800,
    payment_method: 'credit',
    status: 'completed',
  },

  // DECEMBER 2025 - KBU 209L
  {
    date: '2025-12-04',
    vehicle_reg: 'KBU 209L',
    description: 'Diesel engine service - oil change, filters, and brake adjustment',
    parts: [
      { part_code: 'PRT-DSEO', quantity: 5.5, selling_price: 855 },  // Diesel Engine Oil (5.5 litres @ 855 per litre = 4700)
      { part_code: 'PRT-EDF', quantity: 1, selling_price: 1300 },    // Engine Diesel Filter
      { part_code: 'PRT-EOF', quantity: 1, selling_price: 900 },     // Engine Oil Filter
    ],
    labour_cost: 1300, // 800 brake service + 500 labor
    payment_method: 'credit',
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
  console.log('\n🚗 Seeding Nyewasco Service Records...\n');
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
        console.log('   Please run checkAndSeedNyewasco.js first to create these parts.\n');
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
      console.log('✨ Nyewasco service records seeded successfully!\n');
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
