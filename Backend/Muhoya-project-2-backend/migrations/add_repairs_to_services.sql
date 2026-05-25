-- ============================================
-- Migration: Add Repairs to Service Records
-- ============================================
-- This allows tracking repairs separately from parts

BEGIN;

-- Create repairs table
CREATE TABLE IF NOT EXISTS service_repairs (
    id SERIAL PRIMARY KEY,
    service_id INTEGER NOT NULL REFERENCES service_records(id) ON DELETE CASCADE,
    repair_type VARCHAR(200) NOT NULL,
    repair_cost DECIMAL(10, 2) NOT NULL DEFAULT 0,
    description TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Create index for faster queries
CREATE INDEX IF NOT EXISTS idx_service_repairs_service_id 
ON service_repairs(service_id);

-- Add comment
COMMENT ON TABLE service_repairs IS 'Repairs performed during service (e.g., welding, painting, etc.)';
COMMENT ON COLUMN service_repairs.repair_type IS 'Type of repair (e.g., Welding, Painting, Body Work)';
COMMENT ON COLUMN service_repairs.repair_cost IS 'Cost of the repair (100% profit like labour)';

-- Add repairs_total to service_records for easier calculation
ALTER TABLE service_records 
ADD COLUMN IF NOT EXISTS repairs_total DECIMAL(10, 2) DEFAULT 0;

COMMENT ON COLUMN service_records.repairs_total IS 'Total cost of all repairs (100% profit)';

SELECT 'Migration Complete!' as status;

COMMIT;

-- ============================================
-- Rollback Script (if needed)
-- ============================================
-- To rollback:
-- DROP TABLE IF EXISTS service_repairs CASCADE;
-- ALTER TABLE service_records DROP COLUMN IF EXISTS repairs_total;
