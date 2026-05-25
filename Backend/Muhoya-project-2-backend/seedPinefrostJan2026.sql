-- Pinefrost January 2026 Seeding Script
-- Run this in Neon SQL Editor

BEGIN;

-- ============================================================================
-- CLEANUP: Delete existing January 2026 services for Pinefrost
-- ============================================================================

DO $$
DECLARE
    org_id INTEGER;
    vehicle_ids INTEGER[];
    service_ids INTEGER[];
BEGIN
    -- Get Pinefrost organization ID
    SELECT id INTO org_id FROM organizations WHERE name ILIKE '%pine%frost%' LIMIT 1;
    
    IF org_id IS NOT NULL THEN
        -- Get all vehicle IDs for this organization
        SELECT ARRAY_AGG(id) INTO vehicle_ids FROM vehicles WHERE organization_id = org_id;
        
        IF vehicle_ids IS NOT NULL THEN
            -- Get service IDs from January 2026
            SELECT ARRAY_AGG(id) INTO service_ids 
            FROM service_records 
            WHERE vehicle_id = ANY(vehicle_ids)
              AND service_date >= '2026-01-01'
              AND service_date < '2026-02-01';
            
            IF service_ids IS NOT NULL THEN
                -- Restore stock quantities
                UPDATE parts p
                SET stock_quantity = stock_quantity + subq.total_qty
                FROM (
                    SELECT part_id, SUM(CEIL(quantity)) as total_qty
                    FROM service_parts
                    WHERE service_id = ANY(service_ids)
                    GROUP BY part_id
                ) subq
                WHERE p.id = subq.part_id;
                
                -- Delete service_parts
                DELETE FROM service_parts WHERE service_id = ANY(service_ids);
                
                -- Delete service_records
                DELETE FROM service_records WHERE id = ANY(service_ids);
                
                RAISE NOTICE 'Cleanup complete: Deleted % services', array_length(service_ids, 1);
            END IF;
        END IF;
    END IF;
END $$;

-- ============================================================================
-- SERVICE 1: Jan 6, 2026 - KDJ 425A (Ken, Probox)
-- ============================================================================

DO $$
DECLARE
    org_id INTEGER;
    vehicle_id INTEGER;
    service_id INTEGER;
    part_id INTEGER;
    parts_total NUMERIC := 7850;
    labour_total NUMERIC := 1600;
    total_amount NUMERIC := 9450;
