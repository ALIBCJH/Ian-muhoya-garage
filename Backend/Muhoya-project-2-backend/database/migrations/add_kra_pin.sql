-- Migration: Add KRA PIN to clients and organizations
-- KRA PIN is the Kenya Revenue Authority Personal Identification Number

-- Add KRA PIN to clients table
ALTER TABLE clients 
ADD COLUMN IF NOT EXISTS kra_pin VARCHAR(20);

-- Add KRA PIN to organizations table
ALTER TABLE organizations 
ADD COLUMN IF NOT EXISTS kra_pin VARCHAR(20);

-- Add comments
COMMENT ON COLUMN clients.kra_pin IS 'Kenya Revenue Authority Personal Identification Number';
COMMENT ON COLUMN organizations.kra_pin IS 'Kenya Revenue Authority Personal Identification Number';

-- Create indexes for faster lookups
CREATE INDEX IF NOT EXISTS idx_clients_kra_pin ON clients(kra_pin);
CREATE INDEX IF NOT EXISTS idx_organizations_kra_pin ON organizations(kra_pin);
