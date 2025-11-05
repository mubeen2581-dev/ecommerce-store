import { Router } from 'express';
import { prisma } from '../lib/prisma';
import { authenticate, AuthRequest } from '../middleware/auth';
import { z } from 'zod';

export const wishlistRoutes = Router();

// Apply authentication to all routes
wishlistRoutes.use(authenticate);

const CreateWishlistSchema = z.object({
  name: z.string().min(1).optional(),
});

const AddItemSchema = z.object({
  variantId: z.string(),
});

// Get or create default wishlist for user
wishlistRoutes.get('/', async (req: AuthRequest, res, next) => {
  try {
    if (!req.userId) {
      return res.status(401).json({
        code: 'UNAUTHORIZED',
        message: 'Authentication required',
      });
    }

    // Get or create default wishlist
    let wishlist = await prisma.wishlist.findFirst({
      where: {
        userId: req.userId,
        name: 'Default',
      },
      include: {
        items: {
          include: {
            variant: {
              include: {
                product: {
                  include: {
                    images: {
                      orderBy: { sort: 'asc' },
                      take: 1,
                    },
                    brand: {
                      select: {
                        id: true,
                        name: true,
                      },
                    },
                  },
                },
              },
            },
          },
          orderBy: { createdAt: 'desc' },
        },
      },
    });

    if (!wishlist) {
      wishlist = await prisma.wishlist.create({
        data: {
          userId: req.userId,
          name: 'Default',
        },
        include: {
          items: {
            include: {
              variant: {
                include: {
                  product: {
                    include: {
                      images: {
                        orderBy: { sort: 'asc' },
                        take: 1,
                      },
                      brand: {
                        select: {
                          id: true,
                          name: true,
                        },
                      },
                    },
                  },
                },
              },
            },
            orderBy: { createdAt: 'desc' },
          },
        },
      });
    }

    if (!wishlist) {
      return res.status(500).json({
        code: 'INTERNAL_ERROR',
        message: 'Failed to create wishlist',
      });
    }

    res.json({
      ...wishlist,
      createdAt: wishlist.createdAt.toISOString(),
      updatedAt: wishlist.updatedAt.toISOString(),
      items: wishlist.items.map((item) => ({
        ...item,
        createdAt: item.createdAt.toISOString(),
      })),
    });
  } catch (error) {
    next(error);
  }
});

