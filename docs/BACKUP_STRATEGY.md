# Backup Strategy

This document outlines the backup strategy for the e-commerce platform.

## Database Backups

### PostgreSQL Backup

**Automated Daily Backups:**
```bash
# Full database backup
pg_dump -h localhost -U postgres -d ecommerce -F c -f backup_$(date +%Y%m%d).dump

# Restore from backup
pg_restore -h localhost -U postgres -d ecommerce -c backup_20241105.dump
```

**Recommended Schedule:**
- **Daily**: Full database backup (retain 7 days)
- **Weekly**: Full database backup (retain 4 weeks)
- **Monthly**: Full database backup (retain 12 months)

**Backup Storage:**
- Local storage (primary)
- Cloud storage (S3/R2) for redundancy
- Encrypted backups for sensitive data

### Redis Backup

Redis data is ephemeral and primarily used for caching. For persistence:

```bash
# Redis snapshot
redis-cli BGSAVE
# Snapshot will be saved to redis dump file
```

**Note:** Redis backups are optional as cache can be rebuilt.

## Application Backups

### Environment Variables

All environment variables should be:
- Stored in secure secret management (AWS Secrets Manager, HashiCorp Vault)
- Documented in secure documentation
- Never committed to version control

### Configuration Files

- Database migrations are version controlled
- Application configuration is in `.env` files (not in git)

## File Storage Backups

### S3/R2 Object Storage

**Strategy:**
- Enable versioning on S3 bucket
- Configure lifecycle policies for old versions
- Cross-region replication for critical data
- Regular backup verification

### Product Images

- Images stored in S3/R2 with versioning
- CDN caching for performance
- Backup verification script to check image integrity

## Backup Verification

### Automated Checks

```bash
# Verify backup integrity
pg_restore --list backup.dump | head -n 20

# Verify backup size (should be reasonable)
ls -lh backup_*.dump
```

### Manual Verification

- Monthly restore tests on staging environment
- Verify backup completeness
- Test restore procedures

## Disaster Recovery

### Recovery Time Objectives (RTO)

- **Critical**: Database restore within 1 hour
- **Standard**: Application restore within 4 hours
- **Low Priority**: Cache rebuild (no RTO)

### Recovery Point Objectives (RPO)

- **Database**: Maximum 1 hour data loss
- **Files**: Real-time (S3 versioning)
- **Cache**: Acceptable to rebuild

## Backup Scripts

### PostgreSQL Backup Script

Create `scripts/backup-db.sh`:

```bash
#!/bin/bash
BACKUP_DIR="./backups"
DATE=$(date +%Y%m%d_%H%M%S)
BACKUP_FILE="$BACKUP_DIR/ecommerce_$DATE.dump"

mkdir -p $BACKUP_DIR

pg_dump -h localhost -U postgres -d ecommerce -F c -f $BACKUP_FILE

# Upload to S3 (if configured)
if [ -n "$S3_BACKUP_BUCKET" ]; then
  aws s3 cp $BACKUP_FILE s3://$S3_BACKUP_BUCKET/database/
fi

# Cleanup old backups (keep last 7 days)
find $BACKUP_DIR -name "ecommerce_*.dump" -mtime +7 -delete

echo "Backup completed: $BACKUP_FILE"
```

### Restore Script

Create `scripts/restore-db.sh`:

```bash
#!/bin/bash
BACKUP_FILE=$1

if [ -z "$BACKUP_FILE" ]; then
  echo "Usage: ./restore-db.sh <backup_file.dump>"
  exit 1
fi

echo "Restoring from $BACKUP_FILE..."
pg_restore -h localhost -U postgres -d ecommerce -c $BACKUP_FILE
echo "Restore completed"
```

## Cloud Provider Recommendations

### AWS
- **RDS**: Automated backups with retention
- **S3**: Versioning + lifecycle policies
- **Backup**: AWS Backup service

### Other Providers
- **DigitalOcean**: Automated backups
- **Render**: Built-in PostgreSQL backups
- **Fly.io**: Volume snapshots

## Monitoring

- Monitor backup success/failure
- Alert on backup failures
- Track backup sizes
- Verify backup integrity regularly

