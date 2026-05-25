-- Migration: Add kilometre_in and kilometre_out columns to service_records table
-- Date: 2025-11-05

BEGIN;

-- Add kilometre_in column
ALTER TABLE service_records 
ADD COLUMN IF NOT EXISTS kilometre_in INTEGER;

-- Add kilometre_out column
ALTER TABLE service_records 
ADD COLUMN IF NOT EXISTS kilometre_out INTEGER;

-- Add constraint to ensure kilometre_out >= kilometre_in
ALTER TABLE service_records 
DROP CONSTRAINT IF EXISTS check_kilometre_out_greater_than_in;

ALTER TABLE service_records 
ADD CONSTRAINT check_kilometre_out_greater_than_in 
CHECK (kilometre_out IS NULL OR kilometre_in IS NULL OR kilometre_out >= kilometre_in);

COMMIT;

-- Verify the columns were added
SELECT column_name, data_type, is_nullable 
FROM information_schema.columns 
WHERE table_name = 'service_records' 
AND column_name IN ('kilometre_in', 'kilometre_out')
ORDER BY ordinal_position;
