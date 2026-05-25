-- Migration: Add indexes for dual profit calculation performance
-- Date: 2025-11-09
-- Purpose: Optimize queries for accrual and cash profit calculations

BEGIN;

-- Index 1: service_records payment status (for cash profit filtering)
-- Used to quickly filter paid vs unpaid services
CREATE INDEX IF NOT EXISTS idx_service_records_payment_status 
ON service_records(payment_method, payment_reference);

-- Index 2: part_batches payment status (for cash cost filtering)
-- Used to quickly filter paid vs unpaid batches
CREATE INDEX IF NOT EXISTS idx_part_batches_payment_status 
ON part_batches(payment_method, transaction_code);

-- Index 3: service_records service_date (for date range filtering)
-- Used for weekly/monthly reports and date filters
CREATE INDEX IF NOT EXISTS idx_service_records_service_date 
ON service_records(service_date);

-- Index 4: service_parts service_id (for joining with services)
-- Improves JOIN performance when calculating profit per service
CREATE INDEX IF NOT EXISTS idx_service_parts_service_id 
ON service_parts(service_id);

-- Index 5: service_parts part_id (for joining with batches)
-- Improves JOIN performance when checking batch payment status
CREATE INDEX IF NOT EXISTS idx_service_parts_part_id 
ON service_parts(part_id);

-- Index 6: vehicles organization_id (for org vs walk-in filtering)
-- Used to separate organization and walk-in client profits
CREATE INDEX IF NOT EXISTS idx_vehicles_organization_id 
ON vehicles(organization_id);

-- Index 7: vehicles client_id (for org vs walk-in filtering)
-- Used to separate organization and walk-in client profits
CREATE INDEX IF NOT EXISTS idx_vehicles_client_id 
ON vehicles(client_id);

-- Index 8: Composite index for service_records (vehicle_id, service_date)
-- Optimizes queries that filter by vehicle and date range
CREATE INDEX IF NOT EXISTS idx_service_records_vehicle_date 
ON service_records(vehicle_id, service_date);

COMMIT;

-- Verify indexes were created
SELECT 
    schemaname,
    tablename,
    indexname,
    indexdef
FROM pg_indexes
WHERE tablename IN ('service_records', 'part_batches', 'service_parts', 'vehicles')
AND indexname LIKE 'idx_%'
ORDER BY tablename, indexname;
