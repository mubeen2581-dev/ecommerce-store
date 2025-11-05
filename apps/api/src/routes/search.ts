import { Router } from 'express';
import { prisma } from '../lib/prisma';
import { getCache, setCache, CacheKeys } from '../lib/redis';
import { z } from 'zod';

export const searchRoutes = Router();

const AutocompleteSchema = z.object({
  q: z.string().min(1).max(100),
  limit: z.coerce.number().int().min(1).max(20).optional().default(10),
});

const SearchSchema = z.object({
  q: z.string().min(1).max(200),
  page: z.coerce.number().int().min(1).optional().default(1),
  limit: z.coerce.number().int().min(1).max(50).optional().default(20),
  category: z.string().optional(),
  brand: z.string().optional(),
  sort: z.enum(['relevance', 'price-asc', 'price-desc', 'newest', 'oldest']).optional().default('relevance'),
});

// Autocomplete/search suggestions
searchRoutes.get('/autocomplete', async (req, res, next) => {
  try {
    const { q, limit } = AutocompleteSchema.parse(req.query);

    // Try cache first
    const cacheKey = CacheKeys.autocomplete(q);
    const cached = await getCache<any>(cacheKey);
    if (cached) {
      return res.json(cached);
    }

    // Search products, categories, and brands
    const searchTerm = q.trim().toLowerCase();

    const [products, categories, brands] = await Promise.all([
      prisma.product.findMany({
        where: {
          status: 'published',
          OR: [
            { title: { contains: searchTerm, mode: 'insensitive' } },
            { slug: { contains: searchTerm, mode: 'insensitive' } },
          ],
        },
        select: {
          id: true,
          title: true,
          slug: true,
          images: {
            orderBy: { sort: 'asc' },
            take: 1,
            select: {
              url: true,
              alt: true,
            },
          },
        },
        take: Math.floor(limit / 3),
        orderBy: { createdAt: 'desc' },
      }),
      prisma.category.findMany({
        where: {
          OR: [
            { name: { contains: searchTerm, mode: 'insensitive' } },
            { slug: { contains: searchTerm, mode: 'insensitive' } },
          ],
        },
        select: {
          id: true,
          name: true,
          slug: true,
        },
        take: Math.floor(limit / 3),
      }),
      prisma.brand.findMany({
        where: {
          OR: [
            { name: { contains: searchTerm, mode: 'insensitive' } },
            { slug: { contains: searchTerm, mode: 'insensitive' } },
          ],
        },
        select: {
          id: true,
          name: true,
          slug: true,
        },
        take: Math.floor(limit / 3),
      }),
    ]);

    const suggestions = {
      products: products.map((p) => ({
        id: p.id,
        title: p.title,
        slug: p.slug,
        image: p.images[0]?.url || null,
      })),
      categories: categories,
      brands: brands,
    };

    // Cache for 1 hour (3600 seconds)
    await setCache(cacheKey, suggestions, 3600);

    res.json(suggestions);
  } catch (error) {
    if (error instanceof z.ZodError) {
      return res.status(400).json({
        code: 'VALIDATION_ERROR',
        message: 'Invalid search query',
        errors: error.errors,
      });
    }
    next(error);
  }
});

// Enhanced search endpoint
searchRoutes.get('/', async (req, res, next) => {
  try {
    const { q, page, limit, category, brand, sort } = SearchSchema.parse(req.query);

    // Try cache first
    const cacheKey = CacheKeys.search(q, page);
    const cached = await getCache<any>(cacheKey);
    if (cached) {
      return res.json(cached);
    }

    const searchTerm = q.trim();
    const skip = (page - 1) * limit;

    const where: any = {
      status: 'published',
      OR: [
        { title: { contains: searchTerm, mode: 'insensitive' } },
        { description: { contains: searchTerm, mode: 'insensitive' } },
        { slug: { contains: searchTerm, mode: 'insensitive' } },
      ],
    };

    if (category) {
      where.categories = {
        some: {
          category: {
            slug: category,
          },
        },
      };
    }

    if (brand) {
      where.brand = {
        slug: brand,
      };
    }

    // Determine orderBy based on sort
    let orderBy: any = { createdAt: 'desc' };
    if (sort === 'price-asc') {
      orderBy = { variants: { _min: { priceMinor: 'asc' } } };
    } else if (sort === 'price-desc') {
      orderBy = { variants: { _min: { priceMinor: 'desc' } } };
    } else if (sort === 'newest') {
      orderBy = { createdAt: 'desc' };
    } else if (sort === 'oldest') {
      orderBy = { createdAt: 'asc' };
    } else {
      // Relevance: use createdAt desc for now
      // Can be enhanced with FTS ranking later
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
        skip,
        take: limit,
        orderBy,
      }),
      prisma.product.count({ where }),
    ]);

    const response = {
      query: q,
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
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    };

    // Cache for 5 minutes (300 seconds)
    await setCache(cacheKey, response, 300);

    res.json(response);
  } catch (error) {
    if (error instanceof z.ZodError) {
      return res.status(400).json({
        code: 'VALIDATION_ERROR',
        message: 'Invalid search parameters',
        errors: error.errors,
      });
    }
    next(error);
  }
});

