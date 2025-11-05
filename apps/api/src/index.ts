import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import cookieParser from 'cookie-parser';
import rateLimit from 'express-rate-limit';
import { config } from './config';
import { logger } from './lib/logger';
import { initSentry } from './lib/sentry';
import { errorHandler } from './middleware/error-handler';
import { requestId } from './middleware/request-id';
import { performanceMonitor } from './middleware/performance';
import { sentryRequestHandler } from './middleware/sentry';
import { closeRedis } from './lib/redis';
import { authRoutes } from './routes/auth';
import { productRoutes } from './routes/products';
import { categoryRoutes } from './routes/categories';
import { searchRoutes } from './routes/search';
import { cartRoutes } from './routes/cart';
import { addressRoutes } from './routes/addresses';
import { checkoutRoutes } from './routes/checkout';
import { adminProductRoutes } from './routes/admin/products';
import { adminCategoryRoutes } from './routes/admin/categories';
import { adminBrandRoutes } from './routes/admin/brands';
import { adminOrderRoutes } from './routes/admin/orders';
import { adminShipmentRoutes } from './routes/admin/shipments';
import { adminReturnRoutes } from './routes/admin/returns';
import { orderRoutes } from './routes/orders';
import { returnRoutes } from './routes/returns';
import { wishlistRoutes } from './routes/wishlists';
import { reviewRoutes } from './routes/reviews';
import { adminReviewRoutes } from './routes/admin/reviews';
import { taxRoutes } from './routes/taxes';
import { currencyRoutes } from './routes/currency';
import { docsRoutes } from './routes/docs';
// (public catalog and upload routes removed)

// Initialize Sentry early (before other middleware)
initSentry();

const app = express();

// Request ID middleware (first, for tracing)
app.use(requestId);

// Sentry request handler (early in the chain)
app.use(sentryRequestHandler);

// Security middleware
app.use(helmet());
app.use(
  cors({
    origin: [config.WEB_URL, config.ADMIN_URL].filter(Boolean),
    credentials: true,
  })
);

// Rate limiting with different tiers
const generalLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 100, // limit each IP to 100 requests per windowMs
  message: 'Too many requests from this IP, please try again later.',
  standardHeaders: true,
  legacyHeaders: false,
});

const strictLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 20, // Stricter limit for auth endpoints
  message: 'Too many requests from this IP, please try again later.',
  standardHeaders: true,
  legacyHeaders: false,
});

const cartLimiter = rateLimit({
  windowMs: 1 * 60 * 1000, // 1 minute
  max: 30, // Limit cart operations
  message: 'Too many cart operations, please try again later.',
  standardHeaders: true,
  legacyHeaders: false,
});

// Apply rate limiters
app.use('/api/v1/auth', strictLimiter);
app.use('/api/v1/cart', cartLimiter);
app.use('/api/v1/', generalLimiter);

// Body parsing
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());

// Performance monitoring
app.use(performanceMonitor);

// Request logging
app.use((req, res, next) => {
  logger.info(
    { 
      method: req.method, 
      path: req.path, 
      requestId: req.id,
      ip: req.ip,
    }, 
    'Request'
  );
  next();
});

// Enhanced health check endpoints
async function getHealthStatus() {
  const { getRedisClient } = await import('./lib/redis');
  const { prisma } = await import('./lib/prisma');
  
  const checks: any = {
    database: { status: 'unknown', latency: 0 },
    redis: { status: 'unknown', latency: 0 },
  };

  // Check database
  try {
    const dbStart = Date.now();
    await prisma.$queryRaw`SELECT 1`;
    checks.database = {
      status: 'ok',
      latency: Date.now() - dbStart,
    };
  } catch (error) {
    checks.database = {
      status: 'error',
      latency: 0,
      error: error instanceof Error ? error.message : 'Unknown error',
    };
  }

  // Check Redis
  try {
    const redisStart = Date.now();
    const redis = await getRedisClient();
    await redis.ping();
    checks.redis = {
      status: 'ok',
      latency: Date.now() - redisStart,
    };
  } catch (error) {
    checks.redis = {
      status: 'error',
      latency: 0,
      error: error instanceof Error ? error.message : 'Unknown error',
    };
  }

  const allHealthy = checks.database.status === 'ok' && checks.redis.status === 'ok';

  return {
    status: allHealthy ? 'ok' : 'degraded',
    timestamp: new Date().toISOString(),
    checks,
  };
}

app.get('/health', async (req, res) => {
  const health = await getHealthStatus();
  res.status(health.status === 'ok' ? 200 : 503).json(health);
});

app.get('/api/health', async (req, res) => {
  const health = await getHealthStatus();
  res.status(health.status === 'ok' ? 200 : 503).json(health);
});

app.get('/api/v1/health', async (req, res) => {
  const health = await getHealthStatus();
  res.status(health.status === 'ok' ? 200 : 503).json(health);
});

// API routes
app.use('/api/v1/auth', authRoutes);
app.use('/api/v1/products', productRoutes);
app.use('/api/v1/categories', categoryRoutes);
app.use('/api/v1/search', searchRoutes);
app.use('/api/v1/cart', cartRoutes);
app.use('/api/v1/addresses', addressRoutes);
app.use('/api/v1/checkout', checkoutRoutes);
app.use('/api/v1/orders', orderRoutes);
app.use('/api/v1/returns', returnRoutes);
app.use('/api/v1/wishlists', wishlistRoutes);
app.use('/api/v1/reviews', reviewRoutes);
app.use('/api/v1/taxes', taxRoutes);
app.use('/api/v1/currency', currencyRoutes);
app.use('/api/v1/docs', docsRoutes);
// (public catalog routes removed)

// Admin routes
app.use('/api/v1/admin/products', adminProductRoutes);
app.use('/api/v1/admin/categories', adminCategoryRoutes);
app.use('/api/v1/admin/brands', adminBrandRoutes);
app.use('/api/v1/admin/orders', adminOrderRoutes);
app.use('/api/v1/admin/shipments', adminShipmentRoutes);
app.use('/api/v1/admin/returns', adminReturnRoutes);
app.use('/api/v1/admin/reviews', adminReviewRoutes);
// (admin uploads route removed)

// 404 handler
app.use((req, res) => {
  res.status(404).json({
    code: 'NOT_FOUND',
    message: 'Route not found',
  });
});

// Error handler (must be last)
app.use(errorHandler);

const PORT = config.PORT || 4000;

// Graceful shutdown
process.on('SIGTERM', async () => {
  logger.info('SIGTERM received, shutting down gracefully');
  await closeRedis();
  process.exit(0);
});

process.on('SIGINT', async () => {
  logger.info('SIGINT received, shutting down gracefully');
  await closeRedis();
  process.exit(0);
});

app.listen(PORT, () => {
  logger.info({ port: PORT }, 'Server started');
});

