import pino from 'pino';
import { config } from '../config';

export const logger = pino({
  level: config.LOG_LEVEL,
  formatters: {
    level: (label) => {
      return { level: label };
    },
  },
  timestamp: pino.stdTimeFunctions.isoTime,
  ...(process.env.NODE_ENV === 'development' && {
    transport: {
      target: 'pino-pretty',
      options: {
        colorize: true,
        translateTime: 'SYS:standard',
        ignore: 'pid,hostname',
      },
    },
  }),
  // Add request context in production
  ...(process.env.NODE_ENV === 'production' && {
    base: {
      env: config.NODE_ENV,
      service: 'ecommerce-api',
    },
  }),
});

// Create child loggers with context
export function createChildLogger(context: Record<string, any>) {
  return logger.child(context);
}

