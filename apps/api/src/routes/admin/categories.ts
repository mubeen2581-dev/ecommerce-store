import { Router } from 'express';
import { prisma } from '../../lib/prisma';
import { authenticate } from '../../middleware/auth';
import { requirePermission } from '../../middleware/rbac';
import { PERMISSIONS } from '../../lib/rbac';
import { CreateCategorySchema, UpdateCategorySchema, PaginationSchema } from '@ecommerce/types';
import { deleteCachePattern } from '../../lib/redis';
import { z } from 'zod';

export const adminCategoryRoutes = Router();

// All admin category routes require authentication
adminCategoryRoutes.use(authenticate);

// Get all categories
adminCategoryRoutes.get('/', requirePermission(PERMISSIONS.PRODUCTS_READ), async (req, res, next) => {
  try {
    const categories = await prisma.category.findMany({
      include: {
        parent: true,
        children: true,
        _count: {
          select: {
            products: true,
          },
        },
      },
      orderBy: { name: 'asc' },
    });

    res.json({
      data: categories.map((c: any) => ({
        id: c.id,
        name: c.name,
        slug: c.slug,
        imageUrl: c.imageUrl,
        parentId: c.parentId,
        parent: c.parent
          ? {
              id: c.parent.id,
              name: c.parent.name,
              slug: c.parent.slug,
            }
          : null,
        children: c.children.map((child: any) => ({
          id: child.id,
          name: child.name,
          slug: child.slug,
        })),
        productCount: c._count.products,
        createdAt: c.createdAt.toISOString(),
        updatedAt: c.updatedAt.toISOString(),
      })),
    });
  } catch (error) {
    next(error);
  }
});

// Get single category
adminCategoryRoutes.get('/:id', requirePermission(PERMISSIONS.PRODUCTS_READ), async (req, res, next) => {
  try {
    const { id } = req.params;

    const category = await prisma.category.findUnique({
      where: { id },
      include: {
        parent: true,
        children: true,
        _count: {
          select: {
            products: true,
          },
        },
      },
    });

    if (!category) {
      return res.status(404).json({
        code: 'NOT_FOUND',
        message: 'Category not found',
      });
    }

    res.json({
      id: category.id,
      name: category.name,
      slug: category.slug,
      imageUrl: category.imageUrl,
      parentId: category.parentId,
      parent: category.parent
        ? {
            id: category.parent.id,
            name: category.parent.name,
            slug: category.parent.slug,
          }
        : null,
      children: (category as any).children.map((child: any) => ({
        id: child.id,
        name: child.name,
        slug: child.slug,
      })),
      productCount: (category as any)._count.products,
      createdAt: category.createdAt.toISOString(),
      updatedAt: category.updatedAt.toISOString(),
    });
  } catch (error) {
    next(error);
  }
});

// Create category
adminCategoryRoutes.post('/', requirePermission(PERMISSIONS.PRODUCTS_WRITE), async (req, res, next) => {
  try {
    const data = CreateCategorySchema.parse(req.body);

    // Check if slug already exists
    const existingCategory = await prisma.category.findUnique({
      where: { slug: data.slug },
    });

    if (existingCategory) {
      return res.status(409).json({
        code: 'CONFLICT',
        message: 'Category with this slug already exists',
      });
    }

    // Validate parent exists if provided
    if (data.parentId) {
      const parent = await prisma.category.findUnique({
        where: { id: data.parentId },
      });

      if (!parent) {
        return res.status(404).json({
          code: 'NOT_FOUND',
          message: 'Parent category not found',
        });
      }
    }

    const category = await prisma.category.create({
      data: {
        name: data.name,
        slug: data.slug,
        imageUrl: data.imageUrl || null,
        parentId: data.parentId || null,
      },
      include: {
        parent: true,
        children: true,
      },
    });

    // Invalidate category caches
    await deleteCachePattern('categories*');

    res.status(201).json({
      id: category.id,
      name: category.name,
      slug: category.slug,
      imageUrl: category.imageUrl,
      parentId: category.parentId,
      parent: category.parent
        ? {
            id: category.parent.id,
            name: category.parent.name,
            slug: category.parent.slug,
          }
        : null,
      children: [],
      createdAt: category.createdAt.toISOString(),
      updatedAt: category.updatedAt.toISOString(),
    });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return res.status(400).json({
        code: 'VALIDATION_ERROR',
        message: 'Invalid category data',
        errors: error.errors,
      });
    }
    next(error);
  }
});

