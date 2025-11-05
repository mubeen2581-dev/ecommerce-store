import { z } from 'zod';

export const CartItemSchema = z.object({
  id: z.string(),
  cartId: z.string(),
  variantId: z.string(),
  quantity: z.number().int().positive(),
  unitPriceMinor: z.number().int().nonnegative(),
  variant: z
    .object({
      id: z.string(),
      sku: z.string(),
      product: z.object({
        id: z.string(),
        title: z.string(),
        slug: z.string(),
        images: z
          .array(
            z.object({
              url: z.string().url(),
              alt: z.string().nullable(),
            })
          )
          .optional(),
      }),
    })
    .optional(),
});

export const CartSchema = z.object({
  id: z.string(),
  userId: z.string().nullable(),
  sessionKey: z.string().nullable(),
  currency: z.string().length(3),
  items: z.array(CartItemSchema).optional(),
  totals: z
    .object({
      subtotalMinor: z.number().int().nonnegative(),
      taxMinor: z.number().int().nonnegative(),
      discountMinor: z.number().int().nonnegative(),
      shippingMinor: z.number().int().nonnegative(),
      totalMinor: z.number().int().nonnegative(),
    })
    .optional(),
  lastActivityAt: z.string().datetime(),
});

export const AddCartItemSchema = z.object({
  variantId: z.string(),
  quantity: z.number().int().positive().default(1),
});

export const UpdateCartItemSchema = z.object({
  quantity: z.number().int().positive(),
});

export type Cart = z.infer<typeof CartSchema>;
export type CartItem = z.infer<typeof CartItemSchema>;
export type AddCartItemInput = z.infer<typeof AddCartItemSchema>;
export type UpdateCartItemInput = z.infer<typeof UpdateCartItemSchema>;

