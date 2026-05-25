/**
 * Wipe script — clears all service and parts data.
 * KEEPS: organizations, vehicles, clients, expenses, users, activity_logs, other_services
 * WIPES: service_parts, service_records, service_repairs, service_expenses,
 *        part_batches, parts, invoice_items, invoices, quotation_items, quotations
 *
 * Run: node wipeServicesAndParts.js
 * Add --confirm to actually execute (dry-run by default)
 */

const db = require('./config/database');

const DRY_RUN = !process.argv.includes('--confirm');

// Order matters — child tables before parent tables
const WIPE_ORDER = [
  'service_parts',
  'service_repairs',
  'service_expenses',
  'service_records',
  'part_batches',
  'parts',
  'invoice_items',
  'invoices',
  'quotation_items',
  'quotations',
];

async function wipe() {
  console.log('\n' + '='.repeat(60));
  console.log('  WIPE SCRIPT — Services & Parts');
  console.log('='.repeat(60));

  if (DRY_RUN) {
    console.log('\n  ⚠️  DRY RUN — nothing will be deleted.');
    console.log('  Run with --confirm to actually wipe.\n');
  } else {
    console.log('\n  🔴 LIVE RUN — data WILL be deleted.\n');
  }

  try {
    await db.wakeUpDatabase();

    // Show current counts before wiping
    console.log('Current row counts:\n');
    for (const table of WIPE_ORDER) {
      const res = await db.query(`SELECT COUNT(*) FROM ${table}`);
      console.log(`  ${table.padEnd(25)} ${res.rows[0].count} rows`);
    }

    if (DRY_RUN) {
      console.log('\n  ✅ Dry run complete. No changes made.');
      console.log('  Run with --confirm to execute.\n');
      return;
    }

    // Execute wipe in a transaction
    console.log('\nWiping tables...\n');
    await db.transaction(async (client) => {
      for (const table of WIPE_ORDER) {
        const res = await client.query(`DELETE FROM ${table}`);
        console.log(`  ✅ ${table.padEnd(25)} deleted ${res.rowCount} rows`);
      }
    });

    // Verify
    console.log('\nVerifying — all counts should be 0:\n');
    for (const table of WIPE_ORDER) {
      const res = await db.query(`SELECT COUNT(*) FROM ${table}`);
      const count = res.rows[0].count;
      const icon = count === '0' ? '✅' : '❌';
      console.log(`  ${icon} ${table.padEnd(25)} ${count} rows`);
    }

    // Show what was preserved
    const kept = ['organizations', 'vehicles', 'clients', 'expenses', 'users'];
    console.log('\nPreserved tables:\n');
    for (const table of kept) {
      const res = await db.query(`SELECT COUNT(*) FROM ${table}`);
      console.log(`  ✅ ${table.padEnd(25)} ${res.rows[0].count} rows kept`);
    }

    console.log('\n' + '='.repeat(60));
    console.log('  Wipe complete. Ready for fresh seeding.');
    console.log('='.repeat(60) + '\n');

  } catch (err) {
    console.error('\n❌ Error:', err.message);
    process.exit(1);
  } finally {
    await db.pool.end();
  }
}

wipe();
