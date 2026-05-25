# Clear All Data Except Users

This script deletes all operational data from the database while preserving user authentication credentials.

## ⚠️ WARNING

**This operation is IRREVERSIBLE!**

Before running this script:
1. Make sure you have a backup of your database
2. Verify you want to delete ALL operational data
3. Confirm users will still be able to log in

## What Gets Deleted

The following tables will be completely cleared:
- ✅ `organizations` - All fleet clients
- ✅ `clients` - All walk-in customers
- ✅ `vehicles` - All vehicle records
- ✅ `parts` - All parts inventory
- ✅ `service_records` - All service history
- ✅ `service_parts` - All service-part relationships
- ✅ `invoices` - All invoices
- ✅ `invoice_items` - All invoice line items
- ✅ `expenses` - All expense records
- ✅ `other_services` - All non-vehicle services

## What Gets Preserved

- ✅ `users` - **ALL user accounts and authentication data**

## How to Run

### Option 1: Using Node.js Script (Recommended)

```bash
cd Backend
node scripts/clearAllDataExceptUsers.js
```

**Output:**
```
========================================
CLEARING ALL DATA EXCEPT USERS
========================================

⚠️  WARNING: This will delete ALL operational data!
✅ User authentication data will be preserved.

Starting deletion process...

✅ Deleted 0 invoice items
✅ Deleted 0 invoices
✅ Deleted 11 service parts
✅ Deleted 27 service records
✅ Deleted 1 other services
✅ Deleted 1 expenses
✅ Deleted 11 parts
✅ Deleted 14 vehicles
✅ Deleted 5 clients
✅ Deleted 4 organizations

--- Resetting ID sequences ---

✅ Reset invoice_items_id_seq
✅ Reset invoices_id_seq
...

========================================
✅ DATA CLEANUP COMPLETE
========================================

✅ PRESERVED: 5 user account(s)

User Details:
────────────────────────────────────────────────────────────
ID: 1 | Admin User | admin@garage.com | Role: admin
ID: 2 | John Mechanic | john@garage.com | Role: mechanic
...
────────────────────────────────────────────────────────────

✅ All operational data has been deleted
✅ All ID sequences have been reset to 1
✅ Users can still log in with their existing credentials
```

### Option 2: Using SQL Script Directly

```bash
psql -U simonjuma -d garage_db -f Backend/database/migrations/clear_all_data_except_users.sql
```

Or from within psql:
```sql
\i Backend/database/migrations/clear_all_data_except_users.sql
```

## After Running

After clearing the data:
- ✅ All users can still log in with their existing credentials
- ✅ The database will be empty and ready for fresh operational data
- ✅ All ID sequences will start from 1 again
- ✅ No foreign key constraint errors

## Backup Recommendation

**ALWAYS create a backup before running this script!**

### Create Backup:
```bash
pg_dump -U simonjuma garage_db > backup_$(date +%Y%m%d_%H%M%S).sql
```

### Restore from Backup (if needed):
```bash
psql -U simonjuma -d garage_db < backup_YYYYMMDD_HHMMSS.sql
```

## Verification

After running the script, verify:

1. **Check user count:**
```bash
psql -U simonjuma -d garage_db -c "SELECT COUNT(*) FROM users;"
```

2. **Check operational tables are empty:**
```bash
psql -U simonjuma -d garage_db -c "
SELECT 
  'organizations' as table_name, COUNT(*) as count FROM organizations
UNION ALL
SELECT 'clients', COUNT(*) FROM clients
UNION ALL
SELECT 'vehicles', COUNT(*) FROM vehicles
UNION ALL
SELECT 'parts', COUNT(*) FROM parts
UNION ALL
SELECT 'service_records', COUNT(*) FROM service_records
UNION ALL
SELECT 'expenses', COUNT(*) FROM expenses;
"
```

All counts should be 0 except for users.

3. **Test login:**
- Try logging in with existing user credentials
- Should work without any issues

## Troubleshooting

### Script Fails with Foreign Key Error

If you get foreign key constraint errors:
- The script deletes tables in the correct order
- Make sure no other processes are accessing the database
- Try running the SQL version directly

### Authentication Error

If you get "Ident authentication failed":
- Check your `.env` file has correct database credentials
- Ensure PostgreSQL is running: `sudo systemctl status postgresql`
- Try the SQL version with psql directly

### Want to Keep Some Data

If you want to keep certain data:
- Edit the script and comment out the DELETE statements for tables you want to keep
- For example, to keep parts inventory, comment out: `DELETE FROM parts;`

## Use Cases

This script is useful when you want to:
- 🔄 Reset the system for a new period (e.g., new year)
- 🧪 Clear test data after testing
- 🎓 Prepare a demo environment
- 🔧 Start fresh while keeping user accounts
- 📊 Clean up before importing new data

## Safety Features

The script includes:
- ✅ Transaction support (ROLLBACK on error)
- ✅ Verification of preserved users
- ✅ Detailed logging of what was deleted
- ✅ Sequence reset for clean IDs
- ✅ Error handling for missing tables

## Related Scripts

- `quickTableCheck.js` - Check table row counts
- `checkDatabaseTables.js` - Detailed table inspection
- `clearOperationalData.js` - Same functionality (older version)

## Notes

- The script uses a transaction, so if any error occurs, ALL changes are rolled back
- User passwords remain encrypted and secure
- All user roles and permissions are preserved
- Created dates for users are preserved
- The script is idempotent - safe to run multiple times

---

**Remember: ALWAYS backup before running this script!**
