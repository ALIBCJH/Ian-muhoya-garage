-- Fix existing liquid parts that don't have part_type set correctly
-- This migration identifies liquid parts by checking if they have litres > 0
-- and updates their part_type to 'liquid'

-- Update parts that have litres but wrong part_type
UPDATE parts 
SET part_type = 'liquid',
    stock_quantity = NULL,
    reorder_level = NULL
WHERE litres IS NOT NULL 
  AND litres > 0
  AND (part_type IS NULL OR part_type != 'liquid');

-- Show the updated parts
SELECT 
    id,
    part_name,
    part_code,
    part_type,
    litres,
    stock_quantity,
    reorder_level
FROM parts 
WHERE part_type = 'liquid'
ORDER BY part_name;
