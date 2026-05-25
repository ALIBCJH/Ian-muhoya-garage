/**
 * Walk-in Client seeder — handles the WALK IN PROFIT SHEET.xlsx format.
 *
 * Column layout is different from other org sheets:
 *   0=DATE, 1=CLIENT, 2=VEHICLE_REG, 3=VEHICLE_TYPE, 4=ITEM,
 *   5=QTY, 6=BUY, 7=SELL, 8=PROFIT, 9=TITHE
 * (No TOTAL AMOUNT/VAT column.)
 *
 * Usage:
 *   node seedWalkInFromExcel.js [--confirm]
 *
 * Dry run by default; add --confirm to write.
 */

const { spawnSync } = require('child_process');
const { writeFileSync, unlinkSync, existsSync } = require('fs');
const path = require('path');
const db = require('./config/database');

const DRY_RUN = !process.argv.includes('--confirm');
const EXCEL_FILE = path.resolve(__dirname, '../../WALK IN PROFIT SHEET.xlsx');

const TARGET_MONTHS = ['JANUARY 2026', 'FEBRUARY 2026', 'MARCH 2026', 'APRIL 2026'];

const LABOUR_KEYWORDS = [
  'LABOUR', 'LABOR', 'ALIGNMENT', 'CAMBER', 'WHEEL BALANCING', 'BALANCING',
  'PRESS WORK', 'GREASING', 'WELDING', 'TRANSPORT', 'TINTING',
  'BRAKE ADJUSTMENT', 'CLUTCH ADJUSTMENT', 'HANDBRAKE ADJUSTMENT',
  'BUMPER', 'APPLY DIFF', 'APPLY SILICON',
  'INSTALLATION OF NEW TYRES', 'INSTALLATION',
  'CAPACITY BUILDING LEVY', 'SERVICE AND ADJUST', 'SERVICE AND BRAKE',
  'WIRING', 'WASHING', 'REPAIR', 'PAINTING', 'BRAKE CHECK',
];

function isLabourItem(name) {
  const u = name.toUpperCase();
  return LABOUR_KEYWORDS.some(kw => u.includes(kw));
}

function isLiquidPart(name) {
  const u = name.toUpperCase();
  return ['OIL', 'FLUID', 'COOLANT', 'GREASE', 'BRAKE FLUID'].some(kw => u.includes(kw));
}

// Kenyan plate: 3 letters + space + 3 digits + 1 letter  (e.g. KBT 698J)
function isRealPlate(str) {
  return /^[A-Z]{3}\s+\d{3}[A-Z]$/i.test(str.trim());
}

function normalizeClientName(name) {
  const n = name.trim().toUpperCase()
    .replace(/[()\/]/g, ' ')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '');
  if (n === 'CLIENT') return 'WALK-IN-CLIENT';
  return n;
}

function buildDescription(items) {
  const names = items.filter(i => !isLabourItem(i.name)).map(i => i.name);
  const snippet = names.slice(0, 3).join(', ');
  return snippet
    ? `Service: ${snippet}${names.length > 3 ? ' and more' : ''}`
    : 'General service and labour';
}

