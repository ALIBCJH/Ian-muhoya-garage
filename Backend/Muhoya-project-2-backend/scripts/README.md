# Database Scripts

## Reset Data Script

### Purpose
Deletes all business data from the database while preserving user accounts. Useful for:
- Starting fresh testing
- Clearing test data
- Resetting the system to initial state

### What Gets Deleted
- ❌ Organizations
- ❌ Clients
- ❌ Vehicles
- ❌ Parts & Batches
- ❌ Service Records
- ❌ Other Services
- ❌ Expenses

### What Gets Preserved
- ✅ User accounts (login credentials)
- ✅ Database schema (tables, columns, etc.)

### How to Run

#### Option 1: Using Bash Script (Recommended)
```bash
cd Backend/scripts
./reset_data.sh
```

The script will:
1. Show a warning message
2. Ask for confirmation
3. Delete all business data
4. Reset ID sequences to 1
5. Show a summary of what was deleted

#### Option 2: Using SQL Directly
```bash
cd Backend/scripts
psql garage_db -f reset_data.sql
```

Or if you have a different database name:
```bash
psql your_database_name -f reset_data.sql
```

### Safety Features

1. **Confirmation Required**: The bash script asks for confirmation before proceeding
2. **Transaction Wrapped**: All deletions happen in a single transaction (all or nothing)
3. **Users Preserved**: User accounts are never touched
4. **Verification**: Shows counts of deleted records after completion

### After Reset

After running the script:
- All ID sequences start from 1
- Database is clean and ready for testing
- You can log in with existing user accounts
- Start adding fresh data

### Example Output

```
============================================
DATABASE DATA RESET
============================================

⚠️  WARNING: This will delete ALL business data!
   - Organizations
   - Clients
   - Vehicles
   - Parts & Batches
   - Services
   - Other Services
   - Expenses

✅ User accounts will be PRESERVED

Are you sure you want to continue? (yes/no): yes

🔄 Resetting database data...

      status       
-------------------
 Data Reset Complete!

       info        | count 
-------------------+-------
 Users Preserved:  |     2
 Organizations Deleted: |     0
 Clients Deleted:       |     0
 Vehicles Deleted:      |     0
 Parts Deleted:         |     0
 Batches Deleted:       |     0
 Services Deleted:      |     0
 Other Services Deleted:|     0
 Expenses Deleted:      |     0

============================================
✅ DATA RESET SUCCESSFUL!
============================================

📊 Summary:
   - All business data deleted
   - User accounts preserved
   - ID sequences reset to 1
   - Ready for fresh testing!
```

### Troubleshooting

#### Error: "psql: command not found"
**Solution:** Install PostgreSQL client tools

#### Error: "database does not exist"
**Solution:** Check your database name in `.env` file

#### Error: "permission denied"
**Solution:** Make script executable:
```bash
chmod +x reset_data.sh
```

#### Error: "foreign key constraint violation"
**Solution:** The script handles this automatically by disabling foreign key checks temporarily

### Warning

⚠️ **This operation is IRREVERSIBLE!**
- All business data will be permanently deleted
- Make sure you have backups if needed
- Only use this for testing/development

### Need to Reset Users Too?

If you also want to delete user accounts, you can manually run:
```sql
DELETE FROM users;
ALTER SEQUENCE users_id_seq RESTART WITH 1;
```

But be careful - you'll need to recreate admin accounts!
