import { Router } from 'express';
import { prisma } from '../lib/prisma';
import { optionalAuthenticate, AuthRequest } from '../middleware/auth';
import { AddCartItemSchema, UpdateCartItemSchema } from '@ecommerce/types';
import { v4 as uuidv4 } from 'uuid';

export const cartRoutes = Router();

// Apply optional authentication to all cart routes
cartRoutes.use(optionalAuthenticate);

// Get or create cart
async function getOrCreateCart(req: AuthRequest) {
  const userId = req.userId || null;
  const sessionKey = req.cookies.sessionKey || uuidv4();

  let cart = await prisma.cart.findFirst({
    where: userId ? { userId } : { sessionKey },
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

  if (!cart) {
    cart = await prisma.cart.create({
      data: {
        userId,
        sessionKey: userId ? null : sessionKey,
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
  }

  return { cart, sessionKey };
}

// Get cart
cartRoutes.get('/', async (req: AuthRequest, res, next) => {
  try {
    const { cart, sessionKey } = await getOrCreateCart(req);

    if (!req.cookies.sessionKey && !req.userId) {
      res.cookie('sessionKey', sessionKey, {
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'lax',
        maxAge: 30 * 24 * 60 * 60 * 1000,
      });
    }

    res.json({
      ...cart,
      createdAt: cart.createdAt.toISOString(),
      updatedAt: cart.updatedAt.toISOString(),
      lastActivityAt: cart.lastActivityAt.toISOString(),
      items: cart.items.map((item) => ({
        ...item,
        createdAt: item.createdAt.toISOString(),
        updatedAt: item.updatedAt.toISOString(),
        variant: item.variant
          ? {
              ...item.variant,
              product: {
                ...item.variant.product,
                images: item.variant.product.images.map((img) => ({
                  url: img.url,
                  alt: img.alt,
                })),
              },
            }
          : undefined,
      })),
    });
  } catch (error) {
    next(error);
  }
});

// Add item to cart
cartRoutes.post('/items', async (req: AuthRequest, res, next) => {
  try {
    const data = AddCartItemSchema.parse(req.body);
    const { cart, sessionKey } = await getOrCreateCart(req);

    const variant = await prisma.productVariant.findUnique({
      where: { id: data.variantId },
    });

    if (!variant) {
      return res.status(404).json({
        code: 'NOT_FOUND',
        message: 'Product variant not found',
      });
    }

    const existingItem = await prisma.cartItem.findFirst({
      where: {
        cartId: cart.id,
        variantId: data.variantId,
      },
    });

    let item;
    if (existingItem) {
      item = await prisma.cartItem.update({
        where: { id: existingItem.id },
        data: {
          quantity: existingItem.quantity + data.quantity,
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
                },
              },
            },
          },
        },
      });
    } else {
      item = await prisma.cartItem.create({
        data: {
          cartId: cart.id,
          variantId: data.variantId,
          quantity: data.quantity,
          unitPriceMinor: variant.priceMinor,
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
                },
              },
            },
          },
        },
      });
    }

    await prisma.cart.update({
      where: { id: cart.id },
      data: { lastActivityAt: new Date() },
    });

    if (!req.cookies.sessionKey && !req.userId) {
      res.cookie('sessionKey', sessionKey, {
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'lax',
        maxAge: 30 * 24 * 60 * 60 * 1000,
      });
    }

    res.status(201).json({
      ...item,
      createdAt: item.createdAt.toISOString(),
      updatedAt: item.updatedAt.toISOString(),
    });
  } catch (error) {
    next(error);
  }
});

// Update cart item
cartRoutes.patch('/items/:id', async (req: AuthRequest, res, next) => {
  try {
    const { id } = req.params;
    const data = UpdateCartItemSchema.parse(req.body);

    const item = await prisma.cartItem.update({
      where: { id },
      data: { quantity: data.quantity },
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
    });

    res.json({
      ...item,
      createdAt: item.createdAt.toISOString(),
      updatedAt: item.updatedAt.toISOString(),
    });
  } catch (error) {
    next(error);
  }
});

// Remove cart item
cartRoutes.delete('/items/:id', async (req: AuthRequest, res, next) => {
  try {
    const { id } = req.params;

    await prisma.cartItem.delete({
      where: { id },
    });

    res.status(204).send();
  } catch (error) {
    next(error);
  }
});

