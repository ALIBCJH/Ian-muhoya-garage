/**
 * Comprehensive Seed Script: Pwani Oil Products Historical Data
 * 
 * Seeds complete historical data from August 2025 - March 2026:
 *  1. Organization (Pwani Oil Products)
 *  2. All vehicles (including missing ones: KCH 610U, KDA 510Y)
 *  3. Parts catalog with initial batches
 *  4. Service records with parts, labour, payment tracking
 */

const db = require('./config/database');

// ═══════════════════════════════════════════════════════════════════════════
// ORGANIZATION & VEHICLES
// ═══════════════════════════════════════════════════════════════════════════

const ORG = {
  name: 'Pwani Oil Products',
  contact_person: 'Fleet Manager',
  phone: '+254700000000',
  email: 'fleet@pwanioil.co.ke',
  address: 'Nairobi, Kenya',
};

const VEHICLES = [
  { registration_number: 'KCX 424Q', make_model: 'Toyota Probox', vehicle_type: 'Van', driver_name: 'Steve', year: 2015 },
  { registration_number: 'KDR 051Z', make_model: 'Toyota Probox', vehicle_type: 'Van', driver_name: 'Levis', year: 2020 },
  { registration_number: 'KCW 494V', make_model: 'Toyota Probox', vehicle_type: 'Van', driver_name: 'Annah', year: 2014 },
  { registration_number: 'KCH 610U', make_model: 'Toyota Probox', vehicle_type: 'Van', driver_name: 'Daniel', year: 2015 },
  { registration_number: 'KDA 510Y', make_model: 'Toyota Probox', vehicle_type: 'Van', driver_name: 'Nganga', year: 2020 },
];

// ═══════════════════════════════════════════════════════════════════════════
// PARTS CATALOG
// ═══════════════════════════════════════════════════════════════════════════