// ── Excel parsing (Python subprocess) ────────────────────────────────────────
function parseWalkInExcel(excelPath) {
  const script = `
import openpyxl, json, sys
from datetime import datetime

MONTH_MAP = {
    'JANUARY':1,'FEBRUARY':2,'MARCH':3,'APRIL':4,
    'MAY':5,'JUNE':6,'JULY':7,'AUGUST':8,
    'SEPTEMBER':9,'OCTOBER':10,'NOVEMBER':11,'DECEMBER':12
}

def to_float(x):
    if x is None: return 0.0
    try:
        s = str(x).strip()
        return float(s) if s else 0.0
    except: return 0.0

wb = openpyxl.load_workbook(sys.argv[1], data_only=True)
target = json.loads(sys.argv[2])
result = {}

for sheet_name in wb.sheetnames:
    norm = ' '.join(sheet_name.strip().split())
    if norm not in target:
        continue

    ws = wb[sheet_name]
    rows = list(ws.iter_rows(values_only=True))
    parts = norm.split()
    month_num = MONTH_MAP.get(parts[0], 1)
    year_num  = int(parts[1])

    # col layout: 0=DATE,1=CLIENT,2=PLATE,3=VTYPE,4=ITEM,5=QTY,6=BUY,7=SELL
    services = []
    current = None

    for row in rows[1:]:
        if not any(x is not None for x in row[:10]):
            continue

        date_val = row[0]
        client   = row[1]
        plate    = row[2]
        vtype    = row[3]
        item     = row[4]
        qty      = row[5]
        buy      = row[6]
        sell     = row[7]

        total_str = str(date_val or '') + str(client or '') + str(item or '')
        if 'TOTAL' in total_str.upper():
            if current:
                services.append(current)
                current = None
            continue

        if date_val is not None and client and str(client).strip():
            if current:
                services.append(current)
            date_str = None
            if isinstance(date_val, datetime):
                date_str = date_val.strftime('%Y-%m-%d')
            elif isinstance(date_val, (int, float)):
                try: date_str = f"{year_num}-{month_num:02d}-{int(date_val):02d}"
                except: date_str = f"{year_num}-{month_num:02d}-01"
            plate_str = str(plate).strip() if plate else 'N/A'
            if plate_str.upper() in ('N/A', ''):
                plate_str = 'N/A'
            current = {
                'date': date_str,
                'client': str(client).strip(),
                'plate': plate_str,
                'vtype': str(vtype).strip() if vtype else None,
                'items': [],
            }

        if current and item and 'TOTAL' not in str(item).upper():
            name_str = str(item).strip()
            if 'DEBT REPAYMENT' in name_str.upper():
                continue
            current['items'].append({
                'name': name_str,
                'quantity': to_float(qty) or 1.0,
                'selling': to_float(sell),
                'buying': to_float(buy),
            })

    if current:
        services.append(current)

    result[norm] = services

print(json.dumps(result))
`;

  const tmpScript = path.join(__dirname, '_tmp_walkin_parser.py');
  writeFileSync(tmpScript, script);
  try {
    const result = spawnSync('python3', [tmpScript, excelPath, JSON.stringify(TARGET_MONTHS)], {
      maxBuffer: 10 * 1024 * 1024,
      encoding: 'utf8',
    });
    if (result.status !== 0) throw new Error(result.stderr || 'Python parser failed');
    return JSON.parse(result.stdout);
  } finally {
    if (existsSync(tmpScript)) unlinkSync(tmpScript);
  }
}

// ── DB helpers ────────────────────────────────────────────────────────────────
async function findOrCreateVehicle(client, svc, orgId) {
  const plateStr = svc.plate;
  const clientName = svc.client;

  // Real Kenyan plate → look up globally (registration_number is globally unique)
  if (isRealPlate(plateStr)) {
    const r = await client.query(
      `SELECT id FROM vehicles WHERE UPPER(registration_number) = UPPER($1)`,
      [plateStr]
    );
    if (r.rows.length > 0) return { id: r.rows[0].id, created: false };

    // Create new vehicle with this plate under walk-in org
    const ins = await client.query(
      `INSERT INTO vehicles (registration_number, make_model, vehicle_type, organization_id)
       VALUES ($1, $2, $3, $4) RETURNING id`,
      [plateStr.toUpperCase(), svc.vtype || clientName, 'Vehicle', orgId]
    );
    return { id: ins.rows[0].id, created: true, reg: plateStr.toUpperCase() };
  }

  // No real plate → use WALKIN-{NORMALIZED_CLIENT}
  const norm = normalizeClientName(clientName);
  const walkinReg = `WALKIN-${norm}`;

  const r = await client.query(
    `SELECT id FROM vehicles WHERE registration_number ILIKE $1 AND organization_id = $2 ORDER BY id LIMIT 1`,
    [`${walkinReg}%`, orgId]
  );
  if (r.rows.length > 0) return { id: r.rows[0].id, created: false };

  // Create walk-in vehicle
  const ins = await client.query(
    `INSERT INTO vehicles (registration_number, make_model, vehicle_type, organization_id)
     VALUES ($1, $2, $3, $4) RETURNING id`,
    [walkinReg, 'Walk-in Purchase', 'Walk-in', orgId]
  );
  return { id: ins.rows[0].id, created: true, reg: walkinReg };
}

async function serviceExists(client, vehicleId, date) {
  const r = await client.query(
    `SELECT id FROM service_records WHERE vehicle_id = $1 AND service_date::date = $2::date`,
    [vehicleId, date]
  );
  return r.rows.length > 0;
}

