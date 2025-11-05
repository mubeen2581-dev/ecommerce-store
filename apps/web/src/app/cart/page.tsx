'use client';

import Link from 'next/link';
import Image from 'next/image';
import { useCart } from '@/contexts/cart-context';
import { Button } from '@ecommerce/ui';
import { useState } from 'react';

export default function CartPage() {
  const { cart, isLoading, updateItem, removeItem } = useCart();
  const [updatingItems, setUpdatingItems] = useState<Set<string>>(new Set());

  if (isLoading) {
    return (
      <div className="container mx-auto px-4 py-12">
        <div className="text-center">Loading cart...</div>
      </div>
    );
  }

  const items = cart?.items || [];
  const subtotal = items.reduce(
    (sum, item) => sum + item.unitPriceMinor * item.quantity,
    0
  );
  const total = subtotal; // No tax/shipping for now

  const handleQuantityChange = async (itemId: string, newQuantity: number) => {
    if (newQuantity < 1) return;
    setUpdatingItems((prev) => new Set(prev).add(itemId));
    try {
      await updateItem(itemId, newQuantity);
    } finally {
      setUpdatingItems((prev) => {
        const next = new Set(prev);
        next.delete(itemId);
        return next;
      });
    }
  };

  const handleRemove = async (itemId: string) => {
    setUpdatingItems((prev) => new Set(prev).add(itemId));
    try {
      await removeItem(itemId);
    } finally {
      setUpdatingItems((prev) => {
        const next = new Set(prev);
        next.delete(itemId);
        return next;
      });
    }
  };

  return (
    <div className="container mx-auto px-4 py-12">
      <h1 className="text-3xl font-bold mb-8">Shopping Cart</h1>
      {items.length === 0 ? (
        <div className="text-center py-12">
          <p className="text-muted-foreground mb-4">Your cart is empty</p>
          <Link href="/products">
            <Button>Continue Shopping</Button>
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          <div className="lg:col-span-2 space-y-4">
            {items.map((item) => {
              const isUpdating = updatingItems.has(item.id);
              const product = item.variant?.product;
              const image = product?.images?.[0];

              return (
                <div
                  key={item.id}
                  className="border rounded-lg p-4 flex gap-4"
                >
                  {image && (
                    <Link href={`/products/${product.slug}`}>
                      <Image
                        src={image.url}
                        alt={image.alt || product.title}
                        width={120}
                        height={120}
                        className="w-24 h-24 object-cover rounded"
                        unoptimized={image.url.includes('via.placeholder.com') || image.url.includes('unsplash.com')}
                      />
                    </Link>
                  )}
                  <div className="flex-1">
                    <Link
                      href={`/products/${product?.slug}`}
                      className="font-semibold hover:underline"
                    >
                      {product?.title}
                    </Link>
                    <p className="text-sm text-muted-foreground">
                      SKU: {item.variant?.sku}
                    </p>
                    <div className="flex items-center gap-4 mt-4">
                      <div className="flex items-center gap-2">
                        <label className="text-sm">Quantity:</label>
                        <div className="flex items-center border rounded">
                          <button
                            type="button"
                            onClick={() =>
                              handleQuantityChange(item.id, item.quantity - 1)
                            }
                            disabled={isUpdating || item.quantity <= 1}
                            className="px-3 py-1 disabled:opacity-50"
                          >
                            -
                          </button>
                          <span className="px-4 py-1 min-w-[3rem] text-center">
                            {item.quantity}
                          </span>
                          <button
                            type="button"
                            onClick={() =>
                              handleQuantityChange(item.id, item.quantity + 1)
                            }
                            disabled={isUpdating}
                            className="px-3 py-1 disabled:opacity-50"
                          >
                            +
                          </button>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleRemove(item.id)}
                        disabled={isUpdating}
                        className="text-sm text-destructive hover:underline disabled:opacity-50"
                      >
                        Remove
                      </button>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="font-bold">
                      ${((item.unitPriceMinor * item.quantity) / 100).toFixed(2)}
                    </p>
                    <p className="text-sm text-muted-foreground">
                      ${(item.unitPriceMinor / 100).toFixed(2)} each
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
          <div className="lg:col-span-1">
            <div className="border rounded-lg p-6 sticky top-4">
              <h2 className="text-xl font-semibold mb-4">Order Summary</h2>
              <div className="space-y-2 mb-4">
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Subtotal</span>
                  <span>${(subtotal / 100).toFixed(2)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Tax</span>
                  <span>$0.00</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Shipping</span>
                  <span>$0.00</span>
                </div>
                <div className="border-t pt-2 mt-2 flex justify-between text-lg font-bold">
                  <span>Total</span>
                  <span>${(total / 100).toFixed(2)}</span>
                </div>
              </div>
              <Link href="/checkout" className="block">
                <Button className="w-full" size="lg">
                  Proceed to Checkout
                </Button>
              </Link>
              <Link href="/products" className="block mt-2">
                <Button variant="outline" className="w-full">
                  Continue Shopping
                </Button>
              </Link>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

