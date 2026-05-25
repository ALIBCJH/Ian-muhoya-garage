require('dotenv').config();
const db = require('./config/database');

const expenses = [
  // ─── JANUARY 2026 ───────────────────────────────────────────────
  // Skipping RENT / SALARY / BONUS (dated Dec 23 2025 — December entries)
  // Skipping ELECTRICITY (no price)
  // Starting from 10th Jan — BASIN
  { expense_name: 'BASIN',           amount: 130,   payment_date: '2026-01-10', description: 'January 2026' },
  { expense_name: 'CUPS',            amount: 220,   payment_date: '2026-01-10', description: 'January 2026' },
  { expense_name: 'TAPE',            amount: 70,    payment_date: '2026-01-10', description: 'January 2026' },
  { expense_name: 'TOILETERIES',     amount: 100,   payment_date: '2026-01-08', description: 'January 2026' },
  { expense_name: 'PURCHASE OF MEAT',amount: 1800,  payment_date: '2026-01-06', description: 'January 2026' },
  { expense_name: 'INTERNET',        amount: 1000,  payment_date: '2026-01-07', description: 'January 2026' },
  { expense_name: 'LOAN',            amount: 48333, payment_date: '2026-01-10', description: 'January 2026' },
  { expense_name: 'ESTHER KRA',      amount: 1500,  payment_date: '2026-01-21', description: 'January 2026' },
  { expense_name: 'NOVEMBER KRA',    amount: 7016,  payment_date: '2026-01-21', description: 'January 2026' },

  // ─── FEBRUARY 2026 ──────────────────────────────────────────────
  // Rent & first salary paid Jan 31 (for Feb)
  { expense_name: 'RENT',                   amount: 40000, payment_date: '2026-01-31', description: 'February 2026' },
  { expense_name: 'SALARY',                 amount: 5000,  payment_date: '2026-01-31', description: 'February 2026' },
  { expense_name: 'SALARY',                 amount: 15000, payment_date: '2026-02-05', description: 'February 2026' },
  { expense_name: 'SOAP',                   amount: 500,   payment_date: '2026-02-11', description: 'February 2026' },
  { expense_name: 'LOAN',                   amount: 48333, payment_date: '2026-02-10', description: 'February 2026' },
  { expense_name: 'BUSINESS PERMIT',        amount: 18100, payment_date: '2026-02-12', description: 'February 2026' },
  { expense_name: 'CR12 RENEWAL',           amount: 3400,  payment_date: '2026-02-09', description: 'February 2026' },
  { expense_name: 'DRIVER PINEFROST',       amount: 1000,  payment_date: '2026-02-16', description: 'February 2026' },
  { expense_name: 'INTERNET',               amount: 1000,  payment_date: '2026-02-16', description: 'February 2026' },
  { expense_name: 'TITHE',                  amount: 2700,  payment_date: '2026-02-19', description: 'February 2026' },
  { expense_name: 'STOCK',                  amount: 10000, payment_date: '2026-02-20', description: 'February 2026' },
  { expense_name: 'TRANSPORT',              amount: 260,   payment_date: '2026-02-20', description: 'February 2026' },
  // NGUYO CREDIT (-1100) — SKIPPED: negative amount (credit/refund)
  { expense_name: 'TISSUE',                 amount: 200,   payment_date: '2026-02-24', description: 'February 2026' },
  { expense_name: "NG'ANG'A PWANI",         amount: 1000,  payment_date: '2026-02-26', description: 'February 2026' },
  { expense_name: 'TRANSPORT',              amount: 130,   payment_date: '2026-02-26', description: 'February 2026' },
  { expense_name: 'TRUFOODS APPRECIATION',  amount: 2000,  payment_date: '2026-02-25', description: 'February 2026' },

  // ─── MARCH 2026 ─────────────────────────────────────────────────
  // TRANSPORT FOR HUHI KERUGOYA had no date — using Mar 5 (same cluster)
  { expense_name: 'BOX 21 HEAVY DUTY',               amount: 1100,  payment_date: '2026-03-03', description: 'March 2026' },
  { expense_name: 'SALARY',                           amount: 4000,  payment_date: '2026-03-04', description: 'March 2026' },
  { expense_name: 'RENT',                             amount: 40000, payment_date: '2026-03-05', description: 'March 2026' },
  { expense_name: 'SALARY',                           amount: 16000, payment_date: '2026-03-05', description: 'March 2026' },
  { expense_name: 'PETROL',                           amount: 300,   payment_date: '2026-03-05', description: 'March 2026' },
  { expense_name: 'KEROSENE',                         amount: 200,   payment_date: '2026-03-05', description: 'March 2026' },
  { expense_name: 'TRANSPORT FOR HUHI KERUGOYA',      amount: 200,   payment_date: '2026-03-05', description: 'March 2026' },
  { expense_name: 'LOAN RECOVERY',                    amount: 35303, payment_date: '2026-03-10', description: 'March 2026' },
  { expense_name: 'LOAN RECOVERY',                    amount: 12914, payment_date: '2026-03-11', description: 'March 2026' },
  { expense_name: 'DRIVER NYEWASCO FARE',             amount: 100,   payment_date: '2026-03-11', description: 'March 2026' },
  { expense_name: 'CLEANER',                          amount: 2500,  payment_date: '2026-03-12', description: 'March 2026' },
  { expense_name: 'PAYMENT FOR TITHE',                amount: 7934,  payment_date: '2026-03-13', description: 'March 2026' },
  { expense_name: 'RAMZAN SUPPORT',                   amount: 2000,  payment_date: '2026-03-13', description: 'March 2026' },
  { expense_name: 'TRANSPORT FOR DIRECTOR',           amount: 60,    payment_date: '2026-03-16', description: 'March 2026' },
  { expense_name: 'POSTER DESIGN',                    amount: 500,   payment_date: '2026-03-16', description: 'March 2026' },
  { expense_name: 'PRINTING 5 BRONCHURES',            amount: 100,   payment_date: '2026-03-16', description: 'March 2026' },
  { expense_name: 'OFFICE DATA',                      amount: 100,   payment_date: '2026-03-18', description: 'March 2026' },
  { expense_name: 'FIRE EXTINGUISHER SERVICE',        amount: 2900,  payment_date: '2026-03-18', description: 'March 2026' },
  { expense_name: 'NOVEMBER TAX',                     amount: 13000, payment_date: '2026-03-21', description: 'March 2026' },
  { expense_name: 'OFFICE DATA',                      amount: 1000,  payment_date: '2026-03-21', description: 'March 2026' },
  { expense_name: 'MURAGE',                           amount: 3000,  payment_date: '2026-03-21', description: 'March 2026' },
  { expense_name: 'DIRECTORS VEHICLE',                amount: 1500,  payment_date: '2026-03-26', description: 'March 2026' },
  { expense_name: 'DIRECTOR IAN',                     amount: 2300,  payment_date: '2026-03-28', description: 'March 2026' },
  { expense_name: 'PWANI INVOICE TRANSPORT MOMBASA',  amount: 890,   payment_date: '2026-03-30', description: 'March 2026' },
  { expense_name: 'MARIKIWA APPRECIATION',            amount: 2000,  payment_date: '2026-03-30', description: 'March 2026' },
  { expense_name: 'APPRECIATION FOR SPREAD MASTERS',  amount: 3000,  payment_date: '2026-03-30', description: 'March 2026' },
  { expense_name: 'HAND WASH',                        amount: 145,   payment_date: '2026-03-30', description: 'March 2026' },
  { expense_name: 'ESTHER TAXES',                     amount: 1500,  payment_date: '2026-03-30', description: 'March 2026' },
  { expense_name: 'PAYMENT FOR TITHE',                amount: 10116, payment_date: '2026-03-30', description: 'March 2026' },

  // ─── APRIL 2026 ─────────────────────────────────────────────────
  // First 3 entries dated Mar 19 & Mar 26 — recorded in April sheet
  // DIRECTOR VEHICLE SERVICE — SKIPPED: no price
  { expense_name: 'SALARY ADVANCE',                      amount: 2000,  payment_date: '2026-03-19', description: 'April 2026' },
  { expense_name: 'RENT',                                amount: 40000, payment_date: '2026-03-26', description: 'April 2026' },
  { expense_name: 'SALARY',                              amount: 18000, payment_date: '2026-03-26', description: 'April 2026' },
  { expense_name: 'PEUGEOT REPAIR',                      amount: 10000, payment_date: '2026-04-01', description: 'April 2026' },
  { expense_name: 'SARAH APPRECIATION',                  amount: 3000,  payment_date: '2026-04-03', description: 'April 2026' },
  { expense_name: 'PEUGEOT SPARK PLUGS',                 amount: 400,   payment_date: '2026-04-04', description: 'April 2026' },
  { expense_name: 'AUSTIN TREASURY',                     amount: 1000,  payment_date: '2026-04-09', description: 'April 2026' },
  { expense_name: 'PEUGEOT NO PLATE METAL PLATE',        amount: 800,   payment_date: '2026-04-09', description: 'April 2026' },
  { expense_name: 'LOAN RECOVERY',                       amount: 48218, payment_date: '2026-04-10', description: 'April 2026' },
  { expense_name: 'CLEANER',                             amount: 2500,  payment_date: '2026-04-15', description: 'April 2026' },
  { expense_name: 'DIRECTOR',                            amount: 500,   payment_date: '2026-04-15', description: 'April 2026' },
  { expense_name: 'OFFICE INTERNET',                     amount: 1000,  payment_date: '2026-04-15', description: 'April 2026' },
  { expense_name: 'OFFICE STATIONERY AND TOILETRIES',    amount: 1640,  payment_date: '2026-04-17', description: 'April 2026' },
  { expense_name: 'GARAGE DEBT TO DIRECTORS',            amount: 32050, payment_date: '2026-04-22', description: 'April 2026' },
  { expense_name: 'DIRECTOR',                            amount: 1000,  payment_date: '2026-04-25', description: 'April 2026' },
  { expense_name: 'PREPAIRING KARATINA TENDER',          amount: 1000,  payment_date: '2026-04-27', description: 'April 2026' },
  { expense_name: 'TRANSPORT TO KARATINA UNIVERSITY',    amount: 1500,  payment_date: '2026-04-29', description: 'April 2026' },
  { expense_name: 'TRANSPORT FAW LORRY SERVICE PARTS',   amount: 500,   payment_date: '2026-04-29', description: 'April 2026' },
  { expense_name: 'OFFICE INTERNET',                     amount: 1000,  payment_date: '2026-04-30', description: 'April 2026' },

  // ─── MAY 2026 ───────────────────────────────────────────────────
  { expense_name: 'RENT',   amount: 40000, payment_date: '2026-05-02', description: 'May 2026' },
  { expense_name: 'SALARY', amount: 6000,  payment_date: '2026-05-02', description: 'May 2026' },
];

