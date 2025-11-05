import { Router } from 'express';
import { prisma } from '../lib/prisma';
import { ProductFiltersSchema, PaginationSchema } from '@ecommerce/types';
import { getCache, setCache, CacheKeys, deleteCachePattern } from '../lib/redis';

export const productRoutes = Router();

// Get products with filters (enhanced with caching and FTS)
productRoutes.get('/', async (req, res, next) => {
  try {
    const filters = ProductFiltersSchema.parse(req.query);
    const pagination = PaginationSchema.parse(req.query);

    // Generate cache key
    const cacheKey = CacheKeys.products(
      filters.query || '',
      JSON.stringify({ category: filters.category, brand: filters.brand, sort: filters.sort, page: pagination.page, limit: pagination.limit })
    );

    // Try cache first
    const cached = await getCache<any>(cacheKey);
    if (cached) {
      return res.json(cached);
    }

    const where: any = {
      status: 'published',
    };

    // Enhanced search with PostgreSQL Full-Text Search
    if (filters.query && filters.query.trim()) {
      const searchTerm = filters.query.trim();
      
      // Use PostgreSQL FTS for better performance
      // For now, we'll use a combination of contains (for immediate results)
      // and can later migrate to full FTS indexes
      where.OR = [
        { title: { contains: searchTerm, mode: 'insensitive' } },
        { description: { contains: searchTerm, mode: 'insensitive' } },
        { slug: { contains: searchTerm, mode: 'insensitive' } },
      ];

      // Also search in variant SKUs
      where.variants = {
        some: {
          OR: [
            { sku: { contains: searchTerm, mode: 'insensitive' } },
            { barcode: { contains: searchTerm, mode: 'insensitive' } },
          ],
        },
      };
    }

    if (filters.category) {
      where.categories = {
        some: {
          category: {
            slug: filters.category,
          },
        },
      };
    }

    if (filters.brand) {
      where.brand = {
        slug: filters.brand,
      };
    }

    // Determine orderBy
    let orderBy: any = { createdAt: 'desc' };
    if (filters.sort === 'price-asc') {
      orderBy = { variants: { _min: { priceMinor: 'asc' } } };
    } else if (filters.sort === 'price-desc') {
      orderBy = { variants: { _min: { priceMinor: 'desc' } } };
    } else if (filters.sort === 'newest') {
      orderBy = { createdAt: 'desc' };
    } else if (filters.sort === 'rating') {
      // For now, use createdAt desc as fallback
      // Can be enhanced with actual rating aggregation later
      orderBy = { createdAt: 'desc' };
    }

    const [products, total] = await Promise.all([
      prisma.product.findMany({
        where,
        include: {
          images: {
            orderBy: { sort: 'asc' },
            take: 1,
          },
          variants: {
            take: 1,
            orderBy: { priceMinor: 'asc' },
          },
          brand: true,
        },
        skip: (pagination.page - 1) * pagination.limit,
        take: pagination.limit,
        orderBy,
      }),
      prisma.product.count({ where }),
    ]);

    const response = {
      data: products.map((p: any) => ({
        ...p,
        createdAt: p.createdAt.toISOString(),
        updatedAt: p.updatedAt.toISOString(),
        variants: (p.variants || []).map((v: any) => ({
          ...v,
          createdAt: v.createdAt.toISOString(),
          updatedAt: v.updatedAt.toISOString(),
        })),
        images: (p.images || []).map((img: any) => ({
          ...img,
          createdAt: img.createdAt.toISOString(),
        })),
      })),
      pagination: {
        page: pagination.page,
        limit: pagination.limit,
        total,
        totalPages: Math.ceil(total / pagination.limit),
      },
    };

    // Cache for 5 minutes (300 seconds)
    await setCache(cacheKey, response, 300);

    res.json(response);
  } catch (error) {
    next(error);
  }
});

// Get single product (with caching)
productRoutes.get('/:idOrSlug', async (req, res, next) => {
  try {
    const { idOrSlug } = req.params;

    // Try cache first
    const cacheKey = CacheKeys.product(idOrSlug);
    const cached = await getCache<any>(cacheKey);
    if (cached) {
      return res.json(cached);
    }

    const product = await prisma.product.findFirst({
      where: {
        OR: [{ id: idOrSlug }, { slug: idOrSlug }],
      },
      include: {
        images: {
          orderBy: { sort: 'asc' },
        },
        variants: {
          include: {
            inventory: true,
          },
        },
        brand: true,
        categories: {
          include: {
            category: true,
          },
        },
      },
    });

    if (!product) {
      return res.status(404).json({
        code: 'NOT_FOUND',
        message: 'Product not found',
      });
    }

    const response = {
      ...product,
      createdAt: product.createdAt.toISOString(),
      updatedAt: product.updatedAt.toISOString(),
      variants: product.variants.map((v) => ({
        ...v,
        createdAt: v.createdAt.toISOString(),
        updatedAt: v.updatedAt.toISOString(),
      })),
      images: product.images.map((img) => ({
        ...img,
        createdAt: img.createdAt.toISOString(),
      })),
      categories: product.categories.map((pc) => ({
        id: pc.category.id,
        name: pc.category.name,
        slug: pc.category.slug,
      })),
    };

    // Cache for 10 minutes (600 seconds)
    await setCache(cacheKey, response, 600);

    res.json(response);
  } catch (error) {
    next(error);
  }
});

