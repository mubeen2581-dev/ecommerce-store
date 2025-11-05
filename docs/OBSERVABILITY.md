# Observability & Monitoring Guide

This document describes the observability features implemented in M8.

## Features

### 1. Error Tracking (Sentry)

Sentry integration is **optional** and only activates if `SENTRY_DSN` is configured.

**Setup:**
```env
SENTRY_DSN=https://your-sentry-dsn@sentry.io/project-id
```

**Features:**
- Automatic error capture for 5xx errors
- Performance monitoring (10% sample rate in production)
- Request context (user ID, IP, path, method)
- Breadcrumbs for debugging
- Stack traces and error details

**Getting Started:**
1. Sign up at [sentry.io](https://sentry.io)
2. Create a new project (Node.js)
3. Copy the DSN
4. Add to `apps/api/.env`:
   ```
   SENTRY_DSN=https://your-dsn@sentry.io/project-id
   ```
5. Restart the API server

### 2. Structured Logging

All logs use structured JSON format with:
- Request ID for tracing
- Timestamp (ISO format)
- Log level (debug, info, warn, error)
- Context (method, path, IP, user agent)
- Performance metrics (duration)

**Log Levels:**
- `debug`: Detailed debugging info
- `info`: General information
- `warn`: Warnings (slow requests, validation errors)
- `error`: Errors and exceptions

**Configuration:**
```env
LOG_LEVEL=info  # debug, info, warn, error
```

**Request Logging:**
Every request logs:
- Method and path
- Request ID
- IP address
- User agent
- Response time

**Slow Request Detection:**
- Requests > 1s: Warning log
- Requests > 2s: Sentry breadcrumb (if configured)

### 3. Performance Monitoring

**Automatic Tracking:**
- Request duration
- Database query latency
- Redis connection latency
- Slow request detection

**Health Checks:**
- `/health` - Basic health check
- `/api/health` - API health check
- `/api/v1/health` - Detailed health check with:
  - Database connectivity and latency
  - Redis connectivity and latency
  - Overall system status

**Example Response:**
```json
{
  "status": "ok",
  "timestamp": "2024-01-01T12:00:00.000Z",
  "checks": {
    "database": {
      "status": "ok",
      "latency": 5
    },
    "redis": {
      "status": "ok",
      "latency": 2
    }
  }
}
```

### 4. Request Tracing

Every request gets a unique Request ID:
- Header: `X-Request-ID`
- Logged in all log entries
- Included in error responses
- Used for tracing across services

**Usage:**
```bash
# Request with custom ID
curl -H "X-Request-ID: my-custom-id" http://localhost:4000/api/v1/products

# Response includes the ID
X-Request-ID: my-custom-id
```

### 5. Enhanced Rate Limiting

**Tiers:**
- **General API**: 100 requests per 15 minutes
- **Auth endpoints**: 20 requests per 15 minutes
- **Cart operations**: 30 requests per minute

**Headers:**
Rate limit info in response headers:
- `X-RateLimit-Limit`: Maximum requests
- `X-RateLimit-Remaining`: Remaining requests
- `X-RateLimit-Reset`: Reset time (Unix timestamp)

### 6. Error Handling

**Error Types:**
- **Validation Errors (400)**: Zod validation failures
- **Client Errors (4xx)**: Known application errors
- **Server Errors (5xx)**: Internal errors

**Error Response Format:**
```json
{
  "code": "ERROR_CODE",
  "message": "Human-readable message",
  "requestId": "unique-request-id",
  "details": [] // Optional, for validation errors
}
```

**Error Logging:**
- All errors logged with context
- 5xx errors sent to Sentry (if configured)
- 4xx errors logged as warnings
- Development: Full stack traces
- Production: Sanitized messages

## Best Practices

### 1. Logging

Use structured logging:
```typescript
logger.info({ userId, action: 'purchase', orderId }, 'Order created');
logger.error({ err, requestId, userId }, 'Payment failed');
```

### 2. Error Handling

Always include context:
```typescript
try {
  // ...
} catch (error) {
  logger.error({ err: error, context: { userId, orderId } }, 'Operation failed');
  throw error;
}
```

### 3. Performance

Monitor slow operations:
```typescript
const start = Date.now();
// ... operation
const duration = Date.now() - start;
if (duration > 1000) {
  logger.warn({ duration, operation: 'name' }, 'Slow operation');
}
```

## Monitoring Dashboards

### Recommended Tools

1. **Sentry Dashboard** (if configured)
   - Error rates
   - Performance metrics
   - Release tracking

2. **Log Aggregation** (optional)
   - **Loki**: For log aggregation
   - **Grafana**: For visualization
   - **ELK Stack**: Elasticsearch, Logstash, Kibana

3. **APM Tools**
   - **New Relic**: Full APM
   - **Datadog**: Infrastructure monitoring
   - **Prometheus + Grafana**: Self-hosted metrics

## Production Checklist

- [ ] Configure Sentry DSN
- [ ] Set appropriate LOG_LEVEL
- [ ] Set up log aggregation (Loki/ELK)
- [ ] Configure alerting thresholds
- [ ] Review rate limit settings
- [ ] Monitor health check endpoints
- [ ] Set up uptime monitoring
- [ ] Configure error notifications