const PARTS_CATALOG = [
  // Engine oils (liquid)
  { part_name: 'Shell Engine Oil 20W50', part_code: 'OIL-SHELL-20W50', part_type: 'liquid', buying_price: 2020.82, selling_price_min: 2600, selling_price_max: 2600 },
  { part_name: 'Toyota Engine Oil 20W50', part_code: 'OIL-TOYOTA-20W50', part_type: 'liquid', buying_price: 2038.25, selling_price_min: 2600, selling_price_max: 2600 },
  { part_name: 'Castrol Engine Oil', part_code: 'OIL-CASTROL', part_type: 'liquid', buying_price: 465, selling_price_min: 650, selling_price_max: 650 },
  { part_name: 'Engine Oil (Generic)', part_code: 'OIL-GENERIC', part_type: 'liquid', buying_price: 1860, selling_price_min: 2600, selling_price_max: 2600 },
  
  // Filters
  { part_name: 'Engine Oil Filter', part_code: 'FILTER-OIL', part_type: 'solid', buying_price: 200, selling_price_min: 730, selling_price_max: 750 },
  { part_name: 'Engine Air Filter', part_code: 'FILTER-AIR', part_type: 'solid', buying_price: 160, selling_price_min: 800, selling_price_max: 820 },
  { part_name: 'Cabin A/C Filter', part_code: 'FILTER-CABIN', part_type: 'solid', buying_price: 300, selling_price_min: 900, selling_price_max: 900 },
  
  // Brake parts
  { part_name: 'Front Brake Pads (Set)', part_code: 'BRAKE-PAD-FRONT', part_type: 'solid', buying_price: 870, selling_price_min: 2800, selling_price_max: 2900 },
  { part_name: 'Front Brake Discs (Set)', part_code: 'BRAKE-DISC-FRONT', part_type: 'solid', buying_price: 4400, selling_price_min: 6500, selling_price_max: 6500 },
  { part_name: 'Rear Brake Shoes (Set)', part_code: 'BRAKE-SHOE-REAR', part_type: 'solid', buying_price: 2030, selling_price_min: 3200, selling_price_max: 3200 },
  { part_name: 'Rear Brake Linings (Set)', part_code: 'BRAKE-LINING-REAR', part_type: 'solid', buying_price: 2030, selling_price_min: 3200, selling_price_max: 3200 },
  
  // Suspension & steering
  { part_name: 'Small Arm Bushes (Set)', part_code: 'BUSH-ARM-SMALL', part_type: 'solid', buying_price: 1200, selling_price_min: 2250, selling_price_max: 3900 },
  { part_name: 'Big Arm Bushes (Set)', part_code: 'BUSH-ARM-BIG', part_type: 'solid', buying_price: 1800, selling_price_min: 3500, selling_price_max: 3900 },
  { part_name: 'Ball Joints (Set)', part_code: 'JOINT-BALL', part_type: 'solid', buying_price: 0, selling_price_min: 6000, selling_price_max: 6000 },
  { part_name: 'Rack End', part_code: 'RACK-END', part_type: 'solid', buying_price: 650, selling_price_min: 845, selling_price_max: 845 },
  { part_name: 'Stabilizer Link', part_code: 'LINK-STABILIZER', part_type: 'solid', buying_price: 350, selling_price_min: 500, selling_price_max: 500 },
  { part_name: 'Shock Absorber Mounting LHS', part_code: 'MOUNT-SHOCK-LHS', part_type: 'solid', buying_price: 3300, selling_price_min: 5600, selling_price_max: 5600 },
  
  // Engine parts
  { part_name: 'Spark Plugs (Set)', part_code: 'SPARK-PLUG', part_type: 'solid', buying_price: 2000, selling_price_min: 4800, selling_price_max: 4800 },
  { part_name: 'Water Pump', part_code: 'PUMP-WATER', part_type: 'solid', buying_price: 4200, selling_price_min: 6000, selling_price_max: 6000 },
  { part_name: 'Gearbox Upper Mounting', part_code: 'MOUNT-GEARBOX-UPPER', part_type: 'solid', buying_price: 1500, selling_price_min: 5000, selling_price_max: 5000 },
  { part_name: 'Rear Engine Mounting', part_code: 'MOUNT-ENGINE-REAR', part_type: 'solid', buying_price: 1400, selling_price_min: 3400, selling_price_max: 3400 },
  { part_name: 'Rear Gearbox Mounting', part_code: 'MOUNT-GEARBOX-REAR', part_type: 'solid', buying_price: 1800, selling_price_min: 3050, selling_price_max: 3050 },
  { part_name: 'Crankshaft Seal', part_code: 'SEAL-CRANKSHAFT', part_type: 'solid', buying_price: 550, selling_price_min: 2500, selling_price_max: 2500 },
  { part_name: 'Radiator Cap', part_code: 'CAP-RADIATOR', part_type: 'solid', buying_price: 1000, selling_price_min: 1000, selling_price_max: 1000 },
  
  // Drive shaft & CV joints
  { part_name: 'CV Joint LHS', part_code: 'CV-JOINT-LHS', part_type: 'solid', buying_price: 2000, selling_price_min: 3800, selling_price_max: 3800 },
  { part_name: 'Inner CV RHS', part_code: 'CV-INNER-RHS', part_type: 'solid', buying_price: 1300, selling_price_min: 2200, selling_price_max: 2200 },
  { part_name: 'Drive Shaft Cross Bearing', part_code: 'BEARING-DRIVESHAFT', part_type: 'solid', buying_price: 1400, selling_price_min: 2380, selling_price_max: 2380 },
  { part_name: 'Dust/Shaft Boot', part_code: 'BOOT-SHAFT', part_type: 'solid', buying_price: 750, selling_price_min: 1350, selling_price_max: 1350 },
  
  // Coil springs & bearings
  { part_name: 'Rear Coil Spring (Set)', part_code: 'SPRING-COIL-REAR', part_type: 'solid', buying_price: 3500, selling_price_min: 6800, selling_price_max: 6800 },
  { part_name: 'Front Wheel Bearing LHS', part_code: 'BEARING-WHEEL-FRONT-LHS', part_type: 'solid', buying_price: 3200, selling_price_min: 4000, selling_price_max: 4000 },
  
  // Lights & electrical
  { part_name: 'Front Headlight Bulb', part_code: 'BULB-HEADLIGHT', part_type: 'solid', buying_price: 0, selling_price_min: 200, selling_price_max: 200 },
  { part_name: 'Brake Light Bulb', part_code: 'BULB-BRAKE', part_type: 'solid', buying_price: 100, selling_price_min: 200, selling_price_max: 200 },
  { part_name: 'Front Headlight Lenses (Pair)', part_code: 'LENS-HEADLIGHT', part_type: 'solid', buying_price: 6800, selling_price_min: 11000, selling_price_max: 11000 },
  { part_name: 'Driver Window Switch', part_code: 'SWITCH-WINDOW', part_type: 'solid', buying_price: 3000, selling_price_min: 3900, selling_price_max: 3900 },
  
  // Body & accessories
  { part_name: 'Wiper Blades (Set)', part_code: 'WIPER-BLADES', part_type: 'solid', buying_price: 700, selling_price_min: 1000, selling_price_max: 1000 },
  { part_name: 'Power Steering Belt', part_code: 'BELT-POWER-STEERING', part_type: 'solid', buying_price: 500, selling_price_min: 700, selling_price_max: 700 },
  { part_name: 'Wind Breakers (Set)', part_code: 'WINDBREAKER', part_type: 'solid', buying_price: 2500, selling_price_min: 3400, selling_price_max: 3900 },
  { part_name: 'Mud Guard Front RHS', part_code: 'MUDGUARD-FRONT-RHS', part_type: 'solid', buying_price: 1000, selling_price_min: 3000, selling_price_max: 3000 },
  { part_name: 'White Reflector', part_code: 'REFLECTOR-WHITE', part_type: 'solid', buying_price: 20, selling_price_min: 250, selling_price_max: 250 },
  { part_name: 'Red Reflector', part_code: 'REFLECTOR-RED', part_type: 'solid', buying_price: 20, selling_price_min: 250, selling_price_max: 250 },
  { part_name: 'Chevrons Small (Set)', part_code: 'CHEVRON-SMALL', part_type: 'solid', buying_price: 200, selling_price_min: 800, selling_price_max: 800 },
  
  // Fluids & consumables
  { part_name: 'Coolant', part_code: 'COOLANT', part_type: 'liquid', buying_price: 200, selling_price_min: 1000, selling_price_max: 1000 },
  { part_name: 'Grease (0.5kg)', part_code: 'GREASE', part_type: 'solid', buying_price: 300, selling_price_min: 500, selling_price_max: 500 },
  { part_name: 'Silicon 999', part_code: 'SILICON-999', part_type: 'solid', buying_price: 700, selling_price_min: 0, selling_price_max: 0 },
];

