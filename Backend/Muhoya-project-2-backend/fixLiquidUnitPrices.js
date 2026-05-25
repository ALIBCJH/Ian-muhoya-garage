/**
 * Fix liquid parts (oils/coolant) where the Excel line total was stored
 * as unit_price instead of the per-unit price.
 *
 * Root cause: seed scripts had selling = line_total, and the INSERT stored
 * that value as unit_price, then computed subtotal = unit_price * quantity,
 * resulting in subtotals that are (quantity)x too high.
 *
 * Correction:
 *   new_unit_price = old_unit_price / quantity
 *   new_subtotal   = old_unit_price  (the original line total)
 *
 * Run in DRY-RUN mode:
 *   node fixLiquidUnitPrices.js
 *
 * Run to apply changes:
 *   node fixLiquidUnitPrices.js --execute
 */

const { Pool } = require('pg');
require('dotenv').config();

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: { rejectUnauthorized: false },
});

// sp_id list — all liquid (oil/coolant) service_parts rows where the seed
// stored the Excel line total as unit_price (all orgs except Spread Masters).
// Determined by cross-referencing seed scripts against db diagnostic output.
const LIQUID_SP_IDS = [
  85,  // NYEWASCO Jan  - TOYOTA ENGINE OIL    qty=4   up=2600  → 650  sub=10400  → 2600
  90,  // NYEWASCO Jan  - SYNTHETIC ENGINE OIL qty=7.5 up=8250  → 1100 sub=61875  → 8250
  111, // PINE FROST Jan - SHELL ENGINE OIL    qty=4   up=2600  → 650  sub=10400  → 2600
  119, // PINE FROST Jan - DIESEL SHELL EO     qty=7.5 up=6000  → 800  sub=45000  → 6000
  126, // PWANI OIL Jan  - ENGINE OIL          qty=4   up=2600  → 650  sub=10400  → 2600
  131, // PWANI OIL Jan  - ENGINE OIL          qty=4   up=2600  → 650  sub=10400  → 2600
  136, // TRUFOODS Jan   - ENGINE OIL          qty=4   up=2600  → 650  sub=10400  → 2600
  151, // WALK-IN Feb    - TOYOTA ENGINE OIL   qty=7   up=3850  → 550  sub=26950  → 3850
  156, // WALK-IN Feb    - CASTROL ENGINE OIL  qty=4   up=2000  → 500  sub=8000   → 2000
  170, // WALK-IN Mar    - TOYOTA ENGINE OIL   qty=4   up=2400  → 600  sub=9600   → 2400
  178, // WALK-IN Mar    - TOYOTA ENGINE OIL   qty=6   up=3360  → 560  sub=20160  → 3360
  191, // TRUFOODS Feb   - TOYOTA ENGINE OIL   qty=4   up=2600  → 650  sub=10400  → 2600
  200, // TRUFOODS Mar   - TOYOTA ENGINE OIL   qty=4   up=2600  → 650  sub=10400  → 2600
  206, // TRUFOODS Apr   - TOYOTA CVT GEAR OIL qty=4   up=6000  → 1500 sub=24000  → 6000
  212, // TRUFOODS Apr   - ENGINE COOLANT      qty=5   up=1750  → 350  sub=8750   → 1750
  213, // PWANI OIL Feb  - TOYOTA ENGINE OIL   qty=4   up=2600  → 650  sub=10400  → 2600
  230, // PWANI OIL Feb  - TOYOTA ENGINE OIL   qty=4   up=2600  → 650  sub=10400  → 2600
  237, // PWANI OIL Feb  - TOYOTA ENGINE OIL   qty=4   up=2600  → 650  sub=10400  → 2600
  251, // PWANI OIL Mar  - TOYOTA ENGINE OIL   qty=4   up=2600  → 650  sub=10400  → 2600
  261, // PWANI OIL Apr  - TOYOTA ENGINE OIL   qty=4   up=2600  → 650  sub=10400  → 2600
  266, // PWANI OIL Apr  - TOYOTA ENGINE OIL   qty=4   up=2600  → 650  sub=10400  → 2600
  279, // PWANI OIL Apr  - TOYOTA ENGINE OIL   qty=4   up=2600  → 650  sub=10400  → 2600
  288, // PINE FROST Feb - TOYOTA ENGINE OIL   qty=4   up=2600  → 650  sub=10400  → 2600
  293, // PINE FROST Mar - DIESEL SHELL EO     qty=7   up=6000  → 857  sub=42000  → 6000
  300, // PINE FROST Mar - TOYOTA DIESEL EO    qty=5.5 up=5440  → 989  sub=29920  → 5440
  307, // PINE FROST Apr - TOYOTA ENGINE OIL   qty=7.5 up=6000  → 800  sub=45000  → 6000
  315, // NYEWASCO Mar   - DIESEL TOYOTA EO    qty=8   up=6850  → 856  sub=54800  → 6850
  322, // NYEWASCO Apr   - DIESEL TOYOTA EO    qty=8   up=5905  → 738  sub=47240  → 5905
  328, // NYEWASCO Apr   - TOYOTA ENGINE OIL   qty=5.5 up=4700  → 855  sub=25850  → 4700
  334, // NYEWASCO Apr   - SYNTHETIC ENGINE OIL qty=7.5 up=8250 → 1100 sub=61875  → 8250
];

