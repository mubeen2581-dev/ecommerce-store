# Operational Runbooks

This document contains operational procedures for common tasks and incidents.

## Table of Contents

1. [Database Maintenance](#database-maintenance)
2. [Performance Issues](#performance-issues)
3. [Error Rate Spikes](#error-rate-spikes)
4. [Payment Processing Issues](#payment-processing-issues)
5. [Deployment Procedures](#deployment-procedures)

## Database Maintenance

### Run Database Migrations

```bash
# Development
cd apps/api
pnpm prisma migrate dev

# Production
pnpm prisma migrate deploy
```

### Check Database Connection

```bash
# Via Prisma Studio
cd apps/api
pnpm prisma studio

# Via psql
psql -h localhost -U postgres -d ecommerce
```

### Database Backup

```bash
# See BACKUP_STRATEGY.md for detailed backup procedures
scripts/backup-db.sh
```

## Performance Issues

### Slow Query Investigation

1. **Check database slow queries:**
   ```sql
   SELECT * FROM pg_stat_statements 
   ORDER BY total_exec_time DESC 
   LIMIT 10;
   ```

2. **Check Redis connection:**
   ```bash
   redis-cli ping
   redis-cli INFO stats
   ```

3. **Check API response times:**
   - Review logs for slow requests (>1s)
   - Check Sentry performance metrics
   - Review database query logs

### Cache Issues

**Clear Redis cache:**
```bash
redis-cli FLUSHALL  # Clear all cache (use with caution)
redis-cli FLUSHDB   # Clear current database
```

**Clear specific cache patterns:**
```bash
redis-cli --scan --pattern "products:*" | xargs redis-cli DEL
```

## Error Rate Spikes

### Investigation Steps

1. **Check Sentry dashboard:**
   - Review error frequency
   - Check error types
   - Review affected endpoints

2. **Check application logs:**
   ```bash
   # Filter for errors
   tail -f logs/app.log | grep ERROR
   ```

3. **Check system resources:**
   - CPU usage
   - Memory usage
   - Database connections
   - Redis connections

### Common Issues

**Database Connection Pool Exhausted:**
- Increase connection pool size
- Check for connection leaks
- Restart database if needed

**Redis Connection Issues:**
- Check Redis server status
- Verify network connectivity
- Restart Redis if needed

**High Error Rate:**
- Check recent deployments
- Review error logs for patterns
- Rollback if necessary

## Payment Processing Issues

### Stripe Webhook Failures

1. **Check webhook logs:**
   - Review Stripe dashboard
   - Check application logs
   - Verify webhook secret

2. **Retry failed webhooks:**
   - Use Stripe dashboard to retry
   - Check webhook endpoint availability

### Payment Processing Errors

1. **Check Stripe API status:**
   - Visit https://status.stripe.com
   - Check application logs

2. **Verify payment configuration:**
   - Check API keys
   - Verify webhook endpoints
   - Test payment flow

## Deployment Procedures

### Pre-Deployment Checklist

- [ ] All tests passing
- [ ] Database migrations tested
- [ ] Environment variables updated
- [ ] Backup created
- [ ] Rollback plan ready

### Deployment Steps

1. **Create database backup:**
   ```bash
   scripts/backup-db.sh
   ```

2. **Run database migrations:**
   ```bash
   cd apps/api
   pnpm prisma migrate deploy
   ```

3. **Deploy application:**
   - Build application
   - Deploy to production
   - Verify health checks

4. **Post-deployment verification:**
   - Check health endpoint
   - Verify critical flows
   - Monitor error rates

### Rollback Procedure

1. **Database rollback:**
   ```bash
   scripts/restore-db.sh backup_previous.dump
   ```

2. **Application rollback:**
   - Deploy previous version
   - Verify functionality
   - Monitor for issues

## Incident Response

### Severity Levels

**P0 - Critical:**
- Site down
- Payment processing broken
- Data loss

**P1 - High:**
- Major feature broken
- High error rate
- Performance degradation

**P2 - Medium:**
- Minor feature issues
- Non-critical errors

**P3 - Low:**
- Cosmetic issues
- Minor bugs

### Response Process

1. **Acknowledge incident**
2. **Assess severity**
3. **Investigate root cause**
4. **Implement fix**
5. **Verify resolution**
6. **Document incident**

## Monitoring Alerts

### Key Metrics to Monitor

- **API Response Time**: Alert if > 500ms (P95)
- **Error Rate**: Alert if > 1%
- **Database Connections**: Alert if > 80% of pool
- **Redis Memory**: Alert if > 80% used
- **Disk Space**: Alert if < 20% free

### Alert Channels

- **Critical**: Email + SMS
- **High**: Email
- **Medium/Low**: Dashboard only

## Health Check Procedures

### Verify System Health

```bash
# Check API health
curl http://localhost:4000/api/v1/health

# Check database
psql -h localhost -U postgres -d ecommerce -c "SELECT 1"

# Check Redis
redis-cli ping
```

### Health Check Response

**Healthy:**
```json
{
  "status": "ok",
  "checks": {
    "database": { "status": "ok", "latency": 5 },
    "redis": { "status": "ok", "latency": 2 }
  }
}
```

**Degraded:**
```json
{
  "status": "degraded",
  "checks": {
    "database": { "status": "ok", "latency": 5 },
    "redis": { "status": "error", "latency": 0, "error": "Connection refused" }
  }
}
```

## Contact Information

- **On-Call Engineer**: [Configure in your system]
- **DevOps Team**: [Configure in your system]
- **Database Admin**: [Configure in your system]

