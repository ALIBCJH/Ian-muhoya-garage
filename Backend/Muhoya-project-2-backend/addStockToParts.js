/**
 * Quick Fix: Add Stock to Existing Parts
 * 
 * This script adds stock batches to parts that have insufficient stock
 */

const db = require('./config/database');

const addStock = async () => {
  console.log('\n📦 Adding stock to existing parts...\n');
  console.log('='.repeat(70));

  try {
    await db.transaction(async (client) => {

      // Get all parts with low or zero stock
      const partsResult = await client.query(`
        SELECT p.id, p.part_code, p.part_name, p.buying_price, p.stock_quantity, p.part_type, p.litres,
               COALESCE(SUM(pb.quantity_remaining), 0) as batch_stock
        FROM parts p
        LEFT JOIN part_batches pb ON p.id = pb.part_id
        WHERE p.part_code LIKE 'PRT-%'
        GROUP BY p.id, p.part_code, p.part_name, p.buying_price, p.stock_quantity, p.part_type, p.litres
        HAVING COALESCE(SUM(pb.quantity_remaining), 0) < 10
        ORDER BY p.part_code
      `);

      console.log(`\nFound ${partsResult.rows.length} parts with low stock:\n`);

      let partsUpdated = 0;

      for (const part of partsResult.rows) {
        // Calculate quantity to add
        const currentStock = parseFloat(part.batch_stock) || 0;
        const targetStock = 50; // Target 50 units/litres
        let qtyToAdd = targetStock - currentStock;

        if (qtyToAdd <= 0) continue;

        // Round up for solid parts (must be whole numbers)
        if (part.part_type === 'solid') {
          qtyToAdd = Math.ceil(qtyToAdd);
        }

        // Use buying price or default to 100 if zero
        const buyingPrice = part.buying_price > 0 ? part.buying_price : 100;

        // Create new batch
        const batchNumber = `BATCH-${part.part_code}-RESTOCK-${new Date().toISOString().split('T')[0]}`;
        
        await client.query(`
          INSERT INTO part_batches (
            part_id, batch_number, quantity_received, quantity_remaining,
            buying_price, supplier_name, date_of_purchase, payment_method, notes
          )
          VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
        `, [
          part.id,
          batchNumber,
          qtyToAdd,
          qtyToAdd,
          buyingPrice,
          'Restock Supplier',
          '2025-07-01', // Earlier date
          'cash',
          'Restock for historical services',
        ]);

        // Note: parts.stock_quantity will be updated automatically by trigger

        console.log(`✅ ${part.part_code} - ${part.part_name}`);
        console.log(`   Added: ${qtyToAdd} ${part.part_type} | New total: ${currentStock + qtyToAdd}`);
        console.log('');

        partsUpdated++;
      }

      console.log('='.repeat(70));
      console.log(`✨ Stock added to ${partsUpdated} parts!\n`);
    });

    process.exit(0);
  } catch (err) {
    console.error('\n❌ Failed:', err.message);
    console.error(err.stack);
    process.exit(1);
  }
};

addStock();