// Update category
adminCategoryRoutes.put('/:id', requirePermission(PERMISSIONS.PRODUCTS_WRITE), async (req, res, next) => {
  try {
    const { id } = req.params;
    const data = UpdateCategorySchema.parse(req.body);

    // Check if category exists
    const existingCategory = await prisma.category.findUnique({
      where: { id },
    });

    if (!existingCategory) {
      return res.status(404).json({
        code: 'NOT_FOUND',
        message: 'Category not found',
      });
    }

    // If slug is being updated, check for conflicts
    if (data.slug && data.slug !== existingCategory.slug) {
      const slugConflict = await prisma.category.findUnique({
        where: { slug: data.slug },
      });

      if (slugConflict) {
        return res.status(409).json({
          code: 'CONFLICT',
          message: 'Category with this slug already exists',
        });
      }
    }

    // Validate parent exists if provided (and prevent circular references)
    if (data.parentId) {
      if (data.parentId === id) {
        return res.status(400).json({
          code: 'VALIDATION_ERROR',
          message: 'Category cannot be its own parent',
        });
      }

      const parent = await prisma.category.findUnique({
        where: { id: data.parentId },
      });

      if (!parent) {
        return res.status(404).json({
          code: 'NOT_FOUND',
          message: 'Parent category not found',
        });
      }

      // Check for circular reference (parent cannot be a descendant of this category)
      const isDescendant = await checkCategoryDescendant(id, data.parentId);
      if (isDescendant) {
        return res.status(400).json({
          code: 'VALIDATION_ERROR',
          message: 'Cannot set parent: would create circular reference',
        });
      }
    }

    const updateData: any = {};
    if (data.name !== undefined) updateData.name = data.name;
    if (data.slug !== undefined) updateData.slug = data.slug;
    if (data.imageUrl !== undefined) updateData.imageUrl = data.imageUrl || null;
    if (data.parentId !== undefined) updateData.parentId = data.parentId || null;

    const category = await prisma.category.update({
      where: { id },
      data: updateData,
      include: {
        parent: true,
        children: true,
      },
    });

    // Invalidate category caches
    await deleteCachePattern('categories*');

    res.json({
      id: category.id,
      name: category.name,
      slug: category.slug,
      imageUrl: category.imageUrl,
      parentId: category.parentId,
      parent: category.parent
        ? {
            id: category.parent.id,
            name: category.parent.name,
            slug: category.parent.slug,
          }
        : null,
      children: (category as any).children.map((child: any) => ({
        id: child.id,
        name: child.name,
        slug: child.slug,
      })),
      createdAt: category.createdAt.toISOString(),
      updatedAt: category.updatedAt.toISOString(),
    });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return res.status(400).json({
        code: 'VALIDATION_ERROR',
        message: 'Invalid category data',
        errors: error.errors,
      });
    }
    next(error);
  }
});

// Delete category
adminCategoryRoutes.delete('/:id', requirePermission(PERMISSIONS.PRODUCTS_DELETE), async (req, res, next) => {
  try {
    const { id } = req.params;

    const category = await prisma.category.findUnique({
      where: { id },
      include: {
        _count: {
          select: {
            products: true,
            children: true,
          },
        },
      },
    });

    if (!category) {
      return res.status(404).json({
        code: 'NOT_FOUND',
        message: 'Category not found',
      });
    }

    const counts = (category as any)._count;
    if (counts.products > 0 || counts.children > 0) {
      return res.status(409).json({
        code: 'CONFLICT',
        message: 'Cannot delete category with associated products or child categories',
      });
    }

    await prisma.category.delete({
      where: { id },
    });

    // Invalidate category caches
    await deleteCachePattern('categories*');

    res.status(204).send();
  } catch (error) {
    next(error);
  }
});

// Helper function to check if a category is a descendant of another
async function checkCategoryDescendant(ancestorId: string, descendantId: string): Promise<boolean> {
  const category = await prisma.category.findUnique({
    where: { id: descendantId },
    include: {
      parent: true,
    },
  });

  if (!category || !category.parentId) {
    return false;
  }

  if (category.parentId === ancestorId) {
    return true;
  }

  return checkCategoryDescendant(ancestorId, category.parentId);
}

