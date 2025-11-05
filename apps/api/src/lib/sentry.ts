import { config } from '../config';

let Sentry: any = null;
let initialized = false;

export function initSentry() {
  if (initialized) return;
  
  const dsn = config.SENTRY_DSN;
  
  if (!dsn) {
    // Sentry is optional - only initialize if DSN is provided
    return;
  }

  try {
    // Dynamic import to make Sentry optional
    Sentry = require('@sentry/node');
    const { ProfilingIntegration } = require('@sentry/profiling-node');

    Sentry.init({
      dsn,
      environment: config.NODE_ENV,
      integrations: [
        new ProfilingIntegration(),
      ],
      // Performance Monitoring
      tracesSampleRate: config.NODE_ENV === 'production' ? 0.1 : 1.0, // 10% in prod, 100% in dev
      // Set sampling rate for profiling - this is relative to tracesSampleRate
      profilesSampleRate: config.NODE_ENV === 'production' ? 0.1 : 1.0,
      // Error tracking
      beforeSend(event: any, hint: any) {
        // Filter out known non-critical errors
        if (event.exception) {
          const error = hint.originalException;
          if (error instanceof Error && error.message.includes('ECONNREFUSED')) {
            // Don't send Redis connection errors to Sentry
            return null;
          }
        }
        return event;
      },
    });

    initialized = true;
  } catch (error) {
    // Sentry not installed or failed to initialize
    console.warn('Sentry not available. Install @sentry/node and @sentry/profiling-node to enable error tracking.');
  }
}

export function getSentry() {
  return Sentry;
}

