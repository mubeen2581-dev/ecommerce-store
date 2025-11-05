import { Router } from 'express';

export const docsRoutes = Router();

// Simple API documentation endpoint
docsRoutes.get('/', (req, res) => {
  res.json({
    title: 'E-Commerce API Documentation',
    version: '1.0.0',
    baseUrl: '/api/v1',
    endpoints: {
      auth: {
        'POST /auth/register': 'Register a new user',
        'POST /auth/login': 'Login user',
        'POST /auth/refresh': 'Refresh access token',
        'POST /auth/logout': 'Logout user',
        'POST /auth/verify-email': 'Verify email address',
        'POST /auth/forgot-password': 'Request password reset',
        'POST /auth/reset-password': 'Reset password',
      },
      products: {
        'GET /products': 'List products (with filters)',
        'GET /products/:idOrSlug': 'Get product details',
      },
      search: {
        'GET /search': 'Search products',
        'GET /search/autocomplete': 'Get search suggestions',
      },
      cart: {
        'GET /cart': 'Get cart',
        'POST /cart/items': 'Add item to cart',
        'PATCH /cart/items/:id': 'Update cart item',
        'DELETE /cart/items/:id': 'Remove cart item',
      },
      checkout: {
        'POST /checkout/orders': 'Create order from cart',
        'GET /checkout/orders/:id': 'Get order details',
      },
      orders: {
        'GET /orders': 'Get user orders',
        'GET /orders/:id': 'Get order details',
      },
      currency: {
        'GET /currency/preference': 'Get user currency preference',
        'PATCH /currency/preference': 'Update user currency preference',
        'GET /currency/supported': 'Get supported currencies',
      },
      taxes: {
        'POST /taxes/calculate': 'Calculate tax for order',
        'GET /taxes/rules': 'Get tax rules',
      },
      wishlists: {
        'GET /wishlists': 'Get user wishlist',
        'POST /wishlists': 'Create wishlist',
        'PATCH /wishlists/:id': 'Update wishlist',
        'DELETE /wishlists/:id': 'Delete wishlist',
        'POST /wishlists/:id/items': 'Add item to wishlist',
        'DELETE /wishlists/:id/items/:itemId': 'Remove item from wishlist',
      },
      reviews: {
        'GET /reviews/products/:productId': 'Get product reviews',
        'GET /reviews/products/:productId/stats': 'Get review statistics',
        'POST /reviews': 'Create review',
        'GET /reviews/me': 'Get user reviews',
      },
      addresses: {
        'GET /addresses': 'Get user addresses',
        'POST /addresses': 'Create address',
        'PATCH /addresses/:id': 'Update address',
        'DELETE /addresses/:id': 'Delete address',
      },
      returns: {
        'POST /returns': 'Create return request',
        'GET /returns': 'Get user returns',
        'GET /returns/:id': 'Get return details',
      },
      admin: {
        products: 'CRUD operations for products',
        categories: 'CRUD operations for categories',
        brands: 'CRUD operations for brands',
        orders: 'Manage orders',
        shipments: 'Manage shipments',
        returns: 'Process returns',
        reviews: 'Moderate reviews',
      },
    },
    authentication: {
      type: 'Bearer Token',
      header: 'Authorization: Bearer <token>',
    },
    pagination: {
      queryParams: 'page, limit',
      defaultLimit: 20,
      maxLimit: 100,
    },
    errorFormat: {
      code: 'ERROR_CODE',
      message: 'Human-readable message',
      requestId: 'Unique request identifier',
      details: 'Additional details (for validation errors)',
    },
    rateLimits: {
      general: '100 requests per 15 minutes',
      auth: '20 requests per 15 minutes',
      cart: '30 requests per minute',
    },
  });
});

