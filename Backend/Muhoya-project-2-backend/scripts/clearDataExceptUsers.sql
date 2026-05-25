-- Script to clear all data except user authentication data
-- This allows fresh testing while keeping login credentials
-- Date: 2025-11-09

BEGIN;

-- Disable foreign key checks temporarily
SET session_replication_role = 'replica';

-- Clear service-related data (in order due to foreign keys)
TRUNCATE TABLE service_parts CASCADE;
TRUNCATE TABLE service_records CASCADE;

-- Clear vehicle data
TRUNCATE TABLE vehicles CASCADE;

-- Clear organization and client data
TRUNCATE TABLE organizations CASCADE;
TRUNCATE TABLE clients CASCADE;

-- Clear parts and inventory data
TRUNCATE TABLE part_batches CASCADE;
TRUNCATE TABLE parts CASCADE;

-- Clear expenses
TRUNCATE TABLE expenses CASCADE;

-- Clear other services
TRUNCATE TABLE other_services CASCADE;

-- Re-enable foreign key checks
SET session_replication_role = 'origin';

COMMIT;

-- Verify what's left
SELECT 'users' as table_name, COUNT(*) as remaining_records FROM users
UNION ALL
SELECT 'organizations', COUNT(*) FROM organizations
UNION ALL
SELECT 'clients', COUNT(*) FROM clients
UNION ALL
SELECT 'vehicles', COUNT(*) FROM vehicles
UNION ALL
SELECT 'parts', COUNT(*) FROM parts
UNION ALL
SELECT 'part_batches', COUNT(*) FROM part_batches
UNION ALL
SELECT 'service_records', COUNT(*) FROM service_records
UNION ALL
SELECT 'service_parts', COUNT(*) FROM service_parts
UNION ALL
SELECT 'expenses', COUNT(*) FROM expenses
UNION ALL
SELECT 'other_services', COUNT(*) FROM other_services;
