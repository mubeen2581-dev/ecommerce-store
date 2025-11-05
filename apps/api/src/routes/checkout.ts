import { Router } from 'express';
import { prisma } from '../lib/prisma';
import { optionalAuthenticate, AuthRequest } from '../middleware/auth';
import { CreateOrderSchema } from '@ecommerce/types';
import { z } from 'zod';

export const checkoutRoutes = Router();

// Create order from cart
checkoutRoutes.post('/orders', optionalAuthenticate, async (req: AuthRequest, res, next) => {
  try {
    const data = CreateOrderSchema.parse(req.body);
    const userId = req.userId || null;

    // Debug logging
    console.log('[Checkout] UserId:', userId);
    console.log('[Checkout] SessionKey cookie:', req.cookies.sessionKey);

    // Get user's cart - try userId first, then sessionKey as fallback
    // This handles cases where items were added before login
    let cart = await prisma.cart.findFirst({
      where: userId ? { userId } : { sessionKey: req.cookies.sessionKey || undefined },
      include: {
        items: {
          include: {
            variant: {
              include: {
                product: true,
                inventory: {
                  take: 1,
                },
              },
            },
          },
        },
      },
    });

    // If authenticated user has no cart, try to find cart by sessionKey (in case items were added before login)
    if (!cart && userId && req.cookies.sessionKey) {
      cart = await prisma.cart.findFirst({
        where: { sessionKey: req.cookies.sessionKey },
        include: {
          items: {
            include: {
              variant: {
                include: {
                  product: true,
                  inventory: {
                    take: 1,
                  },
                },
              },
            },
          },
        },
      });

      // If found a guest cart, migrate it to the user
      if (cart) {
        cart = await prisma.cart.update({
          where: { id: cart.id },
          data: { userId, sessionKey: null },
          include: {
            items: {
              include: {
                variant: {
                  include: {
                    product: true,
                    inventory: {
                      take: 1,
                    },
                  },
                },
              },
            },
          },
        });
      }
    }

    if (!cart) {
      return res.status(400).json({
        code: 'CART_EMPTY',
        message: 'Cart not found. Please add items to your cart first.',
      });
    }

    if (cart.items.length === 0) {
      return res.status(400).json({
        code: 'CART_EMPTY',
        message: 'Cart is empty',
      });
    }

    // Calculate totals first
    const subtotalMinor = cart.items.reduce(
      (sum, item) => sum + item.unitPriceMinor * item.quantity,
      0
    );

    // Get addresses for tax calculation and order
    let shippingAddress: any;
    let billingAddress: any;

    if (data.shippingAddressId && userId) {
      const address = await prisma.address.findFirst({
        where: { id: data.shippingAddressId, userId },
      });
      if (address) {
        shippingAddress = {
          line1: address.line1,
          line2: address.line2,
          city: address.city,
          region: address.region,
          zip: address.zip,
          country: address.country,
        };
      }
    } else if (data.shippingAddress) {
      shippingAddress = data.shippingAddress;
    } else {
      return res.status(400).json({
        code: 'VALIDATION_ERROR',
        message: 'Shipping address is required',
      });
    }

    // Calculate tax based on shipping address
    let taxMinor = 0;
    if (shippingAddress) {
      try {
        // Import tax calculation dynamically to avoid circular dependency
        const { calculateTax } = await import('../lib/tax');
        const taxResult = await calculateTax({
          countryCode: shippingAddress.country || 'US',
          regionCode: shippingAddress.region || undefined,
          subtotalMinor,
          currency: cart.currency,
        });
        taxMinor = taxResult.taxMinor;
      } catch (error) {
        console.error('Tax calculation error:', error);
        // Fallback to 8% if calculation fails
        taxMinor = Math.round(subtotalMinor * 0.08);
      }
    } else {
      // Default 8% tax if no address
      taxMinor = Math.round(subtotalMinor * 0.08);
    }

    const shippingMinor = subtotalMinor > 5000 ? 0 : 1000; // Free shipping over $50
    const totalMinor = subtotalMinor + taxMinor + shippingMinor;

    if (data.billingAddressId && userId) {
      const address = await prisma.address.findFirst({
        where: { id: data.billingAddressId, userId },
      });
      if (address) {
        billingAddress = {
          line1: address.line1,
          line2: address.line2,
          city: address.city,
          region: address.region,
          zip: address.zip,
          country: address.country,
        };
      }
    } else if (data.billingAddress) {
      billingAddress = data.billingAddress;
    } else {
      billingAddress = shippingAddress; // Use shipping address as billing if not provided
    }

    // Get user email
    let email = data.email;
    if (!email && userId) {
      const user = await prisma.user.findUnique({ where: { id: userId } });
      email = user?.email || '';
    }
    if (!email) {
      return res.status(400).json({
        code: 'VALIDATION_ERROR',
        message: 'Email is required',
      });
    }

    // Create order
    const order = await prisma.order.create({
      data: {
        userId,
        email,
        status: 'pending',
        currency: cart.currency || 'USD',
        totals: {
          subtotalMinor,
          taxMinor,
          discountMinor: 0,
          shippingMinor,
          totalMinor,
        },
        shippingAddress: shippingAddress || {},
        billingAddress: billingAddress || shippingAddress || {},
        placedAt: new Date(),
        items: {
          create: cart.items.map((item) => ({
            variantId: item.variantId,
            quantity: item.quantity,
            unitPriceMinor: item.unitPriceMinor,
            taxMinor: subtotalMinor > 0 ? Math.round((item.unitPriceMinor * item.quantity * (taxMinor / subtotalMinor))) : 0,
            discountMinor: 0,
            totalMinor: item.unitPriceMinor * item.quantity,
          })),
        },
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

    // Clear cart
    await prisma.cartItem.deleteMany({
      where: { cartId: cart.id },
    });

    res.status(201).json({
      ...order,
      createdAt: order.createdAt.toISOString(),
      updatedAt: order.updatedAt.toISOString(),
      placedAt: order.placedAt?.toISOString(),
      items: order.items.map((item) => ({
        ...item,
        createdAt: item.createdAt.toISOString(),
      })),
    });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return res.status(400).json({
        code: 'VALIDATION_ERROR',
        message: 'Invalid order data',
        errors: error.errors,
      });
    }
    next(error);
  }
});

