import { Router } from 'express';
import { prisma } from '../lib/prisma';
import { z } from 'zod';

export const taxRoutes = Router();

const CalculateTaxSchema = z.object({
  countryCode: z.string().length(2),
  regionCode: z.string().optional(),
  subtotalMinor: z.number().int().nonnegative(),
  currency: z.string().length(3).default('USD'),
});

// Calculate tax for a given amount and location
taxRoutes.post('/calculate', async (req, res, next) => {
  try {
    const { countryCode, regionCode, subtotalMinor, currency } = CalculateTaxSchema.parse(req.body);

    // Find tax rule - try region-specific first, then country default
    let taxRule = null;

    if (regionCode) {
      taxRule = await prisma.taxRule.findFirst({
        where: {
          countryCode,
          regionCode,
        },
      });
    }

    if (!taxRule) {
      taxRule = await prisma.taxRule.findFirst({
        where: {
          countryCode,
          isDefault: true,
        },
      });
    }

    // If still no rule, use default rate (0% or configured default)
    if (!taxRule) {
      return res.json({
        rate: 0,
        taxMinor: 0,
        name: 'No tax',
      });
    }

    const rate = Number(taxRule.rate);
    const taxMinor = Math.round(subtotalMinor * rate);

    res.json({
      rate,
      taxMinor,
      name: taxRule.name,
      countryCode: taxRule.countryCode,
      regionCode: taxRule.regionCode,
    });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return res.status(400).json({
        code: 'VALIDATION_ERROR',
        message: 'Invalid tax calculation parameters',
        errors: error.errors,
      });
    }
    next(error);
  }
});

// Get tax rules (admin only or public list)
taxRoutes.get('/rules', async (req, res, next) => {
  try {
    const { countryCode, regionCode } = req.query;

    const where: any = {};
    if (countryCode && typeof countryCode === 'string') {
      where.countryCode = countryCode;
    }
    if (regionCode && typeof regionCode === 'string') {
      where.regionCode = regionCode;
    }

    const rules = await prisma.taxRule.findMany({
      where,
      orderBy: [{ countryCode: 'asc' }, { regionCode: 'asc' }],
    });

    res.json({
      data: rules.map((rule) => ({
        ...rule,
        rate: Number(rule.rate),
        createdAt: rule.createdAt.toISOString(),
        updatedAt: rule.updatedAt.toISOString(),
      })),
    });
  } catch (error) {
    next(error);
  }
});

