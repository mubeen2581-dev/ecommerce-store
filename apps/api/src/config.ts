import { config as dotenvConfig } from 'dotenv';

dotenvConfig();

function getEnv(key: string, defaultValue?: string): string {
  const value = process.env[key] || defaultValue;
  if (!value) {
    throw new Error(`Missing required environment variable: ${key}`);
  }
  return value;
}

export const config = {
  NODE_ENV: process.env.NODE_ENV || 'development',
  PORT: parseInt(process.env.PORT || '4000', 10),
  DATABASE_URL: getEnv('DATABASE_URL'),
  REDIS_URL: process.env.REDIS_URL || 'redis://localhost:6379',
  JWT_SECRET: getEnv('JWT_SECRET'),
  JWT_ACCESS_TTL: parseInt(process.env.JWT_ACCESS_TTL || '900', 10), // 15 minutes
  JWT_REFRESH_TTL: parseInt(process.env.JWT_REFRESH_TTL || '2592000', 10), // 30 days
  WEB_URL: process.env.WEB_URL || 'http://localhost:3000',
  ADMIN_URL: process.env.ADMIN_URL || 'http://localhost:3001',
  S3_BUCKET: process.env.S3_BUCKET,
  S3_REGION: process.env.S3_REGION || 'us-east-1',
  S3_ACCESS_KEY: process.env.S3_ACCESS_KEY,
  S3_SECRET_KEY: process.env.S3_SECRET_KEY,
  STRIPE_SECRET_KEY: process.env.STRIPE_SECRET_KEY,
  STRIPE_WEBHOOK_SECRET: process.env.STRIPE_WEBHOOK_SECRET,
  EMAIL_FROM: process.env.EMAIL_FROM || 'noreply@example.com',
  // Email service configuration
  EMAIL_PROVIDER: process.env.EMAIL_PROVIDER || 'console', // 'console' | 'resend' | 'sendgrid'
  RESEND_API_KEY: process.env.RESEND_API_KEY,
  // Observability
  SENTRY_DSN: process.env.SENTRY_DSN,
  LOG_LEVEL: process.env.LOG_LEVEL || 'info',
};

