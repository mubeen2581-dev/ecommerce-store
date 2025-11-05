'use client';

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import Image from 'next/image';
import { api } from '@/lib/api';
import { ProtectedRoute } from '@/components/protected-route';
import { Button } from '@ecommerce/ui';
import { useCart } from '@/contexts/cart-context';

export default function WishlistPage() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { addItem } = useCart();

  const { data: wishlist, isLoading } = useQuery({
    queryKey: ['wishlist'],
    queryFn: () => api.getWishlist(),
  });

  const removeItemMutation = useMutation({
    mutationFn: ({ wishlistId, itemId }: { wishlistId: string; itemId: string }) =>
      api.removeWishlistItem(wishlistId, itemId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['wishlist'] });
    },
  });

  const formatCurrency = (minor: number, currency: string = 'USD') => {
    return new Intl.NumberFormat('en-US', { style: 'currency', currency }).format(minor / 100);
  };

  const handleRemove = async (wishlistId: string, itemId: string) => {
    if (confirm('Remove this item from your wishlist?')) {
      try {
        await removeItemMutation.mutateAsync({ wishlistId, itemId });
      } catch (error: any) {
        alert(error?.message || 'Failed to remove item');
      }
    }
  };

  const handleAddToCart = async (variantId: string) => {
    try {
      await addItem(variantId, 1);
      alert('Item added to cart!');
    } catch (error: any) {
      alert(error?.message || 'Failed to add item to cart');
    }
  };

  if (isLoading) {
    return (
      <ProtectedRoute requireAuth>
        <div className="min-h-screen bg-background">
          <div className="container mx-auto px-4 py-12">
            <div className="text-center">Loading wishlist...</div>
          </div>
        </div>
      </ProtectedRoute>
    );
  }

  const wishlistData = wishlist as any;
  const items = wishlistData?.items || [];

  return (
    <ProtectedRoute requireAuth>
      <div className="min-h-screen bg-background">
        <main className="container mx-auto px-4 py-12">
          <div className="mb-8">
            <h1 className="text-3xl font-bold mb-2">My Wishlist</h1>
            <p className="text-muted-foreground">
              {items.length} {items.length === 1 ? 'item' : 'items'}
            </p>
          </div>

          {items.length === 0 ? (
            <div className="text-center py-12">
              <p className="text-muted-foreground mb-4">Your wishlist is empty</p>
              <Link href="/products">
                <Button>Start Shopping</Button>
              </Link>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
              {items.map((item: any) => {
                const product = item.variant?.product;
                const variant = item.variant;
                const image = product?.images?.[0];

                return (
                  <div key={item.id} className="border rounded-lg overflow-hidden hover:shadow-md transition-shadow">
                    {image && (
                      <Link href={`/products/${product.slug}`}>
                        <Image
                          src={image.url}
                          alt={image.alt || product.title}
                          width={300}
                          height={300}
                          className="w-full h-48 object-cover"
                          unoptimized={image.url.includes('via.placeholder.com') || image.url.includes('unsplash.com')}
                        />
                      </Link>
                    )}
                    <div className="p-4">
                      <Link href={`/products/${product.slug}`}>
                        <h3 className="font-medium hover:underline mb-2">{product.title}</h3>
                      </Link>
                      {product.brand && (
                        <p className="text-sm text-muted-foreground mb-2">{product.brand.name}</p>
                      )}
                      <p className="text-lg font-semibold mb-4">
                        {formatCurrency(variant.priceMinor, variant.currency)}
                      </p>
                      <div className="flex gap-2">
                        <Button
                          onClick={() => handleAddToCart(variant.id)}
                          className="flex-1"
                          size="sm"
                        >
                          Add to Cart
                        </Button>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => handleRemove(wishlistData.id, item.id)}
                          disabled={removeItemMutation.isPending}
                        >
                          Remove
                        </Button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </main>
      </div>
    </ProtectedRoute>
  );
}

