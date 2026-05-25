-- Migration: Rename selling price columns for clarity
-- Run this SQL script in your PostgreSQL database

-- Check current columns
SELECT column_name, data_type 
FROM information_schema.columns 
WHERE table_name = 'parts' 
AND column_name IN ('selling_price_min', 'selling_price_max', 'selling_price_clients', 'selling_price_organizations');

-- Rename columns
ALTER TABLE parts 
RENAME COLUMN selling_price_min TO selling_price_clients;

ALTER TABLE parts 
RENAME COLUMN selling_price_max TO selling_price_organizations;

-- Verify changes
SELECT column_name, data_type 
FROM information_schema.columns 
WHERE table_name = 'parts' 
AND column_name IN ('selling_price_clients', 'selling_price_organizations');

-- Success message
SELECT 'Migration completed successfully!' AS status;
