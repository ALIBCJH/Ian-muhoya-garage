-- ============================================
-- PARTS TABLE STRUCTURE INSPECTION SCRIPT
-- ============================================
-- This script displays the complete entity structure
-- of the parts table including all fields and data types

-- 1. Show all columns with their data types and constraints
SELECT 
    column_name,
    data_type,
    character_maximum_length,
    column_default,
    is_nullable,
    CASE 
        WHEN column_name = 'id' THEN 'Primary Key'
        WHEN column_name IN ('buying_price', 'selling_price_clients', 'selling_price_organizations') THEN '⭐ PRICING FIELD'
        ELSE ''
    END as notes
FROM information_schema.columns
WHERE table_name = 'parts'
ORDER BY ordinal_position;

-- 2. Show table constraints (Primary Keys, Foreign Keys, Unique, Check)
SELECT
    tc.constraint_name,
    tc.constraint_type,
    kcu.column_name,
    tc.table_name
FROM information_schema.table_constraints tc
JOIN information_schema.key_column_usage kcu 
    ON tc.constraint_name = kcu.constraint_name
WHERE tc.table_name = 'parts'
ORDER BY tc.constraint_type, tc.constraint_name;

-- 3. Show indexes on the table
SELECT
    indexname,
    indexdef
FROM pg_indexes
WHERE tablename = 'parts'
ORDER BY indexname;

-- 4. Show sample data with focus on pricing fields
SELECT 
    id,
    part_name,
    part_code,
    part_type,
    buying_price,
    selling_price_clients,
    selling_price_organizations,
    stock_quantity,
    supplier_name,
    date_of_purchase
FROM parts
ORDER BY id DESC
LIMIT 10;

-- 5. Show pricing field statistics
SELECT 
    'buying_price' as field_name,
    MIN(buying_price) as min_value,
    MAX(buying_price) as max_value,
    AVG(buying_price) as avg_value,
    COUNT(*) as total_records,
    COUNT(buying_price) as non_null_count
FROM parts
UNION ALL
SELECT 
    'selling_price_clients' as field_name,
    MIN(selling_price_clients) as min_value,
    MAX(selling_price_clients) as max_value,
    AVG(selling_price_clients) as avg_value,
    COUNT(*) as total_records,
    COUNT(selling_price_clients) as non_null_count
FROM parts
UNION ALL
SELECT 
    'selling_price_organizations' as field_name,
    MIN(selling_price_organizations) as min_value,
    MAX(selling_price_organizations) as max_value,
    AVG(selling_price_organizations) as avg_value,
    COUNT(*) as total_records,
    COUNT(selling_price_organizations) as non_null_count
FROM parts;

-- 6. Check if old column names still exist (should return 0 rows)
SELECT 
    column_name,
    'OLD COLUMN - SHOULD NOT EXIST' as status
FROM information_schema.columns
WHERE table_name = 'parts'
AND column_name IN ('selling_price_min', 'selling_price_max');

-- 7. Show complete table definition
SELECT 
    'CREATE TABLE parts (' as definition
UNION ALL
SELECT 
    '    ' || column_name || ' ' || 
    UPPER(data_type) || 
    CASE 
        WHEN character_maximum_length IS NOT NULL 
        THEN '(' || character_maximum_length || ')'
        ELSE ''
    END ||
    CASE 
        WHEN is_nullable = 'NO' THEN ' NOT NULL'
        ELSE ''
    END ||
    CASE 
        WHEN column_default IS NOT NULL 
        THEN ' DEFAULT ' || column_default
        ELSE ''
    END ||
    ','
FROM information_schema.columns
WHERE table_name = 'parts'
ORDER BY ordinal_position;

-- 8. Show parts by type (solid vs liquid)
SELECT 
    part_type,
    COUNT(*) as count,
    AVG(buying_price) as avg_buying_price,
    AVG(selling_price_clients) as avg_selling_clients,
    AVG(selling_price_organizations) as avg_selling_orgs
FROM parts
GROUP BY part_type;

-- 9. Show parts with pricing issues (if any)
SELECT 
    id,
    part_name,
    part_code,
    buying_price,
    selling_price_clients,
    selling_price_organizations,
    CASE 
        WHEN selling_price_clients < buying_price THEN '⚠️ Client price < Buying price'
        WHEN selling_price_organizations < buying_price THEN '⚠️ Org price < Buying price'
        WHEN selling_price_clients IS NULL THEN '⚠️ Client price is NULL'
        ELSE '✅ OK'
    END as price_status
FROM parts
WHERE 
    selling_price_clients < buying_price 
    OR selling_price_organizations < buying_price
    OR selling_price_clients IS NULL
ORDER BY id DESC
LIMIT 20;

-- 10. Show table size and row count
SELECT 
    schemaname,
    tablename,
    pg_size_pretty(pg_total_relation_size(schemaname||'.'||tablename)) AS total_size,
    pg_size_pretty(pg_relation_size(schemaname||'.'||tablename)) AS table_size,
    pg_size_pretty(pg_total_relation_size(schemaname||'.'||tablename) - pg_relation_size(schemaname||'.'||tablename)) AS indexes_size,
    (SELECT COUNT(*) FROM parts) as row_count
FROM pg_tables
WHERE tablename = 'parts';
