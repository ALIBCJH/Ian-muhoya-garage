const db = require('../config/database');

/**
 * Migration: Add role column to users table
 * This migration adds a role column to track user roles (admin, secretary, mechanic, storekeeper, accountant, receptionist)
 */

async function up() {
    try {
        console.log('🔄 Starting migration: Add role column to users table...');

        // Check if role column already exists
        const checkColumn = await db.query(`
      SELECT column_name 
      FROM information_schema.columns 
      WHERE table_schema = 'public' 
      AND table_name = 'users' 
      AND column_name = 'role'
    `);

        if (checkColumn.rows.length > 0) {
            console.log('⚠️  Role column already exists. Skipping...');
            return;
        }

        // Add role column with default value 'receptionist'
        await db.query(`
      ALTER TABLE users 
      ADD COLUMN role VARCHAR(50) NOT NULL DEFAULT 'receptionist'
    `);

        console.log('✅ Role column added successfully');

        // Update existing users to have receptionist role if not set
        await db.query(`
      UPDATE users 
      SET role = 'receptionist' 
      WHERE role IS NULL OR role = ''
    `);

        console.log('✅ Existing users updated with default role');

        // Add updated_at column if it doesn't exist
        const checkUpdatedAt = await db.query(`
      SELECT column_name 
      FROM information_schema.columns 
      WHERE table_schema = 'public' 
      AND table_name = 'users' 
      AND column_name = 'updated_at'
    `);

        if (checkUpdatedAt.rows.length === 0) {
            await db.query(`
        ALTER TABLE users 
        ADD COLUMN updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      `);
            console.log('✅ updated_at column added successfully');
        }

        console.log('✅ Migration completed successfully!');
    } catch (error) {
        console.error('❌ Migration failed:', error);
        throw error;
    }
}

async function down() {
    try {
        console.log('🔄 Rolling back migration: Remove role column from users table...');

        await db.query(`
      ALTER TABLE users 
      DROP COLUMN IF EXISTS role
    `);

        console.log('✅ Rollback completed successfully!');
    } catch (error) {
        console.error('❌ Rollback failed:', error);
        throw error;
    }
}

// Run migration if called directly
if (require.main === module) {
    up()
        .then(() => {
            console.log('Migration script completed');
            process.exit(0);
        })
        .catch((error) => {
            console.error('Migration script failed:', error);
            process.exit(1);
        });
}

module.exports = { up, down };
