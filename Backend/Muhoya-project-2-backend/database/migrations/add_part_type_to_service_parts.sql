-- Migration: Add part_type column to service_parts table
-- Date: 2025-01-30
-- Purpose: Support liquid parts measured in litres vs solid parts measured in quantity

-- Add part_type column if it doesn't exist
DO $$ 
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'service_parts' 
        AND column_name = 'part_type'
    ) THEN
        ALTER TABLE service_parts 
        ADD COLUMN part_type VARCHAR(20) DEFAULT 'solid' CHECK (part_type IN ('solid', 'liquid'));
    END IF;
END $$;

-- Add comment
COMMENT ON COLUMN service_parts.part_type IS 'Type of part: solid (measured in quantity) or liquid (measured in litres)';
