import { Router } from 'express';
import { z } from 'zod';
import { randomBytes } from 'crypto';
import { prisma } from '../lib/prisma';
import { hashPassword, verifyPassword, generateAccessToken, generateRefreshToken } from '../lib/auth';
import { authenticate } from '../middleware/auth';
import {
  RegisterSchema,
  LoginSchema,
  VerifyEmailSchema,
  RequestPasswordResetSchema,
  ResetPasswordSchema,
  UpdateProfileSchema,
  ChangePasswordSchema,
} from '@ecommerce/types';
import { logger } from '../lib/logger';
import { sendVerificationEmail, sendPasswordResetEmail } from '../lib/email';

export const authRoutes = Router();

// Register
authRoutes.post('/register', async (req, res, next) => {
  try {
    const data = RegisterSchema.parse(req.body);
    const hash = await hashPassword(data.password);

    const user = await prisma.user.create({
      data: {
        email: data.email,
        hash,
        name: data.name,
      },
      select: {
        id: true,
        email: true,
        name: true,
        role: true,
        emailVerified: true,
        createdAt: true,
      },
    });

    // Generate email verification token
    const verificationToken = randomBytes(32).toString('hex');
    await prisma.verificationToken.create({
      data: {
        userId: user.id,
        token: verificationToken,
        type: 'email_verification',
        expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000), // 24 hours
      },
    });

    // Send verification email
    await sendVerificationEmail(user.email, verificationToken);

    const accessToken = generateAccessToken(user.id);
    const refreshToken = generateRefreshToken(user.id);

    // Store refresh token in database
    await prisma.session.create({
      data: {
        userId: user.id,
        refreshToken,
        userAgent: req.get('user-agent') || undefined,
        ip: req.ip,
        expiresAt: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000), // 30 days
      },
    });

    // Set refresh token as httpOnly cookie
    res.cookie('refreshToken', refreshToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      maxAge: 30 * 24 * 60 * 60 * 1000, // 30 days
    });

    res.status(201).json({
      user,
      accessToken,
      message: 'Registration successful. Please check your email to verify your account.',
    });
  } catch (error) {
    next(error);
  }
});

// Verify email
authRoutes.post('/verify-email', async (req, res, next) => {
  try {
    const { token } = VerifyEmailSchema.parse(req.body);

    const verificationToken = await prisma.verificationToken.findUnique({
      where: { token },
      include: { user: true },
    });

    if (!verificationToken || verificationToken.type !== 'email_verification') {
      return res.status(400).json({
        code: 'INVALID_TOKEN',
        message: 'Invalid verification token',
      });
    }

    if (verificationToken.expiresAt < new Date()) {
      await prisma.verificationToken.delete({ where: { id: verificationToken.id } });
      return res.status(400).json({
        code: 'EXPIRED_TOKEN',
        message: 'Verification token has expired',
      });
    }

    // Verify user email
    await prisma.user.update({
      where: { id: verificationToken.userId },
      data: { emailVerified: true },
    });

    // Delete verification token
    await prisma.verificationToken.delete({
      where: { id: verificationToken.id },
    });

    res.json({
      message: 'Email verified successfully',
    });
  } catch (error) {
    next(error);
  }
});

// Resend verification email
authRoutes.post('/resend-verification', authenticate, async (req, res, next) => {
  try {
    const userId = (req as any).userId;
    const user = await prisma.user.findUnique({
      where: { id: userId },
    });

    if (!user) {
      return res.status(404).json({
        code: 'NOT_FOUND',
        message: 'User not found',
      });
    }

    if (user.emailVerified) {
      return res.status(400).json({
        code: 'ALREADY_VERIFIED',
        message: 'Email is already verified',
      });
    }

    // Delete old verification tokens
    await prisma.verificationToken.deleteMany({
      where: {
        userId: user.id,
        type: 'email_verification',
      },
    });

    // Generate new verification token
    const verificationToken = randomBytes(32).toString('hex');
    await prisma.verificationToken.create({
      data: {
        userId: user.id,
        token: verificationToken,
        type: 'email_verification',
        expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000),
      },
    });

    await sendVerificationEmail(user.email, verificationToken);

    res.json({
      message: 'Verification email sent',
    });
  } catch (error) {
    next(error);
  }
});

// Request password reset
authRoutes.post('/request-password-reset', async (req, res, next) => {
  try {
    const { email } = RequestPasswordResetSchema.parse(req.body);

    const user = await prisma.user.findUnique({
      where: { email },
    });

    // Don't reveal if user exists (security best practice)
    if (!user) {
      return res.json({
        message: 'If an account exists with this email, a password reset link has been sent.',
      });
    }

    // Delete old password reset tokens
    await prisma.verificationToken.deleteMany({
      where: {
        userId: user.id,
        type: 'password_reset',
      },
    });

    // Generate password reset token
    const resetToken = randomBytes(32).toString('hex');
    await prisma.verificationToken.create({
      data: {
        userId: user.id,
        token: resetToken,
        type: 'password_reset',
        expiresAt: new Date(Date.now() + 60 * 60 * 1000), // 1 hour
      },
    });

    await sendPasswordResetEmail(user.email, resetToken);

    res.json({
      message: 'If an account exists with this email, a password reset link has been sent.',
    });
  } catch (error) {
    next(error);
  }
});

