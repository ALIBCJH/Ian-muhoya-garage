/**
 * Seed Script: Pwani Oil Services (Historical Data)
 * 
 * Creates service records from the profit sheets with:
 * - Proper FIFO stock deduction
 * - Accurate cost and profit tracking
 * - Service parts linkage
 */

const db = require('./config/database');

// ─── SERVICE DATA FROM PROFIT SHEETS ─────────────────────────────────────────

const SERVICES = [
  // August 2025 - KCX 424Q
  {
    date: '2025-08-01',
    vehicle_reg: 'KCX 424Q',
    description: 'Brake service and parts replacement',
    parts: [
      { part_code: 'PRT-FBP', quantity: 1, selling_price: 2900 },  // Front Brake Pads
    ],
    labour_cost: 0,
    payment_method: 'credit',
    status: 'completed',
  },
  
  // August 2025 - KCX 424Q (Water Pump Service)
  {
    date: '2025-08-05',
    vehicle_reg: 'KCX 424Q',
    description: 'Water pump replacement and coolant top-up',
    parts: [
      { part_code: 'PRT-WP', quantity: 1, selling_price: 6000 },   // Water Pump
      { part_code: 'PRT-CLT', quantity: 1, selling_price: 1000 },  // Coolant
    ],
    labour_cost: 1000,
    payment_method: 'credit',
    status: 'completed',
  },

  // August 2025 - KDR 051Z (Full Service)
  {
    date: '2025-08-10',
    vehicle_reg: 'KDR 051Z',
    description: 'Full service - oil change and filters',
    parts: [
      { part_code: 'PRT-TEO', quantity: 4, selling_price: 3000 },  // Engine Oil (4 litres)
      { part_code: 'PRT-EOF', quantity: 1, selling_price: 270 },   // Oil Filter
      { part_code: 'PRT-EAF', quantity: 1, selling_price: 820 },   // Air Filter
    ],
    labour_cost: 500,
    payment_method: 'credit',
    status: 'completed',
  },

  // August 2025 - KCW 494V (Suspension Work)
  {
    date: '2025-08-15',
    vehicle_reg: 'KCW 494V',
    description: 'Suspension repair - bushes and springs',
    parts: [
      { part_code: 'PRT-SAB', quantity: 1, selling_price: 2250 },  // Small Arm Bushes
      { part_code: 'PRT-RCS', quantity: 1, selling_price: 5000 },  // Rear Coil Spring
    ],
    labour_cost: 1500,
    payment_method: 'credit',
    status: 'completed',
  },

  // August 2025 - KCX 424Q (Lighting and Wipers)
  {
    date: '2025-08-20',
    vehicle_reg: 'KCX 424Q',
    description: 'Headlight bulb and wiper blade replacement',
    parts: [
      { part_code: 'PRT-FHB', quantity: 2, selling_price: 200 },   // Headlight Bulbs
      { part_code: 'PRT-WB', quantity: 1, selling_price: 1000 },   // Wiper Blades
    ],
    labour_cost: 300,
    payment_method: 'credit',
    status: 'completed',
  },

  // August 2025 - KDR 051Z (Belt and Wind Breakers)
  {
    date: '2025-08-25',
    vehicle_reg: 'KDR 051Z',
    description: 'Power steering belt and wind breakers installation',
    parts: [
      { part_code: 'PRT-PSB', quantity: 1, selling_price: 700 },   // Power Steering Belt
      { part_code: 'PRT-WBK', quantity: 1, selling_price: 3900 },  // Wind Breakers
      { part_code: 'PRT-SIL', quantity: 1, selling_price: 0 },     // Silicon (no charge)
    ],
    labour_cost: 800,
    payment_method: 'credit',
    status: 'completed',
  },

  // August 2025 - KCW 494V (Big Arm Bushes)
  {
    date: '2025-08-28',
    vehicle_reg: 'KCW 494V',
    description: 'Big arm bushes replacement',
    parts: [
      { part_code: 'PRT-BAB', quantity: 1, selling_price: 3500 },  // Big Arm Bushes
    ],
    labour_cost: 500,
    payment_method: 'credit',
    status: 'completed',
  },
];

// ─── HELPERS ─────────────────────────────────────────────────────────────────

/**
 * FIFO Stock Deduction Helper
 * Deducts stock from oldest batches first and returns weighted average cost
 */
async function deductStockFIFO(client, partId, quantityNeeded) {
  // Get available batches ordered by date (FIFO)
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
  const batchesUsed = [];

  for (const batch of batchesResult.rows) {
    if (remainingQty <= 0) break;

    const qtyFromBatch = Math.min(remainingQty, batch.quantity_remaining);
    const costFromBatch = qtyFromBatch * batch.buying_price;

    // Update batch quantity
    await client.query(`
      UPDATE part_batches
      SET quantity_remaining = quantity_remaining - $1
      WHERE id = $2
    `, [qtyFromBatch, batch.id]);

    totalCost += costFromBatch;
    remainingQty -= qtyFromBatch;

    batchesUsed.push({
      batch_id: batch.id,
      quantity: qtyFromBatch,
      buying_price: batch.buying_price,
    });
  }

  if (remainingQty > 0) {
    throw new Error(`Insufficient stock for part ID ${partId}. Needed: ${quantityNeeded}, Available: ${quantityNeeded - remainingQty}`);
  }

  const weightedAvgCost = totalCost / quantityNeeded;

  return {
    weightedAvgCost,
    batchesUsed,
  };
}

// ─── MAIN ─────────────────────────────────────────────────────────────────────

const seedServices = async () => {
  console.log('\n🚗 Seeding Pwani Oil Service Records...\n');
  console.log('='.repeat(70));

  try {
    await db.transaction(async (client) => {

      // ── Pre-check: Verify all parts exist ───────────────────────────────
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
        console.log('   Please run seedPwaniOil.js first to create these parts.\n');
        process.exit(1);
      }
      
      console.log('\n✅ All parts exist. Proceeding with service seeding...\n');
      console.log('='.repeat(70));

      let servicesCreated = 0;
      let servicesSkipped = 0;

      for (const svc of SERVICES) {
        console.log(`\n📅 Processing service: ${svc.date} - ${svc.vehicle_reg}`);

        // ── 1. Get Vehicle ID ────────────────────────────────────────────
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

        // ── 2. Check if service already exists ──────────────────────────
        const existingService = await client.query(`
          SELECT id FROM service_records
          WHERE vehicle_id = $1 AND service_date = $2 AND description = $3
        `, [vehicleId, svc.date, svc.description]);

        if (existingService.rows.length > 0) {
          console.log(`   ⚠️  Service already exists, skipping.`);
          servicesSkipped++;
          continue;
        }

        // ── 3. Process Parts and Calculate Totals ───────────────────────
        let partsTotal = 0;
        let partsCost = 0;
        const serviceParts = [];

        for (const part of svc.parts) {
          // Get part ID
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

          // Deduct stock using FIFO
          try {
            const { weightedAvgCost } = await deductStockFIFO(client, partId, part.quantity);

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

            // Update parts stock_quantity (only if it won't go negative)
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
              console.log(`   ⚠️  Insufficient stock for ${partData.part_name}. Available: ${stockCheck.rows[0].stock_quantity}, Needed: ${part.quantity}`);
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

        // ── 4. Create Service Record ────────────────────────────────────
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

        // ── 5. Create Service Parts Records ─────────────────────────────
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

      // ── Summary ──────────────────────────────────────────────────────
      console.log('\n' + '='.repeat(70));
      console.log('✨ Pwani Oil service records seeded successfully!\n');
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
