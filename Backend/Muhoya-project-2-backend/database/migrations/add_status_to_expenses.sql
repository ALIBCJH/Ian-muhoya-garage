-- ============================================
-- ADD STATUS COLUMN TO EXPENSES TABLE
-- ============================================

-- Add status column
ALTER TABLE expenses 
ADD COLUMN IF NOT EXISTS status VARCHAR(20) DEFAULT 'pending' CHECK (status IN ('pending', 'paid'));

-- Add payment_details column (separate from description)
ALTER TABLE expenses 
ADD COLUMN IF NOT EXISTS payment_details TEXT;

-- Add updated_by column to track who made the payment
ALTER TABLE expenses 
ADD COLUMN IF NOT EXISTS updated_by INTEGER REFERENCES users(id);

-- Create index on status for faster filtering
CREATE INDEX IF NOT EXISTS idx_expenses_status ON expenses(status);

-- Update existing records to have 'paid' status (since they have payment_date)
UPDATE expenses SET status = 'paid' WHERE status IS NULL;

-- Add comment
COMMENT ON COLUMN expenses.status IS 'Expense status: pending or paid';
COMMENT ON COLUMN expenses.payment_details IS 'Details about the payment (method, reference, etc.)';
COMMENT ON COLUMN expenses.updated_by IS 'User who last updated/paid the expense';
