/**
 * seedParts.js
 * 
 * Seeds parts and their initial stock batches into the DB.
 * 
 * HOW TO USE:
 *   1. Edit the PARTS array below with your actual parts
 *   2. Run: node seedParts.js
 * 
 * FIELDS:
 *   part_name          - Name of the part (required)
 *   part_code          - Unique code (required)
 *   description        - Optional description
 *   part_type          - 'solid' or 'liquid'
 *   buying_price       - Cost per unit/litre (required)
 *   selling_price_min  - Selling price for clients (required)
 *   selling_price_max  - Selling price for organizations
 *   reorder_level      - Alert when stock drops below this (solid only)
 * 
 *   -- Batch (stock entry) fields --
 *   stock_quantity     - How many units you have now (solid parts)
 *   litres             - How many litres you have now (liquid parts)
 *   supplier_name      - Who you bought from
 *   date_of_purchase   - Date you bought it (YYYY-MM-DD)
 *   payment_method     - 'Mpesa', 'Bank', or 'Credit'
 *   transaction_code   - Mpesa/bank reference (optional)
 */

require('dotenv').config();
const { Pool } = require('pg');

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: { rejectUnauthorized: false }
});

// ─────────────────────────────────────────────────────────────────
// EDIT THIS LIST WITH YOUR ACTUAL PARTS
// ─────────────────────────────────────────────────────────────────
const PARTS = [
  // ── SOLID PARTS ──────────────────────────────────────────────
  {
    part_name: 'Oil Filter',
    part_code: 'OF-001',
    description: 'Standard oil filter - petrol engines',
    part_type: 'solid',
    buying_price: 350,
    selling_price_min: 550,
    selling_price_max: 650,
    reorder_level: 5,
    stock_quantity: 20,
    supplier_name: 'AutoParts Kenya Ltd',
    date_of_purchase: '2026-01-10',
    payment_method: 'Mpesa',
    transaction_code: 'QHJ7890KL',
  },
  {
    part_name: 'Front Brake Pads',
    part_code: 'BP-F01',
    description: 'Front brake pads - Toyota/Nissan',
    part_type: 'solid',
    buying_price: 800,
    selling_price_min: 1200,
    selling_price_max: 1500,
    reorder_level: 4,
    stock_quantity: 20,
    supplier_name: 'Brakes & More Ltd',
    date_of_purchase: '2026-01-15',
    payment_method: 'Bank',
    transaction_code: 'TRF-20260115',
  },
  {
    part_name: 'Rear Brake Pads',
    part_code: 'BP-R01',
    description: 'Rear brake pads - Toyota/Nissan',
    part_type: 'solid',
    buying_price: 750,
    selling_price_min: 1100,
    selling_price_max: 1400,
    reorder_level: 4,
    stock_quantity: 15,
    supplier_name: 'Brakes & More Ltd',
    date_of_purchase: '2026-01-15',
    payment_method: 'Bank',
    transaction_code: 'TRF-20260115',
  },
  {
    part_name: 'Air Filter',
    part_code: 'AF-001',
    description: 'Engine air filter',
    part_type: 'solid',
    buying_price: 400,
    selling_price_min: 650,
    selling_price_max: 750,
    reorder_level: 5,
    stock_quantity: 15,
    supplier_name: 'AutoParts Kenya Ltd',
    date_of_purchase: '2026-02-01',
    payment_method: 'Mpesa',
    transaction_code: 'QHJ1234AB',
  },
  {
    part_name: 'Spark Plugs',
    part_code: 'SP-001',
    description: 'NGK spark plugs - set of 4',
    part_type: 'solid',
    buying_price: 600,
    selling_price_min: 900,
    selling_price_max: 1100,
    reorder_level: 4,
    stock_quantity: 20,
    supplier_name: 'AutoParts Kenya Ltd',
    date_of_purchase: '2026-02-01',
    payment_method: 'Mpesa',
    transaction_code: 'QHJ5678CD',
  },

  // ── LIQUID PARTS ─────────────────────────────────────────────
  {
    part_name: 'Engine Oil 15W40',
    part_code: 'EO-15W40',
    description: 'Petrol engine oil 15W40',
    part_type: 'liquid',
    buying_price: 500,
    selling_price_min: 700,
    selling_price_max: 800,
    litres: 20,
    supplier_name: 'CFAO Toyota Kenya',
    date_of_purchase: '2026-01-07',
    payment_method: 'Bank',
    transaction_code: 'TRF-20260107',
  },
  {
    part_name: 'Brake Fluid DOT4',
    part_code: 'BF-DOT4',
    description: 'DOT4 brake fluid',
    part_type: 'liquid',
    buying_price: 350,
    selling_price_min: 550,
    selling_price_max: 650,
    litres: 10,
    supplier_name: 'AutoParts Kenya Ltd',
    date_of_purchase: '2026-02-05',
    payment_method: 'Mpesa',
    transaction_code: 'QHJ9012EF',
  },
  {
    part_name: 'Coolant',
    part_code: 'CL-001',
    description: 'Radiator coolant / antifreeze',
    part_type: 'liquid',
    buying_price: 400,
    selling_price_min: 600,
    selling_price_max: 700,
    litres: 15,
    supplier_name: 'AutoParts Kenya Ltd',
    date_of_purchase: '2026-02-05',
    payment_method: 'Mpesa',
    transaction_code: 'QHJ3456GH',
  },
];
// ─────────────────────────────────────────────────────────────────

