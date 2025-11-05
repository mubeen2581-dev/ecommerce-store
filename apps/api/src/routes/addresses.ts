import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../lib/prisma';
import { authenticate, AuthRequest } from '../middleware/auth';

export const addressRoutes = Router();

const CreateAddressSchema = z.object({
  type: z.enum(['shipping', 'billing']),
  line1: z.string().min(1),
  line2: z.string().optional(),
  city: z.string().min(1),
  region: z.string().min(1),
  zip: z.string().min(1),
  country: z.string().length(2).default('US'),
  isDefault: z.boolean().default(false),
});

const UpdateAddressSchema = CreateAddressSchema.partial();

// Get all addresses
addressRoutes.get('/', authenticate, async (req: AuthRequest, res, next) => {
  try {
    const userId = req.userId!;

    const addresses = await prisma.address.findMany({
      where: { userId },
      orderBy: [{ isDefault: 'desc' }, { createdAt: 'desc' }],
    });

    res.json(
      addresses.map((addr) => ({
        ...addr,
        createdAt: addr.createdAt.toISOString(),
        updatedAt: addr.updatedAt.toISOString(),
      }))
    );
  } catch (error) {
    next(error);
  }
});

// Create address
addressRoutes.post('/', authenticate, async (req: AuthRequest, res, next) => {
  try {
    const userId = req.userId!;
    const data = CreateAddressSchema.parse(req.body);

    // If setting as default, unset other defaults
    if (data.isDefault) {
      await prisma.address.updateMany({
        where: { userId, type: data.type },
        data: { isDefault: false },
      });
    }

    const address = await prisma.address.create({
      data: {
        ...data,
        userId,
      },
    });

    res.status(201).json({
      ...address,
      createdAt: address.createdAt.toISOString(),
      updatedAt: address.updatedAt.toISOString(),
    });
  } catch (error) {
    next(error);
  }
});

// Update address
addressRoutes.patch('/:id', authenticate, async (req: AuthRequest, res, next) => {
  try {
    const userId = req.userId!;
    const { id } = req.params;
    const data = UpdateAddressSchema.parse(req.body);

    // Verify ownership
    const existing = await prisma.address.findFirst({
      where: { id, userId },
    });

    if (!existing) {
      return res.status(404).json({
        code: 'NOT_FOUND',
        message: 'Address not found',
      });
    }

    // If setting as default, unset other defaults
    if (data.isDefault) {
      await prisma.address.updateMany({
        where: { userId, type: existing.type, id: { not: id } },
        data: { isDefault: false },
      });
    }

    const address = await prisma.address.update({
      where: { id },
      data,
    });

    res.json({
      ...address,
      createdAt: address.createdAt.toISOString(),
      updatedAt: address.updatedAt.toISOString(),
    });
  } catch (error) {
    next(error);
  }
});

// Delete address
addressRoutes.delete('/:id', authenticate, async (req: AuthRequest, res, next) => {
  try {
    const userId = req.userId!;
    const { id } = req.params;

    const address = await prisma.address.findFirst({
      where: { id, userId },
    });

    if (!address) {
      return res.status(404).json({
        code: 'NOT_FOUND',
        message: 'Address not found',
      });
    }

    await prisma.address.delete({
      where: { id },
    });

    res.status(204).send();
  } catch (error) {
    next(error);
  }
});

