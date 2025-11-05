import { Router } from 'express';
import { prisma } from '../lib/prisma';
import { authenticate, optionalAuthenticate, AuthRequest } from '../middleware/auth';
import { z } from 'zod';

export const reviewRoutes = Router();

const CreateReviewSchema = z.object({
  productId: z.string(),
  rating: z.number().int().min(1).max(5),
  title: z.string().optional(),
  body: z.string().optional(),
  photos: z.array(z.string().url()).optional(),
});

// Get reviews for a product (public)
reviewRoutes.get('/product/:productId', optionalAuthenticate, async (req: AuthRequest, res, next) => {
  try {
    const { productId } = req.params;
    const page = parseInt(req.query.page as string) || 1;
    const limit = parseInt(req.query.limit as string) || 20;
    const skip = (page - 1) * limit;

    const [reviews, total] = await Promise.all([
      prisma.review.findMany({
        where: {
          productId,
          status: 'approved', // Only show approved reviews
        },
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
        include: {
          user: {
            select: {
              id: true,
              name: true,
              email: true,
            },
          },
        },
      }),
      prisma.review.count({
        where: {
          productId,
          status: 'approved',
        },
      }),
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

// Get product review statistics
reviewRoutes.get('/product/:productId/stats', optionalAuthenticate, async (req: AuthRequest, res, next) => {
  try {
    const { productId } = req.params;

    const reviews = await prisma.review.findMany({
      where: {
        productId,
        status: 'approved',
      },
      select: {
        rating: true,
      },
    });

    const totalReviews = reviews.length;
    const averageRating = totalReviews > 0
      ? reviews.reduce((sum, r) => sum + r.rating, 0) / totalReviews
      : 0;

    const ratingDistribution = {
      5: reviews.filter((r) => r.rating === 5).length,
      4: reviews.filter((r) => r.rating === 4).length,
      3: reviews.filter((r) => r.rating === 3).length,
      2: reviews.filter((r) => r.rating === 2).length,
      1: reviews.filter((r) => r.rating === 1).length,
    };

    res.json({
      totalReviews,
      averageRating: Math.round(averageRating * 10) / 10,
      ratingDistribution,
    });
  } catch (error) {
    next(error);
  }
});

// Create review (authenticated)
reviewRoutes.post('/', authenticate, async (req: AuthRequest, res, next) => {
  try {
    if (!req.userId) {
      return res.status(401).json({
        code: 'UNAUTHORIZED',
        message: 'Authentication required',
      });
    }

    const data = CreateReviewSchema.parse(req.body);

    // Check if user already reviewed this product
    const existingReview = await prisma.review.findFirst({
      where: {
        productId: data.productId,
        userId: req.userId,
      },
    });

    if (existingReview) {
      return res.status(400).json({
        code: 'REVIEW_EXISTS',
        message: 'You have already reviewed this product',
      });
    }

    // Verify product exists
    const product = await prisma.product.findUnique({
      where: { id: data.productId },
    });

    if (!product) {
      return res.status(404).json({
        code: 'NOT_FOUND',
        message: 'Product not found',
      });
    }

    const review = await prisma.review.create({
      data: {
        productId: data.productId,
        userId: req.userId,
        rating: data.rating,
        title: data.title || null,
        body: data.body || null,
        photos: data.photos || undefined,
        status: 'pending', // Requires admin approval
      },
      include: {
        user: {
          select: {
            id: true,
            name: true,
            email: true,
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

    res.status(201).json({
      ...review,
      createdAt: review.createdAt.toISOString(),
      updatedAt: review.updatedAt.toISOString(),
    });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return res.status(400).json({
        code: 'VALIDATION_ERROR',
        message: 'Invalid review data',
        errors: error.errors,
      });
    }
    next(error);
  }
});

// Get user's reviews
reviewRoutes.get('/my-reviews', authenticate, async (req: AuthRequest, res, next) => {
  try {
    if (!req.userId) {
      return res.status(401).json({
        code: 'UNAUTHORIZED',
        message: 'Authentication required',
      });
    }

    const reviews = await prisma.review.findMany({
      where: {
        userId: req.userId,
      },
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
      orderBy: { createdAt: 'desc' },
    });

    res.json({
      data: reviews.map((review) => ({
        ...review,
        createdAt: review.createdAt.toISOString(),
        updatedAt: review.updatedAt.toISOString(),
      })),
    });
  } catch (error) {
    next(error);
  }
});