BEGIN
    -- Get organization
    SELECT id INTO org_id FROM organizations WHERE name ILIKE '%pine%frost%' LIMIT 1;
    
    -- Get or create vehicle
    SELECT id INTO vehicle_id FROM vehicles WHERE registration_number = 'KDJ 425A';
    IF vehicle_id IS NULL THEN
        INSERT INTO vehicles (registration_number, make_model, vehicle_type, organization_id)
        VALUES ('KDJ 425A', 'PROBOX NEW', 'Vehicle', org_id)
        RETURNING id INTO vehicle_id;
    END IF;
    
    -- Create service record
    INSERT INTO service_records (
        vehicle_id, service_date, description, labour_cost, parts_total, 
        total_amount, status, payment_method, mechanic_name
    ) VALUES (
        vehicle_id, '2026-01-06', 
        'Engine oil change, filters, brake pads, brake adjustment, and labour',
        labour_total, parts_total, total_amount, 'completed', 'credit', 'KEN'
    ) RETURNING id INTO service_id;
    
    -- Add parts
    -- Shell Engine Oil
    SELECT id INTO part_id FROM parts WHERE UPPER(part_name) = 'SHELL ENGINE OIL';
    IF part_id IS NULL THEN
        INSERT INTO parts (part_name, part_code, stock_quantity, reorder_level, buying_price, selling_price_min, selling_price_max)
        VALUES ('SHELL ENGINE OIL', 'PFT-SHE-' || EXTRACT(EPOCH FROM NOW())::BIGINT, 4, 5, 2021, 2600, 2600)
        RETURNING id INTO part_id;
    ELSE
        UPDATE parts SET stock_quantity = stock_quantity + 4 WHERE id = part_id;
    END IF;
    INSERT INTO service_parts (service_id, part_id, quantity, unit_price, subtotal)
    VALUES (service_id, part_id, 4, 2600, 10400);
    UPDATE parts SET stock_quantity = stock_quantity - 4 WHERE id = part_id;
    
    -- Engine Oil Filter
    SELECT id INTO part_id FROM parts WHERE UPPER(part_name) = 'ENGINE OIL FILTER';
    IF part_id IS NULL THEN
        INSERT INTO parts (part_name, part_code, stock_quantity, reorder_level, buying_price, selling_price_min, selling_price_max)
        VALUES ('ENGINE OIL FILTER', 'PFT-ENG-' || EXTRACT(EPOCH FROM NOW())::BIGINT, 1, 5, 200, 820, 820)
        RETURNING id INTO part_id;
    ELSE
        UPDATE parts SET stock_quantity = stock_quantity + 1 WHERE id = part_id;
    END IF;
    INSERT INTO service_parts (service_id, part_id, quantity, unit_price, subtotal)
    VALUES (service_id, part_id, 1, 820, 820);
    UPDATE parts SET stock_quantity = stock_quantity - 1 WHERE id = part_id;
    
    -- Engine Air Filter
    SELECT id INTO part_id FROM parts WHERE UPPER(part_name) = 'ENGINE AIR FILTER';
    IF part_id IS NULL THEN
        INSERT INTO parts (part_name, part_code, stock_quantity, reorder_level, buying_price, selling_price_min, selling_price_max)
        VALUES ('ENGINE AIR FILTER', 'PFT-ENG-' || EXTRACT(EPOCH FROM NOW())::BIGINT, 1, 5, 160, 730, 730)
        RETURNING id INTO part_id;
    ELSE
        UPDATE parts SET stock_quantity = stock_quantity + 1 WHERE id = part_id;
    END IF;
    INSERT INTO service_parts (service_id, part_id, quantity, unit_price, subtotal)
    VALUES (service_id, part_id, 1, 730, 730);
    UPDATE parts SET stock_quantity = stock_quantity - 1 WHERE id = part_id;
    
    -- Cabin A/C Filter
    SELECT id INTO part_id FROM parts WHERE UPPER(part_name) = 'CABIN A/C FILTER';
    IF part_id IS NULL THEN
        INSERT INTO parts (part_name, part_code, stock_quantity, reorder_level, buying_price, selling_price_min, selling_price_max)
        VALUES ('CABIN A/C FILTER', 'PFT-CAB-' || EXTRACT(EPOCH FROM NOW())::BIGINT, 1, 5, 500, 700, 700)
        RETURNING id INTO part_id;
    ELSE
        UPDATE parts SET stock_quantity = stock_quantity + 1 WHERE id = part_id;
    END IF;
    INSERT INTO service_parts (service_id, part_id, quantity, unit_price, subtotal)
    VALUES (service_id, part_id, 1, 700, 700);
    UPDATE parts SET stock_quantity = stock_quantity - 1 WHERE id = part_id;
    
    -- Set Front Brake Pads
    SELECT id INTO part_id FROM parts WHERE UPPER(part_name) = 'SET FRONT BRAKE PADS';
    IF part_id IS NULL THEN
        INSERT INTO parts (part_name, part_code, stock_quantity, reorder_level, buying_price, selling_price_min, selling_price_max)
        VALUES ('SET FRONT BRAKE PADS', 'PFT-SET-' || EXTRACT(EPOCH FROM NOW())::BIGINT, 1, 5, 780, 2800, 2800)
        RETURNING id INTO part_id;
    ELSE
        UPDATE parts SET stock_quantity = stock_quantity + 1 WHERE id = part_id;
    END IF;
    INSERT INTO service_parts (service_id, part_id, quantity, unit_price, subtotal)
    VALUES (service_id, part_id, 1, 2800, 2800);
    UPDATE parts SET stock_quantity = stock_quantity - 1 WHERE id = part_id;
    
    -- Rear Brake Light Bulb
    SELECT id INTO part_id FROM parts WHERE UPPER(part_name) = 'REAR BRAKE LIGHT BULB';
    IF part_id IS NULL THEN
        INSERT INTO parts (part_name, part_code, stock_quantity, reorder_level, buying_price, selling_price_min, selling_price_max)
        VALUES ('REAR BRAKE LIGHT BULB', 'PFT-REA-' || EXTRACT(EPOCH FROM NOW())::BIGINT, 1, 5, 100, 200, 200)
        RETURNING id INTO part_id;
    ELSE
        UPDATE parts SET stock_quantity = stock_quantity + 1 WHERE id = part_id;
    END IF;
    INSERT INTO service_parts (service_id, part_id, quantity, unit_price, subtotal)
    VALUES (service_id, part_id, 1, 200, 200);
    UPDATE parts SET stock_quantity = stock_quantity - 1 WHERE id = part_id;
    
    RAISE NOTICE 'Service 1 created: KDJ 425A - KES %', total_amount;
END $$;

