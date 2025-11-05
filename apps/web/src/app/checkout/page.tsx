'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useCart } from '@/contexts/cart-context';
import { useAuth } from '@/contexts/auth-context';
import { useCurrency } from '@/contexts/currency-context';
import { useQuery, useMutation } from '@tanstack/react-query';
import { trackPurchase } from '@/lib/analytics';
import { api } from '@/lib/api';
import { Button } from '@ecommerce/ui';
import Link from 'next/link';

export default function CheckoutPage() {
  const router = useRouter();
  const { cart, isLoading: cartLoading } = useCart();
  const { user, isAuthenticated } = useAuth();
  const { formatCurrency } = useCurrency();
  const [useBillingSame, setUseBillingSame] = useState(true);

  const { data: addressesData } = useQuery({
    queryKey: ['addresses'],
    queryFn: () => api.getAddresses(),
    enabled: isAuthenticated,
  });

  const addresses = (addressesData as any)?.data || [];

  const [shippingAddressId, setShippingAddressId] = useState<string>('');
  const [billingAddressId, setBillingAddressId] = useState<string>('');

  // Form fields for new addresses
  const [shippingAddress, setShippingAddress] = useState({
    line1: '',
    line2: '',
    city: '',
    region: '',
    zip: '',
    country: 'US',
  });

  const [billingAddress, setBillingAddress] = useState({
    line1: '',
    line2: '',
    city: '',
    region: '',
    zip: '',
    country: 'US',
  });

  const [email, setEmail] = useState(user?.email || '');

  // Get shipping address for tax calculation (before early returns)
  const currentShippingAddress = shippingAddressId
    ? addresses.find((a: any) => a.id === shippingAddressId)
    : shippingAddress.line1
      ? shippingAddress
      : null;

  // Calculate subtotal for tax calculation
  const items = cart?.items || [];
  const subtotal = items.reduce(
    (sum, item) => sum + item.unitPriceMinor * item.quantity,
    0
  );

  // Calculate tax based on shipping address
  const { data: taxData } = useQuery({
    queryKey: ['tax-calculation', subtotal, currentShippingAddress?.country, currentShippingAddress?.region],
    queryFn: () =>
      api.calculateTax({
        countryCode: currentShippingAddress?.country || 'US',
        regionCode: currentShippingAddress?.region || undefined,
        subtotalMinor: subtotal,
      }),
    enabled: !!currentShippingAddress && subtotal > 0,
  });

  const createOrderMutation = useMutation({
    mutationFn: (data: any) => api.createOrder(data),
    onSuccess: (order) => {
      const orderData = order as any;
      const orderId = orderData.id;
      
      // Track purchase event
      trackPurchase(
        orderId,
        total,
        'USD', // TODO: Get from currency context
        items.map((item) => ({
          variantId: item.variantId,
          product: item.variant?.product,
          unitPriceMinor: item.unitPriceMinor,
          quantity: item.quantity,
        }))
      );
      
      // Store order in sessionStorage for confirmation page
      sessionStorage.setItem(`order_${orderId}`, JSON.stringify(order));
      router.push(`/checkout/confirmation?orderId=${orderId}`);
    },
  });

  if (cartLoading || !cart) {
    return (
      <div className="container mx-auto px-4 py-12">
        <div className="text-center">Loading...</div>
      </div>
    );
  }

  if (items.length === 0) {
    return (
      <div className="container mx-auto px-4 py-12">
        <div className="text-center">
          <h1 className="text-2xl font-bold mb-4">Your cart is empty</h1>
          <Link href="/products">
            <Button>Continue Shopping</Button>
          </Link>
        </div>
      </div>
    );
  }

  const tax = taxData ? (taxData as any).taxMinor : Math.round(subtotal * 0.08); // Fallback to 8%
  const shipping = subtotal > 5000 ? 0 : 1000;
  const total = subtotal + tax + shipping;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    const orderData: any = {};

    if (shippingAddressId) {
      orderData.shippingAddressId = shippingAddressId;
    } else {
      if (!shippingAddress.line1 || !shippingAddress.city || !shippingAddress.region || !shippingAddress.zip) {
        alert('Please fill in all required shipping address fields');
        return;
      }
      orderData.shippingAddress = shippingAddress;
    }

    if (useBillingSame) {
      orderData.billingAddress = shippingAddressId
        ? undefined
        : shippingAddress;
    } else {
      if (billingAddressId) {
        orderData.billingAddressId = billingAddressId;
      } else {
        if (!billingAddress.line1 || !billingAddress.city || !billingAddress.region || !billingAddress.zip) {
          alert('Please fill in all required billing address fields');
          return;
        }
        orderData.billingAddress = billingAddress;
      }
    }

    if (!isAuthenticated && !email) {
      alert('Please provide your email address');
      return;
    }
    if (email) {
      orderData.email = email;
    }

    try {
      await createOrderMutation.mutateAsync(orderData);
    } catch (error: any) {
      console.error('Failed to create order:', error);
      const errorMessage = error?.message || error?.code || 'Failed to create order. Please try again.';
      alert(errorMessage);
    }
  };

  return (
    <div className="container mx-auto px-4 py-12">
      <h1 className="text-3xl font-bold mb-8">Checkout</h1>

      <form onSubmit={handleSubmit}>
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          <div className="lg:col-span-2 space-y-8">
            {/* Email (for guest checkout) */}
            {!isAuthenticated && (
              <div className="border rounded-lg p-6">
                <h2 className="text-xl font-semibold mb-4">Contact Information</h2>
                <div>
                  <label className="block mb-2 text-sm font-medium">
                    Email *
                  </label>
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                    className="w-full px-3 py-2 border rounded"
                  />
                </div>
              </div>
            )}

            {/* Shipping Address */}
            <div className="border rounded-lg p-6">
              <h2 className="text-xl font-semibold mb-4">Shipping Address</h2>

              {isAuthenticated && addresses.length > 0 && (
                <div className="mb-4">
                  <label className="block mb-2 text-sm font-medium">
                    Use saved address
                  </label>
                  <select
                    value={shippingAddressId}
                    onChange={(e) => {
                      setShippingAddressId(e.target.value);
                      if (useBillingSame) {
                        setBillingAddressId(e.target.value);
                      }
                    }}
                    className="w-full px-3 py-2 border rounded"
                  >
                    <option value="">Enter new address</option>
                    {addresses
                      .filter((addr: any) => addr.type === 'shipping' || addr.type === 'both')
                      .map((addr: any) => (
                        <option key={addr.id} value={addr.id}>
                          {addr.line1}, {addr.city}, {addr.region} {addr.zip}
                        </option>
                      ))}
                  </select>
                </div>
              )}

              {!shippingAddressId && (
                <div className="space-y-4">
                  <div>
                    <label className="block mb-2 text-sm font-medium">
                      Address Line 1 *
                    </label>
                    <input
                      type="text"
                      value={shippingAddress.line1}
                      onChange={(e) =>
                        setShippingAddress({ ...shippingAddress, line1: e.target.value })
                      }
                      required
                      className="w-full px-3 py-2 border rounded"
                    />
                  </div>
                  <div>
                    <label className="block mb-2 text-sm font-medium">
                      Address Line 2
                    </label>
                    <input
                      type="text"
                      value={shippingAddress.line2}
                      onChange={(e) =>
                        setShippingAddress({ ...shippingAddress, line2: e.target.value })
                      }
                      className="w-full px-3 py-2 border rounded"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block mb-2 text-sm font-medium">City *</label>
                      <input
                        type="text"
                        value={shippingAddress.city}
                        onChange={(e) =>
                          setShippingAddress({ ...shippingAddress, city: e.target.value })
                        }
                        required
                        className="w-full px-3 py-2 border rounded"
                      />
                    </div>
                    <div>
                      <label className="block mb-2 text-sm font-medium">State/Region *</label>
                      <input
                        type="text"
                        value={shippingAddress.region}
                        onChange={(e) =>
                          setShippingAddress({ ...shippingAddress, region: e.target.value })
                        }
                        required
                        className="w-full px-3 py-2 border rounded"
                      />
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block mb-2 text-sm font-medium">ZIP Code *</label>
                      <input
                        type="text"
                        value={shippingAddress.zip}
                        onChange={(e) =>
                          setShippingAddress({ ...shippingAddress, zip: e.target.value })
                        }
                        required
                        className="w-full px-3 py-2 border rounded"
                      />
                    </div>
                    <div>
                      <label className="block mb-2 text-sm font-medium">Country *</label>
                      <select
                        value={shippingAddress.country}
                        onChange={(e) =>
                          setShippingAddress({ ...shippingAddress, country: e.target.value })
                        }
                        className="w-full px-3 py-2 border rounded"
                      >
                        <option value="US">United States</option>
                        <option value="CA">Canada</option>
                      </select>
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Billing Address */}
            <div className="border rounded-lg p-6">
              <div className="flex items-center mb-4">
                <input
                  type="checkbox"
                  id="same-billing"
                  checked={useBillingSame}
                  onChange={(e) => {
                    setUseBillingSame(e.target.checked);
                    if (e.target.checked) {
                      setBillingAddressId(shippingAddressId);
                    }
                  }}
                  className="mr-2"
                />
                <label htmlFor="same-billing" className="text-sm">
                  Billing address same as shipping
                </label>
              </div>

              {!useBillingSame && (
                <>
                  {isAuthenticated && addresses.length > 0 && (
                    <div className="mb-4">
                      <label className="block mb-2 text-sm font-medium">
                        Use saved address
                      </label>
                      <select
                        value={billingAddressId}
                        onChange={(e) => setBillingAddressId(e.target.value)}
                        className="w-full px-3 py-2 border rounded"
                      >
                        <option value="">Enter new address</option>
                        {addresses
                          .filter((addr: any) => addr.type === 'billing' || addr.type === 'both')
                          .map((addr: any) => (
                            <option key={addr.id} value={addr.id}>
                              {addr.line1}, {addr.city}, {addr.region} {addr.zip}
                            </option>
                          ))}
                      </select>
                    </div>
                  )}

                  {!billingAddressId && (
                    <div className="space-y-4">
                      <div>
                        <label className="block mb-2 text-sm font-medium">
                          Address Line 1 *
                        </label>
                        <input
                          type="text"
                          value={billingAddress.line1}
                          onChange={(e) =>
                            setBillingAddress({ ...billingAddress, line1: e.target.value })
                          }
                          required={!useBillingSame}
                          className="w-full px-3 py-2 border rounded"
                        />
                      </div>
                      <div>
                        <label className="block mb-2 text-sm font-medium">
                          Address Line 2
                        </label>
                        <input
                          type="text"
                          value={billingAddress.line2}
                          onChange={(e) =>
                            setBillingAddress({ ...billingAddress, line2: e.target.value })
                          }
                          className="w-full px-3 py-2 border rounded"
                        />
                      </div>
                      <div className="grid grid-cols-2 gap-4">
                        <div>
                          <label className="block mb-2 text-sm font-medium">City *</label>
                          <input
                            type="text"
                            value={billingAddress.city}
                            onChange={(e) =>
                              setBillingAddress({ ...billingAddress, city: e.target.value })
                            }
                            required={!useBillingSame}
                            className="w-full px-3 py-2 border rounded"
                          />
                        </div>
                        <div>
                          <label className="block mb-2 text-sm font-medium">State/Region *</label>
                          <input
                            type="text"
                            value={billingAddress.region}
                            onChange={(e) =>
                              setBillingAddress({ ...billingAddress, region: e.target.value })
                            }
                            required={!useBillingSame}
                            className="w-full px-3 py-2 border rounded"
                          />
                        </div>
                      </div>
                      <div className="grid grid-cols-2 gap-4">
                        <div>
                          <label className="block mb-2 text-sm font-medium">ZIP Code *</label>
                          <input
                            type="text"
                            value={billingAddress.zip}
                            onChange={(e) =>
                              setBillingAddress({ ...billingAddress, zip: e.target.value })
                            }
                            required={!useBillingSame}
                            className="w-full px-3 py-2 border rounded"
                          />
                        </div>
                        <div>
                          <label className="block mb-2 text-sm font-medium">Country *</label>
                          <select
                            value={billingAddress.country}
                            onChange={(e) =>
                              setBillingAddress({ ...billingAddress, country: e.target.value })
                            }
                            className="w-full px-3 py-2 border rounded"
                          >
                            <option value="US">United States</option>
                            <option value="CA">Canada</option>
                          </select>
                        </div>
                      </div>
                    </div>
                  )}
                </>
              )}
            </div>
          </div>

          {/* Order Summary */}
          <div className="lg:col-span-1">
            <div className="border rounded-lg p-6 sticky top-4">
              <h2 className="text-xl font-semibold mb-4">Order Summary</h2>
              <div className="space-y-2 mb-4">
                {items.map((item) => (
                  <div key={item.id} className="flex justify-between text-sm">
                    <div>
                      <p className="font-medium">{item.variant?.product?.title}</p>
                    <p className="text-muted-foreground">
                      Qty: {item.quantity} × {formatCurrency(item.unitPriceMinor)}
                    </p>
                  </div>
                  <p className="font-medium">
                    {formatCurrency(item.unitPriceMinor * item.quantity)}
                  </p>
                  </div>
                ))}
              </div>
              <div className="border-t pt-4 space-y-2">
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Subtotal</span>
                  <span>{formatCurrency(subtotal)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Tax</span>
                  <span>{formatCurrency(tax)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Shipping</span>
                  <span>{shipping === 0 ? 'Free' : formatCurrency(shipping)}</span>
                </div>
                <div className="border-t pt-2 mt-2 flex justify-between text-lg font-bold">
                  <span>Total</span>
                  <span>{formatCurrency(total)}</span>
                </div>
              </div>
              <Button
                type="submit"
                className="w-full mt-6"
                size="lg"
                disabled={createOrderMutation.isPending}
              >
                {createOrderMutation.isPending ? 'Processing...' : 'Place Order'}
              </Button>
              <Link href="/cart" className="block mt-2">
                <Button variant="outline" className="w-full">
                  Back to Cart
                </Button>
              </Link>
            </div>
          </div>
        </div>
      </form>
    </div>
  );
}

