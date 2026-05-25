# Quick Start: Organization Statements

## What's New?
You can now generate multi-service statements for organizations, similar to the Pwani Oil statement format you provided.

## How to Use

### Step 1: Access Statements Page
1. Log in to the system
2. Click **"Statements"** in the navigation bar
3. You'll see the statement generation page

### Step 2: Generate a Statement
1. **Select Organization**: Choose from the dropdown (e.g., Pwani Oil, Nyewasco, DeKUT)
2. **Set Date Range** (Optional):
   - Start Date: Beginning of period
   - End Date: End of period
   - Leave blank to show all services
3. **Click "Generate Statement"**

### Step 3: Review and Print
1. The statement will display showing:
   - Organization details
   - All services in the date range
   - Each service with date, invoice number, vehicle, description, and amount
   - Total amount due
   - Payment details (bank and M-PESA)
2. Click **"Print Statement"** to print or save as PDF

## Statement Format

```
MUHOYA GARAGE
P.O. BOX 123-45678, NAIROBI
TEL: +254 700 000 000 | EMAIL: info@muhoyagarage.com

STATEMENT OF ACCOUNT

Pwani Oil Products Ltd
P.O. BOX 1234-56789, MOMBASA
Contact: John Doe
Phone: +254 700 000 000
Period: 01/11/2025 to 30/11/2025

┌──────────┬──────────────┬──────────┬─────────────────────┬──────────────┐
│ DATE     │ INVOICE NO.  │ VEHICLE  │ DESCRIPTION         │ AMOUNT (KES) │
├──────────┼──────────────┼──────────┼─────────────────────┼──────────────┤
│ 07/11/25 │ INV-202511-1 │ KCW 377Z │ Oil Filter, Labour  │    15,000.00 │
│ 12/11/25 │ INV-202511-2 │ KBZ 123A │ Brake Pads, Labour  │    25,000.00 │
│ 15/11/25 │ INV-202511-3 │ KCW 377Z │ Air Filter, Labour  │    12,000.00 │
├──────────┴──────────────┴──────────┴─────────────────────┼──────────────┤
│                                      TOTAL AMOUNT DUE:    │ KES 52,000.00│
└────────────────────────────────────────────────────────────┴──────────────┘

PAYMENT DETAILS:
Bank Transfer:                    M-PESA Paybill:
Bank: Equity Bank                 Business No: 123456
Account Name: Muhoya Garage Ltd   Account No: Pwani Oil Products Ltd
Account No: 1234567890

Thank you for your business!
```

## Example: Generate Pwani Oil Statement

1. Select **"Pwani Oil Products Ltd"** from dropdown
2. Set dates:
   - Start: `2025-11-01`
   - End: `2025-11-30`
3. Click **"Generate Statement"**
4. Review all services for Pwani Oil vehicles in November
5. Print or save as PDF

## Invoice Numbers
Invoice numbers are auto-generated in format: `INV-YYYYMM-XXXX`
- Example: `INV-202511-0001` = Service #1 in November 2025

## Tips

### For Monthly Statements
- Set start date to 1st of month
- Set end date to last day of month
- Example: Nov 2025 = `2025-11-01` to `2025-11-30`

### For All Services
- Leave both date fields empty
- Shows complete service history for the organization

### For Specific Period
- Set custom date range
- Example: Last quarter, specific week, etc.

## Customizing Payment Details

To update bank/M-PESA details, edit:
`Frontend/muhoya-project/src/components/OrganizationStatement.jsx`

Find the "Payment Details" section (around line 200) and update:
```jsx
<div>
  <p className="font-semibold">Bank Transfer:</p>
  <p>Bank: YOUR_BANK_NAME</p>
  <p>Account Name: YOUR_ACCOUNT_NAME</p>
  <p>Account No: YOUR_ACCOUNT_NUMBER</p>
</div>
<div>
  <p className="font-semibold">M-PESA Paybill:</p>
  <p>Business No: YOUR_PAYBILL_NUMBER</p>
  <p>Account No: {statementData.organization.name}</p>
</div>
```

## Differences from Single Invoice

| Single Invoice | Organization Statement |
|---------------|----------------------|
| One service only | Multiple services |
| Select: Org → Vehicle → Service | Select: Org + Date Range |
| Detailed parts breakdown | Service summary |
| For immediate billing | For periodic billing |

## Next Steps

1. **Test with existing data**: Try generating statements for:
   - Pwani Oil Products Ltd
   - Nyewasco
   - DeKUT
   - Maguna
   - Davis & Shirtliff

2. **Customize**: Update payment details to match your actual bank/M-PESA info

3. **Print**: Test printing to ensure layout looks good

4. **Feedback**: Let me know if you need any adjustments to the format!

## Troubleshooting

**No services showing?**
- Check if organization has vehicles with service records
- Verify date range includes service dates
- Try without date filters first

**Total seems wrong?**
- Check individual service amounts in dashboard
- Verify all services are within date range

**Print layout issues?**
- Use Chrome or Edge browser
- Check print preview first
- Adjust printer settings if needed
