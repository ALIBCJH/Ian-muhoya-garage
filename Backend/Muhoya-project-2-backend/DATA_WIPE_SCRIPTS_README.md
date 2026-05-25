# Data Wipe Scripts - README

## Overview

These scripts help you reset your database to a clean state while preserving user authentication data. Perfect for testing or starting fresh without losing your login credentials.

## Scripts

### 1. `wipeDataKeepUsers.js` - Simple Wipe (No Backup)

Deletes all data except users. Fast and simple.

**Usage:**
```bash
cd Backend
node wipeDataKeepUsers.js
```

**What it does:**
- ❌ Deletes all organizations, clients, vehicles
- ❌ Deletes all parts and part batches
- ❌ Deletes all service records and service parts
- ❌ Deletes all invoices and invoice items
- ✅ **Keeps all users** (you can still log in!)
- 🔄 Resets ID sequences to start from 1

**Safety:**
- Requires confirmation: Type "DELETE ALL DATA" to proceed
- Uses database transaction (rolls back on error)
- No backup created

---

### 2. `wipeDataWithBackup.js` - Safe Wipe (With Backup)

Same as above, but creates a backup file first. **Recommended!**

**Usage:**
```bash
cd Backend
node wipeDataWithBackup.js
```

**What it does:**
- 💾 Creates backup file in `Backend/backups/` folder
- ❌ Deletes all data except users
- ✅ Keeps all users
- 🔄 Resets ID sequences
- 📁 Saves backup for recovery

**Backup file format:**
```
Backend/backups/backup-before-wipe-2025-11-04T10-30-00-000Z.json
```

**Safety:**
- Requires confirmation
- Creates backup before deletion
- Uses database transaction
- Can be restored using `restoreFromBackup.js`

---

### 3. `restoreFromBackup.js` - Restore Data

Restores data from a backup file created by `wipeDataWithBackup.js`.

**Usage:**
```bash
cd Backend
node restoreFromBackup.js backups/backup-before-wipe-2025-11-04T10-30-00-000Z.json
```

**What it does:**
- 📥 Reads backup file
- ✅ Restores all data from backup
- 🔄 Updates ID sequences
- ✅ Verifies restoration

**Notes:**
- Provide the backup file path as an argument
- Uses database transaction (safe)
- Will skip records that cause errors

---

## Usage Examples

### Example 1: Quick Wipe (No Backup)

```bash
cd Backend
node wipeDataKeepUsers.js
```

Output:
```
🗑️  Data Wipe Script - Keep Users Only

This will delete:
  ❌ All invoices and invoice items
  ❌ All service records and service parts
  ❌ All part batches and parts
  ❌ All vehicles
  ❌ All clients and organizations

This will keep:
  ✅ All users (authentication data)

⚠️  WARNING: This will DELETE ALL DATA except users!

Type "DELETE ALL DATA" to confirm: DELETE ALL DATA

🚀 Starting data wipe...

📊 Counting records before deletion...
...
✨ Data wipe completed successfully!

🔐 You can still log in with your existing credentials!
```

### Example 2: Safe Wipe with Backup

```bash
cd Backend
node wipeDataWithBackup.js
```

Output:
```
🗑️  Data Wipe Script - Keep Users Only (With Backup)

This will:
  1. Create a backup of all data
  2. Delete all data except users
  3. Keep the backup file for recovery

⚠️  WARNING: This will DELETE ALL DATA except users!

Type "DELETE ALL DATA" to confirm: DELETE ALL DATA

🚀 Starting data wipe with backup...

💾 Creating backup...
  Backing up organizations...
    ✓ 5 records
  Backing up clients...
    ✓ 10 records
  ...

✅ Backup saved to: Backend/backups/backup-before-wipe-2025-11-04T10-30-00-000Z.json

🗑️  Deleting data...
...
✨ Data wipe completed successfully!

📁 Backup file: Backend/backups/backup-before-wipe-2025-11-04T10-30-00-000Z.json
```

### Example 3: Restore from Backup

