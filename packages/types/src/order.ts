import { z } from 'zod';

export const OrderItemSchema = z.object({
  id: z.string(),
  orderId: z.string(),
  variantId: z.string(),
  quantity: z.number().int().positive(),
  unitPriceMinor: z.number().int().nonnegative(),
  taxMinor: z.number().int().nonnegative(),
  discountMinor: z.number().int().nonnegative(),
  totalMinor: z.number().int().nonnegative(),
});

export const OrderSchema = z.object({
  id: z.string(),
  userId: z.string().nullable(),
  email: z.string().email(),
  status: z.enum([
    'pending',
    'confirmed',
    'processing',
    'shipped',
    'delivered',
    'cancelled',
    'refunded',
  ]),
  currency: z.string().length(3),
  totals: z.object({
    subtotalMinor: z.number().int().nonnegative(),
    taxMinor: z.number().int().nonnegative(),
    discountMinor: z.number().int().nonnegative(),
    shippingMinor: z.number().int().nonnegative(),
    totalMinor: z.number().int().nonnegative(),
  }),
  shippingAddress: z.object({
    line1: z.string(),
    line2: z.string().nullable(),
    city: z.string(),
    region: z.string(),
    zip: z.string(),
    country: z.string(),
  }),
  billingAddress: z
    .object({
      line1: z.string(),
      line2: z.string().nullable(),
      city: z.string(),
      region: z.string(),
      zip: z.string(),
      country: z.string(),
    })
    .nullable(),
  items: z.array(OrderItemSchema).optional(),
  placedAt: z.string().datetime(),
  createdAt: z.string().datetime(),
});

export const CreateOrderSchema = z.object({
  shippingAddressId: z.string().optional(),
  billingAddressId: z.string().optional(),
  shippingAddress: z
    .object({
      line1: z.string().min(1),
      line2: z.string().optional().nullable(),
      city: z.string().min(1),
      region: z.string().min(1),
      zip: z.string().min(1),
      country: z.string().length(2).default('US'),
    })
    .optional(),
  billingAddress: z
    .object({
      line1: z.string().min(1),
      line2: z.string().optional().nullable(),
      city: z.string().min(1),
      region: z.string().min(1),
      zip: z.string().min(1),
      country: z.string().length(2).default('US'),
    })
    .optional(),
  email: z.string().email().optional(), // Optional if user is logged in
});

export type Order = z.infer<typeof OrderSchema>;
export type OrderItem = z.infer<typeof OrderItemSchema>;
export type CreateOrderInput = z.infer<typeof CreateOrderSchema>;

