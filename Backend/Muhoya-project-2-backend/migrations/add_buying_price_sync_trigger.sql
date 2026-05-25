-- ============================================
-- Migration: Add Buying Price Sync Trigger
-- ============================================
-- Purpose: Automatically update parts.buying_price to reflect the oldest
--          available batch (FIFO) whenever batches change
--
-- This ensures the frontend always shows the correct cost price
-- based on what stock will actually be used next (FIFO)
-- ============================================

-- Drop existing trigger if it exists
DROP TRIGGER IF EXISTS trigger_sync_buying_price_on_batch_change ON part_batches;
DROP FUNCTION IF EXISTS sync_buying_price_on_batch_change();

-- Create function to sync buying price ONLY (not selling prices)
CREATE OR REPLACE FUNCTION sync_buying_price_on_batch_change()
RETURNS TRIGGER AS $$
DECLARE
    oldest_batch_price DECIMAL(10, 2);
    target_part_id INTEGER;
BEGIN
    -- Determine which part_id to update
    IF TG_OP = 'DELETE' THEN
        target_part_id := OLD.part_id;
    ELSE
        target_part_id := NEW.part_id;
    END IF;

    -- Get the oldest available batch price (FIFO)
    SELECT buying_price INTO oldest_batch_price
    FROM part_batches
    WHERE part_id = target_part_id 
      AND quantity_remaining > 0
    ORDER BY date_of_purchase ASC, id ASC
    LIMIT 1;

    -- Update ONLY buying_price, leave selling prices unchanged
    IF oldest_batch_price IS NOT NULL THEN
        UPDATE parts 
        SET buying_price = oldest_batch_price,
            updated_at = CURRENT_TIMESTAMP
        WHERE id = target_part_id;
    END IF;

    -- Return appropriate value based on operation
    IF TG_OP = 'DELETE' THEN
        RETURN OLD;
    ELSE
        RETURN NEW;
    END IF;
END;
$$ LANGUAGE plpgsql;

-- Create trigger for INSERT
CREATE TRIGGER trigger_sync_buying_price_on_batch_insert
    AFTER INSERT ON part_batches
    FOR EACH ROW
    EXECUTE FUNCTION sync_buying_price_on_batch_change();

-- Create trigger for UPDATE (when quantity_remaining changes)
CREATE TRIGGER trigger_sync_buying_price_on_batch_update
    AFTER UPDATE ON part_batches
    FOR EACH ROW
    WHEN (OLD.quantity_remaining != NEW.quantity_remaining)
    EXECUTE FUNCTION sync_buying_price_on_batch_change();

-- Create trigger for DELETE
CREATE TRIGGER trigger_sync_buying_price_on_batch_delete
    AFTER DELETE ON part_batches
    FOR EACH ROW
    EXECUTE FUNCTION sync_buying_price_on_batch_change();

COMMENT ON FUNCTION sync_buying_price_on_batch_change() IS 
    'Automatically updates parts.buying_price to reflect the oldest available batch (FIFO). Selling prices remain unchanged as they represent minimum pricing thresholds.';

-- ============================================
-- Verification Query
-- ============================================
SELECT 
    trigger_name,
    event_manipulation,
    action_timing
FROM information_schema.triggers
WHERE trigger_name LIKE '%buying_price%'
ORDER BY trigger_name;

-- ============================================
-- Test the Trigger (Optional)
-- ============================================
-- Uncomment to test:
/*
DO $$
DECLARE
    test_part_id INTEGER;
BEGIN
    -- Create test part
    INSERT INTO parts (part_name, part_code, buying_price, selling_price_clients, stock_quantity)
    VALUES ('TEST_PART_TRIGGER', 'TEST-TRIG-001', 1000, 1200, 0)
    RETURNING id INTO test_part_id;
    
    RAISE NOTICE 'Created test part with ID: %, buying_price: 1000', test_part_id;
    
    -- Add first batch
    INSERT INTO part_batches (part_id, batch_number, quantity_received, quantity_remaining, buying_price, date_of_purchase)
    VALUES (test_part_id, 'TEST-BATCH-1', 5, 5, 1000, '2025-01-01');
    
    -- Check buying_price (should be 1000)
    PERFORM * FROM parts WHERE id = test_part_id AND buying_price = 1000;
    IF FOUND THEN
        RAISE NOTICE '✓ Buying price correct after first batch: 1000';
    ELSE
        RAISE EXCEPTION '✗ Buying price incorrect after first batch';
    END IF;
    
    -- Add second batch with higher price
    INSERT INTO part_batches (part_id, batch_number, quantity_received, quantity_remaining, buying_price, date_of_purchase)
    VALUES (test_part_id, 'TEST-BATCH-2', 10, 10, 1500, '2025-02-01');
    
    -- Check buying_price (should still be 1000 - oldest batch)
    PERFORM * FROM parts WHERE id = test_part_id AND buying_price = 1000;
    IF FOUND THEN
        RAISE NOTICE '✓ Buying price still 1000 after second batch (oldest)';
    ELSE
        RAISE EXCEPTION '✗ Buying price changed incorrectly';
    END IF;
    
    -- Deplete first batch
    UPDATE part_batches SET quantity_remaining = 0 
    WHERE part_id = test_part_id AND batch_number = 'TEST-BATCH-1';
    
    -- Check buying_price (should now be 1500 - new oldest batch)
    PERFORM * FROM parts WHERE id = test_part_id AND buying_price = 1500;
    IF FOUND THEN
        RAISE NOTICE '✓ Buying price updated to 1500 after first batch depleted';
    ELSE
        RAISE EXCEPTION '✗ Buying price did not update after depletion';
    END IF;
    
    -- Clean up
    DELETE FROM parts WHERE id = test_part_id;
    RAISE NOTICE '✓ Test completed successfully!';
END $$;
*/
