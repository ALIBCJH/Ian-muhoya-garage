-- ============================================
-- OTHER SERVICES TABLE
-- For services not related to vehicles
-- ============================================

CREATE TABLE IF NOT EXISTS other_services (
    id SERIAL PRIMARY KEY,
    service_name VARCHAR(255) NOT NULL,
    service_date DATE NOT NULL DEFAULT CURRENT_DATE,
    offered_by VARCHAR(100) NOT NULL,
    offered_to VARCHAR(100) NOT NULL,
    payment_amount DECIMAL(10, 2) NOT NULL DEFAULT 0,
    payment_method VARCHAR(50),
    payment_reference VARCHAR(100),
    description TEXT,
    notes TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Create indexes for better query performance
CREATE INDEX idx_other_services_date ON other_services(service_date);
CREATE INDEX idx_other_services_offered_by ON other_services(offered_by);
CREATE INDEX idx_other_services_offered_to ON other_services(offered_to);

-- Add trigger for updated_at
CREATE TRIGGER update_other_services_updated_at 
BEFORE UPDATE ON other_services 
FOR EACH ROW 
EXECUTE FUNCTION update_updated_at_column();

-- Add comment
COMMENT ON TABLE other_services IS 'Services not related to vehicle maintenance - All amounts in Kenyan Shillings (KSh)';
COMMENT ON COLUMN other_services.service_name IS 'Name of the service offered';
COMMENT ON COLUMN other_services.service_date IS 'Date when the service was provided';
COMMENT ON COLUMN other_services.offered_by IS 'Person or entity providing the service';
COMMENT ON COLUMN other_services.offered_to IS 'Person or entity receiving the service';
COMMENT ON COLUMN other_services.payment_amount IS 'Amount paid for the service in KSh';
