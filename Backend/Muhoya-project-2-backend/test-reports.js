require('dotenv').config();
const { getWeeklyReport, getMonthlyReport } = require('./controllers/reportsController');

// Mock request and response objects
const mockReq = {
    user: { id: 1, email: 'admin@muhoya.com', role: 'admin' }
};

const mockRes = {
    status: function (code) {
        this.statusCode = code;
        return this;
    },
    json: function (data) {
        console.log('\n📊 Response Status:', this.statusCode || 200);
        console.log('📊 Response Data:', JSON.stringify(data, null, 2));
        return this;
    }
};

async function testReports() {
    console.log('🧪 Testing Weekly Report...\n');
    try {
        await getWeeklyReport(mockReq, mockRes);
    } catch (error) {
        console.error('❌ Weekly Report Error:', error.message);
    }

    console.log('\n' + '='.repeat(80) + '\n');

    console.log('🧪 Testing Monthly Report...\n');
    try {
        await getMonthlyReport(mockReq, mockRes);
    } catch (error) {
        console.error('❌ Monthly Report Error:', error.message);
    }

    process.exit(0);
}

testReports();
