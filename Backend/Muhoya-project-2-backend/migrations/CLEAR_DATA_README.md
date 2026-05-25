# Clear All Data (Except Users) - Complete Guide

## 📋 Overview

This script clears ALL business data from your database while preserving user authentication data. Use this when you want to start fresh with production data or reset a testing environment.

## ⚠️ CRITICAL WARNING

**THIS ACTION IS IRREVERSIBLE!**

Once you run this script:
- All service records will be permanently deleted
- All parts inventory will be permanently deleted
- All vehicles will be permanently deleted
- All clients and organizations will be permanently deleted
- All financial records will be permanently deleted

**ONLY user accounts will be preserved!**

## 📦 What Gets Deleted

### ✅ Deleted Tables:
- `service_records` - All service history
- `service_parts` - All parts used in services
- `service_repairs` - All repair records
- `parts` - All parts inventory
- `part_batches` - All batch tracking
- `vehicles` - All vehicle records
- `clients` - All client records
- `organizations` - All organization records
- `invoices` - All invoices
- `expenses` - All expenses
- `other_services` - All other service records

### ❌ Preserved Tables:
- `users` - **ALL USER ACCOUNTS PRESERVED**

## 🔧 Three Ways to Run

### Method 1: Node.js Script (Recommended - Safest)

```bash
# Navigate to backend directory
cd Backend

# Run the script
node migrations/run_clear_data.js
```

**Features:**
- ✅ Triple confirmation required
- ✅ Checks for backup confirmation
- ✅ Shows verification results
- ✅ Safe and interactive

**Prompts you'll see:**
1. "Do you have a backup? (yes/no)"
2. "Type 'DELETE ALL DATA' to confirm"
3. "Are you absolutely sure? (yes/no)"

### Method 2: Direct SQL (Advanced Users)

```bash
# Using psql
psql -U your_username -d your_database_name -f Backend/migrations/clear_all_data_except_users.sql
```

**⚠️ Warning:** No confirmation prompts!

### Method 3: Database GUI (pgAdmin, DBeaver, etc.)

1. Open your database tool
2. Open file: `Backend/migrations/clear_all_data_except_users.sql`
3. Review the SQL carefully
4. Execute the script

**⚠️ Warning:** No confirmation prompts!

## 📝 Step-by-Step Process

### Step 1: Create Backup (MANDATORY!)

```bash
# PostgreSQL backup
pg_dump -U your_username -d your_database_name > backup_$(date +%Y%m%d_%H%M%S).sql

# Verify backup was created
ls -lh backup_*.sql
```

### Step 2: Stop Your Application

```bash
# Stop your Node.js server
# Press Ctrl+C or kill the process
```

### Step 3: Run the Clear Script

Choose one of the three methods above.

### Step 4: Verify Results

The script will show a verification table:

```
✅ Users (PRESERVED): 3
✅ Service Records: 0
✅ Parts: 0
✅ Vehicles: 0
✅ Clients: 0
✅ Organizations: 0
```

### Step 5: Restart Your Application

```bash
# Start your server again
npm start
# or
node server.js
```

### Step 6: Test Login

- Try logging in with your existing user account
- You should be able to login successfully
- Dashboard will be empty (no data)

## 🔄 What Happens After Clearing

### ✅ You Can:
- Login with existing user accounts
- Add new clients
- Add new organizations
- Add new vehicles
- Add new parts
- Create new services
- All new IDs start from 1

### ❌ You Cannot:
- View old service history
- Access old parts inventory
- See old client data
- Retrieve old financial records

## 🚨 Emergency: Restore from Backup

If you need to restore the data:

```bash
# Stop your application first!

# Restore from backup
psql -U your_username -d your_database_name < backup_YYYYMMDD_HHMMSS.sql

# Restart your application
```

## 📊 Verification Queries

After running the script, you can manually verify:

```sql
-- Check users are preserved
SELECT COUNT(*) as user_count FROM users;
-- Should show your user count (NOT 0)

-- Check other tables are empty
SELECT COUNT(*) as service_count FROM service_records;
SELECT COUNT(*) as parts_count FROM parts;
SELECT COUNT(*) as vehicles_count FROM vehicles;
-- All should show 0
```

## 🎯 Use Cases

### When to Use This Script:

1. **Going to Production**
   - Clear test data before launch
   - Start with clean production data

2. **Testing Environment**
   - Reset test data between test runs
   - Start fresh for new test scenarios

3. **Demo Environment**
   - Clear old demo data
   - Prepare for new demo

4. **Development Reset**
   - Clear messy development data
   - Start with clean slate

### When NOT to Use:

1. ❌ On production with real customer data
2. ❌ Without a backup
3. ❌ If you're unsure what it does
4. ❌ If you need to keep any business data

## 🔐 Security Notes

- Only database administrators should run this
- Keep backups in a secure location
- Don't share backup files (contain sensitive data)
- Test restore process before you need it

## 📞 Support

If you encounter issues:

1. **Check backup exists**
   ```bash
   ls -lh backup_*.sql
   ```

2. **Check database connection**
   ```bash
   psql -U your_username -d your_database_name -c "SELECT 1;"
   ```

3. **Restore from backup**
   ```bash
   psql -U your_username -d your_database_name < backup_YYYYMMDD_HHMMSS.sql
   ```

## ✅ Pre-Flight Checklist

Before running the script:

- [ ] I have created a database backup
- [ ] I have verified the backup file exists and has content
- [ ] I have stopped the application
- [ ] I understand ALL business data will be deleted
- [ ] I understand ONLY user accounts will be preserved
- [ ] I understand this action is IRREVERSIBLE
- [ ] I know how to restore from backup
- [ ] I am ready to start with fresh data

## 🎉 Success Indicators

After successful execution:

✅ Script completes without errors
✅ Verification shows Users > 0
✅ Verification shows all other tables = 0
✅ You can login with existing credentials
✅ Dashboard is empty (no data)
✅ You can add new data successfully

---

**Remember: Always backup before running this script!**
