import { Router } from 'express';
import { prisma } from '../lib/prisma';
import { getCache, setCache, CacheKeys } from '../lib/redis';

export const categoryRoutes = Router();

// Get all categories (public endpoint)
categoryRoutes.get('/', async (req, res, next) => {
  try {
    const cacheKey = 'categories';
    
    // Try cache first
    const cached = await getCache<any>(cacheKey);
    if (cached) {
      return res.json(cached);
    }

    const categories = await prisma.category.findMany({
      where: {
        parentId: null, // Only top-level categories
      },
      include: {
        children: {
          select: {
            id: true,
            name: true,
            slug: true,
          },
        },
      },
      orderBy: {
        name: 'asc',
      },
    });

    const response = {
      data: categories.map((cat) => ({
        id: cat.id,
        name: cat.name,
        slug: cat.slug,
        imageUrl: cat.imageUrl,
        parentId: cat.parentId,
        children: cat.children || [],
        createdAt: cat.createdAt.toISOString(),
        updatedAt: cat.updatedAt.toISOString(),
      })),
    };

    // Cache for 1 hour
    await setCache(cacheKey, response, 3600);

    res.json(response);
  } catch (error) {
    next(error);
  }
});

// Get category tree
categoryRoutes.get('/tree', async (req, res, next) => {
  try {
    const cacheKey = 'categories:tree';
    
    const cached = await getCache<any>(cacheKey);
    if (cached) {
      return res.json(cached);
    }

    const categories = await prisma.category.findMany({
      include: {
        children: true,
      },
      orderBy: {
        name: 'asc',
      },
    });

    // Build tree structure
    const categoryMap = new Map();
    const rootCategories: any[] = [];

    // First pass: create map
    categories.forEach((cat) => {
      categoryMap.set(cat.id, {
        id: cat.id,
        name: cat.name,
        slug: cat.slug,
        imageUrl: cat.imageUrl,
        parentId: cat.parentId,
        children: [],
        createdAt: cat.createdAt.toISOString(),
        updatedAt: cat.updatedAt.toISOString(),
      });
    });

    // Second pass: build tree
    categories.forEach((cat) => {
      const category = categoryMap.get(cat.id);
      if (cat.parentId) {
        const parent = categoryMap.get(cat.parentId);
        if (parent) {
          parent.children.push(category);
        }
      } else {
        rootCategories.push(category);
      }
    });

    const response = { data: rootCategories };

    // Cache for 1 hour
    await setCache(cacheKey, response, 3600);

    res.json(response);
  } catch (error) {
    next(error);
  }
});

