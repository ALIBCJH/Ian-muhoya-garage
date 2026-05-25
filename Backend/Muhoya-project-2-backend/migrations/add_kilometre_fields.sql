-- ============================================
-- Migration: Add Kilometre In/Out Fields
-- ============================================
-- Purpose: Track vehicle mileage when entering and leaving the garage
--
-- Rollback: 
--   ALTER TABLE service_records DROP COLUMN IF EXISTS kilometre_in;
--   ALTER TABLE service_records DROP COLUMN IF EXISTS kilometre_out;
-- ============================================

-- Add kilometre_in column
ALTER TABLE service_records 
ADD COLUMN IF NOT EXISTS kilometre_in INTEGER;

-- Add kilometre_out column
ALTER TABLE service_records 
ADD COLUMN IF NOT EXISTS kilometre_out INTEGER;

-- Add comments
COMMENT ON COLUMN service_records.kilometre_in IS 'Vehicle mileage when entering the garage (in kilometres)';
COMMENT ON COLUMN service_records.kilometre_out IS 'Vehicle mileage when leaving the garage (in kilometres)';

-- Add check constraint to ensure kilometre_out >= kilometre_in (if both are set)
ALTER TABLE service_records 
ADD CONSTRAINT check_kilometre_out_greater_than_in 
CHECK (
    kilometre_out IS NULL 
    OR kilometre_in IS NULL 
    OR kilometre_out >= kilometre_in
);

-- Verify columns were added
SELECT 
    column_name,
    data_type,
    is_nullable,
    column_default
FROM information_schema.columns
WHERE table_name = 'service_records'
AND column_name IN ('kilometre_in', 'kilometre_out')
ORDER BY column_name;
