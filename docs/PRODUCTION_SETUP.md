# Production Environment Setup Guide

This guide walks you through setting up the e-commerce platform for production deployment.

## Prerequisites

- Domain names registered
- SSL certificates (Let's Encrypt or commercial)
- Cloud hosting account (AWS, DigitalOcean, Fly.io, etc.)
- Database hosting (managed PostgreSQL or self-hosted)
- Redis hosting (managed or self-hosted)
- S3-compatible storage (AWS S3, Cloudflare R2, etc.)

## Environment Variables

### API (.env)

```env
# Environment
NODE_ENV=production
PORT=4000
LOG_LEVEL=info

# Database
DATABASE_URL=postgresql://user:password@host:5432/ecommerce

# Redis
REDIS_URL=redis://host:6379

# JWT
JWT_SECRET=your-super-secret-key-at-least-32-characters-long
JWT_ACCESS_TTL=900
JWT_REFRESH_TTL=2592000

# URLs
WEB_URL=https://your-store.com
ADMIN_URL=https://admin.your-store.com

# S3 Storage
S3_BUCKET=your-bucket-name
S3_REGION=us-east-1
S3_ACCESS_KEY=your-access-key
S3_SECRET_KEY=your-secret-key

# Stripe
STRIPE_SECRET_KEY=sk_live_...
STRIPE_WEBHOOK_SECRET=whsec_...

# Email
EMAIL_FROM=noreply@your-store.com
EMAIL_PROVIDER=resend
RESEND_API_KEY=re_...

# Observability (Optional)
SENTRY_DSN=https://your-sentry-dsn@sentry.io/project-id
```

### Web App (.env.local)

```env
NEXT_PUBLIC_API_URL=https://api.your-store.com/api/v1
NEXT_PUBLIC_SITE_URL=https://your-store.com

# Analytics (Optional)
NEXT_PUBLIC_GA_ID=G-XXXXXXXXXX
NEXT_PUBLIC_POSTHOG_KEY=phc_...
NEXT_PUBLIC_POSTHOG_HOST=https://app.posthog.com
```

### Admin App (.env.local)

```env
NEXT_PUBLIC_API_URL=https://api.your-store.com/api/v1
```

## Deployment Steps

### 1. Database Setup

```bash
# Connect to production database
psql -h your-db-host -U postgres -d ecommerce

# Run migrations
cd apps/api
pnpm prisma migrate deploy

# Generate Prisma Client
pnpm prisma generate
```

### 2. Redis Setup

```bash
# Verify Redis connection
redis-cli -h your-redis-host ping
```

### 3. Build Applications

```bash
# Build all packages
pnpm build
```

### 4. Deploy API

**Option A: Docker**
```dockerfile
# Dockerfile for API
FROM node:18-alpine
WORKDIR /app
COPY package*.json ./
COPY apps/api ./apps/api
COPY packages ./packages
RUN npm install
RUN npm run build
CMD ["node", "apps/api/dist/index.js"]
```

**Option B: Direct Deployment**
```bash
# Copy built files
# Start with PM2 or systemd
pm2 start apps/api/dist/index.js --name ecommerce-api
```

### 5. Deploy Web App

**Vercel (Recommended for Next.js)**
```bash
# Install Vercel CLI
npm i -g vercel

# Deploy
cd apps/web
vercel --prod
```

**Other Platforms:**
- Configure build command: `pnpm build`
- Set output directory: `.next`
- Configure environment variables

### 6. Deploy Admin App

Same as web app deployment process.

## SSL Configuration

### Let's Encrypt (Free)

```bash
# Install certbot
sudo apt-get install certbot

# Get certificate
sudo certbot certonly --standalone -d your-store.com -d www.your-store.com
```

### Nginx Configuration

```nginx
server {
    listen 443 ssl http2;
    server_name your-store.com;

    ssl_certificate /etc/letsencrypt/live/your-store.com/fullchain.pem;
    ssl_certificate_key /etc/letsencrypt/live/your-store.com/privkey.pem;

    location / {
        proxy_pass http://localhost:3000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_cache_bypass $http_upgrade;
    }
}
```

## Database Backups

### Automated Backups

```bash
# Add to crontab
0 2 * * * /path/to/scripts/backup-db.sh
```

### S3 Backup Upload

```bash
# Configure AWS CLI
aws configure

# Upload backup
aws s3 cp backup.dump s3://your-backup-bucket/database/
```

## Monitoring

### Uptime Monitoring

Recommended services:
- **UptimeRobot**: Free tier available
- **Pingdom**: Comprehensive monitoring
- **StatusCake**: Free tier available

### Log Aggregation

- **Loki + Grafana**: Self-hosted
- **Datadog**: Managed service
- **Splunk**: Enterprise solution

## Scaling Considerations

### Horizontal Scaling

- API: Stateless, can run multiple instances
- Worker: Can run multiple instances
- Database: Use read replicas for read-heavy workloads
- Redis: Use Redis Cluster for high availability

### Vertical Scaling

- Increase database resources
- Increase Redis memory
- Upgrade server resources

## Security Checklist

- [ ] All default passwords changed
- [ ] JWT secrets rotated
- [ ] API keys secured
- [ ] Database credentials secured
- [ ] Firewall rules configured
- [ ] DDoS protection enabled
- [ ] Rate limiting active
- [ ] Security headers configured
- [ ] Regular security updates

## Performance Optimization

### Database
- Indexes on frequently queried columns
- Connection pooling configured
- Query optimization
- Regular VACUUM and ANALYZE

### Caching
- Redis caching active
- CDN for static assets
- Browser caching configured
- ISR for Next.js pages

### Monitoring
- Response time monitoring
- Error rate monitoring
- Database query monitoring
- Cache hit rate monitoring

