#!/bin/bash

# Database Backup Script
# Usage: ./backup-db.sh [backup-dir]

BACKUP_DIR=${1:-"./backups"}
DATE=$(date +%Y%m%d_%H%M%S)
BACKUP_FILE="$BACKUP_DIR/ecommerce_$DATE.dump"

# Create backup directory if it doesn't exist
mkdir -p "$BACKUP_DIR"

# Load environment variables
if [ -f "apps/api/.env" ]; then
    export $(cat apps/api/.env | grep -v '^#' | xargs)
fi

# Database connection details from DATABASE_URL
# Format: postgresql://user:password@host:port/database
DB_URL=${DATABASE_URL:-"postgresql://postgres:postgres@localhost:5432/ecommerce"}

echo "Starting database backup..."
echo "Backup file: $BACKUP_FILE"

# Perform backup
if command -v pg_dump &> /dev/null; then
    pg_dump "$DB_URL" -F c -f "$BACKUP_FILE"
    if [ $? -eq 0 ]; then
        echo "✅ Backup completed successfully: $BACKUP_FILE"
        
        # Get file size
        FILE_SIZE=$(du -h "$BACKUP_FILE" | cut -f1)
        echo "Backup size: $FILE_SIZE"
        
        # Upload to S3 if configured
        if [ -n "$S3_BACKUP_BUCKET" ] && command -v aws &> /dev/null; then
            echo "Uploading to S3..."
            aws s3 cp "$BACKUP_FILE" "s3://$S3_BACKUP_BUCKET/database/"
            if [ $? -eq 0 ]; then
                echo "✅ Uploaded to S3 successfully"
            else
                echo "❌ S3 upload failed"
            fi
        fi
        
        # Cleanup old backups (keep last 7 days)
        echo "Cleaning up old backups..."
        find "$BACKUP_DIR" -name "ecommerce_*.dump" -mtime +7 -delete
        echo "✅ Cleanup completed"
    else
        echo "❌ Backup failed"
        exit 1
    fi
else
    echo "❌ pg_dump not found. Please install PostgreSQL client tools."
    exit 1
fi