```bash
cd Backend
node restoreFromBackup.js backups/backup-before-wipe-2025-11-04T10-30-00-000Z.json
```

Output:
```
📥 Restore Data from Backup

Backup file: Backend/backups/backup-before-wipe-2025-11-04T10-30-00-000Z.json
Backup created: 2025-11-04T10:30:00.000Z

📊 Restoring data...
  Restoring organizations...
    ✓ Restored 5/5 records
  Restoring clients...
    ✓ Restored 10/10 records
  ...

✨ Data restoration completed successfully!
```

---

## What Gets Deleted

| Table | Deleted? | Notes |
|-------|----------|-------|
| `users` | ❌ NO | **Preserved** - You can still log in |
| `organizations` | ✅ YES | All organizations deleted |
| `clients` | ✅ YES | All clients deleted |
| `vehicles` | ✅ YES | All vehicles deleted |
| `parts` | ✅ YES | All parts deleted |
| `part_batches` | ✅ YES | All batches deleted |
| `service_records` | ✅ YES | All services deleted |
| `service_parts` | ✅ YES | All service parts deleted |
| `invoices` | ✅ YES | All invoices deleted |
| `invoice_items` | ✅ YES | All invoice items deleted |

---

## Safety Features

### Confirmation Required
All scripts require you to type "DELETE ALL DATA" to proceed. This prevents accidental deletion.

### Database Transactions
All operations use database transactions. If anything fails, everything is rolled back - no partial deletions.

### Backup Option
`wipeDataWithBackup.js` creates a JSON backup before deletion. You can restore anytime.

### Error Handling
Scripts catch errors and roll back changes. Your data is safe if something goes wrong.

---

## Common Use Cases

### 1. Testing FIFO Stock Management
```bash
# Wipe data with backup
node wipeDataWithBackup.js

# Add test data
# Test FIFO functionality
# ...

# Restore original data if needed
node restoreFromBackup.js backups/backup-before-wipe-XXXX.json
```

### 2. Starting Fresh
```bash
# Quick wipe without backup
node wipeDataKeepUsers.js

# Start adding real data
```

### 3. Demo/Presentation
```bash
# Create backup before demo
node wipeDataWithBackup.js

# Do demo with clean data
# ...

# Restore after demo
node restoreFromBackup.js backups/backup-before-wipe-XXXX.json
```

---

## Troubleshooting

### Error: "Ident authentication failed"
**Problem:** Database connection issue

**Solution:** Check your database credentials in `Backend/config/database.js`

### Error: "Backup file not found"
**Problem:** Wrong backup file path

**Solution:** 
```bash
# List available backups
ls Backend/backups/

# Use correct path
node restoreFromBackup.js backups/backup-before-wipe-XXXX.json
```

### Error: "Transaction rolled back"
**Problem:** Database constraint violation or error during operation

**Solution:** 
- Check database logs
- Ensure database is running
- Try again - transaction ensures no partial changes

---

## Important Notes

⚠️ **Users are NEVER deleted** - Your login credentials are always safe

💾 **Backups are JSON files** - Human-readable, can be inspected

🔄 **ID sequences are reset** - New records start from ID 1

🔐 **Passwords remain hashed** - User security is maintained

📁 **Backups folder** - Created automatically if it doesn't exist

---

## File Locations

```
Backend/
├── wipeDataKeepUsers.js          # Simple wipe (no backup)
├── wipeDataWithBackup.js          # Safe wipe (with backup)
├── restoreFromBackup.js           # Restore from backup
├── backups/                       # Backup files stored here
│   └── backup-before-wipe-*.json
└── DATA_WIPE_SCRIPTS_README.md    # This file
```

---

## Quick Reference

| Task | Command |
|------|---------|
| Wipe without backup | `node wipeDataKeepUsers.js` |
| Wipe with backup | `node wipeDataWithBackup.js` |
| Restore from backup | `node restoreFromBackup.js backups/backup-*.json` |
| List backups | `ls backups/` |
| View backup content | `cat backups/backup-*.json` |

---

**Created:** November 4, 2025  
**Status:** ✅ Ready to use
