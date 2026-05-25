/**
 * Universal Excel-driven seeder for historical service data.
 *
 * Usage:
 *   node seedFromExcel.js <org-name> <excel-file> [--confirm]
 *
 * Examples (dry run):
 *   node seedFromExcel.js "NYEWASCO" "../NYEWASCO PROFIT SHEETS.xlsx"
 *
 * Live run:
 *   node seedFromExcel.js "NYEWASCO" "../NYEWASCO PROFIT SHEETS.xlsx" --confirm
 *
 * THE FIX vs old scripts:
 *   Old (WRONG):  subtotal = item.selling * item.quantity
 *   New (CORRECT): subtotal = item.selling   (Excel selling price IS the total for that line)
 *                  unit_price = item.selling / item.quantity
 *
 * Stores amounts WITHOUT VAT (selling price only). VAT applied at invoice level.
 * Only seeds sheets for Jan 2026 onwards.
 */

const { spawnSync } = require('child_process');
const { writeFileSync, unlinkSync, existsSync } = require('fs');
const path = require('path');
const db = require('./config/database');

const DRY_RUN = !process.argv.includes('--confirm');
const ORG_NAME = process.argv[2];
const EXCEL_FILE = process.argv[3];

// Sheets to seed — Jan 2026 onwards only
const TARGET_MONTHS = [
  'JANUARY 2026', 'FEBRUARY 2026', 'MARCH 2026', 'APRIL 2026',
];

// Keywords that identify a line item as a labour/service charge (not a physical part).
// These contribute to labour_cost and are NOT stored in service_parts.
const LABOUR_KEYWORDS = [
  'LABOUR', 'LABOR', 'ALIGNMENT', 'WHEEL BALANCING', 'BALANCING',
  'PRESS WORK', 'GREASING', 'WELDING', 'TRANSPORT', 'TINTING',
  'BRAKE ADJUSTMENT', 'CLUTCH ADJUSTMENT', 'HANDBRAKE ADJUSTMENT',
  'BUMPER', 'APPLY DIFF', 'APPLY SILICON',
  'INSTALLATION OF NEW TYRES', 'INSTALLATION',
  'CAPACITY BUILDING LEVY',
];

function isLabourItem(name) {
  const upper = name.toUpperCase();
  return LABOUR_KEYWORDS.some(kw => upper.includes(kw));
}

function isLiquidPart(name) {
  const upper = name.toUpperCase();
  return ['OIL', 'FLUID', 'COOLANT', 'GREASE', 'BRAKE FLUID', 'DIFF OIL'].some(kw => upper.includes(kw));
}

// Parse the Excel file via a Python subprocess.
// The excel path is passed as a separate argument (not shell-interpolated).
function parseExcel(excelPath) {
  const pythonScript = `
import openpyxl, json, sys
from datetime import datetime

wb = openpyxl.load_workbook(sys.argv[1], data_only=True)
target_months = json.loads(sys.argv[2])
result = {}

MONTH_MAP = {
    'JANUARY':1,'FEBRUARY':2,'MARCH':3,'APRIL':4,
    'MAY':5,'JUNE':6,'JULY':7,'AUGUST':8,
    'SEPTEMBER':9,'OCTOBER':10,'NOVEMBER':11,'DECEMBER':12
}

for sheet_name in wb.sheetnames:
    norm = ' '.join(sheet_name.strip().split())
    if norm not in target_months:
        continue

    ws = wb[sheet_name]
    rows = list(ws.iter_rows(values_only=True))
    services = []
    current = None
    parts_of_norm = norm.split()
    month_num = MONTH_MAP.get(parts_of_norm[0], 1)
    year_num  = int(parts_of_norm[1])

    for row in rows[1:]:
        if not any(x is not None for x in row[:14]):
            continue

        date_val = row[0]
        plate    = row[1]
        driver   = row[2]
        vtype    = row[3]
        cd       = row[4]
        part     = row[5]
        qty      = row[7]
        buy      = row[8]
        sell     = row[9]

        total_str = str(date_val or '') + str(plate or '') + str(part or '')
        if 'TOTAL PROFIT' in total_str.upper() or (plate and 'TOTAL' in str(plate).upper()):
            if current:
                services.append(current)
                current = None
            continue

        if date_val is not None and plate and str(plate).strip() and 'TOTAL' not in str(plate).upper():
            if current:
                services.append(current)
            date_str = None
            if isinstance(date_val, datetime):
                date_str = date_val.strftime('%Y-%m-%d')
            elif isinstance(date_val, (int, float)):
                try:
                    date_str = f"{year_num}-{month_num:02d}-{int(date_val):02d}"
                except Exception:
                    date_str = f"{year_num}-{month_num:02d}-01"
            current = {
                'date': date_str,
                'plate': str(plate).strip(),
                'driver': str(driver).strip() if driver else None,
                'vehicle_type': str(vtype).strip() if vtype else None,
                'payment_type': str(cd).strip() if cd else 'C',
                'items': []
            }

        if current and part and 'TOTAL' not in str(part).upper():
            sell_val = float(sell) if sell is not None else 0.0
            try:
                qty_val = float(qty) if qty is not None else 1.0
            except (ValueError, TypeError):
                qty_val = 1.0
            if qty_val <= 0:
                qty_val = 1.0
            buy_val = float(buy) if buy is not None else 0.0
            current['items'].append({
                'name': str(part).strip(),
                'quantity': qty_val,
                'selling': sell_val,
                'buying': buy_val,
            })

    if current:
        services.append(current)

    result[norm] = services

print(json.dumps(result))
`;

  const tmpScript = path.join(__dirname, '_tmp_excel_parser.py');
  writeFileSync(tmpScript, pythonScript);

  try {
    // Pass excel path and target months as separate argv — no shell interpolation
    const result = spawnSync('python3', [tmpScript, excelPath, JSON.stringify(TARGET_MONTHS)], {
      maxBuffer: 10 * 1024 * 1024,
      encoding: 'utf8',
    });

    if (result.status !== 0) {
      throw new Error(result.stderr || 'Python parser returned non-zero exit');
    }

    return JSON.parse(result.stdout);
  } finally {
    if (existsSync(tmpScript)) unlinkSync(tmpScript);
  }
}

