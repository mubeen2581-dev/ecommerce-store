-- Add locale and currency preferences to users
ALTER TABLE users ADD COLUMN IF NOT EXISTS locale VARCHAR(10) DEFAULT 'en-US';
ALTER TABLE users ADD COLUMN IF NOT EXISTS currency VARCHAR(3) DEFAULT 'USD';

-- Create tax rules table
CREATE TABLE IF NOT EXISTS tax_rules (
  id TEXT PRIMARY KEY,
  country_code VARCHAR(2) NOT NULL,
  region_code VARCHAR(10),
  rate DECIMAL(5,4) NOT NULL, -- e.g., 0.20 for 20%
  name VARCHAR(255) NOT NULL,
  is_default BOOLEAN DEFAULT false,
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);

-- Create index for faster lookups
CREATE INDEX IF NOT EXISTS idx_tax_rules_country ON tax_rules(country_code);
CREATE INDEX IF NOT EXISTS idx_tax_rules_country_region ON tax_rules(country_code, region_code);

-- Insert default tax rules (US states, EU countries, etc.)
INSERT INTO tax_rules (id, country_code, region_code, rate, name, is_default) VALUES
  ('us-default', 'US', NULL, 0.08, 'US Default Tax', true),
  ('us-ca', 'US', 'CA', 0.0725, 'California Sales Tax', false),
  ('us-ny', 'US', 'NY', 0.08, 'New York Sales Tax', false),
  ('us-tx', 'US', 'TX', 0.0625, 'Texas Sales Tax', false),
  ('eu-default', 'EU', NULL, 0.20, 'EU VAT', true),
  ('gb-default', 'GB', NULL, 0.20, 'UK VAT', true),
  ('ca-default', 'CA', NULL, 0.13, 'Canada GST/HST', true)
ON CONFLICT (id) DO NOTHING;

