'use client';

import { useEffect, useState, Suspense } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import { useQuery } from '@tanstack/react-query';
import { api } from '@/lib/api';
import { Button } from '@ecommerce/ui';
import Link from 'next/link';
import Image from 'next/image';

function OrderConfirmationContent() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const orderId = searchParams.get('orderId');
  const [orderData, setOrderData] = useState<any>(null);

  // Since we just created the order, we'll store it in sessionStorage or fetch it
  useEffect(() => {
    if (orderId) {
      // Try to get order from sessionStorage first (from checkout redirect)
      const storedOrder = sessionStorage.getItem(`order_${orderId}`);
      if (storedOrder) {
        setOrderData(JSON.parse(storedOrder));
        sessionStorage.removeItem(`order_${orderId}`);
      }
    }
  }, [orderId]);

  if (!orderId && !orderData) {
    return (
      <div className="container mx-auto px-4 py-12">
        <div className="text-center">
          <h1 className="text-2xl font-bold mb-4">Order Not Found</h1>
          <p className="text-muted-foreground mb-4">
            We couldn&apos;t find your order. Please check your email for order confirmation.
          </p>
          <Link href="/products">
            <Button>Continue Shopping</Button>
          </Link>
        </div>
      </div>
    );
  }

  if (!orderData) {
    return (
      <div className="container mx-auto px-4 py-12">
        <div className="text-center">Loading order details...</div>
      </div>
    );
  }

  const order = orderData;
  const totals = order.totals || {};
  const items = order.items || [];

  return (
    <div className="container mx-auto px-4 py-12">
      <div className="max-w-3xl mx-auto">
        {/* Success Message */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-green-100 mb-4">
            <svg
              className="w-8 h-8 text-green-600"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M5 13l4 4L19 7"
              />
            </svg>
          </div>
          <h1 className="text-3xl font-bold mb-2">Order Confirmed!</h1>
          <p className="text-muted-foreground">
            Thank you for your order. We&apos;ve sent a confirmation email to{' '}
            <span className="font-semibold">{order.email}</span>
          </p>
        </div>

        {/* Order Details */}
        <div className="border rounded-lg p-6 mb-6">
          <div className="flex justify-between items-start mb-4">
            <div>
              <h2 className="text-xl font-semibold mb-1">Order #{order.id.slice(-8).toUpperCase()}</h2>
              <p className="text-sm text-muted-foreground">
                Placed on {new Date(order.placedAt || order.createdAt).toLocaleDateString('en-US', {
                  year: 'numeric',
                  month: 'long',
                  day: 'numeric',
                  hour: '2-digit',
                  minute: '2-digit',
                })}
              </p>
            </div>
            <div className="text-right">
              <p className="text-sm text-muted-foreground">Status</p>
              <p className="font-semibold capitalize">{order.status}</p>
            </div>
          </div>

          {/* Order Items */}
          <div className="border-t pt-4 mb-4">
            <h3 className="font-semibold mb-3">Order Items</h3>
            <div className="space-y-3">
              {items.map((item: any) => {
                const product = item.variant?.product;
                const image = product?.images?.[0];

                return (
                  <div key={item.id} className="flex gap-4">
                    {image && (
                      <Image
                        src={image.url}
                        alt={image.alt || product?.title || 'Product'}
                        width={80}
                        height={80}
                        className="w-20 h-20 object-cover rounded"
                        unoptimized={image.url.includes('via.placeholder.com') || image.url.includes('unsplash.com')}
                      />
                    )}
                    <div className="flex-1">
                      <p className="font-medium">{product?.title}</p>
                      <p className="text-sm text-muted-foreground">
                        SKU: {item.variant?.sku} × {item.quantity}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="font-semibold">
                        ${(item.totalMinor / 100).toFixed(2)}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Order Summary */}
          <div className="border-t pt-4">
            <div className="space-y-2">
              <div className="flex justify-between">
                <span className="text-muted-foreground">Subtotal</span>
                <span>${(totals.subtotalMinor / 100).toFixed(2)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Tax</span>
                <span>${(totals.taxMinor / 100).toFixed(2)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Shipping</span>
                <span>
                  {totals.shippingMinor === 0
                    ? 'Free'
                    : `$${(totals.shippingMinor / 100).toFixed(2)}`}
                </span>
              </div>
              <div className="border-t pt-2 mt-2 flex justify-between text-lg font-bold">
                <span>Total</span>
                <span>${(totals.totalMinor / 100).toFixed(2)}</span>
              </div>
            </div>
          </div>
        </div>

        {/* Shipping Address */}
        <div className="border rounded-lg p-6 mb-6">
          <h3 className="font-semibold mb-3">Shipping Address</h3>
          {order.shippingAddress && (
            <div className="text-sm">
              <p>{order.shippingAddress.line1}</p>
              {order.shippingAddress.line2 && <p>{order.shippingAddress.line2}</p>}
              <p>
                {order.shippingAddress.city}, {order.shippingAddress.region}{' '}
                {order.shippingAddress.zip}
              </p>
              <p>{order.shippingAddress.country}</p>
            </div>
          )}
        </div>

        {/* Actions */}
        <div className="flex gap-4 justify-center">
          <Link href="/products">
            <Button>Continue Shopping</Button>
          </Link>
          <Link href="/account">
            <Button variant="outline">View Orders</Button>
          </Link>
        </div>
      </div>
    </div>
  );
}

export default function OrderConfirmationPage() {
  return (
    <Suspense fallback={
      <div className="container mx-auto px-4 py-12">
        <div className="text-center">Loading order details...</div>
      </div>
    }>
      <OrderConfirmationContent />
    </Suspense>
  );
}