async function main() {
  const dryRun = !process.argv.includes('--execute');

  if (dryRun) {
    console.log('=== DRY RUN MODE (pass --execute to apply) ===\n');
  } else {
    console.log('=== EXECUTE MODE — changes will be committed ===\n');
  }

  // 1. Fetch current state
  const current = await pool.query(
    `SELECT sp.id, sp.service_id, p.part_name, sp.quantity,
            sp.unit_price, sp.subtotal, sp.buying_price,
            sr.parts_total, sr.labour_cost, sr.total_amount,
            COALESCE(o.name, c.name, 'Walk-in') AS owner,
            v.registration_number, sr.service_date
     FROM service_parts sp
     JOIN parts p ON sp.part_id = p.id
     JOIN service_records sr ON sp.service_id = sr.id
     JOIN vehicles v ON sr.vehicle_id = v.id
     LEFT JOIN organizations o ON v.organization_id = o.id
     LEFT JOIN clients c ON v.client_id = c.id
     WHERE sp.id = ANY($1::int[])
     ORDER BY sr.service_date, sp.service_id, sp.id`,
    [LIQUID_SP_IDS]
  );

  let totalOverstatement = 0;
  const affectedServiceIds = new Set();

  console.log('CHANGES TO service_parts:\n');
  console.log(
    ['sp_id', 'svc_id', 'part_name', 'qty', 'old_unit_price', 'new_unit_price', 'old_subtotal', 'new_subtotal', 'owner', 'vehicle', 'date'].join(' | ')
  );
  console.log('-'.repeat(150));

  for (const row of current.rows) {
    const newUnitPrice = parseFloat(row.unit_price) / parseFloat(row.quantity);
    const newSubtotal = parseFloat(row.unit_price); // old unit_price = correct line total
    const overstatement = parseFloat(row.subtotal) - newSubtotal;
    totalOverstatement += overstatement;
    affectedServiceIds.add(row.service_id);

    console.log(
      [
        row.id,
        row.service_id,
        row.part_name.padEnd(30),
        row.quantity,
        row.unit_price,
        newUnitPrice.toFixed(2),
        row.subtotal,
        newSubtotal.toFixed(2),
        row.owner,
        row.registration_number,
        new Date(row.service_date).toISOString().slice(0, 10),
      ].join(' | ')
    );
  }

  console.log(`\nTotal overstatement across ${current.rowCount} rows: KES ${totalOverstatement.toLocaleString()}`);
  console.log(`Affected service_records: ${affectedServiceIds.size}`);

  if (dryRun) {
    console.log('\n=== DRY RUN COMPLETE — no changes made ===');
    await pool.end();
    return;
  }

  // 2. Apply in a transaction
  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    // Fix service_parts — PostgreSQL evaluates SET expressions using old row values
    const fixParts = await client.query(
      `UPDATE service_parts
       SET unit_price = unit_price / quantity,
           subtotal   = unit_price
       WHERE id = ANY($1::int[])
       RETURNING id, service_id, quantity, unit_price AS new_unit_price, subtotal AS new_subtotal`,
      [LIQUID_SP_IDS]
    );
    console.log(`\nUpdated ${fixParts.rowCount} service_parts rows.`);

    // Recompute service_records.parts_total and total_amount for affected services
    const fixServices = await client.query(
      `UPDATE service_records sr
       SET parts_total  = sub.new_parts_total,
           total_amount = sr.labour_cost + sub.new_parts_total
       FROM (
         SELECT service_id, SUM(subtotal) AS new_parts_total
         FROM service_parts
         WHERE service_id = ANY($1::int[])
         GROUP BY service_id
       ) sub
       WHERE sr.id = sub.service_id
       RETURNING sr.id, sr.parts_total, sr.total_amount`,
      [[...affectedServiceIds]]
    );
    console.log(`Updated ${fixServices.rowCount} service_records rows.`);

    // Fix NULL buying_prices using parts.buying_price as fallback
    const fixBuying = await client.query(
      `UPDATE service_parts sp
       SET buying_price = p.buying_price
       FROM parts p
       WHERE sp.part_id = p.id
         AND sp.buying_price IS NULL
         AND p.buying_price IS NOT NULL
       RETURNING sp.id`
    );
    console.log(`Fixed ${fixBuying.rowCount} NULL buying_price rows.`);

    await client.query('COMMIT');
    console.log('\n=== CHANGES COMMITTED SUCCESSFULLY ===');
  } catch (err) {
    await client.query('ROLLBACK');
    console.error('\n❌ ERROR — transaction rolled back:', err.message);
    throw err;
  } finally {
    client.release();
  }

  await pool.end();
}

main().catch((e) => {
  console.error(e.message);
  process.exit(1);
});
