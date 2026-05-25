-- Migration: Add payment fields to service_records table
-- Date: 2025-01-30

-- Add payment_method column if it doesn't exist
DO $$ 
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'service_records' 
        AND column_name = 'payment_method'
    ) THEN
        ALTER TABLE service_records 
        ADD COLUMN payment_method VARCHAR(50);
    END IF;
END $$;

-- Add payment_reference column if it doesn't exist
DO $$ 
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'service_records' 
        AND column_name = 'payment_reference'
    ) THEN
        ALTER TABLE service_records 
        ADD COLUMN payment_reference VARCHAR(100);
    END IF;
END $$;

-- Add comment
COMMENT ON COLUMN service_records.payment_method IS 'Payment method used (mpesa, bank, credit, etc.)';
COMMENT ON COLUMN service_records.payment_reference IS 'Payment reference number or transaction code';
