import { Router } from 'express';
import { prisma } from '../lib/prisma';
import { authenticate, AuthRequest } from '../middleware/auth';
import { z } from 'zod';

export const returnRoutes = Router();

// Apply authentication to all routes
returnRoutes.use(authenticate);

const CreateReturnSchema = z.object({
  orderId: z.string(),
  reason: z.string().optional(),
});

// Create return request
returnRoutes.post('/', async (req: AuthRequest, res, next) => {
  try {
    const data = CreateReturnSchema.parse(req.body);

    if (!req.userId) {
      return res.status(401).json({
        code: 'UNAUTHORIZED',
        message: 'Authentication required',
      });
    }

    // Verify order exists and belongs to user
    const order = await prisma.order.findFirst({
      where: {
        id: data.orderId,
        userId: req.userId,
      },
    });

    if (!order) {
      return res.status(404).json({
        code: 'NOT_FOUND',
        message: 'Order not found',
      });
    }

    // Check if return already exists
    const existingReturn = await prisma.return.findFirst({
      where: {
        orderId: data.orderId,
      },
    });

    if (existingReturn) {
      return res.status(400).json({
        code: 'RETURN_EXISTS',
        message: 'Return request already exists for this order',
      });
    }

    const return_ = await prisma.return.create({
      data: {
        orderId: data.orderId,
        reason: data.reason || null,
        status: 'pending',
      },
      include: {
        order: {
          include: {
            items: {
              include: {
                variant: {
                  include: {
                    product: {
                      select: {
                        id: true,
                        title: true,
                      },
                    },
                  },
                },
              },
            },
          },
        },
      },
    });

    res.status(201).json({
      ...return_,
      createdAt: return_.createdAt.toISOString(),
      updatedAt: return_.updatedAt.toISOString(),
    });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return res.status(400).json({
        code: 'VALIDATION_ERROR',
        message: 'Invalid return data',
        errors: error.errors,
      });
    }
    next(error);
  }
});

// List returns for current user
returnRoutes.get('/', async (req: AuthRequest, res, next) => {
  try {
    if (!req.userId) {
      return res.status(401).json({
        code: 'UNAUTHORIZED',
        message: 'Authentication required',
      });
    }

    const returns = await prisma.return.findMany({
      where: {
        order: {
          userId: req.userId,
        },
      },
      orderBy: { createdAt: 'desc' },
      include: {
        order: {
          select: {
            id: true,
            email: true,
            status: true,
            totals: true,
          },
        },
      },
    });

    res.json({
      data: returns.map((return_) => ({
        ...return_,
        createdAt: return_.createdAt.toISOString(),
        updatedAt: return_.updatedAt.toISOString(),
      })),
    });
  } catch (error) {
    next(error);
  }
});

// Get single return for current user
returnRoutes.get('/:id', async (req: AuthRequest, res, next) => {
  try {
    const { id } = req.params;

    if (!req.userId) {
      return res.status(401).json({
        code: 'UNAUTHORIZED',
        message: 'Authentication required',
      });
    }

    const return_ = await prisma.return.findFirst({
      where: {
        id,
        order: {
          userId: req.userId,
        },
      },
      include: {
        order: {
          include: {
            items: {
              include: {
                variant: {
                  include: {
                    product: {
                      select: {
                        id: true,
                        title: true,
                        slug: true,
                        images: {
                          orderBy: { sort: 'asc' },
                          take: 1,
                        },
                      },
                    },
                  },
                },
              },
            },
          },
        },
      },
    });

    if (!return_) {
      return res.status(404).json({
        code: 'NOT_FOUND',
        message: 'Return not found',
      });
    }

    res.json({
      ...return_,
      createdAt: return_.createdAt.toISOString(),
      updatedAt: return_.updatedAt.toISOString(),
    });
  } catch (error) {
    next(error);
  }
});


