-- ============================================
-- CLEAR ALL DATA EXCEPT USER AUTHENTICATION
-- ============================================
-- This script deletes all business data while preserving user accounts
-- Run this to reset the system to a clean state for production/testing
-- 
-- WARNING: This action is IRREVERSIBLE!
-- Make sure you have a backup before running this script.
-- ============================================

BEGIN;

-- Disable foreign key checks temporarily (PostgreSQL)
SET session_replication_role = 'replica';

-- ============================================
-- DELETE SERVICE-RELATED DATA
-- ============================================
TRUNCATE TABLE service_repairs CASCADE;
TRUNCATE TABLE service_parts CASCADE;
TRUNCATE TABLE service_records CASCADE;

-- ============================================
-- DELETE PARTS & INVENTORY DATA
-- ============================================
TRUNCATE TABLE part_batches CASCADE;
TRUNCATE TABLE parts CASCADE;

-- ============================================
-- DELETE VEHICLE DATA
-- ============================================
TRUNCATE TABLE vehicles CASCADE;

-- ============================================
-- DELETE CLIENT DATA
-- ============================================
TRUNCATE TABLE clients CASCADE;

-- ============================================
-- DELETE ORGANIZATION DATA
-- ============================================
TRUNCATE TABLE organizations CASCADE;

-- ============================================
-- DELETE FINANCIAL DATA
-- ============================================
TRUNCATE TABLE invoices CASCADE;
TRUNCATE TABLE expenses CASCADE;
TRUNCATE TABLE other_services CASCADE;

-- ============================================
-- RESET SEQUENCES (Auto-increment IDs)
-- ============================================
-- This ensures new records start from ID 1

-- Service-related sequences
ALTER SEQUENCE IF EXISTS service_records_id_seq RESTART WITH 1;
ALTER SEQUENCE IF EXISTS service_parts_id_seq RESTART WITH 1;
ALTER SEQUENCE IF EXISTS service_repairs_id_seq RESTART WITH 1;

-- Parts & inventory sequences
ALTER SEQUENCE IF EXISTS parts_id_seq RESTART WITH 1;
ALTER SEQUENCE IF EXISTS part_batches_id_seq RESTART WITH 1;

-- Vehicle sequences
ALTER SEQUENCE IF EXISTS vehicles_id_seq RESTART WITH 1;

-- Client sequences
ALTER SEQUENCE IF EXISTS clients_id_seq RESTART WITH 1;

-- Organization sequences
ALTER SEQUENCE IF EXISTS organizations_id_seq RESTART WITH 1;

-- Financial sequences
ALTER SEQUENCE IF EXISTS invoices_id_seq RESTART WITH 1;
ALTER SEQUENCE IF EXISTS expenses_id_seq RESTART WITH 1;
ALTER SEQUENCE IF EXISTS other_services_id_seq RESTART WITH 1;

-- Re-enable foreign key checks
SET session_replication_role = 'origin';

COMMIT;

-- ============================================
-- VERIFICATION QUERIES
-- ============================================
-- Run these to verify the data was cleared

SELECT 'Users (PRESERVED)' as table_name, COUNT(*) as count FROM users
UNION ALL
SELECT 'Service Records', COUNT(*) FROM service_records
UNION ALL
SELECT 'Service Parts', COUNT(*) FROM service_parts
UNION ALL
SELECT 'Service Repairs', COUNT(*) FROM service_repairs
UNION ALL
SELECT 'Parts', COUNT(*) FROM parts
UNION ALL
SELECT 'Part Batches', COUNT(*) FROM part_batches
UNION ALL
SELECT 'Vehicles', COUNT(*) FROM vehicles
UNION ALL
SELECT 'Clients', COUNT(*) FROM clients
UNION ALL
SELECT 'Organizations', COUNT(*) FROM organizations
UNION ALL
SELECT 'Invoices', COUNT(*) FROM invoices
UNION ALL
SELECT 'Expenses', COUNT(*) FROM expenses
UNION ALL
SELECT 'Other Services', COUNT(*) FROM other_services
ORDER BY table_name;

-- ============================================
-- EXPECTED RESULTS:
-- ============================================
-- Users (PRESERVED): Should show your user count (NOT 0)
-- All other tables: Should show 0
-- ============================================
