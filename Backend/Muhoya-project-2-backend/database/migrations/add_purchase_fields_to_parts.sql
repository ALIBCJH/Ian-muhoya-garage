-- Migration: Add purchase tracking fields to parts table
-- Date: 2025-01-30

-- Add supplier_name column
DO $$ 
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'parts' 
        AND column_name = 'supplier_name'
    ) THEN
        ALTER TABLE parts 
        ADD COLUMN supplier_name VARCHAR(255);
    END IF;
END $$;

-- Add date_of_purchase column
DO $$ 
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'parts' 
        AND column_name = 'date_of_purchase'
    ) THEN
        ALTER TABLE parts 
        ADD COLUMN date_of_purchase DATE;
    END IF;
END $$;

-- Add payment_method column
DO $$ 
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'parts' 
        AND column_name = 'payment_method'
    ) THEN
        ALTER TABLE parts 
        ADD COLUMN payment_method VARCHAR(50);
    END IF;
END $$;

-- Add transaction_code column
DO $$ 
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'parts' 
        AND column_name = 'transaction_code'
    ) THEN
        ALTER TABLE parts 
        ADD COLUMN transaction_code VARCHAR(100);
    END IF;
END $$;

-- Add litres column for liquid parts
DO $$ 
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'parts' 
        AND column_name = 'litres'
    ) THEN
        ALTER TABLE parts 
        ADD COLUMN litres DECIMAL(10, 2);
    END IF;
END $$;

-- Add part_type column if it doesn't exist
DO $$ 
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'parts' 
        AND column_name = 'part_type'
    ) THEN
        ALTER TABLE parts 
        ADD COLUMN part_type VARCHAR(20) DEFAULT 'solid' CHECK (part_type IN ('solid', 'liquid'));
    END IF;
END $$;

-- Add comments
COMMENT ON COLUMN parts.supplier_name IS 'Name of the supplier';
COMMENT ON COLUMN parts.date_of_purchase IS 'Date when the part was purchased';
COMMENT ON COLUMN parts.payment_method IS 'Payment method used (Mpesa, Bank, Credit)';
COMMENT ON COLUMN parts.transaction_code IS 'Transaction reference code';
COMMENT ON COLUMN parts.litres IS 'Volume in litres for liquid parts';
COMMENT ON COLUMN parts.part_type IS 'Type of part: solid or liquid';