// Get all wishlists for user
wishlistRoutes.get('/all', async (req: AuthRequest, res, next) => {
  try {
    if (!req.userId) {
      return res.status(401).json({
        code: 'UNAUTHORIZED',
        message: 'Authentication required',
      });
    }

    const wishlists = await prisma.wishlist.findMany({
      where: {
        userId: req.userId,
      },
      include: {
        items: {
          include: {
            variant: {
              include: {
                product: {
                  include: {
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
        _count: {
          select: {
            items: true,
          },
        },
      },
      orderBy: { updatedAt: 'desc' },
    });

    res.json({
      data: wishlists.map((wishlist) => ({
        ...wishlist,
        createdAt: wishlist.createdAt.toISOString(),
        updatedAt: wishlist.updatedAt.toISOString(),
        items: wishlist.items.map((item) => ({
          ...item,
          createdAt: item.createdAt.toISOString(),
        })),
      })),
    });
  } catch (error) {
    next(error);
  }
});

// Create new wishlist
wishlistRoutes.post('/', async (req: AuthRequest, res, next) => {
  try {
    if (!req.userId) {
      return res.status(401).json({
        code: 'UNAUTHORIZED',
        message: 'Authentication required',
      });
    }

    const data = CreateWishlistSchema.parse(req.body);

    const wishlist = await prisma.wishlist.create({
      data: {
        userId: req.userId,
        name: data.name || 'Default',
      },
      include: {
        items: {
          include: {
            variant: {
              include: {
                product: {
                  include: {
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
    });

    res.status(201).json({
      ...wishlist,
      createdAt: wishlist.createdAt.toISOString(),
      updatedAt: wishlist.updatedAt.toISOString(),
      items: wishlist.items.map((item) => ({
        ...item,
        createdAt: item.createdAt.toISOString(),
      })),
    });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return res.status(400).json({
        code: 'VALIDATION_ERROR',
        message: 'Invalid wishlist data',
        errors: error.errors,
      });
    }
    next(error);
  }
});

// Add item to wishlist
wishlistRoutes.post('/:wishlistId/items', async (req: AuthRequest, res, next) => {
  try {
    if (!req.userId) {
      return res.status(401).json({
        code: 'UNAUTHORIZED',
        message: 'Authentication required',
      });
    }

    const { wishlistId } = req.params;
    const data = AddItemSchema.parse(req.body);

    // Verify wishlist belongs to user
    const wishlist = await prisma.wishlist.findFirst({
      where: {
        id: wishlistId,
        userId: req.userId,
      },
    });

    if (!wishlist) {
      return res.status(404).json({
        code: 'NOT_FOUND',
        message: 'Wishlist not found',
      });
    }

    // Check if item already exists
    const existingItem = await prisma.wishlistItem.findUnique({
      where: {
        wishlistId_variantId: {
          wishlistId,
          variantId: data.variantId,
        },
      },
    });

    if (existingItem) {
      return res.status(400).json({
        code: 'ITEM_EXISTS',
        message: 'Item already in wishlist',
      });
    }

    const item = await prisma.wishlistItem.create({
      data: {
        wishlistId,
        variantId: data.variantId,
      },
      include: {
        variant: {
          include: {
            product: {
              include: {
                images: {
                  orderBy: { sort: 'asc' },
                  take: 1,
                },
                brand: {
                  select: {
                    id: true,
                    name: true,
                  },
                },
              },
            },
          },
        },
      },
    });

    res.status(201).json({
      ...item,
      createdAt: item.createdAt.toISOString(),
    });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return res.status(400).json({
        code: 'VALIDATION_ERROR',
        message: 'Invalid item data',
        errors: error.errors,
      });
    }
    next(error);
  }
});

// Remove item from wishlist
wishlistRoutes.delete('/:wishlistId/items/:itemId', async (req: AuthRequest, res, next) => {
  try {
    if (!req.userId) {
      return res.status(401).json({
        code: 'UNAUTHORIZED',
        message: 'Authentication required',
      });
    }

    const { wishlistId, itemId } = req.params;

    // Verify wishlist belongs to user
    const wishlist = await prisma.wishlist.findFirst({
      where: {
        id: wishlistId,
        userId: req.userId,
      },
    });

    if (!wishlist) {
      return res.status(404).json({
        code: 'NOT_FOUND',
        message: 'Wishlist not found',
      });
    }

    // Verify item belongs to wishlist
    const item = await prisma.wishlistItem.findFirst({
      where: {
        id: itemId,
        wishlistId,
      },
    });

    if (!item) {
      return res.status(404).json({
        code: 'NOT_FOUND',
        message: 'Item not found',
      });
    }

    await prisma.wishlistItem.delete({
      where: { id: itemId },
    });

    res.status(204).send();
  } catch (error) {
    next(error);
  }
});

// Update wishlist name
wishlistRoutes.patch('/:wishlistId', async (req: AuthRequest, res, next) => {
  try {
    if (!req.userId) {
      return res.status(401).json({
        code: 'UNAUTHORIZED',
        message: 'Authentication required',
      });
    }

    const { wishlistId } = req.params;
    const data = CreateWishlistSchema.parse(req.body);

    // Verify wishlist belongs to user
    const wishlist = await prisma.wishlist.findFirst({
      where: {
        id: wishlistId,
        userId: req.userId,
      },
    });

    if (!wishlist) {
      return res.status(404).json({
        code: 'NOT_FOUND',
        message: 'Wishlist not found',
      });
    }

    const updated = await prisma.wishlist.update({
      where: { id: wishlistId },
      data: {
        name: data.name,
      },
      include: {
        items: {
          include: {
            variant: {
              include: {
                product: {
                  include: {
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
    });

    res.json({
      ...updated,
      createdAt: updated.createdAt.toISOString(),
      updatedAt: updated.updatedAt.toISOString(),
      items: updated.items.map((item) => ({
        ...item,
        createdAt: item.createdAt.toISOString(),
      })),
    });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return res.status(400).json({
        code: 'VALIDATION_ERROR',
        message: 'Invalid wishlist data',
        errors: error.errors,
      });
    }
    next(error);
  }
});

// Delete wishlist
wishlistRoutes.delete('/:wishlistId', async (req: AuthRequest, res, next) => {
  try {
    if (!req.userId) {
      return res.status(401).json({
        code: 'UNAUTHORIZED',
        message: 'Authentication required',
      });
    }

    const { wishlistId } = req.params;

    // Verify wishlist belongs to user
    const wishlist = await prisma.wishlist.findFirst({
      where: {
        id: wishlistId,
        userId: req.userId,
      },
    });

    if (!wishlist) {
      return res.status(404).json({
        code: 'NOT_FOUND',
        message: 'Wishlist not found',
      });
    }

    await prisma.wishlist.delete({
      where: { id: wishlistId },
    });

    res.status(204).send();
  } catch (error) {
    next(error);
  }
});

