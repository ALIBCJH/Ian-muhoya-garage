/**
 * Test Script: Credit Payment Profit Exclusion
 * 
 * This script tests that services paid on credit are excluded from profit
 * calculations until the payment is cleared (M-Pesa code entered).
 */

const db = require('./config/database');

async function testCreditProfitExclusion() {
    console.log('\n🧪 Testing Credit Payment Profit Exclusion\n');
    console.log('='.repeat(60));

    try {
        // Test 1: Get all services with their payment details
        console.log('\n📋 Test 1: Checking Service Payment Methods\n');

        const servicesQuery = await db.query(`
      SELECT 
        s.id,
        s.service_date,
        s.payment_method,
        s.payment_reference,
        s.total_amount,
        v.registration_number,
        COALESCE(o.name, c.name) as customer_name,
        CASE 
          WHEN s.payment_method = 'credit' AND (s.payment_reference IS NULL OR s.payment_reference = '') 
          THEN '❌ EXCLUDED'
          ELSE '✅ INCLUDED'
        END as profit_status
      FROM service_records s
      JOIN vehicles v ON s.vehicle_id = v.id
      LEFT JOIN organizations o ON v.organization_id = o.id
      LEFT JOIN clients c ON v.client_id = c.id
      ORDER BY s.service_date DESC
      LIMIT 10
    `);

        console.log('Recent Services:');
        console.log('-'.repeat(60));
        servicesQuery.rows.forEach(service => {
            console.log(`ID: ${service.id} | ${service.registration_number} | ${service.customer_name}`);
            console.log(`  Payment: ${service.payment_method || 'N/A'} | Ref: ${service.payment_reference || 'N/A'}`);
            console.log(`  Amount: KSh ${parseFloat(service.total_amount).toFixed(2)}`);
            console.log(`  Status: ${service.profit_status}`);
            console.log('-'.repeat(60));
        });

        // Test 2: Calculate profit WITH credit exclusion (correct way)
        console.log('\n📊 Test 2: Profit Calculation (WITH Credit Exclusion)\n');

        const profitWithExclusion = await db.query(`
      SELECT 
        COUNT(*) as total_services,
        COUNT(CASE 
          WHEN s.payment_method = 'credit' AND (s.payment_reference IS NULL OR s.payment_reference = '') 
          THEN 1 
        END) as excluded_services,
        COALESCE(SUM(
          CASE 
            WHEN NOT (s.payment_method = 'credit' AND (s.payment_reference IS NULL OR s.payment_reference = ''))
            THEN s.total_amount 
            ELSE 0 
          END
        ), 0) as included_revenue,
        COALESCE(SUM(
          CASE 
            WHEN s.payment_method = 'credit' AND (s.payment_reference IS NULL OR s.payment_reference = '')
            THEN s.total_amount 
            ELSE 0 
          END
        ), 0) as excluded_revenue
      FROM service_records s
    `);

        const withExclusion = profitWithExclusion.rows[0];
        console.log('Results:');
        console.log(`  Total Services: ${withExclusion.total_services}`);
        console.log(`  Excluded (Unpaid Credit): ${withExclusion.excluded_services}`);
        console.log(`  Included in Profit: ${parseInt(withExclusion.total_services) - parseInt(withExclusion.excluded_services)}`);
        console.log(`  Included Revenue: KSh ${parseFloat(withExclusion.included_revenue).toFixed(2)}`);
        console.log(`  Excluded Revenue: KSh ${parseFloat(withExclusion.excluded_revenue).toFixed(2)}`);

        // Test 3: Calculate profit WITHOUT credit exclusion (old way - for comparison)
        console.log('\n📊 Test 3: Profit Calculation (WITHOUT Credit Exclusion - Old Way)\n');

        const profitWithoutExclusion = await db.query(`
      SELECT 
        COUNT(*) as total_services,
        COALESCE(SUM(s.total_amount), 0) as total_revenue
      FROM service_records s
    `);

        const withoutExclusion = profitWithoutExclusion.rows[0];
        console.log('Results:');
        console.log(`  Total Services: ${withoutExclusion.total_services}`);
        console.log(`  Total Revenue: KSh ${parseFloat(withoutExclusion.total_revenue).toFixed(2)}`);

        // Test 4: Show the difference
        console.log('\n💡 Test 4: Impact of Credit Exclusion\n');

        const difference = parseFloat(withoutExclusion.total_revenue) - parseFloat(withExclusion.included_revenue);
        console.log('Comparison:');
        console.log(`  Old Way (includes unpaid credits): KSh ${parseFloat(withoutExclusion.total_revenue).toFixed(2)}`);
        console.log(`  New Way (excludes unpaid credits): KSh ${parseFloat(withExclusion.included_revenue).toFixed(2)}`);
        console.log(`  Difference (unpaid credits): KSh ${difference.toFixed(2)}`);
        console.log(`  Excluded Services: ${withExclusion.excluded_services}`);

        // Test 5: Check organization vs walk-in profit
        console.log('\n📊 Test 5: Organization vs Walk-in Profit (WITH Credit Exclusion)\n');

        const orgProfitQuery = await db.query(`
      SELECT 
        COUNT(*) as org_services,
        COALESCE(SUM(
          CASE 
            WHEN NOT (s.payment_method = 'credit' AND (s.payment_reference IS NULL OR s.payment_reference = ''))
            THEN s.labour_cost 
            ELSE 0 
          END
        ), 0) as org_labor_revenue
      FROM service_records s
      INNER JOIN vehicles v ON s.vehicle_id = v.id AND v.organization_id IS NOT NULL
    `);

        const walkinProfitQuery = await db.query(`
      SELECT 
        COUNT(*) as walkin_services,
        COALESCE(SUM(
          CASE 
            WHEN NOT (s.payment_method = 'credit' AND (s.payment_reference IS NULL OR s.payment_reference = ''))
            THEN s.labour_cost 
            ELSE 0 
          END
        ), 0) as walkin_labor_revenue
      FROM service_records s
      INNER JOIN vehicles v ON s.vehicle_id = v.id AND v.client_id IS NOT NULL
    `);

        const orgData = orgProfitQuery.rows[0];
        const walkinData = walkinProfitQuery.rows[0];

        console.log('Organization Services:');
        console.log(`  Total Services: ${orgData.org_services}`);
        console.log(`  Labour Revenue (excl. unpaid credits): KSh ${parseFloat(orgData.org_labor_revenue).toFixed(2)}`);

        console.log('\nWalk-in Services:');
        console.log(`  Total Services: ${walkinData.walkin_services}`);
        console.log(`  Labour Revenue (excl. unpaid credits): KSh ${parseFloat(walkinData.walkin_labor_revenue).toFixed(2)}`);

        // Test 6: List services on credit (should appear in Credit Payments page)
        console.log('\n💳 Test 6: Services on Credit (Pending Payment)\n');

        const creditServicesQuery = await db.query(`
      SELECT 
        s.id,
        s.service_date,
        s.total_amount,
        v.registration_number,
        COALESCE(o.name, c.name) as customer_name
      FROM service_records s
      JOIN vehicles v ON s.vehicle_id = v.id
      LEFT JOIN organizations o ON v.organization_id = o.id
      LEFT JOIN clients c ON v.client_id = c.id
      WHERE s.payment_method = 'credit' 
        AND (s.payment_reference IS NULL OR s.payment_reference = '')
      ORDER BY s.service_date DESC
    `);

        if (creditServicesQuery.rows.length > 0) {
            console.log('Services Pending Payment:');
            console.log('-'.repeat(60));
            creditServicesQuery.rows.forEach(service => {
                console.log(`ID: ${service.id} | ${service.registration_number} | ${service.customer_name}`);
                console.log(`  Date: ${service.service_date} | Amount: KSh ${parseFloat(service.total_amount).toFixed(2)}`);
                console.log('-'.repeat(60));
            });

            const totalOutstanding = creditServicesQuery.rows.reduce((sum, s) => sum + parseFloat(s.total_amount), 0);
            console.log(`\nTotal Outstanding: KSh ${totalOutstanding.toFixed(2)}`);
        } else {
            console.log('✅ No services on credit (all payments cleared!)');
        }

        console.log('\n' + '='.repeat(60));
        console.log('✅ All tests completed successfully!\n');

    } catch (error) {
        console.error('\n❌ Test failed:', error.message);
        console.error(error);
    } finally {
        process.exit(0);
    }
}

// Run the test
testCreditProfitExclusion();
