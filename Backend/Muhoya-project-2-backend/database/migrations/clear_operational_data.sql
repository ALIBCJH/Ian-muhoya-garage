-- ============================================
-- CLEAR ALL OPERATIONAL DATA
-- Preserves: users table (authentication data)
-- Deletes: All operational data
-- ============================================

-- IMPORTANT: This script will delete ALL operational data
-- Make sure you have a backup before running this!

BEGIN;

-- Disable triggers temporarily for faster deletion
SET session_replication_role = 'replica';

-- ============================================
-- DELETE OPERATIONAL DATA (in order of dependencies)
-- ============================================

-- 1. Delete invoice items (depends on invoices)
DELETE FROM invoice_items;
RAISE NOTICE 'Deleted all invoice items';

-- 2. Delete invoices (depends on service_records)
DELETE FROM invoices;
RAISE NOTICE 'Deleted all invoices';

-- 3. Delete service_parts (junction table)
DELETE FROM service_parts;
RAISE NOTICE 'Deleted all service parts';

-- 4. Delete service_records (depends on vehicles)
DELETE FROM service_records;
RAISE NOTICE 'Deleted all service records';

-- 5. Delete other_services (independent table)
DELETE FROM other_services;
RAISE NOTICE 'Deleted all other services';

-- 6. Delete expenses (independent table)
DELETE FROM expenses;
RAISE NOTICE 'Deleted all expenses';

-- 7. Delete parts (inventory)
DELETE FROM parts;
RAISE NOTICE 'Deleted all parts';

-- 8. Delete vehicles (depends on organizations and clients)
DELETE FROM vehicles;
RAISE NOTICE 'Deleted all vehicles';

-- 9. Delete clients (walk-in customers)
DELETE FROM clients;
RAISE NOTICE 'Deleted all clients';

-- 10. Delete organizations (fleet customers)
DELETE FROM organizations;
RAISE NOTICE 'Deleted all organizations';

-- ============================================
-- RESET SEQUENCES (Auto-increment IDs)
-- ============================================

-- Reset all sequences to start from 1 again
ALTER SEQUENCE invoice_items_id_seq RESTART WITH 1;
ALTER SEQUENCE invoices_id_seq RESTART WITH 1;
ALTER SEQUENCE service_parts_id_seq RESTART WITH 1;
ALTER SEQUENCE service_records_id_seq RESTART WITH 1;
ALTER SEQUENCE parts_id_seq RESTART WITH 1;
ALTER SEQUENCE vehicles_id_seq RESTART WITH 1;
ALTER SEQUENCE clients_id_seq RESTART WITH 1;
ALTER SEQUENCE organizations_id_seq RESTART WITH 1;

-- Reset sequences for additional tables if they exist
DO $$
BEGIN
    IF EXISTS (SELECT 1 FROM pg_class WHERE relname = 'other_services_id_seq') THEN
        ALTER SEQUENCE other_services_id_seq RESTART WITH 1;
        RAISE NOTICE 'Reset other_services sequence';
    END IF;
    
    IF EXISTS (SELECT 1 FROM pg_class WHERE relname = 'expenses_id_seq') THEN
        ALTER SEQUENCE expenses_id_seq RESTART WITH 1;
        RAISE NOTICE 'Reset expenses sequence';
    END IF;
END $$;

-- Re-enable triggers
SET session_replication_role = 'origin';

-- ============================================
-- VERIFICATION
-- ============================================

-- Show remaining data counts
DO $$
DECLARE
    user_count INTEGER;
    org_count INTEGER;
    client_count INTEGER;
    vehicle_count INTEGER;
    part_count INTEGER;
    service_count INTEGER;
    invoice_count INTEGER;
    expense_count INTEGER;
    other_service_count INTEGER;
BEGIN
    SELECT COUNT(*) INTO user_count FROM users;
    SELECT COUNT(*) INTO org_count FROM organizations;
    SELECT COUNT(*) INTO client_count FROM clients;
    SELECT COUNT(*) INTO vehicle_count FROM vehicles;
    SELECT COUNT(*) INTO part_count FROM parts;
    SELECT COUNT(*) INTO service_count FROM service_records;
    SELECT COUNT(*) INTO invoice_count FROM invoices;
    
    -- Check if expenses table exists
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'expenses') THEN
        SELECT COUNT(*) INTO expense_count FROM expenses;
    ELSE
        expense_count := 0;
    END IF;
    
    -- Check if other_services table exists
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'other_services') THEN
        SELECT COUNT(*) INTO other_service_count FROM other_services;
    ELSE
        other_service_count := 0;
    END IF;
    
    RAISE NOTICE '========================================';
    RAISE NOTICE 'DATA CLEANUP COMPLETE';
    RAISE NOTICE '========================================';
    RAISE NOTICE 'PRESERVED DATA:';
    RAISE NOTICE '  Users (authentication): % records', user_count;
    RAISE NOTICE '';
    RAISE NOTICE 'DELETED DATA:';
    RAISE NOTICE '  Organizations: % records', org_count;
    RAISE NOTICE '  Clients: % records', client_count;
    RAISE NOTICE '  Vehicles: % records', vehicle_count;
    RAISE NOTICE '  Parts: % records', part_count;
    RAISE NOTICE '  Service Records: % records', service_count;
    RAISE NOTICE '  Invoices: % records', invoice_count;
    RAISE NOTICE '  Expenses: % records', expense_count;
    RAISE NOTICE '  Other Services: % records', other_service_count;
    RAISE NOTICE '========================================';
END $$;

COMMIT;

-- ============================================
-- USAGE INSTRUCTIONS
-- ============================================
-- To run this script:
-- psql -U your_username -d garage_db -f clear_operational_data.sql
--
-- Or from within psql:
-- \i Backend/database/migrations/clear_operational_data.sql
