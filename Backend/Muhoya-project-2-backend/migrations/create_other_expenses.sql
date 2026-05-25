-- Migration: Create other_expenses table
-- Date: 2025-11-20

USE garage_db;

CREATE TABLE IF NOT EXISTS other_expenses (
  id INT AUTO_INCREMENT PRIMARY KEY,
  service_id INT NOT NULL,
  description VARCHAR(255) NOT NULL,
  amount DECIMAL(10,2) NOT NULL,
  payment_type ENUM('credit', 'cash') NOT NULL,
  mpesa_code VARCHAR(50) NULL,
  is_paid BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (service_id) REFERENCES services(id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_other_expenses_service_id ON other_expenses(service_id);
CREATE INDEX IF NOT EXISTS idx_other_expenses_payment_type ON other_expenses(payment_type);
CREATE INDEX IF NOT EXISTS idx_other_expenses_is_paid ON other_expenses(is_paid);
