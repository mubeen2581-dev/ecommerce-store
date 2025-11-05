import { Router } from 'express';
import { authenticate, AuthRequest } from '../middleware/auth';
import { prisma } from '../lib/prisma';
import { z } from 'zod';

export const currencyRoutes = Router();

const UpdateCurrencySchema = z.object({
  currency: z.string().length(3),
});

// Get user's currency preference
currencyRoutes.get('/preference', authenticate, async (req: AuthRequest, res, next) => {
  try {
    if (!req.userId) {
      return res.status(401).json({
        code: 'UNAUTHORIZED',
        message: 'Authentication required',
      });
    }

    const user = await prisma.user.findUnique({
      where: { id: req.userId },
      select: { currency: true, locale: true },
    });

    if (!user) {
      return res.status(404).json({
        code: 'NOT_FOUND',
        message: 'User not found',
      });
    }

    res.json({
      currency: user.currency || 'USD',
      locale: user.locale || 'en-US',
    });
  } catch (error) {
    next(error);
  }
});

// Update user's currency preference
currencyRoutes.patch('/preference', authenticate, async (req: AuthRequest, res, next) => {
  try {
    if (!req.userId) {
      return res.status(401).json({
        code: 'UNAUTHORIZED',
        message: 'Authentication required',
      });
    }

    const { currency } = UpdateCurrencySchema.parse(req.body);

    const user = await prisma.user.update({
      where: { id: req.userId },
      data: { currency },
      select: { currency: true, locale: true },
    });

    res.json({
      currency: user.currency,
      locale: user.locale || 'en-US',
    });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return res.status(400).json({
        code: 'VALIDATION_ERROR',
        message: 'Invalid currency code',
        errors: error.errors,
      });
    }
    next(error);
  }
});

// Get supported currencies
currencyRoutes.get('/supported', async (req, res) => {
  // Common currencies with their symbols and names
  const currencies = [
    { code: 'USD', symbol: '$', name: 'US Dollar' },
    { code: 'EUR', symbol: '€', name: 'Euro' },
    { code: 'GBP', symbol: '£', name: 'British Pound' },
    { code: 'CAD', symbol: 'C$', name: 'Canadian Dollar' },
    { code: 'AUD', symbol: 'A$', name: 'Australian Dollar' },
    { code: 'JPY', symbol: '¥', name: 'Japanese Yen' },
    { code: 'CNY', symbol: '¥', name: 'Chinese Yuan' },
    { code: 'INR', symbol: '₹', name: 'Indian Rupee' },
    { code: 'MXN', symbol: 'Mex$', name: 'Mexican Peso' },
    { code: 'BRL', symbol: 'R$', name: 'Brazilian Real' },
  ];

  res.json({ currencies });
});

