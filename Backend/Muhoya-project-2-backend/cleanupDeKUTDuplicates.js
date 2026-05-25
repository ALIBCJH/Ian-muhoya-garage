/**
 * Cleanup Script: Remove duplicate DeKUT organizations
 * 
 * This script will:
 * 1. Show all DeKUT-related organizations
 * 2. Let you choose which one to keep
 * 3. Merge vehicles/data into the kept org
 * 4. Delete the duplicate org
 */

const db = require('./config/database');
const readline = require('readline');

const rl = readline.createInterface({
  input: process.stdin,
  output: process.stdout
});

const question = (query) => new Promise((resolve) => rl.question(query, resolve));

const cleanup = async () => {
  console.log('\n🧹 DeKUT Duplicate Cleanup Tool\n');
  console.log('='.repeat(70));

  try {
    const client = await db.pool.connect();

    try {
      // ── 1. Find all DeKUT organizations ──────────────────────────────────
      console.log('\n1️⃣  Finding DeKUT organizations...\n');

      const orgsResult = await client.query(`
        SELECT o.id, o.name, o.contact_person, o.phone, o.created_at,
               COUNT(v.id) as vehicle_count
        FROM organizations o
        LEFT JOIN vehicles v ON v.organization_id = o.id
        WHERE LOWER(o.name) LIKE '%dedan%' OR LOWER(o.name) LIKE '%kimathi%' OR LOWER(o.name) LIKE '%dekut%'
        GROUP BY o.id, o.name, o.contact_person, o.phone, o.created_at
        ORDER BY o.created_at ASC
      `);

      if (orgsResult.rows.length === 0) {
        console.log('   ✅ No DeKUT organizations found.');
        process.exit(0);
      }

      if (orgsResult.rows.length === 1) {
        console.log('   ✅ Only one DeKUT organization found - no duplicates!');
        console.log(`      ID: ${orgsResult.rows[0].id}`);
        console.log(`      Name: ${orgsResult.rows[0].name}`);
        console.log(`      Vehicles: ${orgsResult.rows[0].vehicle_count}`);
        process.exit(0);
      }

      console.log(`   Found ${orgsResult.rows.length} organizations:\n`);
      orgsResult.rows.forEach((org, idx) => {
        console.log(`   [${idx + 1}] ID: ${org.id}`);
        console.log(`       Name: ${org.name}`);
        console.log(`       Contact: ${org.contact_person || 'N/A'}`);
        console.log(`       Phone: ${org.phone || 'N/A'}`);
        console.log(`       Vehicles: ${org.vehicle_count}`);
        console.log(`       Created: ${org.created_at}`);
        console.log('');
      });

      // ── 2. Ask which to keep ─────────────────────────────────────────────
      console.log('='.repeat(70));
      const keepChoice = await question('\nWhich organization do you want to KEEP? (enter number): ');
      const keepIndex = parseInt(keepChoice) - 1;

      if (keepIndex < 0 || keepIndex >= orgsResult.rows.length) {
        console.log('❌ Invalid choice. Exiting.');
        process.exit(1);
      }

      const keepOrg = orgsResult.rows[keepIndex];
      const deleteOrgs = orgsResult.rows.filter((_, idx) => idx !== keepIndex);

      console.log(`\n✅ Will keep: ${keepOrg.name} (ID: ${keepOrg.id})`);
      console.log(`❌ Will delete: ${deleteOrgs.map(o => `${o.name} (ID: ${o.id})`).join(', ')}`);

      const confirm = await question('\nProceed with cleanup? (yes/no): ');
      if (confirm.toLowerCase() !== 'yes') {
        console.log('❌ Cancelled. No changes made.');
        process.exit(0);
      }

      // ── 3. Merge and delete ──────────────────────────────────────────────
      console.log('\n3️⃣  Cleaning up duplicates...\n');

      await client.query('BEGIN');

      try {
        for (const delOrg of deleteOrgs) {
          // Move vehicles to the kept organization
          const updateResult = await client.query(
            `UPDATE vehicles SET organization_id = $1 WHERE organization_id = $2`,
            [keepOrg.id, delOrg.id]
          );

          console.log(`   📦 Moved ${updateResult.rowCount} vehicle(s) from org ${delOrg.id} to ${keepOrg.id}`);

          // Delete the duplicate organization
          await client.query(`DELETE FROM organizations WHERE id = $1`, [delOrg.id]);
          console.log(`   🗑️  Deleted organization: ${delOrg.name} (ID: ${delOrg.id})`);
        }

        await client.query('COMMIT');

        console.log('\n' + '='.repeat(70));
        console.log('✨ Cleanup complete!');
        console.log('='.repeat(70));
        console.log(`   Kept: ${keepOrg.name} (ID: ${keepOrg.id})`);
        console.log(`   Deleted: ${deleteOrgs.length} duplicate(s)`);
        console.log('='.repeat(70) + '\n');

      } catch (err) {
        await client.query('ROLLBACK');
        throw err;
      }

    } finally {
      client.release();
      rl.close();
    }

    process.exit(0);
  } catch (err) {
    console.error('\n❌ Cleanup failed:', err.message);
    console.error(err.stack);
    rl.close();
    process.exit(1);
  }
};

cleanup();
