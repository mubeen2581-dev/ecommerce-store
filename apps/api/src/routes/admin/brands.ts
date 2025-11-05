import { Router } from 'express';
import { prisma } from '../../lib/prisma';
import { authenticate } from '../../middleware/auth';
import { requirePermission } from '../../middleware/rbac';
import { PERMISSIONS } from '../../lib/rbac';
import { CreateBrandSchema, UpdateBrandSchema } from '@ecommerce/types';
import { z } from 'zod';

export const adminBrandRoutes = Router();

// All admin brand routes require authentication
adminBrandRoutes.use(authenticate);

// Get all brands
adminBrandRoutes.get('/', requirePermission(PERMISSIONS.PRODUCTS_READ), async (req, res, next) => {
  try {
    const brands = await prisma.brand.findMany({
      include: {
        _count: {
          select: {
            products: true,
          },
        },
      },
      orderBy: { name: 'asc' },
    });

    res.json({
      data: brands.map((b: any) => ({
        id: b.id,
        name: b.name,
        slug: b.slug,
        productCount: b._count.products,
        createdAt: b.createdAt.toISOString(),
        updatedAt: b.updatedAt.toISOString(),
      })),
    });
  } catch (error) {
    next(error);
  }
});

// Get single brand
adminBrandRoutes.get('/:id', requirePermission(PERMISSIONS.PRODUCTS_READ), async (req, res, next) => {
  try {
    const { id } = req.params;

    const brand = await prisma.brand.findUnique({
      where: { id },
      include: {
        _count: {
          select: {
            products: true,
          },
        },
      },
    });

    if (!brand) {
      return res.status(404).json({
        code: 'NOT_FOUND',
        message: 'Brand not found',
      });
    }

    res.json({
      id: brand.id,
      name: brand.name,
      slug: brand.slug,
      productCount: (brand as any)._count.products,
      createdAt: brand.createdAt.toISOString(),
      updatedAt: brand.updatedAt.toISOString(),
    });
  } catch (error) {
    next(error);
  }
});

// Create brand
adminBrandRoutes.post('/', requirePermission(PERMISSIONS.PRODUCTS_WRITE), async (req, res, next) => {
  try {
    const data = CreateBrandSchema.parse(req.body);

    // Check if slug already exists
    const existingBrand = await prisma.brand.findUnique({
      where: { slug: data.slug },
    });

    if (existingBrand) {
      return res.status(409).json({
        code: 'CONFLICT',
        message: 'Brand with this slug already exists',
      });
    }

    const brand = await prisma.brand.create({
      data: {
        name: data.name,
        slug: data.slug,
      },
    });

    res.status(201).json({
      id: brand.id,
      name: brand.name,
      slug: brand.slug,
      productCount: 0,
      createdAt: brand.createdAt.toISOString(),
      updatedAt: brand.updatedAt.toISOString(),
    });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return res.status(400).json({
        code: 'VALIDATION_ERROR',
        message: 'Invalid brand data',
        errors: error.errors,
      });
    }
    next(error);
  }
});

// Update brand
adminBrandRoutes.put('/:id', requirePermission(PERMISSIONS.PRODUCTS_WRITE), async (req, res, next) => {
  try {
    const { id } = req.params;
    const data = UpdateBrandSchema.parse(req.body);

    // Check if brand exists
    const existingBrand = await prisma.brand.findUnique({
      where: { id },
    });

    if (!existingBrand) {
      return res.status(404).json({
        code: 'NOT_FOUND',
        message: 'Brand not found',
      });
    }

    // If slug is being updated, check for conflicts
    if (data.slug && data.slug !== existingBrand.slug) {
      const slugConflict = await prisma.brand.findUnique({
        where: { slug: data.slug },
      });

      if (slugConflict) {
        return res.status(409).json({
          code: 'CONFLICT',
          message: 'Brand with this slug already exists',
        });
      }
    }

    const brand = await prisma.brand.update({
      where: { id },
      data: {
        name: data.name,
        slug: data.slug,
      },
      include: {
        _count: {
          select: {
            products: true,
          },
        },
      },
    });

    res.json({
      id: brand.id,
      name: brand.name,
      slug: brand.slug,
      productCount: (brand as any)._count.products,
      createdAt: brand.createdAt.toISOString(),
      updatedAt: brand.updatedAt.toISOString(),
    });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return res.status(400).json({
        code: 'VALIDATION_ERROR',
        message: 'Invalid brand data',
        errors: error.errors,
      });
    }
    next(error);
  }
});

// Delete brand
adminBrandRoutes.delete('/:id', requirePermission(PERMISSIONS.PRODUCTS_DELETE), async (req, res, next) => {
  try {
    const { id } = req.params;

    const brand = await prisma.brand.findUnique({
      where: { id },
      include: {
        _count: {
          select: {
            products: true,
          },
        },
      },
    });

    if (!brand) {
      return res.status(404).json({
        code: 'NOT_FOUND',
        message: 'Brand not found',
      });
    }

    const productCount = (brand as any)._count.products;
    if (productCount > 0) {
      return res.status(409).json({
        code: 'CONFLICT',
        message: 'Cannot delete brand with associated products',
      });
    }

    await prisma.brand.delete({
      where: { id },
    });

    res.status(204).send();
  } catch (error) {
    next(error);
  }
});