async function findOrCreatePart(client, name, buying, selling) {
  const r = await client.query(
    `SELECT id FROM parts WHERE UPPER(part_name) = UPPER($1)`,
    [name]
  );
  if (r.rows.length > 0) return r.rows[0].id;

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

// ── Main ──────────────────────────────────────────────────────────────────────
async function run() {
  if (!existsSync(EXCEL_FILE)) {
    console.error(`\nExcel file not found: ${EXCEL_FILE}\n`);
    process.exit(1);
  }

  console.log('\n' + '='.repeat(65));
  console.log('  WALK IN SEEDER');
  console.log(`  File : ${path.basename(EXCEL_FILE)}`);
  console.log(`  Mode : ${DRY_RUN ? '⚠️  DRY RUN (add --confirm to write)' : '🔴 LIVE — will write to DB'}`);
  console.log('='.repeat(65));

  try {
    await db.wakeUpDatabase();

    const orgRes = await db.query(
      `SELECT id, name FROM organizations WHERE name ILIKE '%walk%'`
    );
    if (orgRes.rows.length === 0) throw new Error('Walk-in Client organization not found');
    const org = orgRes.rows[0];
    console.log(`\n  Organization : ${org.name} (ID: ${org.id})`);

    console.log('  Parsing Excel...');
    const sheetData = parseWalkInExcel(EXCEL_FILE);
    const foundSheets = Object.keys(sheetData);
    if (foundSheets.length === 0) {
      console.log('\n  No Jan–Apr 2026 sheets found.\n');
      process.exit(1);
    }
    console.log(`  Sheets found : ${foundSheets.join(', ')}\n`);

    // ── Preview ───────────────────────────────────────────────────────────────
    let grandTotal = 0;
    let serviceCount = 0;

    console.log('  Month          | Client               | Plate        | Date       | Parts    | Labour   | Total');
    console.log('  ' + '-'.repeat(101));

    for (const [month, services] of Object.entries(sheetData)) {
      for (const svc of services) {
        if (!svc.items.length) continue;
        const partItems   = svc.items.filter(i => !isLabourItem(i.name));
        const labourItems = svc.items.filter(i =>  isLabourItem(i.name));
        const partsCost   = partItems.reduce((s, i) => s + i.selling, 0);
        const labourCost  = labourItems.reduce((s, i) => s + i.selling, 0);
        const total       = partsCost + labourCost;

        const plateDisp = isRealPlate(svc.plate) ? svc.plate : 'WALKIN';

        console.log(
          `  ${month.padEnd(14)} | ${svc.client.padEnd(20)} | ${plateDisp.padEnd(12)} | ${svc.date} |` +
          ` ${String(partsCost.toFixed(0)).padStart(8)} |` +
          ` ${String(labourCost.toFixed(0)).padStart(8)} |` +
          ` ${total.toFixed(0)}`
        );

        grandTotal += total;
        serviceCount++;
      }
    }

    console.log('  ' + '-'.repeat(101));
    console.log(`\n  ${serviceCount} services | KES ${grandTotal.toLocaleString(undefined, { minimumFractionDigits: 2 })}`);

    if (DRY_RUN) {
      console.log('\n  ⚠️  DRY RUN complete — nothing was written.');
      console.log('  Verify the numbers above, then run with --confirm.\n');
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
          if (!svc.items.length) {
            console.log(`  ⚠️  ${svc.client} ${svc.date} — no items (debt repayment only?) — SKIPPED`);
            skipped++;
            continue;
          }

          const { id: vehicleId, created, reg } = await findOrCreateVehicle(client, svc, org.id);
          if (created) {
            console.log(`  🆕 Created vehicle ${reg} for ${svc.client}`);
          }

          if (await serviceExists(client, vehicleId, svc.date)) {
            console.log(`  ⚠️  Service already exists: ${svc.client} ${svc.date} — SKIPPED`);
            skipped++;
            continue;
          }

          const partItems   = svc.items.filter(i => !isLabourItem(i.name));
          const labourItems = svc.items.filter(i =>  isLabourItem(i.name));
          const partsCost   = partItems.reduce((s, i) => s + i.selling, 0);
          const labourCost  = labourItems.reduce((s, i) => s + i.selling, 0);
          const totalAmt    = partsCost + labourCost;

          const srRes = await client.query(
            `INSERT INTO service_records
               (vehicle_id, service_date, description, labour_cost, parts_total,
                total_amount, status, payment_method, approval_status)
             VALUES ($1, $2, $3, $4, $5, $6, 'completed', 'credit', 'approved')
             RETURNING id`,
            [vehicleId, svc.date, buildDescription(svc.items), labourCost, partsCost, totalAmt]
          );
          const serviceId = srRes.rows[0].id;

          for (const item of partItems) {
            if (item.selling === 0) continue;
            const partId = await findOrCreatePart(client, item.name, item.buying, item.selling);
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

          const plateDisp = isRealPlate(svc.plate) ? svc.plate : 'WALKIN';
          console.log(
            `  ✅ ${svc.client.padEnd(22)} ${plateDisp.padEnd(12)} ${svc.date}` +
            `  parts=${String(partsCost.toFixed(0)).padStart(7)}` +
            `  labour=${String(labourCost.toFixed(0)).padStart(6)}` +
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
