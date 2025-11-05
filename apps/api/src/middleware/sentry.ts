import { Request, Response, NextFunction } from 'express';
import { getSentry } from '../lib/sentry';
import { config } from '../config';

// Sentry request handler - must be before other middleware
export function sentryRequestHandler(req: Request, res: Response, next: NextFunction) {
  if (config.SENTRY_DSN) {
    const Sentry = getSentry();
    if (Sentry) {
      Sentry.setUser({
        id: (req as any).userId,
        ip_address: req.ip,
      });
      
      Sentry.setContext('request', {
        method: req.method,
        path: req.path,
        query: req.query,
        headers: {
          'user-agent': req.get('user-agent'),
          'content-type': req.get('content-type'),
        },
      });
    }
  }
  next();
}

// Sentry error handler - must be after routes but before error handler
export function sentryErrorHandler(err: Error, req: Request, res: Response, next: NextFunction) {
  if (config.SENTRY_DSN) {
    const Sentry = getSentry();
    if (Sentry) {
      Sentry.captureException(err);
    }
  }
  next(err);
}

