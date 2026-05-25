# Organization Statement Generation Guide

## Overview
The statement generation feature allows you to create multi-service statements for organizations, showing all services performed within a date range across all their vehicles.

## Backend Implementation

### API Endpoint
```
GET /api/invoices/statement/:organizationId
```

### Query Parameters
- `start_date` (optional): Filter services from this date (YYYY-MM-DD)
- `end_date` (optional): Filter services up to this date (YYYY-MM-DD)

### Response Format
```json
{
  "success": true,
  "message": "Organization statement retrieved successfully",
  "data": {
    "organization": {
      "id": 1,
      "name": "Pwani Oil Products Ltd",
      "address": "P.O. BOX 1234-56789, MOMBASA",
      "contact_person": "John Doe",
      "phone": "+254 700 000 000"
    },
    "services": [
      {
        "id": 1,
        "service_date": "2025-11-07T00:00:00.000Z",
        "total_amount": "15000.00",
        "labour_cost": "5000.00",
        "description": "Oil change and filter replacement",
        "registration_number": "KCW 377Z",
        "make_model": "Toyota Hilux",
        "parts": [
          {
            "part_name": "Engine Oil",
            "part_number": "OIL-001",
            "quantity": 5,
            "unit_price": "1500.00",
            "total": "7500.00"
          }
        ]
      }
    ],
    "totalAmount": 15000,
    "startDate": "2025-11-01",
    "endDate": "2025-11-30"
  }
}
```

## Frontend Implementation

### Component: OrganizationStatement.jsx
Location: `Frontend/muhoya-project/src/components/OrganizationStatement.jsx`

### Features
1. **Organization Selection**: Dropdown to select organization
2. **Date Range Filter**: Optional start and end date filters
3. **Statement Generation**: Fetches all services for the organization
4. **Print-Friendly Layout**: Formatted for printing with proper styling

### Statement Format
The generated statement includes:
- **Header**: Garage name and contact information
- **Organization Details**: Name, address, contact person, phone
- **Period**: Date range if specified
- **Services Table**:
  - Date
  - Invoice Number (auto-generated: INV-YYYYMM-XXXX)
  - Vehicle Registration
  - Description (parts + labour)
  - Amount (KES)
- **Total**: Sum of all services
- **Payment Details**: Bank transfer and M-PESA paybill information
- **Footer**: Thank you message

### Navigation
- Route: `/statements`
- Added to NavbarEnhanced with "Statements" link
- Accessible to all authenticated users

## Usage Example

### 1. Generate Statement via API
```bash
curl -X GET "http://localhost:5000/api/invoices/statement/1?start_date=2025-11-01&end_date=2025-11-30" \
  -H "Authorization: Bearer YOUR_TOKEN"
```

### 2. Generate Statement via UI
1. Navigate to `/statements`
2. Select organization from dropdown
3. (Optional) Set start and end dates
4. Click "Generate Statement"
5. Review the statement
6. Click "Print Statement" to print

## Invoice Number Format
Auto-generated format: `INV-YYYYMM-XXXX`
- YYYY: Year
- MM: Month (zero-padded)
- XXXX: Service ID (zero-padded to 4 digits)

Example: `INV-202511-0001` for service ID 1 in November 2025

## Payment Details (Customizable)
Update the payment details in `OrganizationStatement.jsx`:
```jsx
<div className="grid grid-cols-2 gap-4 text-sm">
  <div>
    <p className="font-semibold">Bank Transfer:</p>
    <p>Bank: Equity Bank</p>
    <p>Account Name: Muhoya Garage Ltd</p>
    <p>Account No: 1234567890</p>
  </div>
  <div>
    <p className="font-semibold">M-PESA Paybill:</p>
    <p>Business No: 123456</p>
    <p>Account No: {statementData.organization.name}</p>
  </div>
</div>
```

## Database Queries

### Get Organization Services
```sql
SELECT 
  sr.id,
  sr.service_date,
  sr.total_amount,
  sr.labour_cost,
  sr.repairs_total,
  sr.description,
  v.registration_number,
  v.make_model
FROM service_records sr
JOIN vehicles v ON sr.vehicle_id = v.id
WHERE v.organization_id = $1
  AND sr.service_date >= $2  -- Optional
  AND sr.service_date <= $3  -- Optional
ORDER BY sr.service_date ASC
```

### Get Parts for Service
```sql
SELECT 
  p.part_name,
  p.part_number,
  sp.quantity,
  sp.unit_price,
  (sp.quantity * sp.unit_price) as total
FROM service_parts sp
JOIN parts p ON sp.part_id = p.id
WHERE sp.service_record_id = $1
```

## Differences from Single Invoice

| Feature | Single Invoice | Organization Statement |
|---------|---------------|----------------------|
| Scope | One service | Multiple services |
| Selection | Org → Vehicle → Service | Org + Date Range |
| Format | Detailed parts list | Summary per service |
| Use Case | Individual billing | Periodic billing |
| Invoice No | Manual entry | Auto-generated |

## Future Enhancements
1. Add PDF export functionality
2. Email statement directly to organization
3. Track statement generation history
4. Add payment tracking per statement
5. Support for partial payments
6. Statement templates (different formats)
7. Multi-currency support
8. Statement numbering system

## Testing
To test the statement generation:
1. Ensure you have organizations with multiple services
2. Use the seeded data (Pwani Oil, Nyewasco, etc.)
3. Test with and without date filters
4. Verify total calculations
5. Test print functionality in different browsers

## Troubleshooting

### No services showing
- Check if organization has vehicles
- Check if vehicles have service records
- Verify date range includes service dates

### Total amount incorrect
- Check service_records.total_amount values
- Verify all services are included in query
- Check for NULL values in total_amount

### Print layout issues
- Use Chrome/Edge for best print results
- Check print preview before printing
- Adjust page margins if needed
