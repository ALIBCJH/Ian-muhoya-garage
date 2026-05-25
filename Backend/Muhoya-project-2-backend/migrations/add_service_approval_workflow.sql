-- ============================================
-- Migration: Add Service Approval Workflow
-- ============================================
-- This adds approval status tracking for services
-- Services must be approved by admin before being included in profit

BEGIN;

-- Add approval status field
ALTER TABLE service_records 
ADD COLUMN IF NOT EXISTS approval_status VARCHAR(20) DEFAULT 'pending_approval' 
CHECK (approval_status IN ('pending_approval', 'approved', 'rejected'));

-- Add approved_by field (who approved/rejected)
ALTER TABLE service_records 
ADD COLUMN IF NOT EXISTS approved_by INTEGER REFERENCES users(id);

-- Add approved_at timestamp
ALTER TABLE service_records 
ADD COLUMN IF NOT EXISTS approved_at TIMESTAMP;

-- Add rejection reason
ALTER TABLE service_records 
ADD COLUMN IF NOT EXISTS rejection_reason TEXT;

-- Add created_by field (who created the service)
ALTER TABLE service_records 
ADD COLUMN IF NOT EXISTS created_by INTEGER REFERENCES users(id);

-- Create index for faster queries on approval_status
CREATE INDEX IF NOT EXISTS idx_service_records_approval_status 
ON service_records(approval_status);

-- Create index for approved_by
CREATE INDEX IF NOT EXISTS idx_service_records_approved_by 
ON service_records(approved_by);

-- Add comments for documentation
COMMENT ON COLUMN service_records.approval_status IS 'Approval status: pending_approval, approved, rejected';
COMMENT ON COLUMN service_records.approved_by IS 'User ID who approved/rejected the service';
COMMENT ON COLUMN service_records.approved_at IS 'Timestamp when service was approved/rejected';
COMMENT ON COLUMN service_records.rejection_reason IS 'Reason for rejection (if rejected)';
COMMENT ON COLUMN service_records.created_by IS 'User ID who created the service';

-- ============================================
-- Migrate Existing Data
-- ============================================
-- Mark all existing completed services as approved
-- This ensures existing data continues to show in profit calculations

UPDATE service_records 
SET approval_status = 'approved',
    approved_at = created_at
WHERE status = 'completed' 
  AND (approval_status IS NULL OR approval_status = 'pending_approval');

-- ============================================
-- Verify Migration
-- ============================================

SELECT 'Migration Complete!' as status;

SELECT 
    approval_status,
    COUNT(*) as count
FROM service_records
GROUP BY approval_status
ORDER BY approval_status;

COMMIT;

-- ============================================
-- Rollback Script (if needed)
-- ============================================
-- To rollback this migration, run:
-- 
-- BEGIN;
-- DROP INDEX IF EXISTS idx_service_records_approval_status;
-- DROP INDEX IF EXISTS idx_service_records_approved_by;
-- ALTER TABLE service_records DROP COLUMN IF EXISTS approval_status;
-- ALTER TABLE service_records DROP COLUMN IF EXISTS approved_by;
-- ALTER TABLE service_records DROP COLUMN IF EXISTS approved_at;
-- ALTER TABLE service_records DROP COLUMN IF EXISTS rejection_reason;
-- ALTER TABLE service_records DROP COLUMN IF EXISTS created_by;
-- COMMIT;
