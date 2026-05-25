-- Migration: Add buying_price to service_parts for profit tracking
-- This allows us to calculate profit per service accurately

ALTER TABLE service_parts 
ADD COLUMN IF NOT EXISTS buying_price DECIMAL(10, 2);

-- Add comment
COMMENT ON COLUMN service_parts.buying_price IS 'Buying price of the part at the time of service (for profit calculation)';

-- Create index for profit queries
CREATE INDEX IF NOT EXISTS idx_service_parts_profit ON service_parts(service_id, buying_price, unit_price);
