# Database Inspection Scripts

This folder contains utility scripts for inspecting and managing the database.

## Available Scripts

### 1. Quick Table Check (Recommended for quick overview)

**File:** `quickTableCheck.js`

Shows a simple list of all tables with their row counts.

```bash
node Backend/scripts/quickTableCheck.js
```

**Output:**
```
========================================
QUICK DATABASE TABLE CHECK
========================================

Table Name                    | Rows
--------------------------------------------------
🟢 clients                     | 5
🟢 expenses                    | 1
🟢 invoice_items               | 0
🟢 invoices                    | 0
🟢 organizations               | 4
🟢 other_services              | 1
🟢 parts                       | 11
🟢 service_parts               | 11
🟢 service_records             | 27
🟢 users                       | 5
🟢 vehicles                    | 14
--------------------------------------------------
Total Tables: 11              | Total Rows: 79

========================================
✅ CHECK COMPLETE
========================================
```

**Legend:**
- 🟢 = Has data (10+ rows)
- 🟡 = Has some data (1-9 rows)
- ⚪ = Empty (0 rows)

---

### 2. Detailed Table Inspection

**File:** `checkDatabaseTables.js`

Shows detailed information about each table including:
- Column names and data types
- Nullable constraints
- Default values
- Foreign key relationships
- Indexes
- Row counts

```bash
node Backend/scripts/checkDatabaseTables.js
```

**Output includes:**
- Full column definitions
- Data types and constraints
- Foreign key relationships
- Index information
- Detailed summary

---

### 3. Clear Operational Data

**File:** `clearOperationalData.js`

Deletes all operational data while preserving user authentication.

```bash
node Backend/scripts/clearOperationalData.js
```

⚠️ **Warning:** This is destructive! Make a backup first.

**See:** `README_CLEAR_DATA.md` for details

---

## Quick Commands

```bash
# Quick overview of all tables
node Backend/scripts/quickTableCheck.js

# Detailed table inspection
node Backend/scripts/checkDatabaseTables.js

# Clear all operational data (preserves users)
node Backend/scripts/clearOperationalData.js
```

---

## Using psql Directly

You can also check tables using psql:

```bash
# Connect to database
psql -U simonjuma -d garage_db

# List all tables
\dt

# Describe a specific table
\d table_name

# Count rows in a table
SELECT COUNT(*) FROM table_name;

# Show all tables with row counts
SELECT 
  schemaname,
  tablename,
  n_live_tup as row_count
FROM pg_stat_user_tables
ORDER BY tablename;
```

---

## Troubleshooting

### Authentication Error

If you get "Ident authentication failed":
- Check your `.env` file has correct database credentials
- Ensure PostgreSQL is running: `sudo systemctl status postgresql`
- Try connecting with psql first to verify credentials

### Connection Timeout

If the script hangs:
- Check if PostgreSQL is running
- Verify database name in `.env` matches actual database
- Check network/firewall settings

---

## Database Schema

Main tables in the system:

**Authentication:**
- `users` - User accounts and login credentials

**Customers:**
- `organizations` - Fleet clients
- `clients` - Walk-in customers

**Vehicles:**
- `vehicles` - Vehicle records (linked to orgs or clients)

**Services:**
- `service_records` - Service history
- `service_parts` - Parts used in services
- `other_services` - Non-vehicle services

**Inventory:**
- `parts` - Parts inventory

**Financial:**
- `invoices` - Customer invoices
- `invoice_items` - Invoice line items
- `expenses` - Business expenses

---

## Notes

- All scripts use the database connection from `Backend/config/database.js`
- Database credentials are read from `Backend/.env`
- Scripts automatically close the database connection when done
- Use `Ctrl+C` to interrupt a running script