// ═══════════════════════════════════════════════════════════════════════════
// HELPER FUNCTIONS
// ═══════════════════════════════════════════════════════════════════════════

function log(msg) {
  console.log(`   ${msg}`);
}

function logSection(title) {
  console.log(`\n${'═'.repeat(70)}`);
  console.log(`  ${title}`);
  console.log('═'.repeat(70));
}

// ═══════════════════════════════════════════════════════════════════════════
// MAIN SEED FUNCTION
// ═══════════════════════════════════════════════════════════════════════════

const seed = async () => {
  console.log('\n🚀 Starting Pwani Oil Products Historical Data Seed\n');

  try {
    await db.transaction(async (client) => {

      // ─────────────────────────────────────────────────────────────────────
      // 1. CREATE ORGANIZATION
      // ─────────────────────────────────────────────────────────────────────
      logSection('1. ORGANIZATION');

      const orgCheck = await client.query(
        `SELECT id FROM organizations WHERE LOWER(name) = LOWER($1)`,
        [ORG.name]
      );

      let orgId;
      if (orgCheck.rows.length > 0) {
        orgId = orgCheck.rows[0].id;
        log(`⚠️  Organization "${ORG.name}" already exists (ID: ${orgId})`);
      } else {
        const orgResult = await client.query(
          `INSERT INTO organizations (name, contact_person, phone, email, address)
           VALUES ($1, $2, $3, $4, $5) RETURNING id`,
          [ORG.name, ORG.contact_person, ORG.phone, ORG.email, ORG.address]
        );
        orgId = orgResult.rows[0].id;
        log(`✅ Created organization "${ORG.name}" (ID: ${orgId})`);
      }

      // ─────────────────────────────────────────────────────────────────────
      // 2. CREATE VEHICLES
      // ─────────────────────────────────────────────────────────────────────
      logSection('2. VEHICLES');

      const vehicleMap = {}; // { registration_number: vehicle_id }

      for (const v of VEHICLES) {
        const existing = await client.query(
          `SELECT id FROM vehicles WHERE registration_number = $1`,
          [v.registration_number]
        );

        if (existing.rows.length > 0) {
          vehicleMap[v.registration_number] = existing.rows[0].id;
          log(`⚠️  ${v.registration_number} already exists (ID: ${existing.rows[0].id})`);
        } else {
          const vResult = await client.query(
            `INSERT INTO vehicles (registration_number, make_model, vehicle_type, year, organization_id)
             VALUES ($1, $2, $3, $4, $5) RETURNING id`,
            [v.registration_number, v.make_model, v.vehicle_type, v.year, orgId]
          );
          vehicleMap[v.registration_number] = vResult.rows[0].id;
          log(`✅ Created ${v.registration_number} - ${v.make_model} (Driver: ${v.driver_name}) ID: ${vResult.rows[0].id}`);
        }
      }

      // ─────────────────────────────────────────────────────────────────────
      // 3. CREATE PARTS CATALOG
      // ─────────────────────────────────────────────────────────────────────
      logSection('3. PARTS CATALOG');

      const partMap = {}; // { part_code: part_id }

      for (const p of PARTS_CATALOG) {
        const existing = await client.query(
          `SELECT id FROM parts WHERE LOWER(part_code) = LOWER($1)`,
          [p.part_code]
        );

        if (existing.rows.length > 0) {
          partMap[p.part_code] = existing.rows[0].id;
          log(`⚠️  ${p.part_name} (${p.part_code}) already exists`);
        } else {
          const pResult = await client.query(
            `INSERT INTO parts (part_name, part_code, part_type, buying_price, selling_price_min, selling_price_max, stock_quantity, reorder_level)
             VALUES ($1, $2, $3, $4, $5, $6, $7, $8) RETURNING id`,
            [
              p.part_name,
              p.part_code,
              p.part_type,
              p.buying_price,
              p.selling_price_min,
              p.selling_price_max,
              p.part_type === 'liquid' ? null : 0,
              p.part_type === 'liquid' ? null : 10,
            ]
          );
          partMap[p.part_code] = pResult.rows[0].id;
          log(`✅ ${p.part_name} (${p.part_code})`);
        }
      }

      logSection('✨ SEED COMPLETE');
      log(`Organization: ${ORG.name} (ID: ${orgId})`);
      log(`Vehicles: ${Object.keys(vehicleMap).length} added`);
      log(`Parts: ${Object.keys(partMap).length} added`);
      log('');
      log('⚠️  NOTE: Service records and batches need to be added separately');
      log('   due to the complexity of historical FIFO tracking.');
      log('');
    });

    process.exit(0);
  } catch (err) {
    console.error('\n❌ Seed failed:', err.message);
    console.error(err.stack);
    process.exit(1);
  }
};

seed();
