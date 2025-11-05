import { Request, Response, NextFunction } from 'express';
import { logger } from '../lib/logger';

// Performance monitoring middleware
export function performanceMonitor(req: Request, res: Response, next: NextFunction) {
  const startTime = Date.now();
  req.startTime = startTime;

  // Capture response finish
  res.on('finish', () => {
    const duration = Date.now() - startTime;
    const logData = {
      method: req.method,
      path: req.path,
      statusCode: res.statusCode,
      duration,
      requestId: req.id,
      userAgent: req.get('user-agent'),
      ip: req.ip,
    };

    // Log slow requests
    if (duration > 1000) {
      logger.warn(logData, 'Slow request detected');
    } else if (duration > 500) {
      logger.info(logData, 'Request completed');
    } else {
      logger.debug(logData, 'Request completed');
    }

    // Send to Sentry if available
    if (process.env.SENTRY_DSN && duration > 2000) {
      const { getSentry } = require('../lib/sentry');
      const Sentry = getSentry();
      if (Sentry) {
        Sentry.addBreadcrumb({
          category: 'performance',
          message: `Slow request: ${req.method} ${req.path}`,
          level: 'warning',
          data: logData,
        });
      }
    }
  });

  next();
}