async function findOrg(orgName) {
  const res = await db.query(
    `SELECT id, name FROM organizations WHERE name ILIKE $1`,
    [`%${orgName}%`]
  );
  if (res.rows.length === 0) throw new Error(`Organization not found: "${orgName}"`);
  return res.rows[0];
}

async function findVehicle(client, plate, orgId) {
  const res = await client.query(
    `SELECT id FROM vehicles WHERE UPPER(registration_number) = UPPER($1) AND organization_id = $2`,
    [plate, orgId]
  );
  return res.rows[0] || null;
}

async function findOrCreatePart(client, name, buying, selling) {
  const res = await client.query(
    `SELECT id FROM parts WHERE UPPER(part_name) = UPPER($1)`,
    [name]
  );
  if (res.rows.length > 0) return res.rows[0].id;

  const partCode = `${name.substring(0, 4).replace(/\s/g, '').toUpperCase()}-${Date.now()}`;
  const partType = isLiquidPart(name) ? 'liquid' : 'solid';
  const ins = await client.query(
    `INSERT INTO parts (part_name, part_code, stock_quantity, reorder_level,
                        buying_price, selling_price_min, selling_price_max, part_type)
     VALUES ($1, $2, 0, 5, $3, $4, $4, $5) RETURNING id`,
    [name, partCode, buying || 0, selling || 0, partType]
  );
  return ins.rows[0].id;
}

async function serviceExists(client, vehicleId, date) {
  const res = await client.query(
    `SELECT id FROM service_records WHERE vehicle_id = $1 AND service_date::date = $2::date`,
    [vehicleId, date]
  );
  return res.rows.length > 0;
}

function buildDescription(items) {
  const names = items.filter(i => !isLabourItem(i.name)).map(i => i.name);
  const snippet = names.slice(0, 3).join(', ');
  return snippet
    ? `Service: ${snippet}${names.length > 3 ? ' and more' : ''}`
    : 'General service and labour';
}

