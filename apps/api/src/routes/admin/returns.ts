import { Router } from 'express';
import { prisma } from '../../lib/prisma';
import { authenticate, requireRole, AuthRequest } from '../../middleware/auth';
import { z } from 'zod';

export const adminReturnRoutes = Router();

// Apply authentication and admin role requirement
adminReturnRoutes.use(authenticate);
adminReturnRoutes.use(requireRole('owner', 'admin', 'manager', 'support'));

const ProcessReturnSchema = z.object({
  status: z.enum(['pending', 'approved', 'rejected', 'completed']),
  refundMinor: z.number().int().nonnegative().optional(),
});

// Process return (approve/reject/complete)
adminReturnRoutes.patch('/:id/process', async (req: AuthRequest, res, next) => {
  try {
    const { id } = req.params;
    const data = ProcessReturnSchema.parse(req.body);

    const return_ = await prisma.return.findUnique({
      where: { id },
      include: {
        order: true,
      },
    });

    if (!return_) {
      return res.status(404).json({
        code: 'NOT_FOUND',
        message: 'Return not found',
      });
    }

    const updateData: any = {
      status: data.status,
    };

    if (data.refundMinor !== undefined) {
      updateData.refundMinor = data.refundMinor;
    }

    // If completing a return, create refund payment if refund amount is specified
    if (data.status === 'completed' && data.refundMinor && data.refundMinor > 0) {
      // Find existing payment for this order
      const payment = await prisma.payment.findFirst({
        where: {
          orderId: return_.orderId,
          status: 'succeeded',
        },
        orderBy: { createdAt: 'desc' },
      });

      if (payment) {
        // Update payment refund amount
        await prisma.payment.update({
          where: { id: payment.id },
          data: {
            refundedMinor: (payment.refundedMinor || 0) + data.refundMinor,
            status: payment.refundedMinor + data.refundMinor >= payment.amountMinor ? 'refunded' : 'succeeded',
          },
        });
      }

      // Update order status if fully refunded
      const order = await prisma.order.findUnique({
        where: { id: return_.orderId },
        include: {
          payments: true,
        },
      });

      if (order) {
        const totalRefunded = order.payments.reduce(
          (sum, p) => sum + (p.refundedMinor || 0),
          0
        );
        const totalPaid = order.payments.reduce((sum, p) => sum + p.amountMinor, 0);

        if (totalRefunded >= totalPaid) {
          await prisma.order.update({
            where: { id: return_.orderId },
            data: { status: 'refunded' },
          });
        }
      }
    }

    const updatedReturn = await prisma.return.update({
      where: { id },
      data: updateData,
      include: {
        order: {
          include: {
            user: {
              select: {
                id: true,
                email: true,
                name: true,
              },
            },
          },
        },
      },
    });

    res.json({
      ...updatedReturn,
      createdAt: updatedReturn.createdAt.toISOString(),
      updatedAt: updatedReturn.updatedAt.toISOString(),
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

// List all returns
adminReturnRoutes.get('/', async (req: AuthRequest, res, next) => {
  try {
    const page = parseInt(req.query.page as string) || 1;
    const limit = parseInt(req.query.limit as string) || 20;
    const status = req.query.status as string | undefined;
    const skip = (page - 1) * limit;

    const where: any = {};
    if (status && status !== 'all') {
      where.status = status;
    }

    const [returns, total] = await Promise.all([
      prisma.return.findMany({
        where,
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
        include: {
          order: {
            include: {
              user: {
                select: {
                  id: true,
                  email: true,
                  name: true,
                },
              },
            },
          },
        },
      }),
      prisma.return.count({ where }),
    ]);

    res.json({
      data: returns.map((return_) => ({
        ...return_,
        createdAt: return_.createdAt.toISOString(),
        updatedAt: return_.updatedAt.toISOString(),
      })),
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    });
  } catch (error) {
    next(error);
  }
});

// Get single return
adminReturnRoutes.get('/:id', async (req: AuthRequest, res, next) => {
  try {
    const { id } = req.params;

    const return_ = await prisma.return.findUnique({
      where: { id },
      include: {
        order: {
          include: {
            user: {
              select: {
                id: true,
                email: true,
                name: true,
              },
            },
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


