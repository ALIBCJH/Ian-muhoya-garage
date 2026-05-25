/**
 * Wipes Jan-Apr 2026 expenses and re-seeds from COMPANY EXPENSES.xlsx.
 * Leaves expenses outside that range (e.g. May 2026) untouched.
 * Skips: NOVEMBER KRA, blank/zero prices, negative amounts.
 *
 * Usage:
 *   node seedExpensesFromExcel.js          ← dry run
 *   node seedExpensesFromExcel.js --confirm ← live
 */

const { spawnSync } = require('child_process');
const { writeFileSync, unlinkSync, existsSync } = require('fs');
const path = require('path');
const db = require('./config/database');

const DRY_RUN = !process.argv.includes('--confirm');
const EXCEL_FILE = path.resolve(__dirname, '../../COMPANY EXPENSES.xlsx');
const TARGET_MONTHS = ['APRIL 2026'];
const SKIP_ITEMS = ['GARAGE DEBT TO DIRECTORS', 'DIRECTOR VEHICLE SERVICE'];

function parseExpensesExcel(excelPath) {
  const script = `
import openpyxl, json, sys, calendar
from datetime import datetime

MONTH_MAP = {
    'JANUARY':1,'FEBRUARY':2,'MARCH':3,'APRIL':4,
    'MAY':5,'JUNE':6,'JULY':7,'AUGUST':8,
    'SEPTEMBER':9,'OCTOBER':10,'NOVEMBER':11,'DECEMBER':12
}

def to_float(x):
    if x is None: return None
    try:
        s = str(x).strip()
        return float(s) if s else None
    except: return None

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
    month_num = MONTH_MAP[parts[0]]
    year_num  = int(parts[1])
    last_day  = calendar.monthrange(year_num, month_num)[1]

    expenses = []
    for row in rows[1:]:
        date_val, item, price = row[0], row[1], row[2]
        if item is None: continue
        item_str = str(item).strip()
        if not item_str or 'TOTAL' in item_str.upper(): continue
        amount = to_float(price)
        if amount is None or amount <= 0: continue

        if isinstance(date_val, datetime):
            day = min(date_val.day, last_day)
        elif isinstance(date_val, (int, float)):
            day = min(int(date_val), last_day)
        else:
            day = 1

        expenses.append({
            'date': f"{year_num}-{month_num:02d}-{day:02d}",
            'name': item_str,
            'amount': amount,
        })
    result[norm] = expenses

print(json.dumps(result))
`;

  const tmp = path.join(__dirname, '_tmp_expenses_parser.py');
  writeFileSync(tmp, script);
  try {
    const r = spawnSync('python3', [tmp, excelPath, JSON.stringify(TARGET_MONTHS)], {
      maxBuffer: 5 * 1024 * 1024, encoding: 'utf8',
    });
    if (r.status !== 0) throw new Error(r.stderr || 'Python parser failed');
    return JSON.parse(r.stdout);
  } finally {
    if (existsSync(tmp)) unlinkSync(tmp);
  }
}

async function run() {
  if (!existsSync(EXCEL_FILE)) {
    console.error(`\nExcel file not found: ${EXCEL_FILE}\n`);
    process.exit(1);
  }

  console.log('\n' + '='.repeat(62));
  console.log('  COMPANY EXPENSES — WIPE & RESEED (Apr 2026)');
  console.log(`  Mode : ${DRY_RUN ? '⚠️  DRY RUN (add --confirm to write)' : '🔴 LIVE — will write to DB'}`);
  console.log('='.repeat(62));

  try {
    await db.wakeUpDatabase();

    // Count what will be wiped
    const existing = await db.query(
      `SELECT COUNT(*) FROM expenses WHERE payment_date >= '2026-03-29' AND payment_date < '2026-05-01'`
    );
    console.log(`\n  Current Jan-Apr 2026 rows to wipe : ${existing.rows[0].count}`);

    // Parse Excel
    console.log('  Parsing Excel...\n');
    const data = parseExpensesExcel(EXCEL_FILE);

    let toSeed = [];
    let skipCount = 0;

    for (const [month, expenses] of Object.entries(data)) {
      for (const exp of expenses) {
        if (SKIP_ITEMS.some(s => exp.name.toUpperCase().includes(s))) {
          skipCount++;
          continue;
        }

        let { name, date, amount } = exp;
        let effectiveMonth = month;

        // RENT in April is for April — stays
        // SALARY and SALARY ADVANCE move to March (18k + 2k = 20k full March salary)
        if (['SALARY', 'SALARY ADVANCE'].includes(name.toUpperCase())) {
          effectiveMonth = 'MARCH 2026';
          date = '2026-03-29';
        }

        toSeed.push({ month: effectiveMonth, date, name, amount });
      }
    }

    // Preview
    console.log(`  Entries to seed from Excel (after skipping ${skipCount}):\n`);
    console.log(`  ${'Month'.padEnd(14)} ${'Date'.padEnd(12)} ${'Item'.padEnd(38)} ${'Amount'.padStart(10)}`);
    console.log(`  ${'-'.repeat(78)}`);

    let grandTotal = 0;
    let lastMonth = '';
    for (const e of toSeed) {
      if (e.month !== lastMonth) { lastMonth = e.month; }
      console.log(`  ${e.month.padEnd(14)} ${e.date.padEnd(12)} ${e.name.padEnd(38)} ${e.amount.toLocaleString('en', {minimumFractionDigits:0}).padStart(10)}`);
      grandTotal += e.amount;
    }
    console.log(`  ${'-'.repeat(78)}`);
    console.log(`  ${'TOTAL'.padEnd(14)} ${''.padEnd(12)} ${''.padEnd(38)} ${grandTotal.toLocaleString('en', {minimumFractionDigits:2}).padStart(10)}`);
    console.log(`\n  ${toSeed.length} entries | KES ${grandTotal.toLocaleString()}`);

    if (DRY_RUN) {
      console.log('\n  ⚠️  DRY RUN — nothing changed. Run with --confirm to execute.\n');
      return;
    }

    // Execute
    await db.transaction(async (client) => {
      const del = await client.query(
        `DELETE FROM expenses WHERE payment_date >= '2026-03-29' AND payment_date < '2026-05-01'`
      );
      console.log(`\n  🗑️  Deleted ${del.rowCount} old Jan-Apr 2026 expenses`);

      for (const e of toSeed) {
        await client.query(
          `INSERT INTO expenses (expense_name, amount, payment_date, status, description)
           VALUES ($1, $2, $3, 'paid', 'Seeded from Excel')`,
          [e.name, e.amount, e.date]
        );
      }
      console.log(`  ✅ Inserted ${toSeed.length} expenses from Excel`);
    });

    console.log('\n  ✅ Done.\n');

  } catch (err) {
    console.error('\n❌ Error:', err.message);
    process.exit(1);
  } finally {
    await db.pool.end();
  }
}

run();
