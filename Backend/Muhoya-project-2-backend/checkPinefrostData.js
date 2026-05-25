/**
 * Check Pinefrost Data in Database
 * 
 * Checks if Pinefrost organization, vehicles, and parts already exist
 */

const db = require('./config/database');

const PINEFROST_VEHICLES = [
  'KDG 826N',  // Toyota Hiace 9L
  'KDH 825Y',  // Probox New
  'KDP 653X',  // FAW Lorry
  'KDT 476Q',  // Probox New
  'KCR 179N',  // Isuzu D-Max Single Cab
  'KDJ 425A',  // Probox New
  'KCZ 083Z',  // Isuzu NQR
];

const check = async () => {
  console.log('\n🔍 Checking Pinefrost Data in Database\n');
  console.log('='.repeat(70));

  try {
    // Check organization
    console.log('\n1️⃣  ORGANIZATION');
    const orgResult = await db.query(
      `SELECT id, name FROM organizations WHERE LOWER(name) LIKE '%pinefrost%'`
    );

    if (orgResult.rows.length > 0) {
      console.log(`   ✅ Found: ${orgResult.rows[0].name} (ID: ${orgResult.rows[0].id})`);
    } else {
      console.log('   ❌ Not found: Pinefrost organization does not exist');
    }

    // Check vehicles
    console.log('\n2️⃣  VEHICLES');
    for (const regNo of PINEFROST_VEHICLES) {
      const vResult = await db.query(
        `SELECT v.id, v.registration_number, v.make_model, o.name as org_name
         FROM vehicles v
         LEFT JOIN organizations o ON v.organization_id = o.id
         WHERE v.registration_number = $1`,
        [regNo]
      );

      if (vResult.rows.length > 0) {
        const v = vResult.rows[0];
        console.log(`   ✅ ${v.registration_number} - ${v.make_model} (Org: ${v.org_name || 'None'})`);
      } else {
        console.log(`   ❌ ${regNo} - Not found`);
      }
    }

    // Check parts specific to Pinefrost data
    console.log('\n3️⃣  PARTS (Sample from Pinefrost sheet)');
    const pinefrostParts = [
      'DIESEL SHELL ENGINE OIL',
      'FRONT BRAKE ROTORS/DISCS',
      'FRONT STABILIZER BUSHES',
      'WATER SEPERATOR',
      'STARTER MOTOR',
      'HALF SHAFT',
    ];

    for (const partName of pinefrostParts) {
      const pResult = await db.query(
        `SELECT id, part_name, part_code FROM parts 
         WHERE LOWER(part_name) LIKE LOWER($1)`,
        [`%${partName}%`]
      );

      if (pResult.rows.length > 0) {
        console.log(`   ✅ ${pResult.rows[0].part_name} (${pResult.rows[0].part_code})`);
      } else {
        console.log(`   ❌ ${partName} - Not found`);
      }
    }

    // Check service records for Pinefrost vehicles
    console.log('\n4️⃣  SERVICE RECORDS');
    const serviceResult = await db.query(
      `SELECT COUNT(*) as count, v.registration_number
       FROM service_records sr
       JOIN vehicles v ON sr.vehicle_id = v.id
       WHERE v.registration_number = ANY($1)
       GROUP BY v.registration_number
       ORDER BY v.registration_number`,
      [PINEFROST_VEHICLES]
    );

    if (serviceResult.rows.length > 0) {
      console.log('   Service records found:');
      serviceResult.rows.forEach(row => {
        console.log(`   ✅ ${row.registration_number}: ${row.count} service(s)`);
      });
    } else {
      console.log('   ❌ No service records found for Pinefrost vehicles');
    }

    console.log('\n' + '='.repeat(70));
    console.log('✨ Check complete!\n');

    process.exit(0);
  } catch (err) {
    console.error('\n❌ Check failed:', err.message);
    console.error(err.stack);
    process.exit(1);
  }
};

check();
