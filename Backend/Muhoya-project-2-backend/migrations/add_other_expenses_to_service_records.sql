-- Migration: Add other_expenses field to service_records table
-- This allows tracking additional expenses per service (e.g., towing, parking, etc.)

-- Add other_expenses column
ALTER TABLE service_records 
ADD COLUMN IF NOT EXISTS other_expenses DECIMAL(10, 2) DEFAULT 0;

-- Add comment
COMMENT ON COLUMN service_records.other_expenses IS 'Additional expenses for the service (towing, parking, etc.) - subtracted from profit';

-- Verify the column was added
SELECT column_name, data_type, column_default 
FROM information_schema.columns 
WHERE table_name = 'service_records' 
AND column_name = 'other_expenses';
