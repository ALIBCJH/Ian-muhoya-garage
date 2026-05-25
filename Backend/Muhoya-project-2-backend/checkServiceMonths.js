const db = require('./config/database');

async function checkServiceMonths() {
  console.log('📅 Checking Service Records by Month');
  console.log('='.repeat(70));

  try {
    // Get all service records with dates
    const result = await db.query(`
      SELECT 
        TO_CHAR(service_date, 'YYYY-MM') as month,
        TO_CHAR(service_date, 'Month YYYY') as month_name,
        COUNT(*) as service_count,
        SUM(total_amount) as total_revenue,
        MIN(service_date) as first_service,
        MAX(service_date) as last_service
      FROM service_records
      GROUP BY TO_CHAR(service_date, 'YYYY-MM'), TO_CHAR(service_date, 'Month YYYY')
      ORDER BY TO_CHAR(service_date, 'YYYY-MM') ASC
    `);

    if (result.rows.length === 0) {
      console.log('❌ No service records found in database');
      return;
    }

    console.log(`\n✅ Found service records in ${result.rows.length} different months:\n`);

    let totalServices = 0;
    let totalRevenue = 0;

    result.rows.forEach((row, index) => {
      const services = parseInt(row.service_count);
      const revenue = parseFloat(row.total_revenue || 0);
      totalServices += services;
      totalRevenue += revenue;

      console.log(`${index + 1}. ${row.month_name.trim()}`);
      console.log(`   Period: ${row.month}`);
      console.log(`   Services: ${services}`);
      console.log(`   Revenue: KES ${revenue.toLocaleString('en-KE', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`);
      console.log(`   First Service: ${new Date(row.first_service).toLocaleDateString()}`);
      console.log(`   Last Service: ${new Date(row.last_service).toLocaleDateString()}`);
      console.log('');
    });

    console.log('='.repeat(70));
    console.log('📊 SUMMARY');
    console.log('='.repeat(70));
    console.log(`Total Months with Services: ${result.rows.length}`);
    console.log(`Total Services: ${totalServices}`);
    console.log(`Total Revenue: KES ${totalRevenue.toLocaleString('en-KE', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`);
    console.log(`Average Services per Month: ${(totalServices / result.rows.length).toFixed(1)}`);
    console.log(`Average Revenue per Month: KES ${(totalRevenue / result.rows.length).toLocaleString('en-KE', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`);

    // Get breakdown by client type
    console.log('\n' + '='.repeat(70));
    console.log('📋 BREAKDOWN BY CLIENT TYPE');
    console.log('='.repeat(70));

    const clientTypeResult = await db.query(`
      SELECT 
        CASE 
          WHEN v.organization_id IS NOT NULL THEN 'Organization'
          WHEN v.client_id IS NOT NULL THEN 'Walk-in Client'
          ELSE 'Unknown'
        END as client_type,
        COUNT(*) as service_count,
        SUM(sr.total_amount) as total_revenue
      FROM service_records sr
      JOIN vehicles v ON sr.vehicle_id = v.id
      GROUP BY client_type
      ORDER BY service_count DESC
    `);

    clientTypeResult.rows.forEach(row => {
      console.log(`\n${row.client_type}:`);
      console.log(`  Services: ${row.service_count}`);
      console.log(`  Revenue: KES ${parseFloat(row.total_revenue || 0).toLocaleString('en-KE', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`);
    });

    // Get top organizations/clients
    console.log('\n' + '='.repeat(70));
    console.log('🏆 TOP 5 ORGANIZATIONS BY SERVICE COUNT');
    console.log('='.repeat(70));

    const topOrgsResult = await db.query(`
      SELECT 
        o.name,
        COUNT(sr.id) as service_count,
        SUM(sr.total_amount) as total_revenue
      FROM service_records sr
      JOIN vehicles v ON sr.vehicle_id = v.id
      JOIN organizations o ON v.organization_id = o.id
      GROUP BY o.name
      ORDER BY service_count DESC
      LIMIT 5
    `);

    topOrgsResult.rows.forEach((row, index) => {
      console.log(`\n${index + 1}. ${row.name}`);
      console.log(`   Services: ${row.service_count}`);
      console.log(`   Revenue: KES ${parseFloat(row.total_revenue || 0).toLocaleString('en-KE', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`);
    });

    console.log('\n' + '='.repeat(70));

  } catch (error) {
    console.error('\n❌ Error:', error.message);
    console.error(error);
  } finally {
    await db.pool.end();
  }
}

checkServiceMonths();
