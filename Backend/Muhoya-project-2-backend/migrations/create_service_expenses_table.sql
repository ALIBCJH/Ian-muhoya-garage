-- Create service_expenses table to track detailed expenses per service
-- This replaces the simple other_expenses field with detailed expense tracking

CREATE TABLE IF NOT EXISTS service_expenses (
    id SERIAL PRIMARY KEY,
    service_id INTEGER NOT NULL REFERENCES service_records(id) ON DELETE CASCADE,
    description VARCHAR(255) NOT NULL,
    amount DECIMAL(10, 2) NOT NULL,
    payment_type VARCHAR(20) NOT NULL CHECK (payment_type IN ('cash', 'credit')),
    mpesa_code VARCHAR(100),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Create index for faster lookups
CREATE INDEX idx_service_expenses_service_id ON service_expenses(service_id);

-- Add trigger to update updated_at timestamp
CREATE OR REPLACE FUNCTION update_service_expenses_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = CURRENT_TIMESTAMP;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER service_expenses_updated_at
    BEFORE UPDATE ON service_expenses
    FOR EACH ROW
    EXECUTE FUNCTION update_service_expenses_updated_at();

-- Add expected_next_service_date to service_records
ALTER TABLE service_records 
ADD COLUMN IF NOT EXISTS expected_next_service_date DATE;

-- Add comment
COMMENT ON TABLE service_expenses IS 'Detailed tracking of expenses per service (towing, parking, etc.)';
COMMENT ON COLUMN service_expenses.payment_type IS 'Payment type: cash (with mpesa_code) or credit';
COMMENT ON COLUMN service_records.expected_next_service_date IS 'Expected date for next service based on km or time';
