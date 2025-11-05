import { Router } from 'express';
import { prisma } from '../../lib/prisma';
import { authenticate, requireRole, AuthRequest } from '../../middleware/auth';
import { z } from 'zod';

export const adminOrderRoutes = Router();

// Apply authentication and admin role requirement to all routes
adminOrderRoutes.use(authenticate);
adminOrderRoutes.use(requireRole('owner', 'admin', 'manager', 'support', 'fulfillment'));

const UpdateOrderStatusSchema = z.object({
  status: z.enum(['pending', 'confirmed', 'processing', 'shipped', 'delivered', 'cancelled', 'refunded']),
});

// List all orders (admin)
adminOrderRoutes.get('/', async (req: AuthRequest, res, next) => {
  try {
    const page = parseInt(req.query.page as string) || 1;
    const limit = parseInt(req.query.limit as string) || 20;
    const status = req.query.status as string | undefined;
    const search = req.query.search as string | undefined;

    const skip = (page - 1) * limit;

    const where: any = {};

    if (status && status !== 'all') {
      where.status = status;
    }

    if (search && typeof search === 'string' && search.trim()) {
      where.OR = [
        { email: { contains: search, mode: 'insensitive' } },
        { id: { contains: search, mode: 'insensitive' } },
      ];
    }

    const [orders, total] = await Promise.all([
      prisma.order.findMany({
        where,
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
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
          payments: {
            orderBy: { createdAt: 'desc' },
            take: 1,
          },
          shipments: {
            orderBy: { createdAt: 'desc' },
          },
          _count: {
            select: {
              items: true,
            },
          },
        },
      }),
      prisma.order.count({ where }),
    ]);

    res.json({
      data: orders.map((order) => ({
        ...order,
        createdAt: order.createdAt.toISOString(),
        updatedAt: order.updatedAt.toISOString(),
        placedAt: order.placedAt?.toISOString(),
        items: order.items.map((item) => ({
          ...item,
          createdAt: item.createdAt.toISOString(),
        })),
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

// Get single order (admin)
adminOrderRoutes.get('/:id', async (req: AuthRequest, res, next) => {
  try {
    const { id } = req.params;

    const order = await prisma.order.findUnique({
      where: { id },
      include: {
        user: {
          select: {
            id: true,
            email: true,
            name: true,
            phone: true,
          },
        },
        items: {
          include: {
            variant: {
              include: {
                product: {
                  include: {
                    brand: {
                      select: {
                        id: true,
                        name: true,
                      },
                    },
                    images: {
                      orderBy: { sort: 'asc' },
                    },
                  },
                },
              },
            },
          },
        },
        payments: {
          orderBy: { createdAt: 'desc' },
        },
        shipments: {
          orderBy: { createdAt: 'desc' },
        },
        returns: {
          orderBy: { createdAt: 'desc' },
        },
      },
    });

    if (!order) {
      return res.status(404).json({
        code: 'NOT_FOUND',
        message: 'Order not found',
      });
    }

    res.json({
      ...order,
      createdAt: order.createdAt.toISOString(),
      updatedAt: order.updatedAt.toISOString(),
      placedAt: order.placedAt?.toISOString(),
      items: order.items.map((item) => ({
        ...item,
        createdAt: item.createdAt.toISOString(),
      })),
      payments: order.payments.map((payment) => ({
        ...payment,
        createdAt: payment.createdAt.toISOString(),
        updatedAt: payment.updatedAt.toISOString(),
        capturedAt: payment.capturedAt?.toISOString(),
      })),
      shipments: order.shipments.map((shipment) => ({
        ...shipment,
        createdAt: shipment.createdAt.toISOString(),
        updatedAt: shipment.updatedAt.toISOString(),
      })),
      returns: order.returns.map((return_) => ({
        ...return_,
        createdAt: return_.createdAt.toISOString(),
        updatedAt: return_.updatedAt.toISOString(),
      })),
    });
  } catch (error) {
    next(error);
  }
});

// Update order status (admin)
adminOrderRoutes.patch('/:id/status', async (req: AuthRequest, res, next) => {
  try {
    const { id } = req.params;
    const data = UpdateOrderStatusSchema.parse(req.body);

    const order = await prisma.order.findUnique({
      where: { id },
    });

    if (!order) {
      return res.status(404).json({
        code: 'NOT_FOUND',
        message: 'Order not found',
      });
    }

    const updatedOrder = await prisma.order.update({
      where: { id },
      data: {
        status: data.status,
      },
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
        payments: {
          orderBy: { createdAt: 'desc' },
          take: 1,
        },
        shipments: {
          orderBy: { createdAt: 'desc' },
        },
      },
    });

    res.json({
      ...updatedOrder,
      createdAt: updatedOrder.createdAt.toISOString(),
      updatedAt: updatedOrder.updatedAt.toISOString(),
      placedAt: updatedOrder.placedAt?.toISOString(),
      items: updatedOrder.items.map((item) => ({
        ...item,
        createdAt: item.createdAt.toISOString(),
      })),
    });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return res.status(400).json({
        code: 'VALIDATION_ERROR',
        message: 'Invalid order status',
        errors: error.errors,
      });
    }
    next(error);
  }
});


