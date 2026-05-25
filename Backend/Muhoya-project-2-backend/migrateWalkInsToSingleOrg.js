const db = require('./config/database');

// Fleet organizations to keep as-is — everything else is a walk-in client
const FLEET_ORG_PATTERNS = [
  '%trufoods%',
  '%pwani oil%',
  '%pine frost%',
  '%nyewasco%',
  '%dedan kimathi%',
  '%maguna%',
];

const WALK_IN_ORG_NAME = 'Walk-in Client';

async function migrateWalkInsToSingleOrg() {
  console.log('🔄 Consolidating walk-in client orgs into single "Walk-in Client" org');
  console.log('='.repeat(70));

  try {
    console.log('\n🔌 Waking up database connection...');
    await db.wakeUpDatabase(5);

    // 1. Find or create the single "Walk-in Client" org
    let walkInOrgResult = await db.query(
      `SELECT id, name FROM organizations WHERE LOWER(name) = LOWER($1)`,
      [WALK_IN_ORG_NAME]
    );

    let walkInOrgId;
    if (walkInOrgResult.rows.length === 0) {
      const created = await db.query(
        `INSERT INTO organizations (name, contact_person) VALUES ($1, $2) RETURNING id`,
        [WALK_IN_ORG_NAME, WALK_IN_ORG_NAME]
      );
      walkInOrgId = created.rows[0].id;
      console.log(`\n✅ Created "Walk-in Client" org (ID: ${walkInOrgId})`);
    } else {
      walkInOrgId = walkInOrgResult.rows[0].id;
      console.log(`\n✅ Found "Walk-in Client" org (ID: ${walkInOrgId})`);
    }

    // 2. Fetch all orgs EXCEPT fleet orgs and the walk-in target org
    const allOrgsResult = await db.query(`SELECT id, name FROM organizations`);
    const allOrgs = allOrgsResult.rows;

    const fleetOrgIds = new Set();
    fleetOrgIds.add(walkInOrgId);

    for (const org of allOrgs) {
      const nameLower = org.name.toLowerCase();
      const isFleet = FLEET_ORG_PATTERNS.some(pattern => {
        const p = pattern.replace(/%/g, '');
        return nameLower.includes(p);
      });
      if (isFleet) fleetOrgIds.add(org.id);
    }

    const walkInOrgs = allOrgs.filter(org => !fleetOrgIds.has(org.id));

    if (walkInOrgs.length === 0) {
      console.log('\n✅ No individual walk-in orgs found to migrate. Already clean.');
      return;
    }

    console.log(`\nFound ${walkInOrgs.length} individual walk-in org(s) to consolidate:\n`);
    walkInOrgs.forEach(org => console.log(`   • "${org.name}" (ID: ${org.id})`));

    let vehiclesMoved = 0;
    let orgsDeleted = 0;

    // 3. For each walk-in org: move vehicles, then delete the org
    for (const org of walkInOrgs) {
      // Move all vehicles to the walk-in org
      const moveResult = await db.query(
        `UPDATE vehicles SET organization_id = $1 WHERE organization_id = $2`,
        [walkInOrgId, org.id]
      );
      vehiclesMoved += moveResult.rowCount;

      // Delete the now-empty org
      await db.query(`DELETE FROM organizations WHERE id = $1`, [org.id]);
      orgsDeleted++;

      console.log(`   ✅ "${org.name}" — moved ${moveResult.rowCount} vehicle(s), org deleted`);
    }

    console.log('\n' + '='.repeat(70));
    console.log('✅ MIGRATION COMPLETE');
    console.log('='.repeat(70));
    console.log(`   Orgs consolidated: ${orgsDeleted}`);
    console.log(`   Vehicles moved:    ${vehiclesMoved}`);
    console.log(`   All walk-in clients now under: "${WALK_IN_ORG_NAME}" (ID: ${walkInOrgId})`);
    console.log('='.repeat(70));

  } catch (error) {
    console.error('\n❌ Error:', error.message);
    console.error(error.stack);
  } finally {
    await db.pool.end();
  }
}

migrateWalkInsToSingleOrg();
