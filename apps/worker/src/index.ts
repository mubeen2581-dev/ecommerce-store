import { Worker } from 'bullmq';
import { config } from './config';
import { logger } from './logger';

// Worker setup placeholder
// Jobs will be added as features are implemented

logger.info({ redisUrl: config.REDIS_URL }, 'Worker starting');

// Graceful shutdown
process.on('SIGTERM', () => {
  logger.info('SIGTERM received, shutting down gracefully');
  process.exit(0);
});

process.on('SIGINT', () => {
  logger.info('SIGINT received, shutting down gracefully');
  process.exit(0);
});

logger.info('Worker started (no jobs configured yet)');

