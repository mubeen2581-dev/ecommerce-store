import { Router } from 'express';
import { prisma } from '../lib/prisma';
import { authenticate, AuthRequest } from '../middleware/auth';

export const orderRoutes = Router();

// Apply authentication to all routes
orderRoutes.use(authenticate);

// List orders for current user
orderRoutes.get('/', async (req: AuthRequest, res, next) => {
  try {
    const page = parseInt(req.query.page as string) || 1;
    const limit = parseInt(req.query.limit as string) || 20;
    const skip = (page - 1) * limit;

    if (!req.userId) {
      return res.status(401).json({
        code: 'UNAUTHORIZED',
        message: 'Authentication required',
      });
    }

    const [orders, total] = await Promise.all([
      prisma.order.findMany({
        where: {
          userId: req.userId,
        },
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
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
          payments: {
            orderBy: { createdAt: 'desc' },
            take: 1,
          },
          shipments: {
            orderBy: { createdAt: 'desc' },
            take: 1,
          },
          _count: {
            select: {
              items: true,
            },
          },
        },
      }),
      prisma.order.count({
        where: {
          userId: req.userId,
        },
      }),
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

// Get single order for current user
orderRoutes.get('/:id', async (req: AuthRequest, res, next) => {
  try {
    const { id } = req.params;

    if (!req.userId) {
      return res.status(401).json({
        code: 'UNAUTHORIZED',
        message: 'Authentication required',
      });
    }

    const order = await prisma.order.findFirst({
      where: {
        id,
        userId: req.userId, // Ensure user can only access their own orders
      },
      include: {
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