async function seedCompanyExpenses() {
  try {
    console.log('🚀 Seeding company expenses...\n');

    // Get admin user id to assign as created_by
    const userResult = await db.query(
      `SELECT id FROM users WHERE role = 'admin' ORDER BY id LIMIT 1`
    );
    if (userResult.rows.length === 0) {
      throw new Error('No admin user found. Please seed the admin user first.');
    }
    const adminId = userResult.rows[0].id;
    console.log(`👤 Using admin user id: ${adminId}\n`);

    let inserted = 0;
    let skipped = 0;

    for (const expense of expenses) {
      // Guard: skip anything that slipped through without a valid amount
      if (!expense.amount || expense.amount <= 0) {
        console.log(`⏭️  Skipped (no/invalid amount): ${expense.expense_name}`);
        skipped++;
        continue;
      }

      await db.query(
        `INSERT INTO expenses
           (expense_name, amount, payment_date, description, status, payment_details, created_by)
         VALUES ($1, $2, $3, $4, 'paid', 'Seeded from company expenses records', $5)`,
        [
          expense.expense_name,
          expense.amount,
          expense.payment_date,
          expense.description,
          adminId,
        ]
      );

      console.log(`✅ ${expense.payment_date}  ${expense.expense_name.padEnd(45)} KSh ${expense.amount.toLocaleString()}`);
      inserted++;
    }

    // Summary per month
    const months = [...new Set(expenses.map(e => e.description))];
    console.log('\n─────────────────────────────────────────────────────');
    console.log('📊 Summary by month:');
    for (const month of months) {
      const monthExpenses = expenses.filter(e => e.description === month && e.amount > 0);
      const total = monthExpenses.reduce((sum, e) => sum + e.amount, 0);
      console.log(`   ${month.padEnd(18)}  ${monthExpenses.length} entries   KSh ${total.toLocaleString()}`);
    }

    const grandTotal = expenses.filter(e => e.amount > 0).reduce((sum, e) => sum + e.amount, 0);
    console.log('─────────────────────────────────────────────────────');
    console.log(`\n✅ Done: ${inserted} inserted, ${skipped} skipped`);
    console.log(`💰 Grand total seeded: KSh ${grandTotal.toLocaleString()}`);

    process.exit(0);
  } catch (error) {
    console.error('\n❌ Seeding failed:', error.message);
    process.exit(1);
  }
}

seedCompanyExpenses();