const generateBatchNumber = () => {
  const date = new Date().toISOString().split('T')[0];
  const random = Math.random().toString(36).substr(2, 5).toUpperCase();
  return `BATCH-${date}-${random}`;
};

async function seedParts() {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    console.log(`\n🌱 Seeding ${PARTS.length} parts...\n`);

    for (const part of PARTS) {
      // Check if part_code already exists
      const existing = await client.query(
        'SELECT id, part_name FROM parts WHERE LOWER(part_code) = LOWER($1)',
        [part.part_code]
      );

      if (existing.rows.length > 0) {
        console.log(`  ⚠️  Skipped (already exists): ${part.part_name} [${part.part_code}]`);
        continue;
      }

      const qty = part.part_type === 'liquid' ? (part.litres || 0) : (part.stock_quantity || 0);

      // Insert part
      const partRes = await client.query(`
        INSERT INTO parts (
          part_name, part_code, description, buying_price,
          selling_price_min, selling_price_max,
          stock_quantity, reorder_level, part_type, litres
        )
        VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
        RETURNING id
      `, [
        part.part_name,
        part.part_code,
        part.description || null,
        part.buying_price,
        part.selling_price_min,
        part.selling_price_max || null,
        part.part_type === 'liquid' ? null : qty,
        part.part_type === 'liquid' ? null : (part.reorder_level || 10),
        part.part_type,
        part.part_type === 'liquid' ? qty : null,
      ]);

      const partId = partRes.rows[0].id;

      // Insert initial batch
      if (qty > 0) {
        await client.query(`
          INSERT INTO part_batches (
            part_id, batch_number, quantity_received, quantity_remaining,
            buying_price, supplier_name, date_of_purchase,
            payment_method, transaction_code, notes
          )
          VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
        `, [
          partId,
          generateBatchNumber(),
          qty,
          qty,
          part.buying_price,
          part.supplier_name || null,
          part.date_of_purchase || new Date().toISOString().split('T')[0],
          part.payment_method || null,
          part.transaction_code || null,
          'Initial stock',
        ]);
      }

      console.log(`  ✅ ${part.part_name} [${part.part_code}] — ${qty} ${part.part_type === 'liquid' ? 'L' : 'pcs'} @ KSh ${part.buying_price}`);
    }

    await client.query('COMMIT');

    // Summary
    const summary = await pool.query(`
      SELECT 
        (SELECT COUNT(*) FROM parts) as total_parts,
        (SELECT COUNT(*) FROM part_batches) as total_batches,
        (SELECT COUNT(*) FROM parts WHERE part_type = 'solid') as solid_parts,
        (SELECT COUNT(*) FROM parts WHERE part_type = 'liquid') as liquid_parts
    `);
    const s = summary.rows[0];
    console.log(`
─────────────────────────────────
✅ Seed complete!
   Total parts:   ${s.total_parts}
   Solid parts:   ${s.solid_parts}
   Liquid parts:  ${s.liquid_parts}
   Batches:       ${s.total_batches}
─────────────────────────────────
`);
  } catch (err) {
    await client.query('ROLLBACK');
    console.error('\n❌ Seed failed:', err.message);
  } finally {
    client.release();
    pool.end();
  }
}

seedParts();
