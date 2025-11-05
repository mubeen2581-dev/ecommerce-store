import { Router } from 'express';
import { prisma } from '../../lib/prisma';
import { authenticate } from '../../middleware/auth';
import { requirePermission } from '../../middleware/rbac';
import { PERMISSIONS } from '../../lib/rbac';
import { CreateProductSchema, UpdateProductSchema, PaginationSchema } from '@ecommerce/types';
import { deleteCachePattern, CacheKeys } from '../../lib/redis';
import { z } from 'zod';

export const adminProductRoutes = Router();

// All admin product routes require authentication
adminProductRoutes.use(authenticate);

// Get all products (admin view - includes all statuses)
adminProductRoutes.get('/', requirePermission(PERMISSIONS.PRODUCTS_READ), async (req, res, next) => {
  try {
    const pagination = PaginationSchema.parse(req.query);
    const { status, search } = req.query;

    const where: any = {};

    if (status) {
      where.status = status;
    }

    if (search && typeof search === 'string' && search.trim()) {
      const searchTerm = search.trim();
      where.OR = [
        { title: { contains: searchTerm, mode: 'insensitive' } },
        { description: { contains: searchTerm, mode: 'insensitive' } },
        { slug: { contains: searchTerm, mode: 'insensitive' } },
      ];
    }

    const [products, total] = await Promise.all([
      prisma.product.findMany({
        where,
        include: {
          brand: true,
          images: {
            orderBy: { sort: 'asc' },
            take: 1,
          },
          variants: {
            take: 1,
          },
          categories: {
            include: {
              category: true,
            },
          },
        },
        orderBy: { createdAt: 'desc' },
        skip: (pagination.page - 1) * pagination.limit,
        take: pagination.limit,
      }),
      prisma.product.count({ where }),
    ]);

    res.json({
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
        categories: (p.categories || []).map((pc: any) => ({
          id: pc.category.id,
          name: pc.category.name,
          slug: pc.category.slug,
        })),
      })),
      pagination: {
        page: pagination.page,
        limit: pagination.limit,
        total,
        totalPages: Math.ceil(total / pagination.limit),
      },
    });
  } catch (error) {
    next(error);
  }
});