-- ============================================================================
-- SERVICE 2: Jan 8, 2026 - KDG 826N (Hiace)
-- ============================================================================

DO $$
DECLARE
    org_id INTEGER;
    vehicle_id INTEGER;
    service_id INTEGER;
    part_id INTEGER;
    parts_total NUMERIC := 530;
    labour_total NUMERIC := 0;
    total_amount NUMERIC := 530;
BEGIN
    -- Get organization
    SELECT id INTO org_id FROM organizations WHERE name ILIKE '%pine%frost%' LIMIT 1;
    
    -- Get or create vehicle
    SELECT id INTO vehicle_id FROM vehicles WHERE registration_number = 'KDG 826N';
    IF vehicle_id IS NULL THEN
        INSERT INTO vehicles (registration_number, make_model, vehicle_type, organization_id)
        VALUES ('KDG 826N', 'TOYOTA HIACE 9L', 'Vehicle', org_id)
        RETURNING id INTO vehicle_id;
    END IF;
    
    -- Create service record
    INSERT INTO service_records (
        vehicle_id, service_date, description, labour_cost, parts_total, 
        total_amount, status, payment_method, mechanic_name
    ) VALUES (
        vehicle_id, '2026-01-08', 
        'Brake light bulb and parking bulb replacement',
        labour_total, parts_total, total_amount, 'completed', 'credit', 'Pinefrost Driver'
    ) RETURNING id INTO service_id;
    
    -- Brake Light Bulb
    SELECT id INTO part_id FROM parts WHERE UPPER(part_name) = 'BRAKE LIGHT BULB';
    IF part_id IS NULL THEN
        INSERT INTO parts (part_name, part_code, stock_quantity, reorder_level, buying_price, selling_price_min, selling_price_max)
        VALUES ('BRAKE LIGHT BULB', 'PFT-BRA-' || EXTRACT(EPOCH FROM NOW())::BIGINT, 1, 5, 100, 350, 350)
        RETURNING id INTO part_id;
    ELSE
        UPDATE parts SET stock_quantity = stock_quantity + 1 WHERE id = part_id;
    END IF;
    INSERT INTO service_parts (service_id, part_id, quantity, unit_price, subtotal)
    VALUES (service_id, part_id, 1, 350, 350);
    UPDATE parts SET stock_quantity = stock_quantity - 1 WHERE id = part_id;
    
    -- Parking Bulb
    SELECT id INTO part_id FROM parts WHERE UPPER(part_name) = 'PARKING BULB';
    IF part_id IS NULL THEN
        INSERT INTO parts (part_name, part_code, stock_quantity, reorder_level, buying_price, selling_price_min, selling_price_max)
        VALUES ('PARKING BULB', 'PFT-PAR-' || EXTRACT(EPOCH FROM NOW())::BIGINT, 1, 5, 50, 180, 180)
        RETURNING id INTO part_id;
    ELSE
        UPDATE parts SET stock_quantity = stock_quantity + 1 WHERE id = part_id;
    END IF;
    INSERT INTO service_parts (service_id, part_id, quantity, unit_price, subtotal)
    VALUES (service_id, part_id, 1, 180, 180);
    UPDATE parts SET stock_quantity = stock_quantity - 1 WHERE id = part_id;
    
    RAISE NOTICE 'Service 2 created: KDG 826N - KES %', total_amount;
END $$;

-- ============================================================================
-- SERVICE 3: Jan 31, 2026 - KDG 826N (James, Hiace)
-- ============================================================================

DO $$
DECLARE
    org_id INTEGER;
    vehicle_id INTEGER;
    service_id INTEGER;
    part_id INTEGER;
    parts_total NUMERIC := 10800;
    labour_total NUMERIC := 1600;
    total_amount NUMERIC := 12400;
