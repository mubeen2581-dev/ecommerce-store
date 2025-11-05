import { logger } from './logger';
import { config } from '../config';

// Email service - supports console (dev) and Resend (production)
let resendClient: any = null;
let resendInitialized = false;

// Initialize Resend client lazily
async function initializeResend() {
  if (resendInitialized) return resendClient;
  
  if (config.EMAIL_PROVIDER === 'resend' && config.RESEND_API_KEY) {
    try {
      const { Resend } = await import('resend');
      resendClient = new Resend(config.RESEND_API_KEY);
      logger.info('Resend email service initialized');
      resendInitialized = true;
      return resendClient;
    } catch (error) {
      logger.warn('Resend package not installed. Run: pnpm add resend');
      resendInitialized = true;
      return null;
    }
  }
  
  resendInitialized = true;
  return null;
}

export async function sendEmail({
  to,
  subject,
  html,
  text,
}: {
  to: string;
  subject: string;
  html: string;
  text?: string;
}) {
  // Initialize Resend if needed
  const client = await initializeResend();
  
  // Use Resend if configured
  if (config.EMAIL_PROVIDER === 'resend' && client) {
    try {
      const result = await client.emails.send({
        from: config.EMAIL_FROM,
        to,
        subject,
        html,
        text,
      });

      // Check for Resend errors in response
      if (result && typeof result === 'object' && 'error' in result && result.error) {
        const resendError = result.error as any;
        logger.error({ 
          to, 
          subject, 
          error: resendError.message,
          statusCode: resendError.statusCode,
          name: resendError.name
        }, 'Resend API returned error');
        
        // If it's a validation/restriction error, log clearly and fall through to console logging
        if (resendError.statusCode === 403 || resendError.name === 'validation_error') {
          logger.warn(`⚠️  Resend restriction: ${resendError.message}`);
          logger.warn(`   Email to "${to}" was rejected. Only emails to your Resend account email work on free tier.`);
          logger.warn(`   See docs/RESEND_LIMITATIONS.md for solutions.`);
          // Don't return - fall through to console logging below
        } else {
          throw new Error(`Failed to send email: ${resendError.message}`);
        }
      } else if (result && typeof result === 'object' && 'data' in result && result.data) {
        // Success case - email was sent
        logger.info({ to, subject, result }, 'Email sent via Resend');
        return result;
      }
    } catch (error: any) {
      logger.error({ error, to, subject }, 'Failed to send email via Resend');
      // If error is about validation/restriction, don't fail completely
      if (error.message?.includes('validation_error') || error.message?.includes('only send testing emails')) {
        logger.warn('⚠️  Falling back to console logging due to Resend restrictions');
      } else {
        throw new Error(`Failed to send email: ${error.message}`);
      }
    }
  }

  // Fallback to console logging (development mode)
  logger.info(
    {
      to,
      subject,
      emailPreview: html.substring(0, 200),
    },
    'Email logged to console (no email service configured)'
  );
  console.log('\n');
  console.log('╔════════════════════════════════════════════════════════════╗');
  console.log('║                    📧 EMAIL NOTIFICATION                    ║');
  console.log('╚════════════════════════════════════════════════════════════╝');
  console.log(`📮 To: ${to}`);
  console.log(`📝 Subject: ${subject}`);
  console.log('');
  console.log('📄 Content:');
  console.log('─'.repeat(60));
  console.log(text || html);
  console.log('─'.repeat(60));
  console.log('');
  
  if (config.EMAIL_PROVIDER === 'console') {
    console.log('💡 NOTE: Email service is set to console mode.');
    console.log('   To send real emails, set EMAIL_PROVIDER=resend and RESEND_API_KEY');
  } else if (config.EMAIL_PROVIDER === 'resend' && !config.RESEND_API_KEY) {
    console.log('⚠️  WARNING: EMAIL_PROVIDER=resend but RESEND_API_KEY is missing!');
    console.log('   Add RESEND_API_KEY to your .env file');
  }
  
  console.log('╚════════════════════════════════════════════════════════════╝');
  console.log('\n');
}

export async function sendVerificationEmail(email: string, token: string) {
  const verificationUrl = `${config.WEB_URL}/verify-email?token=${token}`;
  
  // Log token prominently for development
  if (config.NODE_ENV === 'development') {
    console.log('\n');
    console.log('╔════════════════════════════════════════════════════════════╗');
    console.log('║              🔐 VERIFICATION EMAIL TOKEN                  ║');
    console.log('╚════════════════════════════════════════════════════════════╝');
    console.log(`📧 Email: ${email}`);
    console.log(`🔑 Token: ${token}`);
    console.log(`🔗 Verification URL: ${verificationUrl}`);
    console.log('╚════════════════════════════════════════════════════════════╝');
    console.log('\n');
  }
  
  await sendEmail({
    to: email,
    subject: 'Verify your email address',
    html: `
      <h1>Verify your email</h1>
      <p>Please click the link below to verify your email address:</p>
      <p><a href="${verificationUrl}">${verificationUrl}</a></p>
      <p>This link will expire in 24 hours.</p>
      <p><strong>Or copy this token manually:</strong> ${token}</p>
    `,
    text: `Please visit this link to verify your email: ${verificationUrl}\n\nOr use this token: ${token}`,
  });
}

export async function sendPasswordResetEmail(email: string, token: string) {
  const resetUrl = `${config.WEB_URL}/reset-password?token=${token}`;
  
  // Log token prominently for development
  if (config.NODE_ENV === 'development') {
    console.log('\n');
    console.log('╔════════════════════════════════════════════════════════════╗');
    console.log('║              🔒 PASSWORD RESET EMAIL TOKEN                ║');
    console.log('╚════════════════════════════════════════════════════════════╝');
    console.log(`📧 Email: ${email}`);
    console.log(`🔑 Token: ${token}`);
    console.log(`🔗 Reset URL: ${resetUrl}`);
    console.log('╚════════════════════════════════════════════════════════════╝');
    console.log('\n');
  }
  
  await sendEmail({
    to: email,
    subject: 'Reset your password',
    html: `
      <h1>Reset your password</h1>
      <p>You requested to reset your password. Click the link below:</p>
      <p><a href="${resetUrl}">${resetUrl}</a></p>
      <p>This link will expire in 1 hour.</p>
      <p><strong>Or copy this token manually:</strong> ${token}</p>
      <p>If you didn't request this, please ignore this email.</p>
    `,
    text: `Reset your password: ${resetUrl}\n\nOr use this token: ${token}\n\nIf you didn't request this, please ignore this email.`,
  });
}

