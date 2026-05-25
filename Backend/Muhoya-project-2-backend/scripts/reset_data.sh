#!/bin/bash

# ============================================
# Reset Database Data Script
# ============================================
# This script deletes all business data but keeps user accounts
# Usage: ./reset_data.sh

echo "============================================"
echo "DATABASE DATA RESET"
echo "============================================"
echo ""
echo "⚠️  WARNING: This will delete ALL business data!"
echo "   - Organizations"
echo "   - Clients"
echo "   - Vehicles"
echo "   - Parts & Batches"
echo "   - Services"
echo "   - Other Services"
echo "   - Expenses"
echo ""
echo "✅ User accounts will be PRESERVED"
echo ""
read -p "Are you sure you want to continue? (yes/no): " confirm

if [ "$confirm" != "yes" ]; then
    echo "❌ Operation cancelled"
    exit 0
fi

echo ""
echo "🔄 Resetting database data..."
echo ""

# Get database name from .env file
if [ -f "../.env" ]; then
    export $(cat ../.env | grep -v '^#' | xargs)
fi

DB_NAME=${DB_NAME:-garage_db}

# Run the SQL script
psql $DB_NAME -f reset_data.sql

if [ $? -eq 0 ]; then
    echo ""
    echo "============================================"
    echo "✅ DATA RESET SUCCESSFUL!"
    echo "============================================"
    echo ""
    echo "📊 Summary:"
    echo "   - All business data deleted"
    echo "   - User accounts preserved"
    echo "   - ID sequences reset to 1"
    echo "   - Ready for fresh testing!"
    echo ""
else
    echo ""
    echo "============================================"
    echo "❌ DATA RESET FAILED!"
    echo "============================================"
    echo ""
    echo "Please check the error messages above"
    echo ""
    exit 1
fi