BEGIN
    -- Get organization
    SELECT id INTO org_id FROM organizations WHERE name ILIKE '%pine%frost%' LIMIT 1;
    
    -- Get vehicle (should exist from Service 2)
    SELECT id INTO vehicle_id FROM vehicles WHERE registration_number = 'KDG 826N';
    
    -- Create service record
    INSERT INTO service_records (
        vehicle_id, service_date, description, labour_cost, parts_total, 
        total_amount, status, payment_method, mechanic_name
    ) VALUES (
        vehicle_id, '2026-01-31', 
        'Diesel engine oil change, filters, brake service, bulbs, caliper greasing, and labour',
        labour_total, parts_total, total_amount, 'completed', 'credit', 'JAMES'
    ) RETURNING id INTO service_id;
    
    -- Diesel Shell Engine Oil (7.5 litres)
    SELECT id INTO part_id FROM parts WHERE UPPER(part_name) = 'DIESEL SHELL ENGINE OIL';
    IF part_id IS NULL THEN
        INSERT INTO parts (part_name, part_code, stock_quantity, reorder_level, buying_price, selling_price_min, selling_price_max)
        VALUES ('DIESEL SHELL ENGINE OIL', 'PFT-DIE-' || EXTRACT(EPOCH FROM NOW())::BIGINT, 8, 5, 3900, 6000, 6000)
        RETURNING id INTO part_id;
    ELSE
        UPDATE parts SET stock_quantity = stock_quantity + 8 WHERE id = part_id;
    END IF;
    INSERT INTO service_parts (service_id, part_id, quantity, unit_price, subtotal)
    VALUES (service_id, part_id, 7.5, 6000, 45000);
    UPDATE parts SET stock_quantity = stock_quantity - 8 WHERE id = part_id;
    
    -- Engine Oil Filter
    SELECT id INTO part_id FROM parts WHERE UPPER(part_name) = 'ENGINE OIL FILTER';
    INSERT INTO service_parts (service_id, part_id, quantity, unit_price, subtotal)
    VALUES (service_id, part_id, 1, 750, 750);
    UPDATE parts SET stock_quantity = stock_quantity - 1 WHERE id = part_id;
    
    -- Engine Fuel Filter
    SELECT id INTO part_id FROM parts WHERE UPPER(part_name) = 'ENGINE FUEL FILTER';
    IF part_id IS NULL THEN
        INSERT INTO parts (part_name, part_code, stock_quantity, reorder_level, buying_price, selling_price_min, selling_price_max)
        VALUES ('ENGINE FUEL FILTER', 'PFT-ENG-' || EXTRACT(EPOCH FROM NOW())::BIGINT, 1, 5, 250, 850, 850)
        RETURNING id INTO part_id;
    ELSE
        UPDATE parts SET stock_quantity = stock_quantity + 1 WHERE id = part_id;
    END IF;
    INSERT INTO service_parts (service_id, part_id, quantity, unit_price, subtotal)
    VALUES (service_id, part_id, 1, 850, 850);
    UPDATE parts SET stock_quantity = stock_quantity - 1 WHERE id = part_id;
    
    -- Engine Air Cleaner
    SELECT id INTO part_id FROM parts WHERE UPPER(part_name) = 'ENGINE AIR CLEANER';
    IF part_id IS NULL THEN
        INSERT INTO parts (part_name, part_code, stock_quantity, reorder_level, buying_price, selling_price_min, selling_price_max)
        VALUES ('ENGINE AIR CLEANER', 'PFT-ENG-' || EXTRACT(EPOCH FROM NOW())::BIGINT, 1, 5, 0, 1000, 1000)
        RETURNING id INTO part_id;
    ELSE
        UPDATE parts SET stock_quantity = stock_quantity + 1 WHERE id = part_id;
    END IF;
    INSERT INTO service_parts (service_id, part_id, quantity, unit_price, subtotal)
    VALUES (service_id, part_id, 1, 1000, 1000);
    UPDATE parts SET stock_quantity = stock_quantity - 1 WHERE id = part_id;
    
    -- Cabin A/C Filter
    SELECT id INTO part_id FROM parts WHERE UPPER(part_name) = 'CABIN A/C FILTER';
    INSERT INTO service_parts (service_id, part_id, quantity, unit_price, subtotal)
    VALUES (service_id, part_id, 1, 900, 900);
    UPDATE parts SET stock_quantity = stock_quantity - 1 WHERE id = part_id;
    
    -- Brake Light Bulb
    SELECT id INTO part_id FROM parts WHERE UPPER(part_name) = 'BRAKE LIGHT BULB';
    INSERT INTO service_parts (service_id, part_id, quantity, unit_price, subtotal)
    VALUES (service_id, part_id, 1, 350, 350);
    UPDATE parts SET stock_quantity = stock_quantity - 1 WHERE id = part_id;
    
    -- Parking Bulb
    SELECT id INTO part_id FROM parts WHERE UPPER(part_name) = 'PARKING BULB';
    INSERT INTO service_parts (service_id, part_id, quantity, unit_price, subtotal)
    VALUES (service_id, part_id, 1, 200, 200);
    UPDATE parts SET stock_quantity = stock_quantity - 1 WHERE id = part_id;
    
    RAISE NOTICE 'Service 3 created: KDG 826N - KES %', total_amount;
END $$;

COMMIT;

-- Summary
SELECT 'Pinefrost January 2026 seeding complete!' as status;
