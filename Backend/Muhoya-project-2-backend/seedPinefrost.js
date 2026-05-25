/**
 * Seed Script: Pinefrost (Pine Frost)
 * 
 * Adds:
 *  1. Missing vehicle (KCZ 083Z)
 *  2. Pinefrost-specific parts catalog
 *  3. Initial stock batches for parts
 */

const db = require('./config/database');

// ═══════════════════════════════════════════════════════════════════════════
// CONFIGURATION
// ═══════════════════════════════════════════════════════════════════════════

const ORG_NAME = 'PINE FROST'; // Existing org name in DB

const MISSING_VEHICLE = {
  registration_number: 'KCZ 083Z',
  make_model: 'Isuzu NQR',
  vehicle_type: 'Truck',
  driver_name: 'Geoffrey',
  year: 2018,
};

// ═══════════════════════════════════════════════════════════════════════════
// PARTS CATALOG (Pinefrost-specific)
// ═══════════════════════════════════════════════════════════════════════════

const PARTS_CATALOG = [
  // Diesel engine oils (liquid)
  { part_name: 'Diesel Shell Engine Oil', part_code: 'OIL-DIESEL-SHELL', part_type: 'liquid', buying_price: 3640, selling_price_min: 6000, selling_price_max: 6000 },
  { part_name: 'Toyota Diesel Engine Oil', part_code: 'OIL-DIESEL-TOYOTA', part_type: 'liquid', buying_price: 2798.95, selling_price_min: 5440, selling_price_max: 5440 },
  
  // Filters (diesel vehicles)
  { part_name: 'Diesel Oil Filter', part_code: 'FILTER-OIL-DIESEL', part_type: 'solid', buying_price: 450, selling_price_min: 750, selling_price_max: 750 },
  { part_name: 'Diesel Fuel Filter', part_code: 'FILTER-FUEL-DIESEL', part_type: 'solid', buying_price: 250, selling_price_min: 1300, selling_price_max: 1950 },
  { part_name: 'Diesel Air Filter', part_code: 'FILTER-AIR-DIESEL', part_type: 'solid', buying_price: 750, selling_price_min: 1250, selling_price_max: 1250 },
  { part_name: 'Water Separator', part_code: 'FILTER-WATER-SEP', part_type: 'solid', buying_price: 3000, selling_price_min: 3880, selling_price_max: 3885 },
  { part_name: 'Air Cleaner', part_code: 'FILTER-AIR-CLEANER', part_type: 'solid', buying_price: 4200, selling_price_min: 5450, selling_price_max: 5450 },
  
  // Brake parts (heavy duty)
  { part_name: 'Front Brake Rotors/Discs (Pair)', part_code: 'BRAKE-ROTOR-FRONT', part_type: 'solid', buying_price: 6000, selling_price_min: 7850, selling_price_max: 7850 },
  { part_name: 'Rear Brake Linings (Set)', part_code: 'BRAKE-LINING-REAR-HD', part_type: 'solid', buying_price: 0, selling_price_min: 4850, selling_price_max: 4850 },
  { part_name: 'Brake Fluid', part_code: 'FLUID-BRAKE', part_type: 'liquid', buying_price: 440, selling_price_min: 1000, selling_price_max: 1000 },
  
  // Suspension & steering (heavy duty)
  { part_name: 'Front Stabilizer Bushes (Pair)', part_code: 'BUSH-STABILIZER-FRONT', part_type: 'solid', buying_price: 700, selling_price_min: 4200, selling_price_max: 4200 },
  { part_name: 'Rack Ends (Set)', part_code: 'RACK-END-SET', part_type: 'solid', buying_price: 0, selling_price_min: 4250, selling_price_max: 4250 },
  { part_name: 'Metal Leaf Spring Bushes (Pair)', part_code: 'BUSH-LEAF-METAL', part_type: 'solid', buying_price: 0, selling_price_min: 2400, selling_price_max: 2400 },
  { part_name: 'Rubber Leaf Spring Bushes (Set of 4)', part_code: 'BUSH-LEAF-RUBBER', part_type: 'solid', buying_price: 0, selling_price_min: 1400, selling_price_max: 1400 },
  
  // Drive shaft & bearings
  { part_name: 'Rear LHS Half Shaft', part_code: 'SHAFT-HALF-REAR-LHS', part_type: 'solid', buying_price: 7500, selling_price_min: 13500, selling_price_max: 13500 },
  { part_name: 'Front RHS Wheel Bearing', part_code: 'BEARING-WHEEL-FRONT-RHS', part_type: 'solid', buying_price: 2600, selling_price_min: 4400, selling_price_max: 4400 },
  { part_name: 'Rear Gearbox Shaft Seal', part_code: 'SEAL-GEARBOX-REAR', part_type: 'solid', buying_price: 0, selling_price_min: 5900, selling_price_max: 5900 },
  
  // Engine & gearbox mounts
  { part_name: 'Gearbox Mounting', part_code: 'MOUNT-GEARBOX', part_type: 'solid', buying_price: 0, selling_price_min: 5000, selling_price_max: 5000 },
  { part_name: 'Drain Cork', part_code: 'CORK-DRAIN', part_type: 'solid', buying_price: 700, selling_price_min: 1000, selling_price_max: 1000 },
  
  // Electrical & lights
  { part_name: 'Side Mirror LHS', part_code: 'MIRROR-SIDE-LHS', part_type: 'solid', buying_price: 4000, selling_price_min: 5200, selling_price_max: 5200 },
  { part_name: 'Brake Light Bulb', part_code: 'BULB-BRAKE-LIGHT', part_type: 'solid', buying_price: 100, selling_price_min: 350, selling_price_max: 350 },
  { part_name: 'Parking Bulb', part_code: 'BULB-PARKING', part_type: 'solid', buying_price: 50, selling_price_min: 200, selling_price_max: 200 },
  
  // Repairs & services
  { part_name: 'Starter Motor Repair', part_code: 'REPAIR-STARTER', part_type: 'solid', buying_price: 2700, selling_price_min: 4600, selling_price_max: 4600 },
  { part_name: 'Welding Service', part_code: 'SERVICE-WELDING', part_type: 'solid', buying_price: 300, selling_price_min: 1000, selling_price_max: 1000 },
  { part_name: 'Car Wash', part_code: 'SERVICE-CARWASH', part_type: 'solid', buying_price: 500, selling_price_min: 600, selling_price_max: 600 },
  { part_name: 'Wheel Alignment', part_code: 'SERVICE-ALIGNMENT', part_type: 'solid', buying_price: 2000, selling_price_min: 4100, selling_price_max: 4100 },
  { part_name: 'Wheel Balancing', part_code: 'SERVICE-BALANCING', part_type: 'solid', buying_price: 400, selling_price_min: 1000, selling_price_max: 1000 },
  { part_name: 'Press Work', part_code: 'SERVICE-PRESS', part_type: 'solid', buying_price: 700, selling_price_min: 1200, selling_price_max: 1200 },
  { part_name: 'Brake Disc Skimming', part_code: 'SERVICE-DISC-SKIM', part_type: 'solid', buying_price: 900, selling_price_min: 2500, selling_price_max: 2500 },
  { part_name: 'Horn Repair', part_code: 'REPAIR-HORN', part_type: 'solid', buying_price: 200, selling_price_min: 1000, selling_price_max: 1000 },
  { part_name: 'Brake Light Wiring', part_code: 'REPAIR-WIRING-BRAKE', part_type: 'solid', buying_price: 200, selling_price_min: 1500, selling_price_max: 1500 },
  { part_name: 'Cabin Lighting Installation', part_code: 'INSTALL-CABIN-LIGHT', part_type: 'solid', buying_price: 500, selling_price_min: 0, selling_price_max: 0 },
  
  // Miscellaneous
  { part_name: 'Center Bolt', part_code: 'BOLT-CENTER', part_type: 'solid', buying_price: 0, selling_price_min: 300, selling_price_max: 300 },
  { part_name: 'Horn Pin', part_code: 'PIN-HORN', part_type: 'solid', buying_price: 0, selling_price_min: 1500, selling_price_max: 1500 },
  { part_name: 'Bearing Replacement', part_code: 'BEARING-GENERIC', part_type: 'solid', buying_price: 400, selling_price_min: 0, selling_price_max: 0 },
  { part_name: 'Tyre Fitting', part_code: 'SERVICE-TYRE-FIT', part_type: 'solid', buying_price: 400, selling_price_min: 400, selling_price_max: 400 },
  { part_name: 'Camber Adjustment', part_code: 'SERVICE-CAMBER', part_type: 'solid', buying_price: 500, selling_price_min: 0, selling_price_max: 0 },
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
  console.log('\n🚀 Starting Pinefrost Data Seed\n');

  try {
    await db.transaction(async (client) => {

      // ─────────────────────────────────────────────────────────────────────
      // 1. GET ORGANIZATION ID
      // ─────────────────────────────────────────────────────────────────────
      logSection('1. ORGANIZATION');

      const orgResult = await client.query(
        `SELECT id FROM organizations WHERE LOWER(name) = LOWER($1)`,
        [ORG_NAME]
      );

      if (orgResult.rows.length === 0) {
        throw new Error(`Organization "${ORG_NAME}" not found. Please create it first.`);
      }

      const orgId = orgResult.rows[0].id;
      log(`✅ Found organization "${ORG_NAME}" (ID: ${orgId})`);

      // ─────────────────────────────────────────────────────────────────────
      // 2. ADD MISSING VEHICLE
      // ─────────────────────────────────────────────────────────────────────
      logSection('2. MISSING VEHICLE');

      const vCheck = await client.query(
        `SELECT id FROM vehicles WHERE registration_number = $1`,
        [MISSING_VEHICLE.registration_number]
      );

      if (vCheck.rows.length > 0) {
        log(`⚠️  ${MISSING_VEHICLE.registration_number} already exists (ID: ${vCheck.rows[0].id})`);
      } else {
        const vResult = await client.query(
          `INSERT INTO vehicles (registration_number, make_model, vehicle_type, year, organization_id)
           VALUES ($1, $2, $3, $4, $5) RETURNING id`,
          [
            MISSING_VEHICLE.registration_number,
            MISSING_VEHICLE.make_model,
            MISSING_VEHICLE.vehicle_type,
            MISSING_VEHICLE.year,
            orgId
          ]
        );
        log(`✅ Created ${MISSING_VEHICLE.registration_number} - ${MISSING_VEHICLE.make_model} (Driver: ${MISSING_VEHICLE.driver_name}) ID: ${vResult.rows[0].id}`);
      }

      // ─────────────────────────────────────────────────────────────────────
      // 3. ADD PARTS CATALOG
      // ─────────────────────────────────────────────────────────────────────
      logSection('3. PARTS CATALOG');

      let addedCount = 0;
      let skippedCount = 0;

      for (const p of PARTS_CATALOG) {
        const existing = await client.query(
          `SELECT id FROM parts WHERE LOWER(part_code) = LOWER($1)`,
          [p.part_code]
        );

        if (existing.rows.length > 0) {
          skippedCount++;
          // log(`⚠️  ${p.part_name} (${p.part_code}) already exists`);
        } else {
          await client.query(
            `INSERT INTO parts (part_name, part_code, part_type, buying_price, selling_price_min, selling_price_max, stock_quantity, reorder_level)
             VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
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
          addedCount++;
          log(`✅ ${p.part_name} (${p.part_code})`);
        }
      }

      logSection('✨ SEED COMPLETE');
      log(`Organization: ${ORG_NAME} (ID: ${orgId})`);
      log(`Vehicle: ${MISSING_VEHICLE.registration_number} added`);
      log(`Parts: ${addedCount} added, ${skippedCount} skipped (already exist)`);
      log('');
      log('⚠️  NOTE: Service records need to be added separately');
      log('   Run the service records seed script next.');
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