async function run() {
  if (!ORG_NAME || !EXCEL_FILE) {
    console.error('\nUsage: node seedFromExcel.js "<org-name>" "<excel-file>" [--confirm]\n');
    process.exit(1);
  }

  const excelPath = path.resolve(__dirname, EXCEL_FILE);
  if (!existsSync(excelPath)) {
    console.error(`\nExcel file not found: ${excelPath}\n`);
    process.exit(1);
  }

  console.log('\n' + '='.repeat(65));
  console.log(`  SEEDER — ${ORG_NAME}`);
  console.log(`  File : ${path.basename(excelPath)}`);
  console.log(`  Mode : ${DRY_RUN ? '⚠️  DRY RUN (add --confirm to write)' : '🔴 LIVE — will write to DB'}`);
  console.log('='.repeat(65));

  try {
    await db.wakeUpDatabase();

    const org = await findOrg(ORG_NAME);
    console.log(`\n  Organization : ${org.name} (ID: ${org.id})`);

    console.log('  Parsing Excel...');
    const sheetData = parseExcel(excelPath);
    const foundSheets = Object.keys(sheetData);

    if (foundSheets.length === 0) {
      console.log('\n  No Jan–Apr 2026 sheets found. Check sheet names in the Excel.\n');
      process.exit(1);
    }
    console.log(`  Sheets found : ${foundSheets.join(', ')}\n`);

    // ── Preview ───────────────────────────────────────────────────────────────
    let grandTotal = 0;
    let serviceCount = 0;

    console.log('  Month          | Plate        | Date       | Parts KES  | Labour KES | Total KES');
    console.log('  ' + '-'.repeat(87));

    for (const [month, services] of Object.entries(sheetData)) {
      for (const svc of services) {
        const partItems   = svc.items.filter(i => !isLabourItem(i.name));
        const labourItems = svc.items.filter(i =>  isLabourItem(i.name));

        // Correct formula: selling price from Excel IS the line total
        const partsCost  = partItems.reduce((s, i) => s + i.selling, 0);
        const labourCost = labourItems.reduce((s, i) => s + i.selling, 0);
        const total      = partsCost + labourCost;

        console.log(
          `  ${month.padEnd(14)} | ${svc.plate.padEnd(12)} | ${svc.date} |` +
          ` ${String(partsCost.toFixed(0)).padStart(10)} |` +
          ` ${String(labourCost.toFixed(0)).padStart(10)} |` +
          ` ${total.toFixed(0)}`
        );

        grandTotal += total;
        serviceCount++;
      }
    }

    console.log('  ' + '-'.repeat(87));
    console.log(`  ${'GRAND TOTAL'.padEnd(14)} | ${''.padEnd(12)} | ${''.padEnd(10)} |` +
      ` ${''.padStart(10)} | ${''.padStart(10)} | ${grandTotal.toFixed(2)}`);
    console.log(`\n  ${serviceCount} services | KES ${grandTotal.toLocaleString(undefined, {minimumFractionDigits:2})}`);

    if (DRY_RUN) {
      console.log('\n  ⚠️  DRY RUN complete — nothing was written.');
      console.log('  Verify the numbers above match your Excel, then run with --confirm.\n');
      return;
    }

    // ── Write to DB ───────────────────────────────────────────────────────────
    console.log('\n  Writing to database...\n');
    let seeded = 0;
    let skipped = 0;

    await db.transaction(async (client) => {
      for (const [month, services] of Object.entries(sheetData)) {
        console.log(`  ── ${month} ──`);

        for (const svc of services) {
          const vehicle = await findVehicle(client, svc.plate, org.id);
          if (!vehicle) {
            console.log(`  ⚠️  Vehicle not found: ${svc.plate} — SKIPPED`);
            skipped++;
            continue;
          }

          if (await serviceExists(client, vehicle.id, svc.date)) {
            console.log(`  ⚠️  Service already exists: ${svc.plate} ${svc.date} — SKIPPED`);
            skipped++;
            continue;
          }

          const partItems   = svc.items.filter(i => !isLabourItem(i.name));
          const labourItems = svc.items.filter(i =>  isLabourItem(i.name));

          // Correct formula
          const partsCost  = partItems.reduce((s, i) => s + i.selling, 0);
          const labourCost = labourItems.reduce((s, i) => s + i.selling, 0);
          const totalAmt   = partsCost + labourCost;

          const srRes = await client.query(
            `INSERT INTO service_records
               (vehicle_id, service_date, description, labour_cost, parts_total,
                total_amount, status, payment_method, approval_status)
             VALUES ($1, $2, $3, $4, $5, $6, 'completed', 'credit', 'approved')
             RETURNING id`,
            [vehicle.id, svc.date, buildDescription(svc.items), labourCost, partsCost, totalAmt]
          );
          const serviceId = srRes.rows[0].id;

          for (const item of partItems) {
            if (item.selling === 0) continue;

            const partId = await findOrCreatePart(client, item.name, item.buying, item.selling);

            // THE FIX: unit_price = selling / quantity  |  subtotal = selling (not qty × selling)
            const unitPrice = parseFloat((item.selling / item.quantity).toFixed(4));
            const subtotal  = parseFloat(item.selling.toFixed(2));

            await client.query(
              `INSERT INTO service_parts
                 (service_id, part_id, quantity, unit_price, subtotal, part_type, buying_price)
               VALUES ($1, $2, $3, $4, $5, $6, $7)`,
              [
                serviceId, partId, item.quantity, unitPrice, subtotal,
                isLiquidPart(item.name) ? 'liquid' : 'solid',
                item.buying || null,
              ]
            );
          }

          console.log(
            `  ✅ ${svc.plate.padEnd(12)} ${svc.date}` +
            `  parts=${String(partsCost.toFixed(0)).padStart(8)}` +
            `  labour=${String(labourCost.toFixed(0)).padStart(7)}` +
            `  total=${totalAmt.toFixed(0)}`
          );
          seeded++;
        }
      }
    });

    console.log(`\n  ✅ Done — ${seeded} services seeded, ${skipped} skipped.\n`);

  } catch (err) {
    console.error('\n❌ Error:', err.message);
    process.exit(1);
  } finally {
    await db.pool.end();
  }
}

run();
