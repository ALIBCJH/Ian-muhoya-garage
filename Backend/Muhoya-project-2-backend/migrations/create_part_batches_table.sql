-- Migration: Create part_batches table for FIFO stock management
-- This allows tracking multiple batches of the same part with different costs and purchase dates

-- Create part_batches table
CREATE TABLE IF NOT EXISTS part_batches (
    id SERIAL PRIMARY KEY,
    part_id INTEGER NOT NULL REFERENCES parts(id) ON DELETE CASCADE,
    batch_number VARCHAR(50) NOT NULL,
    quantity_received DECIMAL(10, 2) NOT NULL CHECK (quantity_received > 0),
    quantity_remaining DECIMAL(10, 2) NOT NULL CHECK (quantity_remaining >= 0),
    buying_price DECIMAL(10, 2) NOT NULL,
    supplier_name VARCHAR(255),
    date_of_purchase DATE NOT NULL,
    payment_method VARCHAR(50),
    transaction_code VARCHAR(100),
    notes TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT check_remaining_not_exceed_received CHECK (quantity_remaining <= quantity_received)
);

-- Create indexes for performance
CREATE INDEX IF NOT EXISTS idx_part_batches_part_id ON part_batches(part_id);
CREATE INDEX IF NOT EXISTS idx_part_batches_date ON part_batches(date_of_purchase);
CREATE INDEX IF NOT EXISTS idx_part_batches_remaining ON part_batches(quantity_remaining);

-- Create trigger for updated_at
CREATE OR REPLACE FUNCTION update_part_batches_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = CURRENT_TIMESTAMP;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trigger_update_part_batches_updated_at
    BEFORE UPDATE ON part_batches
    FOR EACH ROW
    EXECUTE FUNCTION update_part_batches_updated_at();

-- Add comments
COMMENT ON TABLE part_batches IS 'Tracks individual batches of parts for FIFO inventory management';
COMMENT ON COLUMN part_batches.batch_number IS 'Unique identifier for this batch (e.g., BATCH-2025-001)';
COMMENT ON COLUMN part_batches.quantity_received IS 'Original quantity received in this batch';
COMMENT ON COLUMN part_batches.quantity_remaining IS 'Current quantity remaining in this batch';
COMMENT ON COLUMN part_batches.buying_price IS 'Cost per unit for this specific batch';

-- Create view for available batches (FIFO order)
CREATE OR REPLACE VIEW available_batches AS
SELECT 
    pb.*,
    p.part_name,
    p.part_code,
    p.part_type
FROM part_batches pb
JOIN parts p ON pb.part_id = p.id
WHERE pb.quantity_remaining > 0
ORDER BY pb.date_of_purchase ASC, pb.id ASC;

COMMENT ON VIEW available_batches IS 'Shows all batches with remaining stock, ordered by FIFO (oldest first)';

-- Verify the table was created
SELECT 
    table_name,
    column_name,
    data_type,
    is_nullable
FROM information_schema.columns
WHERE table_name = 'part_batches'
ORDER BY ordinal_position;
