import { Router } from 'express';
import { prisma } from '../../lib/prisma';
import { authenticate, requireRole, AuthRequest } from '../../middleware/auth';
import { z } from 'zod';

export const adminReviewRoutes = Router();

// Apply authentication and admin role requirement
adminReviewRoutes.use(authenticate);
adminReviewRoutes.use(requireRole('owner', 'admin', 'manager', 'support'));

const UpdateReviewStatusSchema = z.object({
  status: z.enum(['pending', 'approved', 'rejected']),
});

// List all reviews
adminReviewRoutes.get('/', async (req: AuthRequest, res, next) => {
  try {
    const page = parseInt(req.query.page as string) || 1;
    const limit = parseInt(req.query.limit as string) || 20;
    const status = req.query.status as string | undefined;
    const skip = (page - 1) * limit;

    const where: any = {};
    if (status && status !== 'all') {
      where.status = status;
    }

    const [reviews, total] = await Promise.all([
      prisma.review.findMany({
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
          product: {
            select: {
              id: true,
              title: true,
              slug: true,
            },
          },
        },
      }),
      prisma.review.count({ where }),
    ]);

    res.json({
      data: reviews.map((review) => ({
        ...review,
        createdAt: review.createdAt.toISOString(),
        updatedAt: review.updatedAt.toISOString(),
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

// Get single review
adminReviewRoutes.get('/:id', async (req: AuthRequest, res, next) => {
  try {
    const { id } = req.params;

    const review = await prisma.review.findUnique({
      where: { id },
      include: {
        user: {
          select: {
            id: true,
            email: true,
            name: true,
          },
        },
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
              take: 1,
            },
          },
        },
      },
    });

    if (!review) {
      return res.status(404).json({
        code: 'NOT_FOUND',
        message: 'Review not found',
      });
    }

    res.json({
      ...review,
      createdAt: review.createdAt.toISOString(),
      updatedAt: review.updatedAt.toISOString(),
    });
  } catch (error) {
    next(error);
  }
});

// Update review status (approve/reject)
adminReviewRoutes.patch('/:id/status', async (req: AuthRequest, res, next) => {
  try {
    const { id } = req.params;
    const data = UpdateReviewStatusSchema.parse(req.body);

    const review = await prisma.review.findUnique({
      where: { id },
    });

    if (!review) {
      return res.status(404).json({
        code: 'NOT_FOUND',
        message: 'Review not found',
      });
    }

    const updated = await prisma.review.update({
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
        product: {
          select: {
            id: true,
            title: true,
            slug: true,
          },
        },
      },
    });

    res.json({
      ...updated,
      createdAt: updated.createdAt.toISOString(),
      updatedAt: updated.updatedAt.toISOString(),
    });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return res.status(400).json({
        code: 'VALIDATION_ERROR',
        message: 'Invalid review status',
        errors: error.errors,
      });
    }
    next(error);
  }
});

// Delete review
adminReviewRoutes.delete('/:id', async (req: AuthRequest, res, next) => {
  try {
    const { id } = req.params;

    const review = await prisma.review.findUnique({
      where: { id },
    });

    if (!review) {
      return res.status(404).json({
        code: 'NOT_FOUND',
        message: 'Review not found',
      });
    }

    await prisma.review.delete({
      where: { id },
    });

    res.status(204).send();
  } catch (error) {
    next(error);
  }
});

