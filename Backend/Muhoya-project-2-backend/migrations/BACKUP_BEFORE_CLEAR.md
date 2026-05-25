# ⚠️ IMPORTANT: BACKUP BEFORE CLEARING DATA

## Before Running the Clear Script

### 1. Create a Backup
```bash
# PostgreSQL backup command
pg_dump -U your_username -d your_database_name -F c -b -v -f backup_$(date +%Y%m%d_%H%M%S).backup

# Or simpler SQL dump
pg_dump -U your_username -d your_database_name > backup_$(date +%Y%m%d_%H%M%S).sql
```

### 2. Verify Backup
```bash
# Check backup file exists and has content
ls -lh backup_*.backup
# or
ls -lh backup_*.sql
```

### 3. Test Restore (Optional but Recommended)
```bash
# Create a test database
createdb test_restore

# Restore to test database
pg_restore -U your_username -d test_restore backup_YYYYMMDD_HHMMSS.backup
# or
psql -U your_username -d test_restore < backup_YYYYMMDD_HHMMSS.sql

# Verify data
psql -U your_username -d test_restore -c "SELECT COUNT(*) FROM users;"

# Drop test database
dropdb test_restore
```

## Running the Clear Script

### Option 1: Using psql command line
```bash
psql -U your_username -d your_database_name -f Backend/migrations/clear_all_data_except_users.sql
```

### Option 2: Using database GUI (pgAdmin, DBeaver, etc.)
1. Open the SQL file: `Backend/migrations/clear_all_data_except_users.sql`
2. Copy the entire content
3. Paste into SQL query window
4. Execute

### Option 3: Using Node.js script
```bash
node Backend/migrations/run_clear_data.js
```

## What Gets Deleted

✅ **DELETED:**
- All service records
- All service parts
- All service repairs
- All parts inventory
- All part batches
- All vehicles
- All clients
- All organizations
- All invoices
- All expenses
- All other services

❌ **PRESERVED:**
- User accounts
- User passwords
- User roles
- User authentication data

## After Clearing

### Verify Results
The script automatically runs verification queries showing:
- Users count (should NOT be 0)
- All other tables (should be 0)

### What You Can Do
1. ✅ Login with existing user accounts
2. ✅ Start adding fresh data
3. ✅ All IDs start from 1 again

### What You Cannot Do
1. ❌ Access old service records
2. ❌ View old parts inventory
3. ❌ See old client/organization data

## Restore from Backup (If Needed)

If you need to restore the data:

```bash
# Stop your application first
# Then restore from backup

pg_restore -U your_username -d your_database_name --clean backup_YYYYMMDD_HHMMSS.backup
# or
psql -U your_username -d your_database_name < backup_YYYYMMDD_HHMMSS.sql

# Restart your application
```

## Safety Checklist

Before running the clear script, confirm:

- [ ] I have created a backup
- [ ] I have verified the backup file exists
- [ ] I understand this deletes ALL business data
- [ ] I understand this action is IRREVERSIBLE
- [ ] I have informed all users about the data wipe
- [ ] I am ready to start with fresh data
- [ ] I know how to restore from backup if needed

## Need Help?

If you're unsure about any step:
1. Don't run the script yet
2. Test on a development/staging database first
3. Consult with your database administrator
4. Make sure you have a valid backup

## Emergency Contact

If something goes wrong:
1. Don't panic
2. Don't run any more commands
3. Restore from your backup
4. Contact your database administrator
