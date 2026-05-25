-- ============================================
-- RESET DATABASE DATA (Keep Users Only)
-- ============================================
-- This script deletes all business data but keeps user accounts
-- Run this to start fresh testing

BEGIN;

-- Disable foreign key checks temporarily
SET session_replication_role = 'replica';

-- ============================================
-- DELETE BUSINESS DATA (in correct order due to foreign keys)
-- ============================================

-- 1. Delete service-related data
DELETE FROM service_parts;
DELETE FROM service_records;

-- 2. Delete invoices
DELETE FROM invoice_items;
DELETE FROM invoices;

-- 3. Delete other services
DELETE FROM other_services;

-- 4. Delete expenses
DELETE FROM expenses;

-- 5. Delete batch-related data
DELETE FROM part_batches;

-- 6. Delete parts
DELETE FROM parts;

-- 7. Delete vehicles
DELETE FROM vehicles;

-- 8. Delete clients and organizations
DELETE FROM clients;
DELETE FROM organizations;

-- Re-enable foreign key checks
SET session_replication_role = 'origin';

-- ============================================
-- RESET SEQUENCES (Start IDs from 1)
-- ============================================

ALTER SEQUENCE IF EXISTS organizations_id_seq RESTART WITH 1;
ALTER SEQUENCE IF EXISTS clients_id_seq RESTART WITH 1;
ALTER SEQUENCE IF EXISTS vehicles_id_seq RESTART WITH 1;
ALTER SEQUENCE IF EXISTS parts_id_seq RESTART WITH 1;
ALTER SEQUENCE IF EXISTS part_batches_id_seq RESTART WITH 1;
ALTER SEQUENCE IF EXISTS service_records_id_seq RESTART WITH 1;
ALTER SEQUENCE IF EXISTS service_parts_id_seq RESTART WITH 1;
ALTER SEQUENCE IF EXISTS other_services_id_seq RESTART WITH 1;
ALTER SEQUENCE IF EXISTS expenses_id_seq RESTART WITH 1;
ALTER SEQUENCE IF EXISTS invoices_id_seq RESTART WITH 1;
ALTER SEQUENCE IF EXISTS invoice_items_id_seq RESTART WITH 1;

-- ============================================
-- VERIFY DELETION
-- ============================================

SELECT 'Data Reset Complete!' as status;
SELECT 'Users Preserved:' as info, COUNT(*) as count FROM users;
SELECT 'Organizations Deleted:' as info, COUNT(*) as count FROM organizations;
SELECT 'Clients Deleted:' as info, COUNT(*) as count FROM clients;
SELECT 'Vehicles Deleted:' as info, COUNT(*) as count FROM vehicles;
SELECT 'Parts Deleted:' as info, COUNT(*) as count FROM parts;
SELECT 'Batches Deleted:' as info, COUNT(*) as count FROM part_batches;
SELECT 'Services Deleted:' as info, COUNT(*) as count FROM service_records;
SELECT 'Service Parts Deleted:' as info, COUNT(*) as count FROM service_parts;
SELECT 'Other Services Deleted:' as info, COUNT(*) as count FROM other_services;
SELECT 'Expenses Deleted:' as info, COUNT(*) as count FROM expenses;
SELECT 'Invoices Deleted:' as info, COUNT(*) as count FROM invoices;
SELECT 'Invoice Items Deleted:' as info, COUNT(*) as count FROM invoice_items;

COMMIT;

-- ============================================
-- SUMMARY
-- ============================================
-- All business data has been deleted
-- User accounts are preserved
-- All ID sequences reset to 1
-- You can now start fresh testing!
-- ============================================
