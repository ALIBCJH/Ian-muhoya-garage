/**
 * Auto Cleanup Script: Remove newest DeKUT organization
 * 
 * Automatically keeps the oldest DeKUT org and deletes the newest one,
 * moving all vehicles to the older organization.
 */

const db = require('./config/database');

const cleanup = async () => {
  console.log('\n🧹 Auto DeKUT Duplicate Cleanup\n');
  console.log('='.repeat(70));

  try {
    await db.transaction(async (client) => {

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
        return;
      }

      if (orgsResult.rows.length === 1) {
        console.log('   ✅ Only one DeKUT organization found - no duplicates!');
        console.log(`      ID: ${orgsResult.rows[0].id}`);
        console.log(`      Name: ${orgsResult.rows[0].name}`);
        console.log(`      Vehicles: ${orgsResult.rows[0].vehicle_count}`);
        return;
      }

      // Keep the oldest (first), delete the rest
      const keepOrg = orgsResult.rows[0];  // Oldest
      const deleteOrgs = orgsResult.rows.slice(1);  // All newer ones

      console.log(`   Found ${orgsResult.rows.length} organizations:\n`);
      orgsResult.rows.forEach((org, idx) => {
        const status = idx === 0 ? '✅ KEEPING' : '❌ DELETING';
        console.log(`   ${status}`);
        console.log(`      ID: ${org.id}`);
        console.log(`      Name: ${org.name}`);
        console.log(`      Contact: ${org.contact_person || 'N/A'}`);
        console.log(`      Phone: ${org.phone || 'N/A'}`);
        console.log(`      Vehicles: ${org.vehicle_count}`);
        console.log(`      Created: ${org.created_at}`);
        console.log('');
      });

      // ── 2. Merge and delete ──────────────────────────────────────────────
      console.log('='.repeat(70));
      console.log('\n2️⃣  Cleaning up duplicates...\n');

      let totalVehiclesMoved = 0;

      for (const delOrg of deleteOrgs) {
        // Move vehicles to the kept organization
        const updateResult = await client.query(
          `UPDATE vehicles SET organization_id = $1 WHERE organization_id = $2`,
          [keepOrg.id, delOrg.id]
        );

        totalVehiclesMoved += updateResult.rowCount;
        console.log(`   📦 Moved ${updateResult.rowCount} vehicle(s) from "${delOrg.name}" (ID: ${delOrg.id})`);

        // Delete the duplicate organization
        await client.query(`DELETE FROM organizations WHERE id = $1`, [delOrg.id]);
        console.log(`   🗑️  Deleted organization: "${delOrg.name}" (ID: ${delOrg.id})\n`);
      }

      console.log('='.repeat(70));
      console.log('✨ Cleanup complete!\n');
      console.log(`   ✅ Kept: "${keepOrg.name}" (ID: ${keepOrg.id})`);
      console.log(`   ❌ Deleted: ${deleteOrgs.length} duplicate(s)`);
      console.log(`   📦 Total vehicles moved: ${totalVehiclesMoved}`);
      console.log('='.repeat(70) + '\n');
    });

    process.exit(0);
  } catch (err) {
    console.error('\n❌ Cleanup failed:', err.message);
    console.error(err.stack);
    process.exit(1);
  }
};

cleanup();
