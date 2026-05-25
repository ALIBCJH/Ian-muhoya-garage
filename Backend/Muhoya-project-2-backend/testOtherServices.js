/**
 * Test script for Other Services API
 * Run with: node testOtherServices.js
 */

const API_BASE = 'http://localhost:3000/api';

async function testOtherServices() {
    console.log('🧪 Testing Other Services API...\n');

    try {
        // Test 1: Create a service
        console.log('1️⃣ Creating a test service...');
        const createResponse = await fetch(`${API_BASE}/other-services`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                service_name: 'Equipment Rental',
                service_date: '2024-10-30',
                offered_by: 'Muhoya Garage',
                offered_to: 'Test Client',
                payment_amount: 5000,
                payment_method: 'mpesa',
                payment_reference: 'TEST123456',
                description: 'Test service for API validation'
            })
        });

        if (!createResponse.ok) {
            throw new Error(`Create failed: ${createResponse.status}`);
        }

        const createData = await createResponse.json();
        console.log('✅ Service created:', createData.data);
        const serviceId = createData.data.id;

        // Test 2: Get all services
        console.log('\n2️⃣ Fetching all services...');
        const getAllResponse = await fetch(`${API_BASE}/other-services`);
        const getAllData = await getAllResponse.json();
        console.log(`✅ Found ${getAllData.data.length} service(s)`);

        // Test 3: Get single service
        console.log('\n3️⃣ Fetching single service...');
        const getOneResponse = await fetch(`${API_BASE}/other-services/${serviceId}`);
        const getOneData = await getOneResponse.json();
        console.log('✅ Service retrieved:', getOneData.data.service_name);

        // Test 4: Update service
        console.log('\n4️⃣ Updating service...');
        const updateResponse = await fetch(`${API_BASE}/other-services/${serviceId}`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                payment_amount: 6000,
                notes: 'Updated via test script'
            })
        });
        const updateData = await updateResponse.json();
        console.log('✅ Service updated:', updateData.data.payment_amount);

        // Test 5: Get statistics
        console.log('\n5️⃣ Fetching statistics...');
        const statsResponse = await fetch(`${API_BASE}/other-services/stats/summary`);
        const statsData = await statsResponse.json();
        console.log('✅ Statistics:', statsData.data);

        // Test 6: Delete service
        console.log('\n6️⃣ Deleting test service...');
        const deleteResponse = await fetch(`${API_BASE}/other-services/${serviceId}`, {
            method: 'DELETE'
        });
        const deleteData = await deleteResponse.json();
        console.log('✅ Service deleted');

        console.log('\n🎉 All tests passed!');
    } catch (error) {
        console.error('\n❌ Test failed:', error.message);
        console.error('Make sure:');
        console.error('  1. Backend server is running (npm start)');
        console.error('  2. Database migration has been run');
        console.error('  3. Database is accessible');
    }
}

// Run tests
testOtherServices();
