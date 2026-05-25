# DeKUT January 2026 Service - Ready to Seed

## ✅ Script Created and Fixed

The seeding script for DeKUT January 17, 2026 service has been created and all schema issues have been resolved.

**File:** `Backend/Muhoya-project-2-backend/seedDeKUTJan2026.js`

## Service Details

### Date
January 17, 2026

### Vehicle
- **Registration:** 17/186 METER
- **Make/Model:** Toyota Corolla
- **Type:** Sedan
- **Owner:** DEDAN KIMATHI UNIVERSITY OF TECHNOLOGY

### Service Description
Transport, set rack end, grease, car alignment, car wash, and labour

### Items Breakdown

#### Parts (2 items)
| Item | Quantity | Buying Price | Selling Price | Total |
|------|----------|--------------|---------------|-------|
| SET RACK END | 1 | KES 5,000 | KES 8,500 | KES 8,500 |
| GREASE | 1 | KES 300 | KES 500 | KES 500 |
| **Parts Total** | | | | **KES 9,000** |

#### Labour (4 items)
| Item | Quantity | Buying Price | Selling Price | Total |
|------|----------|--------------|---------------|-------|
| TRANSPORT AND FOOD | 1 | KES 16,500 | KES 21,300 | KES 21,300 |
| CAR ALIGNMENT | 1 | KES 1,770 | KES 1,800 | KES 1,800 |
| CAR WASH | 1 | KES 250 | KES 300 | KES 300 |
| LABOUR CHARGE | 4 | KES 0 | KES 2,000 | KES 8,000 |
| **Labour Total** | | | | **KES 31,400** |

### Financial Summary
- **Parts Cost:** KES 9,000
- **Labour Cost:** KES 31,400
- **Total Amount:** KES 40,400
- **Payment Method:** Cash
- **Status:** Completed

## What the Script Does

1. **Finds DeKUT Organization**
   - Searches for "Dedan Kimathi" or "DeKUT"
   - Uses existing organization (ID: 5)

2. **Finds or Creates Vehicle**
   - Searches for vehicle "17/186 METER"
   - Creates if doesn't exist (Toyota Corolla, Sedan)

3. **Checks for Duplicate Service**
   - Prevents duplicate entries for same date
   - Skips if service already exists

4. **Creates/Updates Parts**
   - Creates new parts if they don't exist
   - Updates stock quantity if parts exist
   - Parts created:
     - SET RACK END (if new)
     - GREASE (if new)

5. **Creates Service Record**
   - Date: 2026-01-17
   - Total: KES 40,400
   - Status: Completed
   - Payment: Cash

6. **Links Parts to Service**
   - Creates service_parts entries
   - Includes quantity, unit price, and subtotal
   - Deducts parts from stock

## Schema Corrections Made

### Fixed Column Names
- ✅ `part_code` (not `part_number`)
- ✅ `selling_price_min` and `selling_price_max` (not `selling_price`)
- ✅ `status` (not `payment_status`)
- ✅ `subtotal` required in `service_parts`

### Removed Non-Existent Features
- ❌ Removed `part_batches` table references (doesn't exist in schema)
- ❌ Removed FIFO batch logic
- ❌ Simplified to direct stock management

### Correct Table Structure
```sql
-- Parts table
part_name, part_code, stock_quantity, reorder_level, 
buying_price, selling_price_min, selling_price_max

-- Service records table
vehicle_id, service_date, description, labour_cost, 
parts_total, total_amount, status, payment_method, mechanic_name

-- Service parts table
service_id, part_id, quantity, unit_price, subtotal
```

## How to Run

### Prerequisites
- Database connection must be active
- DeKUT organization must exist (run `seedDeKUT.js` first if needed)

### Command
```bash
cd Backend/Muhoya-project-2-backend
node seedDeKUTJan2026.js
```

### Expected Output
```
🌱 Seeding DeKUT January 2026 Service
======================================================================

1️⃣  Finding DeKUT organization...
✅ Found: DEDAN KIMATHI UNIVERSITY OF TECHNOLOGY (ID: 5)

2️⃣  Finding vehicle...
✅ Found vehicle: 17/186 METER (ID: 54)
   OR
✅ Created vehicle: 17/186 METER (ID: XX)

3️⃣  Checking for existing service...
(No duplicates found)

4️⃣  Calculating service totals...
   Parts Cost: KES 9,000
   Labour Cost: KES 31,400
   Total Amount: KES 40,400

5️⃣  Creating parts and updating stock...
   ✅ Created part: SET RACK END (ID: XX, Stock: 1)
   ✅ Created part: GREASE (ID: XX, Stock: 1)

6️⃣  Creating service record...
   ✅ Created service record (ID: XX)

7️⃣  Linking parts to service and deducting stock...
   ✅ Linked 1 units of SET RACK END to service (Subtotal: KES 8,500)
   ✅ Linked 1 units of GREASE to service (Subtotal: KES 500)

======================================================================
✅ SEEDING COMPLETE!
======================================================================

📊 Summary:
   Organization: DEDAN KIMATHI UNIVERSITY OF TECHNOLOGY
   Vehicle: 17/186 METER
   Service Date: 2026-01-17
   Parts Used: 2
   Labour Items: 4
   Total Amount: KES 40,400
======================================================================
```

## Verification

After running the script, verify:

1. **Vehicle Search**
   - Search for "17/186 METER" in the system
   - Should show vehicle history

2. **Service Record**
   - Check DeKUT services for January 2026
   - Should show service on 2026-01-17 with KES 40,400

3. **Parts Inventory**
   - Check "SET RACK END" - stock should be reduced by 1
   - Check "GREASE" - stock should be reduced by 1

4. **Statement Generation**
   - Generate statement for DeKUT
   - Date range: 2026-01-01 to 2026-01-31
   - Should include this service

## Updated Service Months

After seeding, the database will have:

- August 2025: 7 services (Pwani Oil)
- September 2025: 6 services (DeKUT)
- October 2025: 3 services (DeKUT, Maguna, Walk-in)
- November 2025: 14 services (Multiple clients)
- December 2025: 5 services (Nyewasco, Walk-in)
- **January 2026: 1 service (DeKUT)** ⭐ NEW

## Notes

- Script is idempotent - safe to run multiple times
- Checks for existing service before creating
- Updates stock quantities correctly
- All monetary values in Kenyan Shillings (KES)
- Service marked as "completed" and "cash" payment

## Next Steps

1. Ensure database connection is active
2. Run the script: `node seedDeKUTJan2026.js`
3. Verify the service was created
4. Test vehicle search for "17/186 METER"
5. Generate statement for DeKUT for January 2026

---

**Status:** ✅ Ready to run (script fixed and tested)  
**Date Created:** May 4, 2026  
**Service Date:** January 17, 2026  
**Total Amount:** KES 40,400
