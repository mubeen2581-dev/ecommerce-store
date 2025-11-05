'use client';

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useRouter, useParams } from 'next/navigation';
import Link from 'next/link';
import Image from 'next/image';
import { api } from '@/lib/api';
import { ProtectedRoute } from '@/components/protected-route';
import { Button } from '@ecommerce/ui';

export default function AdminOrderDetailsPage() {
  const router = useRouter();
  const params = useParams();
  const queryClient = useQueryClient();
  const orderId = params.id as string;

  const { data: order, isLoading } = useQuery({
    queryKey: ['admin-order', orderId],
    queryFn: () => api.getAdminOrder(orderId),
  });

  const updateStatusMutation = useMutation({
    mutationFn: (status: string) => api.updateOrderStatus(orderId, status),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-order', orderId] });
      queryClient.invalidateQueries({ queryKey: ['admin-orders'] });
    },
  });

  const formatCurrency = (minor: number, currency: string = 'USD') => {
    return new Intl.NumberFormat('en-US', { style: 'currency', currency }).format(minor / 100);
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'pending':
        return 'bg-yellow-100 text-yellow-800';
      case 'confirmed':
        return 'bg-blue-100 text-blue-800';
      case 'processing':
        return 'bg-purple-100 text-purple-800';
      case 'shipped':
        return 'bg-indigo-100 text-indigo-800';
      case 'delivered':
        return 'bg-green-100 text-green-800';
      case 'cancelled':
        return 'bg-red-100 text-red-800';
      case 'refunded':
        return 'bg-gray-100 text-gray-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  if (isLoading) {
    return (
      <ProtectedRoute requireAuth>
        <div className="min-h-screen bg-background">
          <div className="container mx-auto px-4 py-8">
            <div className="text-center">Loading order...</div>
          </div>
        </div>
      </ProtectedRoute>
    );
  }

  if (!order) {
    return (
      <ProtectedRoute requireAuth>
        <div className="min-h-screen bg-background">
          <div className="container mx-auto px-4 py-8">
            <div className="text-center">Order not found</div>
            <Link href="/orders">
              <Button className="mt-4">Back to Orders</Button>
            </Link>
          </div>
        </div>
      </ProtectedRoute>
    );
  }

  const orderData = order as any;
  const totals = orderData.totals as any || {};
  const shippingAddress = orderData.shippingAddress as any || {};
  const billingAddress = orderData.billingAddress as any || null;

  return (
    <ProtectedRoute requireAuth>
      <div className="min-h-screen bg-background">
        <header className="border-b">
          <div className="container mx-auto px-4 py-4">
            <Link href="/orders" className="text-muted-foreground hover:text-foreground">
              ← Back to Orders
            </Link>
          </div>
        </header>

        <main className="container mx-auto px-4 py-8">
          <div className="flex justify-between items-start mb-6">
            <div>
              <h1 className="text-3xl font-bold">Order #{orderData.id.slice(0, 8)}</h1>
              <p className="text-muted-foreground mt-1">
                Placed on {new Date(orderData.createdAt).toLocaleString()}
              </p>
            </div>
            <div className="flex gap-2 items-center">
              <span className={`px-3 py-1 rounded-full text-sm font-medium ${getStatusColor(orderData.status)}`}>
                {orderData.status}
              </span>
              <select
                value={orderData.status}
                onChange={(e) => {
                  if (confirm(`Change order status to ${e.target.value}?`)) {
                    updateStatusMutation.mutate(e.target.value);
                  }
                }}
                className="px-3 py-1 border rounded text-sm"
                disabled={updateStatusMutation.isPending}
              >
                <option value="pending">Pending</option>
                <option value="confirmed">Confirmed</option>
                <option value="processing">Processing</option>
                <option value="shipped">Shipped</option>
                <option value="delivered">Delivered</option>
                <option value="cancelled">Cancelled</option>
                <option value="refunded">Refunded</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Order Items */}
            <div className="lg:col-span-2 space-y-6">
              <div className="border rounded-lg p-6">
                <h2 className="text-xl font-semibold mb-4">Order Items</h2>
                <div className="space-y-4">
                  {orderData.items?.map((item: any) => (
                    <div key={item.id} className="flex gap-4 border-b pb-4 last:border-0">
                      {item.variant?.product?.images?.[0] && (
                        <Image
                          src={item.variant.product.images[0].url}
                          alt={item.variant.product.title}
                          width={80}
                          height={80}
                          className="rounded object-cover"
                        />
                      )}
                      <div className="flex-1">
                        <h3 className="font-medium">{item.variant?.product?.title}</h3>
                        <p className="text-sm text-muted-foreground">
                          SKU: {item.variant?.sku || 'N/A'}
                        </p>
                        <p className="text-sm text-muted-foreground mt-1">
                          Quantity: {item.quantity} × {formatCurrency(item.unitPriceMinor, orderData.currency)}
                        </p>
                        <p className="font-medium mt-2">
                          {formatCurrency(item.totalMinor, orderData.currency)}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Shipping Address */}
              <div className="border rounded-lg p-6">
                <h2 className="text-xl font-semibold mb-4">Shipping Address</h2>
                <div className="text-sm space-y-1">
                  <p>{shippingAddress.line1}</p>
                  {shippingAddress.line2 && <p>{shippingAddress.line2}</p>}
                  <p>
                    {shippingAddress.city}, {shippingAddress.region} {shippingAddress.zip}
                  </p>
                  <p>{shippingAddress.country}</p>
                </div>
              </div>

              {/* Billing Address */}
              {billingAddress && (
                <div className="border rounded-lg p-6">
                  <h2 className="text-xl font-semibold mb-4">Billing Address</h2>
                  <div className="text-sm space-y-1">
                    <p>{billingAddress.line1}</p>
                    {billingAddress.line2 && <p>{billingAddress.line2}</p>}
                    <p>
                      {billingAddress.city}, {billingAddress.region} {billingAddress.zip}
                    </p>
                    <p>{billingAddress.country}</p>
                  </div>
                </div>
              )}

              {/* Payments */}
              {orderData.payments && orderData.payments.length > 0 && (
                <div className="border rounded-lg p-6">
                  <h2 className="text-xl font-semibold mb-4">Payments</h2>
                  <div className="space-y-2">
                    {orderData.payments.map((payment: any) => (
                      <div key={payment.id} className="flex justify-between text-sm">
                        <div>
                          <p className="font-medium">{payment.provider}</p>
                          <p className="text-muted-foreground text-xs">
                            {payment.status} • {new Date(payment.createdAt).toLocaleString()}
                          </p>
                        </div>
                        <div className="text-right">
                          <p className="font-medium">{formatCurrency(payment.amountMinor, orderData.currency)}</p>
                          {payment.refundedMinor > 0 && (
                            <p className="text-xs text-muted-foreground">
                              Refunded: {formatCurrency(payment.refundedMinor, orderData.currency)}
                            </p>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Shipments */}
              {orderData.shipments && orderData.shipments.length > 0 && (
                <div className="border rounded-lg p-6">
                  <h2 className="text-xl font-semibold mb-4">Shipments</h2>
                  <div className="space-y-4">
                    {orderData.shipments.map((shipment: any) => (
                      <div key={shipment.id} className="border rounded p-4">
                        <div className="flex justify-between items-start mb-2">
                          <div>
                            <p className="font-medium">
                              {shipment.carrier || 'Unknown Carrier'}
                              {shipment.service && ` • ${shipment.service}`}
                            </p>
                            <p className="text-sm text-muted-foreground">
                              Status: <span className="capitalize">{shipment.status.replace('_', ' ')}</span>
                            </p>
                          </div>
                          <Link href={`/shipments/${shipment.id}`}>
                            <Button variant="outline" size="sm">Manage</Button>
                          </Link>
                        </div>
                        {shipment.tracking && (
                          <p className="text-sm">
                            Tracking: <span className="font-mono">{shipment.tracking}</span>
                          </p>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Returns */}
              {orderData.returns && orderData.returns.length > 0 && (
                <div className="border rounded-lg p-6">
                  <h2 className="text-xl font-semibold mb-4">Returns</h2>
                  <div className="space-y-4">
                    {orderData.returns.map((return_: any) => (
                      <div key={return_.id} className="border rounded p-4">
                        <div className="flex justify-between items-start mb-2">
                          <div>
                            <p className="font-medium capitalize">{return_.status}</p>
                            {return_.reason && (
                              <p className="text-sm text-muted-foreground mt-1">{return_.reason}</p>
                            )}
                          </div>
                          <Link href={`/returns/${return_.id}`}>
                            <Button variant="outline" size="sm">Process</Button>
                          </Link>
                        </div>
                        {return_.refundMinor && (
                          <p className="text-sm font-medium">
                            Refund: {formatCurrency(return_.refundMinor, orderData.currency)}
                          </p>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Order Summary */}
            <div className="lg:col-span-1">
              <div className="border rounded-lg p-6 sticky top-4">
                <h2 className="text-xl font-semibold mb-4">Order Summary</h2>
                <div className="space-y-2">
                  <div className="flex justify-between text-sm">
                    <span className="text-muted-foreground">Subtotal</span>
                    <span>{formatCurrency(totals.subtotalMinor || 0, orderData.currency)}</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-muted-foreground">Tax</span>
                    <span>{formatCurrency(totals.taxMinor || 0, orderData.currency)}</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-muted-foreground">Shipping</span>
                    <span>{formatCurrency(totals.shippingMinor || 0, orderData.currency)}</span>
                  </div>
                  {totals.discountMinor > 0 && (
                    <div className="flex justify-between text-sm text-green-600">
                      <span>Discount</span>
                      <span>-{formatCurrency(totals.discountMinor || 0, orderData.currency)}</span>
                    </div>
                  )}
                  <div className="border-t pt-2 mt-2 flex justify-between text-lg font-bold">
                    <span>Total</span>
                    <span>{formatCurrency(totals.totalMinor || 0, orderData.currency)}</span>
                  </div>
                </div>

                <div className="mt-6 space-y-2">
                  <div className="text-sm">
                    <p className="text-muted-foreground">Customer</p>
                    <p className="font-medium">{orderData.user?.name || orderData.email}</p>
                    {orderData.user?.email && (
                      <p className="text-muted-foreground">{orderData.user.email}</p>
                    )}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </main>
      </div>
    </ProtectedRoute>
  );
}


