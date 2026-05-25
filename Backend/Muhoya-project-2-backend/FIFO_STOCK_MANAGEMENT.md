# FIFO Stock Management System

## Overview

The Garage Management System now supports **FIFO (First In, First Out)** stock management with multiple batches for the same part. This allows for:

- Multiple purchases of the same part with different costs and dates
- Automatic stock deduction from oldest batches first
- Accurate profit calculation based on actual batch costs
- Complete inventory tracking and valuation

## Database Structure

### Parts Table
The `parts` table remains the master table for part information:
- `part_code` is **unique** (only one record per part code)
- `stock_quantity` reflects the total available stock across all batches
- Stores selling prices and general part information

### Part Batches Table
The `part_batches` table tracks individual stock purchases:
- Each batch has a unique `batch_number` (e.g., BATCH-2025-11-03-ABC12)
- Links to `parts` table via `part_id` foreign key
- Tracks:
  - `quantity_received`: Original quantity purchased
  - `quantity_remaining`: Current available quantity
  - `buying_price`: Cost per unit for this specific batch
  - `date_of_purchase`: When the batch was purchased
  - Purchase details (supplier, payment method, etc.)

## How It Works

### Adding Stock

**Scenario 1: New Part**
```javascript
POST /api/parts
{
  "part_name": "Oil Filter",
  "part_code": "OF-001",
  "buying_price": 500,
  "selling_price_clients": 700,
  "selling_price_organizations": 650,
  "stock_quantity": 10,
  "supplier_name": "ABC Suppliers",
  "date_of_purchase": "2025-11-01"
}
```
- Creates new part in `parts` table
- Creates first batch in `part_batches` table
- Sets `stock_quantity` to 10

**Scenario 2: Existing Part (Adding More Stock)**
```javascript
POST /api/parts
{
  "part_code": "OF-001",  // Same part code
  "buying_price": 550,     // Different price
  "stock_quantity": 15,
  "supplier_name": "XYZ Suppliers",
  "date_of_purchase": "2025-11-03"
}
```
- Finds existing part by `part_code`
- Creates **new batch** in `part_batches` table
- Updates `stock_quantity` to 25 (10 + 15)
- Both batches coexist with different costs

### Using Stock (FIFO Deduction)

When a service uses parts, stock is deducted using FIFO:

**Example:**
- Batch 1: 10 units @ 500 KES (purchased 2025-11-01)
- Batch 2: 15 units @ 550 KES (purchased 2025-11-03)

**Service needs 12 units:**
1. Deduct 10 units from Batch 1 (oldest)
2. Deduct 2 units from Batch 2
3. Calculate weighted average cost: `(10×500 + 2×550) / 12 = 508.33 KES`
4. Use 508.33 KES as buying price for profit calculation

### Profit Calculation

Profit is calculated using the **weighted average cost** from FIFO deduction:

```
Parts Profit = (Selling Price - Weighted Average Cost) × Quantity
Total Profit = Parts Profit + Labour Cost - Other Expenses
```

## API Endpoints

### Batch Management

#### Get All Batches
```
GET /api/batches
Query params: ?page=1&limit=10&part_id=5&low_stock=true&search=filter
```

#### Get Batches for a Specific Part
```
GET /api/batches/parts/:partId/batches
Query params: ?include_depleted=true
```

#### Create New Batch (Add Stock)
```
POST /api/batches/parts/:partId/batches
{
  "quantity": 20,
  "buying_price": 600,
  "supplier_name": "New Supplier",
  "date_of_purchase": "2025-11-03",
  "payment_method": "mpesa",
  "transaction_code": "ABC123",
  "notes": "Bulk purchase discount"
}
```

#### Get Inventory Summary
```
GET /api/batches/parts/:partId/inventory-summary
```
Returns:
- Total quantity across all batches
- Total inventory value
- Average cost per unit
- Number of active batches
- Oldest and newest batch dates

#### Update Batch Details
```
PUT /api/batches/:id
{
  "supplier_name": "Updated Supplier",
  "notes": "Updated notes"
}
```
Note: Cannot update quantities directly (only through stock operations)

#### Delete Batch
```
DELETE /api/batches/:id
```
Note: Can only delete unused batches (where quantity_received = quantity_remaining)

### Parts Management (Updated)

#### Create Part or Add Stock
```
POST /api/parts
```
- If `part_code` exists: Creates new batch
- If `part_code` is new: Creates part + first batch

#### Get Parts
```
GET /api/parts
```
Returns parts with total stock across all batches

### Service Management (Updated)

When creating a service, stock is automatically deducted using FIFO:

```
POST /api/services
{
  "vehicle_id": 1,
  "parts": [
    {
      "name": "Oil Filter",
      "code": "OF-001",
      "quantity": 2,
      "price": 700
    }
  ],
  "labour_cost": 1000
}
```

The system will:
1. Find the part by code
2. Deduct 2 units using FIFO from oldest batches
3. Calculate weighted average cost
4. Update total stock quantity
5. Record the service with accurate cost for profit calculation

## Migration

### Running the Migration

```bash
cd Backend
node runPartBatchesMigration.js
```

This will:
1. Create `part_batches` table
2. Add indexes for performance
3. Create triggers for automatic timestamp updates
4. Create `available_batches` view for easy querying

### Migrating Existing Data

If you have existing parts with stock, you need to create initial batches:

```javascript
// Example migration script
const db = require('./config/database');
const { addStockBatch } = require('./utils/fifoHelpers');

async function migrateExistingStock() {
  const parts = await db.query('SELECT * FROM parts WHERE stock_quantity > 0');
  
  for (const part of parts.rows) {
    await db.transaction(async (client) => {
      await addStockBatch(client, part.id, {
        quantity: part.stock_quantity,
        buying_price: part.buying_price || 0,
        supplier_name: part.supplier_name,
        date_of_purchase: part.date_of_purchase || new Date().toISOString().split('T')[0],
        payment_method: part.payment_method,
        transaction_code: part.transaction_code,
        notes: 'Migrated from existing stock'
      });
    });
  }
  
  console.log('Migration complete!');
}
```

## Benefits

1. **Accurate Costing**: Each batch tracks its actual purchase cost
2. **FIFO Compliance**: Oldest stock is used first (accounting standard)
3. **Better Inventory Management**: See which batches are depleting
4. **Accurate Profit Calculation**: Uses actual costs, not averages
5. **Audit Trail**: Complete history of stock purchases and usage
6. **Flexible Pricing**: Different batches can have different costs

## Dashboard Integration

The dashboard will automatically show:
- Total stock across all batches
- Inventory value based on remaining batches
- Low stock alerts (when total quantity is low)
- Profit calculations using FIFO costs

## Important Notes

1. **Part Code Uniqueness**: `part_code` must be unique in the `parts` table
2. **Batch Tracking**: Each stock addition creates a new batch
3. **Automatic Deduction**: Services automatically use FIFO deduction
4. **Stock Synchronization**: `parts.stock_quantity` is always synced with total batch quantities
5. **Cannot Delete Used Batches**: Batches that have been partially used cannot be deleted
6. **Weighted Average Cost**: Service records store the weighted average cost from FIFO deduction

## Testing

Test the FIFO system:

```bash
cd Backend
node testFIFO.js
```

This will:
1. Create a test part
2. Add multiple batches with different costs
3. Simulate service usage
4. Verify FIFO deduction
5. Check profit calculations
