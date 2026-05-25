# Complete Seeding Guide

## Overview

This guide explains how to seed all historical data from profit sheets into your garage management system with proper FIFO stock management.

## What Gets Seeded

### Phase 1: Base Data
- **Organizations/Clients**: Pwani Oil, Nyewasco, Maguna, DeKUT, Walk-in clients
- **Vehicles**: All vehicles from profit sheets
- **Parts**: All parts with initial stock batches

### Phase 2: Service Records
- **Historical Services**: All services from profit sheets
- **FIFO Stock Deduction**: Automatic stock deduction from oldest batches
- **Profit Tracking**: Accurate profit based on actual batch costs

## Quick Start

### Option 1: Seed Everything at Once

```bash
cd Backend/Muhoya-project-2-backend
node seedAllData.js
```

This runs all seeds in the correct order automatically.

### Option 2: Seed Individually

#### Phase 1: Base Data
```bash
# Pwani Oil
node seedPwaniOil.js

# Nyewasco
node checkAndSeedNyewasco.js

# Maguna
node checkAndSeedMaguna.js

# Walk-in Clients
node checkAndSeedWalkIn.js

# Dedan Kimathi University
node seedDeKUT.js
```

#### Phase 2: Service Records
```bash
# Pwani Oil Services
node seedPwaniOilServices.js

# Nyewasco Services
node seedNyewascoServices.js

# Maguna Services
node seedMagunaServices.js

# Walk-in Services
node seedWalkInServices.js

# DeKUT Services
node seedDeKUTServices.js
```

## Data Summary

### Pwani Oil Products
- **Vehicles**: 3 (KCX 424Q, KDR 051Z, KCW 494V)
- **Parts**: 14 items
- **Services**: 7 services (August 2025)

### Nyewasco
- **Vehicles**: 5 (KCG 683X, KMEI 224E, KMGM 750Z, KDA 210V, KBU 209L)
- **Parts**: 20 items
- **Services**: 5 services (November-December 2025)

### Maguna
- **Vehicles**: 1 (KDB 139F)
- **Parts**: 5 items
- **Services**: 2 services (October-November 2025)

### Dedan Kimathi University
- **Vehicles**: 7 (KBJ 256V, KBR 704U, KMFB 112R, KBQ 439D, KBG 009C, KBB 474S, KAY 367V)
- **Parts**: 18 items
- **Services**: 8 services (September-November 2025)

### Walk-in Clients
- **Clients**: 6 (Charity, Bishop Waruingi, Hasbah Limited, Duncan, Johnson Muhoro, Benson)
- **Vehicles**: 2 (KBT 698J, KDV 970Y)
- **Parts**: 18 items
- **Services**: 14 services (October-December 2025)

## How It Works

### 1. Base Data Seeding

Creates organizations, vehicles, and parts with initial stock batches:

```javascript
// Example: Part with initial batch
{
  part_name: 'Oil Filter',
  part_code: 'PRT-OF',
  buying_price: 500,
  selling_price_min: 700,
  stock_quantity: 10
}
// Creates:
// - Part record in 'parts' table
// - Initial batch in 'part_batches' table
```

### 2. Service Record Seeding

Creates services that automatically deduct stock using FIFO:

```javascript
// Example: Service
{
  date: '2025-08-01',
  vehicle_reg: 'KCX 424Q',
  parts: [
    { part_code: 'PRT-OF', quantity: 2, selling_price: 700 }
  ],
  labour_cost: 500
}
// Process:
// 1. Finds oldest batches for PRT-OF
// 2. Deducts 2 units using FIFO
// 3. Calculates weighted average cost
// 4. Creates service record with accurate profit
// 5. Updates stock quantities
```

### 3. FIFO Stock Deduction

**Example:**
- Batch 1: 10 units @ KES 500 (Aug 1)
- Batch 2: 15 units @ KES 550 (Aug 5)
- Service needs 12 units

**Deduction:**
1. Take 10 from Batch 1 (KES 5,000)
2. Take 2 from Batch 2 (KES 1,100)
3. Weighted avg = (5,000 + 1,100) / 12 = **KES 508.33**
4. Use KES 508.33 for profit calculation

## Checking Data

### Check if data exists before seeding:

```bash
# Check DeKUT data
node checkDeKUTData.js

# Check Pwani parts
node checkPwaniParts.js
```

### Verify after seeding:

```sql
-- Check organizations
SELECT * FROM organizations;

-- Check vehicles
SELECT * FROM vehicles;

-- Check parts and stock
SELECT p.part_name, p.stock_quantity, 
       COALESCE(SUM(pb.quantity_remaining), 0) as batch_stock
FROM parts p
LEFT JOIN part_batches pb ON p.id = pb.part_id
GROUP BY p.id, p.part_name, p.stock_quantity;

-- Check services
SELECT sr.*, v.registration_number, o.name as organization
FROM service_records sr
JOIN vehicles v ON sr.vehicle_id = v.id
LEFT JOIN organizations o ON v.organization_id = o.id
ORDER BY sr.service_date DESC;

-- Check profit
SELECT 
  DATE_TRUNC('month', service_date) as month,
  COUNT(*) as service_count,
  SUM(total_amount) as revenue,
  SUM(parts_total) as parts_revenue,
  SUM(labour_cost) as labour_revenue
FROM service_records
GROUP BY DATE_TRUNC('month', service_date)
ORDER BY month DESC;
```

## Troubleshooting

### Error: "Part not found"
**Cause**: Part code mismatch or part not seeded
**Solution**: Run base seed script first (Phase 1)

### Error: "Insufficient stock"
**Cause**: Initial batch quantity too low
**Solution**: Increase quantity in base seed script or split services

### Error: "Vehicle not found"
**Cause**: Vehicle not seeded
**Solution**: Run base seed script first (Phase 1)

### Error: "Negative stock"
**Cause**: Stock check constraint violation
**Solution**: Ensure sufficient initial stock in batches

### Services already exist
**Cause**: Script was run before
**Solution**: This is safe - script skips duplicates

## Important Notes

### ⚠️ Order Matters
Always run Phase 1 (base data) before Phase 2 (services)

### ⚠️ Idempotency
All scripts check for duplicates and skip existing records. Safe to run multiple times.

### ⚠️ Stock Validation
Scripts will fail if insufficient stock. This prevents negative stock.

### ⚠️ Profit Accuracy
Profit is calculated using actual batch costs via FIFO, not averages.

## Cleanup

### Remove duplicate organizations:
```bash
node autoCleanupDeKUT.js
```

### Clear all data (DANGEROUS):
```sql
-- This will delete everything!
TRUNCATE TABLE service_parts, service_records, part_batches, parts, vehicles, organizations CASCADE;
```

## Next Steps

After seeding:

1. ✅ Verify data in database
2. ✅ Check stock levels
3. ✅ Review profit calculations
4. ✅ Test frontend with real data
5. ✅ Generate reports
6. ✅ Start live operations

## Support

For issues or questions:
1. Check error messages in console
2. Verify database connection
3. Check SEEDING_STRATEGY.md for details
4. Review FIFO_STOCK_MANAGEMENT.md for stock logic

## Summary

This seeding system provides:
- ✅ Complete historical data from profit sheets
- ✅ Accurate FIFO stock management
- ✅ Real profit tracking (not estimates)
- ✅ Audit trail of all stock movements
- ✅ System ready for production use

Run `node seedAllData.js` to get started!
