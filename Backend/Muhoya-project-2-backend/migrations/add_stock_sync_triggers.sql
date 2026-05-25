-- ============================================
-- Migration: Add Stock Synchronization Triggers
-- ============================================
-- Purpose: Automatically sync parts.stock_quantity with sum of part_batches.quantity_remaining
-- This eliminates the need for manual synchronization in application code
--
-- Rollback: To remove these triggers, run:
--   DROP TRIGGER IF EXISTS trigger_sync_stock_on_batch_insert ON part_batches;
--   DROP TRIGGER IF EXISTS trigger_sync_stock_on_batch_update ON part_batches;
--   DROP TRIGGER IF EXISTS trigger_sync_stock_on_batch_delete ON part_batches;
--   DROP FUNCTION IF EXISTS sync_part_stock_on_batch_insert();
--   DROP FUNCTION IF EXISTS sync_part_stock_on_batch_update();
--   DROP FUNCTION IF EXISTS sync_part_stock_on_batch_delete();
-- ============================================

-- ============================================
-- TRIGGER 1: Sync on Batch Insert
-- ============================================
-- When a new batch is created, update the part's total stock quantity

CREATE OR REPLACE FUNCTION sync_part_stock_on_batch_insert()
RETURNS TRIGGER AS $$
BEGIN
    UPDATE parts 
    SET stock_quantity = (
        SELECT COALESCE(SUM(quantity_remaining), 0)
        FROM part_batches
        WHERE part_id = NEW.part_id
    ),
    updated_at = CURRENT_TIMESTAMP
    WHERE id = NEW.part_id;
    
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trigger_sync_stock_on_batch_insert
    AFTER INSERT ON part_batches
    FOR EACH ROW
    EXECUTE FUNCTION sync_part_stock_on_batch_insert();

COMMENT ON FUNCTION sync_part_stock_on_batch_insert() IS 
    'Automatically updates parts.stock_quantity when a new batch is inserted';

-- ============================================
-- TRIGGER 2: Sync on Batch Update
-- ============================================
-- When a batch's quantity_remaining changes, update the part's total stock quantity

CREATE OR REPLACE FUNCTION sync_part_stock_on_batch_update()
RETURNS TRIGGER AS $$
BEGIN
    -- Only update if quantity_remaining actually changed
    IF OLD.quantity_remaining != NEW.quantity_remaining THEN
        UPDATE parts 
        SET stock_quantity = (
            SELECT COALESCE(SUM(quantity_remaining), 0)
            FROM part_batches
            WHERE part_id = NEW.part_id
        ),
        updated_at = CURRENT_TIMESTAMP
        WHERE id = NEW.part_id;
    END IF;
    
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trigger_sync_stock_on_batch_update
    AFTER UPDATE ON part_batches
    FOR EACH ROW
    EXECUTE FUNCTION sync_part_stock_on_batch_update();

COMMENT ON FUNCTION sync_part_stock_on_batch_update() IS 
    'Automatically updates parts.stock_quantity when batch quantity_remaining is modified';

-- ============================================
-- TRIGGER 3: Sync on Batch Delete
-- ============================================
-- When a batch is deleted, update the part's total stock quantity

CREATE OR REPLACE FUNCTION sync_part_stock_on_batch_delete()
RETURNS TRIGGER AS $$
BEGIN
    UPDATE parts 
    SET stock_quantity = (
        SELECT COALESCE(SUM(quantity_remaining), 0)
        FROM part_batches
        WHERE part_id = OLD.part_id
    ),
    updated_at = CURRENT_TIMESTAMP
    WHERE id = OLD.part_id;
    
    RETURN OLD;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trigger_sync_stock_on_batch_delete
    AFTER DELETE ON part_batches
    FOR EACH ROW
    EXECUTE FUNCTION sync_part_stock_on_batch_delete();

COMMENT ON FUNCTION sync_part_stock_on_batch_delete() IS 
    'Automatically updates parts.stock_quantity when a batch is deleted';

-- ============================================
-- Verification Query
-- ============================================
-- Run this to verify triggers were created successfully

SELECT 
    trigger_name,
    event_manipulation,
    event_object_table,
    action_statement
FROM information_schema.triggers
WHERE trigger_name LIKE '%sync_stock%'
ORDER BY trigger_name;

-- ============================================
-- Test the Triggers (Optional)
-- ============================================
-- Uncomment to run a quick test:

-- DO $$
-- DECLARE
--     test_part_id INTEGER;
--     test_batch_id INTEGER;
-- BEGIN
--     -- Create a test part
--     INSERT INTO parts (part_name, part_code, buying_price, stock_quantity)
--     VALUES ('TEST_PART', 'TEST-001', 100, 0)
--     RETURNING id INTO test_part_id;
--     
--     RAISE NOTICE 'Created test part with ID: %', test_part_id;
--     
--     -- Insert a batch (trigger should update stock_quantity to 10)
--     INSERT INTO part_batches (
--         part_id, batch_number, quantity_received, quantity_remaining,
--         buying_price, date_of_purchase
--     )
--     VALUES (test_part_id, 'TEST-BATCH-001', 10, 10, 100, CURRENT_DATE)
--     RETURNING id INTO test_batch_id;
--     
--     -- Check if stock_quantity was updated
--     PERFORM * FROM parts WHERE id = test_part_id AND stock_quantity = 10;
--     IF FOUND THEN
--         RAISE NOTICE '✓ INSERT trigger working correctly';
--     ELSE
--         RAISE EXCEPTION '✗ INSERT trigger failed';
--     END IF;
--     
--     -- Update batch quantity (trigger should update stock_quantity to 5)
--     UPDATE part_batches SET quantity_remaining = 5 WHERE id = test_batch_id;
--     
--     PERFORM * FROM parts WHERE id = test_part_id AND stock_quantity = 5;
--     IF FOUND THEN
--         RAISE NOTICE '✓ UPDATE trigger working correctly';
--     ELSE
--         RAISE EXCEPTION '✗ UPDATE trigger failed';
--     END IF;
--     
--     -- Delete batch (trigger should update stock_quantity to 0)
--     DELETE FROM part_batches WHERE id = test_batch_id;
--     
--     PERFORM * FROM parts WHERE id = test_part_id AND stock_quantity = 0;
--     IF FOUND THEN
--         RAISE NOTICE '✓ DELETE trigger working correctly';
--     ELSE
--         RAISE EXCEPTION '✗ DELETE trigger failed';
--     END IF;
--     
--     -- Clean up
--     DELETE FROM parts WHERE id = test_part_id;
--     RAISE NOTICE 'Test completed successfully!';
-- END $$;
