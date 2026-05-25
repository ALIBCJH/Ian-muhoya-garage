# Test Scripts - README

## Overview

These scripts help you test the FIFO system with realistic data matching your example.

## Scripts

### 1. `addOldStock.js` - Add Old Stock (Step 1)

Creates a part with old/initial stock:
- **Part Code:** 1500
- **Part Name:** Brake Pads
- **Quantity:** 1 unit
- **Price:** KSh 10,000
- **Date:** 2025-01-15 (old)

### 2. `addNewStock.js` - Add New Stock (Step 2)

Adds new stock to the SAME part (code 1500) with higher price:
- **Part Code:** 1500 (same!)
- **Quantity:** 4 units
- **Price:** KSh 20,000 (2x higher)
- **Date:** 2025-11-04 (new)

## Usage

### Step 1: Add Old Stock

```bash
cd Backend
node addOldStock.js
```

**Output:**
```
📦 Adding OLD Stock (Step 1 of 2)
============================================================

✅ Part Created:
   Name: Brake Pads
   Code: 1500
   
   Initial Prices:
   ├─ Buying: KSh 10,000
   ├─ Selling (Clients): KSh 11,000
   └─ Selling (Organizations): KSh 12,000

✅ OLD Batch Created:
   Batch Number: BATCH-OLD-2025-01-15
   Quantity: 1 unit
   Price: KSh 10,000
   Date: 2025-01-15 (OLD)

✨ OLD Stock Added Successfully!
```

### Step 2: Add New Stock

```bash
node addNewStock.js
```

**Output:**
```
📦 Adding NEW Stock (Step 2 of 2)
============================================================

✅ Part Found:
   Name: Brake Pads
   Code: 1500
   Current Stock: 1 unit

✅ NEW Batch Created:
   Batch Number: BATCH-NEW-2025-11-04
   Quantity: 4 units
   Price: KSh 20,000 (2x higher!)
   Date: 2025-11-04 (NEW)

Available Batches (FIFO order):
   1. BATCH-OLD-2025-01-15 👈 OLDEST (will be used first)
      ├─ Quantity: 1 unit
      ├─ Price: KSh 10,000
      └─ Date: 2025-01-15
      
   2. BATCH-NEW-2025-11-04
      ├─ Quantity: 4 units
      ├─ Price: KSh 20,000
      └─ Date: 2025-11-04

✨ NEW Stock Added Successfully!
Total Stock: 5 units (1 old + 4 new)
```

## Test Scenarios

### Scenario 1: Try Using 2 Units ❌ REJECTED

**Steps:**
1. Go to frontend
2. Create service
3. Select "Brake Pads" (code 1500)
4. Enter quantity: **2**

**Expected:**
- Warning appears (yellow box)
- Shows: "Would use 2 batches with different prices"
- On submit: **REJECTED** with error message

**Why:** Would use 1 from old batch (10,000) + 1 from new batch (20,000)

---

### Scenario 2: Use 1 Unit ✅ ALLOWED

**Steps:**
1. Change quantity to: **1**
2. Warning disappears
3. Submit service

**Expected:**
- ✅ Service created
- ✅ Old batch depleted (0 remaining)
- ✅ Prices update:
  - Buying: 20,000 (was 10,000)
  - Selling (Clients): 22,000 (was 11,000)
  - Selling (Orgs): 24,000 (was 12,000)

**Why:** Only uses old batch (single batch, single price)

---

### Scenario 3: After Depletion, Use 2 Units ✅ ALLOWED

**Steps:**
1. Create another service
2. Select "Brake Pads"
3. Enter quantity: **2**
4. Submit

**Expected:**
- ✅ No warning (only one batch left)
- ✅ Service created
- ✅ 2 units deducted from new batch
- ✅ Prices stay at 20,000

**Why:** Only new batch remains (single batch)

---

## Verification

### Check Batches in Database

```sql
SELECT 
    batch_number,
    quantity_remaining,
    buying_price,
    date_of_purchase
FROM part_batches
WHERE part_id = (SELECT id FROM parts WHERE part_code = '1500')
ORDER BY date_of_purchase ASC;
```

**Before using any stock:**
```
batch_number              | qty_remaining | buying_price | date
BATCH-OLD-2025-01-15     | 1             | 10000        | 2025-01-15
BATCH-NEW-2025-11-04     | 4             | 20000        | 2025-11-04
```

**After using 1 unit:**
```
batch_number              | qty_remaining | buying_price | date
BATCH-OLD-2025-01-15     | 0             | 10000        | 2025-01-15 (depleted)
BATCH-NEW-2025-11-04     | 4             | 20000        | 2025-11-04
```

### Check Part Prices

```sql
SELECT 
    part_code,
    part_name,
    buying_price,
    selling_price_clients,
    selling_price_organizations,
    stock_quantity
FROM parts
WHERE part_code = '1500';
```

**Before using any stock:**
```
part_code | buying_price | selling_clients | selling_orgs | stock
1500      | 10000        | 11000           | 12000        | 5
```

**After using 1 unit (old batch depleted):**
```
part_code | buying_price | selling_clients | selling_orgs | stock
1500      | 20000        | 22000           | 24000        | 4
```

Prices doubled! ✅

---

## Clean Up

To remove test data and start fresh:

```bash
# Option 1: Delete just this part
node -e "
const db = require('./config/database');
db.query('DELETE FROM parts WHERE part_code = \\'1500\\'')
  .then(() => console.log('✅ Test data deleted'))
  .then(() => process.exit(0));
"

# Option 2: Wipe all data (keeps users)
node wipeDataWithBackup.js
```

---

## Troubleshooting

### Error: "Part with code 1500 not found"

**Problem:** Trying to run `addNewStock.js` before `addOldStock.js`

**Solution:** Run scripts in order:
1. First: `node addOldStock.js`
2. Then: `node addNewStock.js`

### Error: "duplicate key value violates unique constraint"

**Problem:** Part with code 1500 already exists

**Solution:** Delete existing part first:
```bash
node -e "
const db = require('./config/database');
db.query('DELETE FROM parts WHERE part_code = \\'1500\\'')
  .then(() => console.log('✅ Deleted'))
  .then(() => process.exit(0));
"
```

Then run scripts again.

### Prices Not Updating

**Problem:** Triggers not installed

**Solution:**
```bash
node runBuyingPriceSyncMigration.js
```

---

## Quick Test Flow

```bash
# 1. Add old stock
node addOldStock.js

# 2. Add new stock
node addNewStock.js

# 3. Go to frontend and test:
#    - Try 2 units → REJECTED ❌
#    - Try 1 unit → SUCCESS ✅
#    - Check prices → Updated to 20,000 ✅

# 4. Clean up (optional)
node -e "const db = require('./config/database'); db.query('DELETE FROM parts WHERE part_code = \\'1500\\'').then(() => process.exit(0));"
```

---

**Status:** ✅ Ready to use!
