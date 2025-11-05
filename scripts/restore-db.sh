#!/bin/bash

# Database Restore Script
# Usage: ./restore-db.sh <backup-file.dump>

if [ -z "$1" ]; then
    echo "Usage: ./restore-db.sh <backup-file.dump>"
    exit 1
fi

BACKUP_FILE=$1

if [ ! -f "$BACKUP_FILE" ]; then
    echo "❌ Backup file not found: $BACKUP_FILE"
    exit 1
fi

# Load environment variables
if [ -f "apps/api/.env" ]; then
    export $(cat apps/api/.env | grep -v '^#' | xargs)
fi

DB_URL=${DATABASE_URL:-"postgresql://postgres:postgres@localhost:5432/ecommerce"}

echo "⚠️  WARNING: This will restore the database from backup."
echo "This will DROP existing data and replace it with backup data."
read -p "Are you sure you want to continue? (yes/no): " CONFIRM

if [ "$CONFIRM" != "yes" ]; then
    echo "Restore cancelled."
    exit 0
fi

echo "Restoring from: $BACKUP_FILE"
echo "Database: $DB_URL"

# Perform restore
if command -v pg_restore &> /dev/null; then
    pg_restore -d "$DB_URL" -c "$BACKUP_FILE"
    if [ $? -eq 0 ]; then
        echo "✅ Restore completed successfully"
    else
        echo "❌ Restore failed"
        exit 1
    fi
else
    echo "❌ pg_restore not found. Please install PostgreSQL client tools."
    exit 1
fi

