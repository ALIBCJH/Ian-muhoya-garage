# Currency Information

## Currency Standard

All monetary values in this system are stored and displayed in **Kenyan Shillings (KSh)**.

## Database Fields

The following fields store currency values in KSh:

### Parts Table
- `buying_price` - Purchase price in KSh
- `selling_price_min` - Minimum selling price in KSh
- `selling_price_max` - Maximum selling price in KSh

### Service Records Table
- `labour_cost` - Labor charges in KSh
- `parts_total` - Total parts cost in KSh
- `total_amount` - Total service amount in KSh

### Invoices Table
- `subtotal` - Subtotal in KSh
- `tax_amount` - Tax amount in KSh
- `discount_amount` - Discount in KSh
- `total_amount` - Total invoice amount in KSh

### Invoice Items Table
- `unit_price` - Unit price in KSh
- `subtotal` - Line item subtotal in KSh

## Frontend Display

Use the currency utility functions for consistent formatting:

```javascript
import { formatCurrency } from '../utils/currency';

// Display with symbol
formatCurrency(1000); // "KSh 1,000.00"

// Display without symbol (for inputs)
formatCurrency(1000, false); // "1,000.00"
```

## API Responses

All API responses return numeric values without currency symbols. The frontend is responsible for formatting display values with the KSh symbol.

## Locale

The system uses the `en-KE` locale for number formatting to ensure proper comma placement according to Kenyan standards.
