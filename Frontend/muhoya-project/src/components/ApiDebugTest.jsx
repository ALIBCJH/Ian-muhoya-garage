import { useState } from 'react';
import api from '../Services/api';

export default function ApiDebugTest() {
    const [results, setResults] = useState(null);
    const [loading, setLoading] = useState(false);

    const testAPIs = async () => {
        setLoading(true);
        const testResults = {};

        try {
            // Test Organizations
            console.log('Testing Organizations API...');
            const orgsRes = await api.organizations.getAll({ limit: 100 });
            testResults.organizations = {
                success: orgsRes?.success,
                count: orgsRes?.data?.length || 0,
                hasData: Array.isArray(orgsRes?.data),
                sample: orgsRes?.data?.[0]
            };

            // Test Clients
            console.log('Testing Clients API...');
            const clientsRes = await api.clients.getAll({ limit: 100 });
            testResults.clients = {
                success: clientsRes?.success,
                count: clientsRes?.data?.length || 0,
                hasData: Array.isArray(clientsRes?.data),
                sample: clientsRes?.data?.[0]
            };

            // Test Vehicles
            console.log('Testing Vehicles API...');
            const vehiclesRes = await api.vehicles.getAll({ limit: 1000 });
            testResults.vehicles = {
                success: vehiclesRes?.success,
                count: vehiclesRes?.data?.length || 0,
                hasData: Array.isArray(vehiclesRes?.data),
                sample: vehiclesRes?.data?.[0],
                orgVehicles: vehiclesRes?.data?.filter(v => v.organization_id)?.length || 0,
                clientVehicles: vehiclesRes?.data?.filter(v => v.client_id)?.length || 0
            };

            // Test Services
            console.log('Testing Services API...');
            const servicesRes = await api.services.getAll({ limit: 1000 });
            testResults.services = {
                success: servicesRes?.success,
                count: servicesRes?.data?.length || 0,
                hasData: Array.isArray(servicesRes?.data),
                sample: servicesRes?.data?.[0]
            };

            // Test Parts
            console.log('Testing Parts API...');
            const partsRes = await api.parts.getAll({ limit: 100 });
            testResults.parts = {
                success: partsRes?.success,
                count: partsRes?.data?.length || 0,
                hasData: Array.isArray(partsRes?.data),
                sample: partsRes?.data?.[0]
            };

            console.log('=== TEST RESULTS ===', testResults);
            setResults(testResults);
        } catch (error) {
            console.error('Test failed:', error);
            testResults.error = error.message;
            setResults(testResults);
        } finally {
            setLoading(false);
        }
    };

    return (
        <div style={{ padding: '20px', fontFamily: 'monospace' }}>
            <h1>API Debug Test</h1>
            <button
                onClick={testAPIs}
                disabled={loading}
                style={{ padding: '10px 20px', fontSize: '16px', cursor: 'pointer' }}
            >
                {loading ? 'Testing...' : 'Test All APIs'}
            </button>

            {results && (
                <div style={{ marginTop: '20px' }}>
                    <h2>Results:</h2>
                    <pre style={{ background: '#f4f4f4', padding: '10px', overflow: 'auto' }}>
                        {JSON.stringify(results, null, 2)}
                    </pre>
                </div>
            )}
        </div>
    );
}
