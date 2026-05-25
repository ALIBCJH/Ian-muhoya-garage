-- Migration: Add engine_type column to vehicles table for fleet organizations
-- Date: 2025-11-20

-- Add engine_type column
ALTER TABLE vehicles 
ADD COLUMN IF NOT EXISTS engine_type VARCHAR(100);

-- Add comment
COMMENT ON COLUMN vehicles.engine_type IS 'Engine type for fleet vehicles (e.g., Diesel, Petrol, Hybrid, Electric)';

-- Create index for better query performance
CREATE INDEX IF NOT EXISTS idx_vehicles_engine_type ON vehicles(engine_type);
