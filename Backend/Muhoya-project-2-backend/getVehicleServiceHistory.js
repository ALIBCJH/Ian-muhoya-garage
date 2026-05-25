/**
 * Vehicle Service History Lookup
 * 
 * Enter a vehicle registration number to get complete service history
 * Separates organization clients and walk-in clients
 */

const db = require('./config/database');
const readline = require('readline');

const rl = readline.createInterface({
  input: process.stdin,
  output: process.stdout
});

const question = (query) => new Promise((resolve) => rl.question(query, resolve));

const formatCurrency = (amount) => {
  return `KES ${parseFloat(amount || 0).toLocaleString('en-KE', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
};

const formatDate = (date) => {
  return new Date(date).toLocaleDateString('en-KE', { 
    year: 'numeric', 
    month: 'short', 
    day: 'numeric' 
  });
};

const getServiceHistory = async () => {
  console.log('\n╔' + '═'.repeat(68) + '╗');
  console.log('║' + ' '.repeat(15) + 'VEHICLE SERVICE HISTORY LOOKUP' + ' '.repeat(23) + '║');
  console.log('╚' + '═'.repeat(68) + '╝\n');

  try {
    const client = await db.pool.connect();

    try {
      // Ask for vehicle registration
      const regNumber = await question('Enter Vehicle Registration Number: ');
      
      if (!regNumber || regNumber.trim() === '') {
        console.log('\n❌ Please enter a valid registration number.\n');
        rl.close();
        process.exit(0);
      }

      const reg = regNumber.trim().toUpperCase();

      console.log('\n🔍 Searching for vehicle: ' + reg + '\n');
      console.log('='.repeat(70));

      // ── 1. Get Vehicle Information ──────────────────────────────────────
      const vehicleResult = await client.query(`
        SELECT 
          v.id,
          v.registration_number,
          v.make_model,
          v.vehicle_type,
          v.year,
          v.color,
          v.organization_id,
          v.client_id,
          o.name as organization_name,
          o.contact_person as org_contact,
          o.phone as org_phone,
          o.email as org_email,
          c.name as client_name,
          c.phone as client_phone,
          c.email as client_email,
          CASE 
            WHEN v.organization_id IS NOT NULL THEN 'Organization'
            WHEN v.client_id IS NOT NULL THEN 'Walk-in Client'
            ELSE 'Unknown'
          END as owner_type
        FROM vehicles v
        LEFT JOIN organizations o ON v.organization_id = o.id
        LEFT JOIN clients c ON v.client_id = c.id
        WHERE UPPER(v.registration_number) = $1
      `, [reg]);

      if (vehicleResult.rows.length === 0) {
        console.log(`\n❌ Vehicle "${reg}" not found in the system.\n`);
        rl.close();
        process.exit(0);
      }

      const vehicle = vehicleResult.rows[0];

      // ── 2. Display Vehicle Information ──────────────────────────────────
      console.log('\n📋 VEHICLE INFORMATION\n');
      console.log(`   Registration: ${vehicle.registration_number}`);
      console.log(`   Make/Model: ${vehicle.make_model || 'N/A'}`);
      console.log(`   Type: ${vehicle.vehicle_type || 'N/A'}`);
      console.log(`   Year: ${vehicle.year || 'N/A'}`);
      console.log(`   Color: ${vehicle.color || 'N/A'}`);
      console.log(`   Owner Type: ${vehicle.owner_type}`);

      // ── 3. Display Owner Information (Separated by Type) ────────────────
      console.log('\n' + '='.repeat(70));

      if (vehicle.owner_type === 'Organization') {
        console.log('\n🏢 ORGANIZATION CLIENT\n');
        console.log(`   Organization: ${vehicle.organization_name}`);
        console.log(`   Contact Person: ${vehicle.org_contact || 'N/A'}`);
        console.log(`   Phone: ${vehicle.org_phone || 'N/A'}`);
        console.log(`   Email: ${vehicle.org_email || 'N/A'}`);
      } else if (vehicle.owner_type === 'Walk-in Client') {
        console.log('\n👤 WALK-IN CLIENT\n');
        console.log(`   Client Name: ${vehicle.client_name}`);
        console.log(`   Phone: ${vehicle.client_phone || 'N/A'}`);
        console.log(`   Email: ${vehicle.client_email || 'N/A'}`);
      }

      // ── 4. Get Service History ──────────────────────────────────────────
      const servicesResult = await client.query(`
        SELECT 
          sr.id,
          sr.service_date,
          sr.description,
          sr.mileage,
          sr.labour_cost,
          sr.parts_total,
          sr.total_amount,
          sr.status,
          sr.mechanic_name,
          sr.payment_method,
          sr.notes,
          COUNT(sp.id) as parts_count
        FROM service_records sr
        LEFT JOIN service_parts sp ON sr.id = sp.service_id
        WHERE sr.vehicle_id = $1
        GROUP BY sr.id
        ORDER BY sr.service_date DESC
      `, [vehicle.id]);

      console.log('\n' + '='.repeat(70));
      console.log('\n📊 SERVICE HISTORY\n');

      if (servicesResult.rows.length === 0) {
        console.log('   No service records found for this vehicle.\n');
      } else {
        console.log(`   Total Services: ${servicesResult.rows.length}\n`);

        // Calculate totals
        let totalSpent = 0;
        let totalLabour = 0;
        let totalParts = 0;

        for (const [index, service] of servicesResult.rows.entries()) {
          totalSpent += parseFloat(service.total_amount || 0);
          totalLabour += parseFloat(service.labour_cost || 0);
          totalParts += parseFloat(service.parts_total || 0);

          console.log(`   ┌─ Service #${service.id} ─────────────────────────────────────────`);
          console.log(`   │ Date: ${formatDate(service.service_date)}`);
          console.log(`   │ Description: ${service.description || 'N/A'}`);
          console.log(`   │ Status: ${service.status.toUpperCase()}`);
          
          if (service.mileage) {
            console.log(`   │ Mileage: ${service.mileage.toLocaleString()} km`);
          }
          
          if (service.mechanic_name) {
            console.log(`   │ Mechanic: ${service.mechanic_name}`);
          }

          console.log(`   │`);
          console.log(`   │ Parts Used: ${service.parts_count}`);
          console.log(`   │ Parts Cost: ${formatCurrency(service.parts_total)}`);
          console.log(`   │ Labour Cost: ${formatCurrency(service.labour_cost)}`);
          console.log(`   │ Total Amount: ${formatCurrency(service.total_amount)}`);
          
          if (service.payment_method) {
            console.log(`   │ Payment: ${service.payment_method.toUpperCase()}`);
          }

          // Get parts for this service
          const partsResult = await client.query(`
            SELECT 
              p.part_name,
              p.part_code,
              sp.quantity,
              sp.unit_price,
              sp.subtotal,
              sp.part_type
            FROM service_parts sp
            JOIN parts p ON sp.part_id = p.id
            WHERE sp.service_id = $1
            ORDER BY p.part_name
          `, [service.id]);

          if (partsResult.rows.length > 0) {
            console.log(`   │`);
            console.log(`   │ Parts Details:`);
            partsResult.rows.forEach(part => {
              const unit = part.part_type === 'liquid' ? 'L' : 'pcs';
              console.log(`   │   • ${part.part_name} (${part.part_code})`);
              console.log(`   │     Qty: ${part.quantity} ${unit} @ ${formatCurrency(part.unit_price)} = ${formatCurrency(part.subtotal)}`);
            });
          }

          if (service.notes) {
            console.log(`   │`);
            console.log(`   │ Notes: ${service.notes}`);
          }

          console.log(`   └${'─'.repeat(65)}`);
          
          if (index < servicesResult.rows.length - 1) {
            console.log('');
          }
        }

        // ── 5. Summary Statistics ────────────────────────────────────────
        console.log('\n' + '='.repeat(70));
        console.log('\n💰 FINANCIAL SUMMARY\n');
        console.log(`   Total Services: ${servicesResult.rows.length}`);
        console.log(`   Total Spent: ${formatCurrency(totalSpent)}`);
        console.log(`   Total Parts: ${formatCurrency(totalParts)}`);
        console.log(`   Total Labour: ${formatCurrency(totalLabour)}`);
        console.log(`   Average per Service: ${formatCurrency(totalSpent / servicesResult.rows.length)}`);

        // Service status breakdown
        const statusResult = await client.query(`
          SELECT 
            status,
            COUNT(*) as count,
            SUM(total_amount) as total
          FROM service_records
          WHERE vehicle_id = $1
          GROUP BY status
        `, [vehicle.id]);

        console.log('\n📈 SERVICE STATUS BREAKDOWN\n');
        statusResult.rows.forEach(stat => {
          console.log(`   ${stat.status.toUpperCase()}: ${stat.count} service(s) - ${formatCurrency(stat.total)}`);
        });

        // Recent vs older services
        const recentDate = new Date();
        recentDate.setMonth(recentDate.getMonth() - 3);

        const recentResult = await client.query(`
          SELECT 
            CASE 
              WHEN service_date >= $1 THEN 'Last 3 Months'
              ELSE 'Older'
            END as period,
            COUNT(*) as count,
            SUM(total_amount) as total
          FROM service_records
          WHERE vehicle_id = $2
          GROUP BY period
        `, [recentDate.toISOString().split('T')[0], vehicle.id]);

        console.log('\n📅 SERVICE TIMELINE\n');
        recentResult.rows.forEach(period => {
          console.log(`   ${period.period}: ${period.count} service(s) - ${formatCurrency(period.total)}`);
        });
      }

      console.log('\n' + '='.repeat(70) + '\n');

    } finally {
      client.release();
      rl.close();
    }

    process.exit(0);
  } catch (err) {
    console.error('\n❌ Error:', err.message);
    console.error(err.stack);
    rl.close();
    process.exit(1);
  }
};

getServiceHistory();
