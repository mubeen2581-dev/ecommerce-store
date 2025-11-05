import { z } from 'zod';

export const ProductVariantSchema = z.object({
  id: z.string(),
  productId: z.string(),
  sku: z.string(),
  barcode: z.string().nullable(),
  priceMinor: z.number().int().nonnegative(),
  currency: z.string().length(3),
  weight: z.number().nonnegative().nullable(),
  dimensions: z
    .object({
      width: z.number().nonnegative(),
      height: z.number().nonnegative(),
      length: z.number().nonnegative(),
    })
    .nullable(),
  attributes: z.record(z.unknown()).nullable(),
  inventory: z
    .object({
      onHand: z.number().int().nonnegative(),
      reserved: z.number().int().nonnegative(),
      available: z.number().int().nonnegative(),
    })
    .optional(),
});

export const ProductImageSchema = z.object({
  id: z.string(),
  productId: z.string(),
  variantId: z.string().nullable(),
  url: z.string().url(),
  alt: z.string().nullable(),
  sort: z.number().int().nonnegative(),
});

export const ProductSchema = z.object({
  id: z.string(),
  title: z.string(),
  slug: z.string(),
  description: z.string().nullable(),
  brandId: z.string().nullable(),
  status: z.enum(['draft', 'published', 'archived']),
  seo: z
    .object({
      title: z.string().nullable(),
      description: z.string().nullable(),
    })
    .nullable(),
  variants: z.array(ProductVariantSchema).optional(),
  images: z.array(ProductImageSchema).optional(),
  categories: z.array(z.object({ id: z.string(), name: z.string(), slug: z.string() })).optional(),
  createdAt: z.string().datetime(),
  updatedAt: z.string().datetime(),
});

export const CreateProductSchema = z.object({
  title: z.string().min(3),
  slug: z.string().regex(/^[a-z0-9-]+$/),
  description: z.string().min(10).optional(),
  brandId: z.string().optional(),
  status: z.enum(['draft', 'published', 'archived']).default('draft'),
  seo: z
    .object({
      title: z.string().optional(),
      description: z.string().optional(),
    })
    .optional(),
  variants: z
    .array(
      z.object({
        sku: z.string().min(1),
        barcode: z.string().optional(),
        priceMinor: z.number().int().positive(),
        currency: z.string().length(3),
        weight: z.number().nonnegative().optional(),
        dimensions: z
          .object({
            width: z.number().nonnegative(),
            height: z.number().nonnegative(),
            length: z.number().nonnegative(),
          })
          .optional(),
        attributes: z.record(z.unknown()).optional(),
      })
    )
    .min(1),
  images: z
    .array(
      z.object({
        url: z.string().url(),
        alt: z.string().optional(),
        sort: z.number().int().nonnegative().optional(),
      })
    )
    .optional(),
  categoryIds: z.array(z.string()).optional(),
});

// Custom update schema - allows partial updates and empty arrays
export const UpdateProductSchema = z.object({
  title: z.string().min(3).optional(),
  slug: z.string().regex(/^[a-z0-9-]+$/).optional(),
  description: z.string().optional().nullable(), // No min length for updates
  brandId: z.string().optional().nullable(),
  status: z.enum(['draft', 'published', 'archived']).optional(),
  seo: z
    .object({
      title: z.string().optional(),
      description: z.string().optional(),
    })
    .optional()
    .nullable(),
  variants: z
    .array(
      z.object({
        sku: z.string().min(1),
        barcode: z.string().optional(),
        priceMinor: z.number().int().positive(),
        currency: z.string().length(3),
        weight: z.number().nonnegative().optional(),
        dimensions: z
          .object({
            width: z.number().nonnegative(),
            height: z.number().nonnegative(),
            length: z.number().nonnegative(),
          })
          .optional(),
        attributes: z.record(z.unknown()).optional(),
      })
    )
    .refine(
      (arr) => arr.length === 0 || arr.length >= 1,
      { message: 'If variants are provided and not empty, at least one valid variant is required' }
    )
    .optional(), // Allow undefined, empty array, or array with items
  images: z
    .array(
      z.object({
        url: z.string().url(),
        alt: z.string().optional(),
        sort: z.number().int().nonnegative().optional(),
      })
    )
    .optional(), // Can be empty array or not provided
  categoryIds: z.array(z.string()).optional(), // Can be empty array or not provided
});

export const ProductFiltersSchema = z.object({
  query: z.string().optional(),
  category: z.string().optional(),
  collection: z.string().optional(),
  brand: z.string().optional(),
  minPrice: z.coerce.number().int().nonnegative().optional(),
  maxPrice: z.coerce.number().int().nonnegative().optional(),
  sort: z.enum(['price-asc', 'price-desc', 'newest', 'rating']).default('newest'),
});

export type Product = z.infer<typeof ProductSchema>;
export type ProductVariant = z.infer<typeof ProductVariantSchema>;
export type ProductImage = z.infer<typeof ProductImageSchema>;
export type CreateProductInput = z.infer<typeof CreateProductSchema>;
export type UpdateProductInput = z.infer<typeof UpdateProductSchema>;
export type ProductFilters = z.infer<typeof ProductFiltersSchema>;