// Reset password
authRoutes.post('/reset-password', async (req, res, next) => {
  try {
    const { token, password } = ResetPasswordSchema.parse(req.body);

    const resetToken = await prisma.verificationToken.findUnique({
      where: { token },
      include: { user: true },
    });

    if (!resetToken || resetToken.type !== 'password_reset') {
      return res.status(400).json({
        code: 'INVALID_TOKEN',
        message: 'Invalid reset token',
      });
    }

    if (resetToken.expiresAt < new Date()) {
      await prisma.verificationToken.delete({ where: { id: resetToken.id } });
      return res.status(400).json({
        code: 'EXPIRED_TOKEN',
        message: 'Reset token has expired',
      });
    }

    // Update password
    const hash = await hashPassword(password);
    await prisma.user.update({
      where: { id: resetToken.userId },
      data: { hash },
    });

    // Delete all user sessions (force re-login)
    await prisma.session.deleteMany({
      where: { userId: resetToken.userId },
    });

    // Delete reset token
    await prisma.verificationToken.delete({
      where: { id: resetToken.id },
    });

    res.json({
      message: 'Password reset successfully',
    });
  } catch (error) {
    next(error);
  }
});

// Update profile
authRoutes.patch('/me', authenticate, async (req, res, next) => {
  try {
    const userId = (req as any).userId;
    const data = UpdateProfileSchema.parse(req.body);

    const user = await prisma.user.update({
      where: { id: userId },
      data,
      select: {
        id: true,
        email: true,
        name: true,
        phone: true,
        role: true,
        emailVerified: true,
        createdAt: true,
      },
    });

    res.json({
      ...user,
      createdAt: user.createdAt.toISOString(),
    });
  } catch (error) {
    next(error);
  }
});

// Change password
authRoutes.post('/change-password', authenticate, async (req, res, next) => {
  try {
    const userId = (req as any).userId;
    const { currentPassword, newPassword } = ChangePasswordSchema.parse(req.body);

    const user = await prisma.user.findUnique({
      where: { id: userId },
    });

    if (!user || !(await verifyPassword(user.hash, currentPassword))) {
      return res.status(401).json({
        code: 'INVALID_PASSWORD',
        message: 'Current password is incorrect',
      });
    }

    const hash = await hashPassword(newPassword);
    await prisma.user.update({
      where: { id: userId },
      data: { hash },
    });

    // Delete all sessions except current one (optional - for security)
    // For now, we'll keep sessions but this can be enhanced

    res.json({
      message: 'Password changed successfully',
    });
  } catch (error) {
    next(error);
  }
});

// Login
authRoutes.post('/login', async (req, res, next) => {
  try {
    const data = LoginSchema.parse(req.body);

    const user = await prisma.user.findUnique({
      where: { email: data.email },
    });

    if (!user || !(await verifyPassword(user.hash, data.password))) {
      return res.status(401).json({
        code: 'INVALID_CREDENTIALS',
        message: 'Invalid email or password',
      });
    }

    const accessToken = generateAccessToken(user.id);
    const refreshToken = generateRefreshToken(user.id);

    // Store refresh token
    await prisma.session.create({
      data: {
        userId: user.id,
        refreshToken,
        userAgent: req.get('user-agent') || undefined,
        ip: req.ip,
        expiresAt: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
      },
    });

    res.cookie('refreshToken', refreshToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      maxAge: 30 * 24 * 60 * 60 * 1000,
    });

    res.json({
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        role: user.role,
        emailVerified: user.emailVerified,
        createdAt: user.createdAt.toISOString(),
      },
      accessToken,
    });
  } catch (error) {
    next(error);
  }
});

// Refresh token
authRoutes.post('/refresh', async (req, res, next) => {
  try {
    const refreshToken = req.cookies.refreshToken || req.body.refreshToken;

    if (!refreshToken) {
      return res.status(401).json({
        code: 'UNAUTHORIZED',
        message: 'Missing refresh token',
      });
    }

    const session = await prisma.session.findUnique({
      where: { refreshToken },
      include: { user: true },
    });

    if (!session || session.expiresAt < new Date()) {
      return res.status(401).json({
        code: 'UNAUTHORIZED',
        message: 'Invalid or expired refresh token',
      });
    }

    const accessToken = generateAccessToken(session.userId);

    res.json({
      accessToken,
      user: {
        id: session.user.id,
        email: session.user.email,
        name: session.user.name,
        role: session.user.role,
        emailVerified: session.user.emailVerified,
        createdAt: session.user.createdAt.toISOString(),
      },
    });
  } catch (error) {
    next(error);
  }
});

// Logout
authRoutes.post('/logout', authenticate, async (req, res, next) => {
  try {
    const refreshToken = req.cookies.refreshToken;

    if (refreshToken) {
      await prisma.session.deleteMany({
        where: {
          refreshToken,
          userId: (req as any).userId,
        },
      });
    }

    res.clearCookie('refreshToken');
    res.json({ message: 'Logged out successfully' });
  } catch (error) {
    next(error);
  }
});

// Get current user
authRoutes.get('/me', authenticate, async (req, res, next) => {
  try {
    const userId = (req as any).userId;
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        email: true,
        name: true,
        phone: true,
        role: true,
        emailVerified: true,
        createdAt: true,
      },
    });

    if (!user) {
      return res.status(404).json({
        code: 'NOT_FOUND',
        message: 'User not found',
      });
    }

    res.json({
      ...user,
      createdAt: user.createdAt.toISOString(),
    });
  } catch (error) {
    next(error);
  }
});

