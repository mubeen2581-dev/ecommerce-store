import { Request, Response, NextFunction } from 'express';
import { logger } from '../lib/logger';
import { ZodError } from 'zod';

export function errorHandler(
  err: Error | ZodError,
  req: Request,
  res: Response,
  next: NextFunction
) {
  const requestId = req.id || 'unknown';
  const errorContext = {
    requestId,
    method: req.method,
    path: req.path,
    ip: req.ip,
    userAgent: req.get('user-agent'),
    userId: (req as any).userId,
    duration: req.startTime ? Date.now() - req.startTime : undefined,
  };

  // Zod validation errors
  if (err instanceof ZodError) {
    logger.warn({ ...errorContext, errors: err.errors }, 'Validation error');
    return res.status(400).json({
      code: 'VALIDATION_ERROR',
      message: 'Invalid request data',
      details: err.errors,
      requestId,
    });
  }

  // Known application errors
  if (err instanceof Error && 'statusCode' in err) {
    const statusCode = (err as any).statusCode || 500;
    const errorCode = (err as any).code || 'INTERNAL_ERROR';
    
    if (statusCode >= 500) {
      logger.error({ ...errorContext, err, statusCode, errorCode }, 'Application error');
      
      // Send to Sentry for 5xx errors
      if (process.env.SENTRY_DSN) {
        const { getSentry } = require('../lib/sentry');
        const Sentry = getSentry();
        if (Sentry) {
          Sentry.captureException(err, {
            tags: {
              errorCode,
              statusCode,
              path: req.path,
              method: req.method,
            },
            extra: errorContext,
          });
        }
      }
    } else {
      logger.warn({ ...errorContext, err, statusCode, errorCode }, 'Client error');
    }
    
    return res.status(statusCode).json({
      code: errorCode,
      message: err.message,
      requestId,
    });
  }

  // Unknown errors - log and send to Sentry
  logger.error({ ...errorContext, err }, 'Unhandled error');
  
  // Send to Sentry
  if (process.env.SENTRY_DSN) {
    const { getSentry } = require('../lib/sentry');
    const Sentry = getSentry();
    if (Sentry) {
      Sentry.captureException(err, {
        tags: {
          path: req.path,
          method: req.method,
        },
        extra: errorContext,
      });
    }
  }

  // Log detailed error in development
  if (process.env.NODE_ENV === 'development') {
    console.error('Error details:', err);
    if (err instanceof Error) {
      console.error('Error message:', err.message);
      console.error('Error stack:', err.stack);
    }
  }

  res.status(500).json({
    code: 'INTERNAL_ERROR',
    message: process.env.NODE_ENV === 'development' ? err.message : 'An unexpected error occurred',
    requestId,
  });
}

