# Historical Data Seeding Strategy

## Overview

This document explains how to seed historical service records from profit sheets while maintaining accurate FIFO stock management and profit tracking.

## The Challenge

We have:
- ✅ Organizations/clients seeded
- ✅ Vehicles seeded
- ✅ Parts seeded with initial stock batches
- ❌ No service records yet

We need to:
- Create service records from profit sheets
- Deduct stock using FIFO from batches
- Calculate accurate profit based on actual batch costs
- Match the profit sheet data

## The Solution: Two-Phase Seeding

### Phase 1: Seed Base Data (DONE)
```bash
# Organizations, vehicles, and parts with initial stock
node seedPwaniOil.js
node checkAndSeedNyewasco.js
node checkAndSeedMaguna.js
node checkAndSeedWalkIn.js
node seedDeKUT.js
```

### Phase 2: Seed Service Records (NEW)
```bash
# Historical services that deduct from stock
node seedPwaniOilServices.js
node seedNyewascoServices.js
node seedMagunaServices.js
node seedWalkInServices.js
node seedDeKUTServices.js
```

## How It Works

### 1. Service Record Structure

Each service in the seed script contains:
```javascript
{
  date: '2025-08-01',
  vehicle_reg: 'KCX 424Q',
  description: 'Brake service',
  parts: [
    { part_code: 'PRT-FBP', quantity: 1, selling_price: 2900 }
  ],
  labour_cost: 0,
  payment_method: 'credit',
  status: 'completed'
}
```

### 2. FIFO Stock Deduction

The `deductStockFIFO()` function:
1. Finds all available batches for a part (ordered by date)
2. Deducts from oldest batches first
3. Calculates weighted average cost
4. Updates batch quantities
5. Returns the actual cost for profit calculation

**Example:**
- Batch 1: 10 units @ KES 500 (Aug 1)
- Batch 2: 15 units @ KES 550 (Aug 5)
- Service needs 12 units

**Deduction:**
- Take 10 from Batch 1 (KES 5,000)
- Take 2 from Batch 2 (KES 1,100)
- Weighted avg cost = (5,000 + 1,100) / 12 = **KES 508.33**

### 3. Profit Calculation

```javascript
Parts Cost = Weighted Average Cost × Quantity
Parts Revenue = Selling Price × Quantity
Parts Profit = Parts Revenue - Parts Cost
Total Profit = Parts Profit + Labour Cost
```

### 4. Database Updates

For each service, the script:
1. ✅ Creates `service_records` entry
2. ✅ Creates `service_parts` entries (junction table)
3. ✅ Updates `part_batches.quantity_remaining` (FIFO)
4. ✅ Updates `parts.stock_quantity` (total stock)
5. ✅ Stores profit in service notes

## Benefits

### ✅ Accurate Costing
- Uses actual batch costs, not averages
- FIFO ensures oldest stock is valued correctly

### ✅ Stock Tracking
- Real-time stock levels after each service
- Batch depletion tracked accurately

### ✅ Profit Accuracy
- Matches profit sheet calculations
- Accounts for different batch costs

### ✅ Audit Trail
- Complete history of stock usage
- Can trace which batch was used in which service

## Running the Seeds

### Step 1: Ensure Base Data Exists
```bash
# Check if organizations, vehicles, and parts exist
node checkDeKUTData.js
node checkAndSeedNyewasco.js
```

### Step 2: Seed Services
```bash
# Seed historical services (will auto-deduct stock)
node seedPwaniOilServices.js
```

### Step 3: Verify
```bash
# Check stock levels after seeding
node checkPinefrostData.js  # Or create similar check script
```

## Important Notes

### ⚠️ Order Matters
- Always seed base data (parts + batches) BEFORE services
- Services will fail if parts don't exist
- Services will fail if insufficient stock

### ⚠️ Idempotency
- Service seeds check for duplicates
- Won't create duplicate services for same vehicle/date/description
- Safe to run multiple times

### ⚠️ Stock Validation
- Script will fail if insufficient stock
- This is intentional - prevents negative stock
- Ensure initial batches have enough quantity

### ⚠️ Batch Costs
- Initial batches use buying_price from profit sheets
- Service deduction uses actual batch costs
- Profit may vary slightly from sheets if multiple batches exist

## Example Workflow

### For Pwani Oil:

1. **Seed base data:**
   ```bash
   node seedPwaniOil.js
   ```
   Creates:
   - Organization: Pwani Oil Products
   - 3 vehicles
   - 14 parts with initial stock batches

2. **Seed services:**
   ```bash
   node seedPwaniOilServices.js
   ```
   Creates:
   - 7 service records (Aug 2025)
   - Deducts stock from batches using FIFO
   - Calculates accurate profit

3. **Verify:**
   ```sql
   -- Check stock levels
   SELECT part_name, stock_quantity FROM parts WHERE part_code LIKE 'PRT-%';
   
   -- Check services
   SELECT * FROM service_records WHERE vehicle_id IN (
     SELECT id FROM vehicles WHERE registration_number IN ('KCX 424Q', 'KDR 051Z', 'KCW 494V')
   );
   
   -- Check batches
   SELECT * FROM part_batches WHERE quantity_remaining > 0;
   ```

## Troubleshooting

### Error: "No stock available"
- Initial batch wasn't created
- Run base seed script first

### Error: "Insufficient stock"
- Initial batch quantity too low
- Increase quantity in base seed script
- Or split services across multiple dates

### Error: "Part not found"
- Part code mismatch
- Check part_code in base seed vs service seed

### Profit doesn't match sheet
- Multiple batches with different costs
- FIFO uses weighted average
- This is expected and more accurate

## Next Steps

1. Create service seed scripts for other clients:
   - `seedNyewascoServices.js`
   - `seedMagunaServices.js`
   - `seedWalkInServices.js`
   - `seedDeKUTServices.js`

2. Extract service data from profit sheets

3. Run seeds in order (base → services)

4. Verify stock levels and profits

5. Generate reports to compare with profit sheets

## Summary

This two-phase approach ensures:
- ✅ Accurate FIFO stock management
- ✅ Real profit calculation based on actual costs
- ✅ Complete audit trail
- ✅ Stock levels reflect reality
- ✅ System ready for live operations

The key insight: **Seed parts with batches first, then seed services that consume from those batches using FIFO.**