// Get single product (admin view)
adminProductRoutes.get('/:id', requirePermission(PERMISSIONS.PRODUCTS_READ), async (req, res, next) => {
  try {
    const { id } = req.params;

    const product = await prisma.product.findUnique({
      where: { id },
      include: {
        brand: true,
        images: {
          orderBy: { sort: 'asc' },
        },
        variants: {
          include: {
            inventory: true,
          },
        },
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

    res.json({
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
    });
  } catch (error) {
    next(error);
  }
});

// Create product
adminProductRoutes.post('/', requirePermission(PERMISSIONS.PRODUCTS_WRITE), async (req, res, next) => {
  try {
    const data = CreateProductSchema.parse(req.body);

    // Check if slug already exists
    const existingProduct = await prisma.product.findUnique({
      where: { slug: data.slug },
    });

    if (existingProduct) {
      return res.status(409).json({
        code: 'CONFLICT',
        message: 'Product with this slug already exists',
      });
    }

    // Create product with variants, images, and categories
    const { variants, categoryIds, images, brandId, ...productData } = data as any;

    // Get or create default warehouse (required for inventory)
    let defaultWarehouse = await prisma.warehouse.findFirst({
      where: { code: 'DEFAULT' },
    });

    if (!defaultWarehouse) {
      defaultWarehouse = await prisma.warehouse.create({
        data: {
          name: 'Default Warehouse',
          code: 'DEFAULT',
        },
      });
    }

    const product = await prisma.product.create({
      data: {
        title: productData.title,
        slug: productData.slug,
        description: productData.description || null,
        status: productData.status,
        seo: productData.seo || null,
        brand: brandId ? { connect: { id: brandId } } : undefined,
        variants: {
          create: variants.map((v: any) => ({
            sku: v.sku,
            barcode: v.barcode || null,
            priceMinor: v.priceMinor,
            currency: v.currency || 'USD',
            weight: v.weight || null,
            dimensions: v.dimensions || null,
            attributes: v.attributes || null,
            inventory: {
              create: {
                warehouseId: defaultWarehouse.id,
                onHand: 0,
                reserved: 0,
                safetyStock: 0,
              },
            },
          })),
        },
        images: images && images.length > 0
          ? {
              create: images.map((img: any, index: number) => ({
                url: img.url,
                alt: img.alt || null,
                sort: img.sort ?? index,
              })),
            }
          : undefined,
        categories: categoryIds && categoryIds.length > 0
          ? {
              create: categoryIds.map((categoryId: string) => ({
                category: {
                  connect: { id: categoryId },
                },
              })),
            }
          : undefined,
      },
      include: {
        brand: true,
        images: true,
        variants: {
          include: {
            inventory: true,
          },
        },
        categories: {
          include: {
            category: true,
          },
        },
      },
    });

    // Invalidate product caches
    await deleteCachePattern('products:*');
    await deleteCachePattern('search:*');
    await deleteCachePattern('autocomplete:*');

    res.status(201).json({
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
    });
  } catch (error) {
    console.error('Product creation error:', error);
    if (error instanceof z.ZodError) {
      return res.status(400).json({
        code: 'VALIDATION_ERROR',
        message: 'Invalid product data',
        errors: error.errors,
      });
    }
    // Log the actual error for debugging
    if (error instanceof Error) {
      console.error('Error details:', error.message);
      console.error('Stack:', error.stack);
    }
    next(error);
  }
});

// Update product
adminProductRoutes.put('/:id', requirePermission(PERMISSIONS.PRODUCTS_WRITE), async (req, res, next) => {
  try {
    const { id } = req.params;
    
    // Validate update data - use partial schema
    const data = UpdateProductSchema.parse(req.body);

    // Check if product exists
    const existingProduct = await prisma.product.findUnique({
      where: { id },
    });

    if (!existingProduct) {
      return res.status(404).json({
        code: 'NOT_FOUND',
        message: 'Product not found',
      });
    }

    // If slug is being updated, check for conflicts
    if (data.slug && data.slug !== existingProduct.slug) {
      const slugConflict = await prisma.product.findUnique({
        where: { slug: data.slug },
      });

      if (slugConflict) {
        return res.status(409).json({
          code: 'CONFLICT',
          message: 'Product with this slug already exists',
        });
      }
    }

    const { variants, categoryIds, images, brandId, ...productData } = data as any;

    // Build update data object with only provided fields
    const updateData: any = {};

    // Update top-level product fields only if provided
    if (productData.title !== undefined) updateData.title = productData.title;
    if (productData.slug !== undefined) updateData.slug = productData.slug;
    if (productData.description !== undefined) updateData.description = productData.description || null;
    if (productData.status !== undefined) updateData.status = productData.status;
    if (productData.seo !== undefined) updateData.seo = productData.seo || null;

    // Handle brand connection/disconnection
    if (brandId !== undefined) {
      if (brandId) {
        updateData.brand = { connect: { id: brandId } };
      } else {
        updateData.brand = { disconnect: true };
      }
    }

    // Handle variants if provided
    if (variants !== undefined && Array.isArray(variants)) {
      if (variants.length > 0) {
        // Get existing variants for this product
        const existingVariants = await prisma.productVariant.findMany({
          where: { productId: id },
          include: {
            _count: {
              select: {
                orderItems: true,
              },
            },
          },
        });

        // Get or create default warehouse (required for inventory)
        let defaultWarehouse = await prisma.warehouse.findFirst({
          where: { code: 'DEFAULT' },
        });

        if (!defaultWarehouse) {
          defaultWarehouse = await prisma.warehouse.create({
            data: {
              name: 'Default Warehouse',
              code: 'DEFAULT',
            },
          });
        }

        // Map existing variants by SKU for quick lookup
        const existingBySku = new Map(
          existingVariants.map((v) => [v.sku, v])
        );

        const variantsToCreate: any[] = [];
        const variantUpdatesToApply: Array<{ id: string; data: any }> = [];

        // Process each variant from the update
        for (const variantData of variants) {
          const existing = existingBySku.get(variantData.sku);
          
          if (existing) {
            // Update existing variant - will apply after product update
            variantUpdatesToApply.push({
              id: existing.id,
              data: {
                sku: variantData.sku,
                barcode: variantData.barcode || null,
                priceMinor: variantData.priceMinor,
                currency: variantData.currency || 'USD',
                weight: variantData.weight || null,
                dimensions: variantData.dimensions || null,
                attributes: variantData.attributes || null,
              },
            });
          } else {
            // Create new variant
            variantsToCreate.push({
              sku: variantData.sku,
              barcode: variantData.barcode || null,
              priceMinor: variantData.priceMinor,
              currency: variantData.currency || 'USD',
              weight: variantData.weight || null,
              dimensions: variantData.dimensions || null,
              attributes: variantData.attributes || null,
              inventory: {
                create: {
                  warehouseId: defaultWarehouse.id,
                  onHand: 0,
                  reserved: 0,
                  safetyStock: 0,
                },
              },
            });
          }
        }

        // Find variants to delete (not in update list and have no order items)
        const skusToKeep = new Set(variants.map((v: any) => v.sku));
        const variantsToDelete = existingVariants.filter(
          (v) => !skusToKeep.has(v.sku) && v._count.orderItems === 0
        );

        // Build Prisma update structure
        const variantUpdates: any = {};

        if (variantsToDelete.length > 0) {
          variantUpdates.deleteMany = {
            id: {
              in: variantsToDelete.map((v) => v.id),
            },
          };
        }

        if (variantsToCreate.length > 0) {
          variantUpdates.create = variantsToCreate;
        }

        if (Object.keys(variantUpdates).length > 0) {
          updateData.variants = variantUpdates;
        }

        // Update existing variants separately (after product update)
        if (variantUpdatesToApply.length > 0) {
          // Store for later update
          (updateData as any)._variantUpdates = variantUpdatesToApply;
        }
      } else {
        // Empty array - try to delete variants that aren't in orders
        const existingVariants = await prisma.productVariant.findMany({
          where: {
            productId: id,
            orderItems: {
              none: {},
            },
          },
        });

        if (existingVariants.length > 0) {
          updateData.variants = {
            deleteMany: {
              id: {
                in: existingVariants.map((v) => v.id),
              },
            },
          };
        }
      }
    }

    // Handle images only if provided
    if (images !== undefined) {
      if (images.length > 0) {
        updateData.images = {
          deleteMany: {},
          create: images.map((img: any, index: number) => ({
            url: img.url,
            alt: img.alt || null,
            sort: img.sort ?? index,
          })),
        };
      } else {
        // If empty array, delete all images
        updateData.images = {
          deleteMany: {},
        };
      }
    }

    // Handle categories only if provided
    if (categoryIds !== undefined) {
      if (categoryIds.length > 0) {
        updateData.categories = {
          deleteMany: {},
          create: categoryIds.map((categoryId: string) => ({
            category: {
              connect: { id: categoryId },
            },
          })),
        };
      } else {
        // If empty array, delete all categories
        updateData.categories = {
          deleteMany: {},
        };
      }
    }

    // Store variant updates to apply separately
    const variantUpdates = (updateData as any)._variantUpdates || [];
    delete (updateData as any)._variantUpdates;

    // Update product
    const product = await prisma.product.update({
      where: { id },
      data: updateData,
      include: {
        brand: true,
        images: {
          orderBy: { sort: 'asc' },
        },
        variants: {
          include: {
            inventory: true,
          },
        },
        categories: {
          include: {
            category: true,
          },
        },
      },
    });

    // Update existing variants separately (if any)
    if (variantUpdates.length > 0) {
      await Promise.all(
        variantUpdates.map((update: { id: string; data: any }) =>
          prisma.productVariant.update({
            where: { id: update.id },
            data: update.data,
          })
        )
      );

      // Reload product with updated variants
      const updatedProduct = await prisma.product.findUnique({
        where: { id },
        include: {
          brand: true,
          images: {
            orderBy: { sort: 'asc' },
          },
          variants: {
            include: {
              inventory: true,
            },
          },
          categories: {
            include: {
              category: true,
            },
          },
        },
      });

      // Invalidate product caches
      await deleteCachePattern('products:*');
      await deleteCachePattern('search:*');
      await deleteCachePattern('autocomplete:*');
      if (product.slug) {
        await deleteCachePattern(`product:${product.slug}`);
      }
      await deleteCachePattern(`product:${id}`);

      if (updatedProduct) {
        return res.json({
          ...updatedProduct,
          createdAt: updatedProduct.createdAt.toISOString(),
          updatedAt: updatedProduct.updatedAt.toISOString(),
          variants: updatedProduct.variants.map((v) => ({
            ...v,
            createdAt: v.createdAt.toISOString(),
            updatedAt: v.updatedAt.toISOString(),
          })),
          images: updatedProduct.images.map((img) => ({
            ...img,
            createdAt: img.createdAt.toISOString(),
          })),
          categories: updatedProduct.categories.map((pc) => ({
            id: pc.category.id,
            name: pc.category.name,
            slug: pc.category.slug,
          })),
        });
      }
    }

    // Invalidate product caches (for main update response)
    await deleteCachePattern('products:*');
    await deleteCachePattern('search:*');
    await deleteCachePattern('autocomplete:*');
    if (product.slug) {
      await deleteCachePattern(`product:${product.slug}`);
    }
    await deleteCachePattern(`product:${id}`);

    res.json({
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
    });
} catch (error) {
  console.error('Product update error:', error);
  if (error instanceof z.ZodError) {
    console.error('Validation errors:', JSON.stringify(error.errors, null, 2));
    console.error('Received data:', JSON.stringify(req.body, null, 2));
    return res.status(400).json({
      code: 'VALIDATION_ERROR',
      message: 'Invalid product data',
      errors: error.errors,
    });
  }
  // Log the actual error for debugging
  if (error instanceof Error) {
    console.error('Error details:', error.message);
    console.error('Stack:', error.stack);
  }
  next(error);
}
});

// Delete product
adminProductRoutes.delete('/:id', requirePermission(PERMISSIONS.PRODUCTS_DELETE), async (req, res, next) => {
  try {
    const { id } = req.params;

    const product = await prisma.product.findUnique({
      where: { id },
    });

    if (!product) {
      return res.status(404).json({
        code: 'NOT_FOUND',
        message: 'Product not found',
      });
    }

    await prisma.product.delete({
      where: { id },
    });

    // Invalidate product caches
    await deleteCachePattern('products:*');
    await deleteCachePattern('search:*');
    await deleteCachePattern('autocomplete:*');
    if (product.slug) {
      await deleteCachePattern(`product:${product.slug}`);
    }
    await deleteCachePattern(`product:${id}`);

    res.status(204).send();
  } catch (error) {
    next(error);
  }
});

