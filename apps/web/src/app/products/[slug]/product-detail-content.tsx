'use client';

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useParams } from 'next/navigation';
import { api } from '@/lib/api';
import Image from 'next/image';
import { Button } from '@ecommerce/ui';
import { useState } from 'react';
import { useCart } from '@/contexts/cart-context';
import { useAuth } from '@/contexts/auth-context';
import { ProductReviews } from '@/components/product-reviews';
import { Header } from '@/components/header';
import { trackAddToCart } from '@/lib/analytics';
import { ProductStructuredData } from '@/app/structured-data';

interface ProductDetailContentProps {
  slug: string;
}

export function ProductDetailContent({ slug }: ProductDetailContentProps) {
  const [selectedVariant, setSelectedVariant] = useState<string | null>(null);
  const [addingToCart, setAddingToCart] = useState(false);
  const [addingToWishlist, setAddingToWishlist] = useState(false);
  const { addItem } = useCart();
  const { isAuthenticated } = useAuth();
  const queryClient = useQueryClient();

  const { data: wishlist } = useQuery({
    queryKey: ['wishlist'],
    queryFn: () => api.getWishlist(),
    enabled: isAuthenticated,
  });

  const { data: product, isLoading } = useQuery({
    queryKey: ['product', slug],
    queryFn: () => api.getProduct(slug),
  });

  if (isLoading) {
    return (
      <>
        <Header />
        <div className="container mx-auto px-4 py-12">Loading...</div>
      </>
    );
  }

  if (!product) {
    return (
      <>
        <Header />
        <div className="container mx-auto px-4 py-12">Product not found</div>
      </>
    );
  }

  const productData = product as any;
  const variant = productData.variants?.[selectedVariant || 0] || productData.variants?.[0];

  const handleAddToCart = async () => {
    if (!variant) return;
    setAddingToCart(true);
    try {
      await addItem(variant.id, 1);
      trackAddToCart(productData.id, variant.id, variant.priceMinor);
      alert('Added to cart!');
    } catch (error) {
      console.error('Failed to add to cart:', error);
      alert('Failed to add to cart. Please try again.');
    } finally {
      setAddingToCart(false);
    }
  };

  const handleAddToWishlist = async () => {
    if (!variant || !isAuthenticated) {
      alert('Please log in to add items to your wishlist');
      return;
    }

    setAddingToWishlist(true);
    try {
      const wishlistData = wishlist as any;
      const wishlistId = wishlistData?.id;
      
      if (!wishlistId) {
        alert('Unable to access wishlist. Please try again.');
        return;
      }

      await api.addWishlistItem(wishlistId, variant.id);
      queryClient.invalidateQueries({ queryKey: ['wishlist'] });
      alert('Added to wishlist!');
    } catch (error: any) {
      if (error?.code === 'ITEM_EXISTS') {
        alert('This item is already in your wishlist');
      } else {
        alert(error?.message || 'Failed to add to wishlist');
      }
    } finally {
      setAddingToWishlist(false);
    }
  };

  return (
    <>
      <ProductStructuredData product={productData} />
      <Header />
      <div className="container mx-auto px-4 py-12">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          <div>
            {productData.images?.[0] && (
              <Image
                src={productData.images[0].url}
                alt={productData.images[0].alt || productData.title}
                width={800}
                height={600}
                className="w-full rounded-lg"
                unoptimized
              />
            )}
          </div>
          <div>
            <h1 className="text-3xl font-bold mb-4">{productData.title}</h1>
            {variant && (
              <p className="text-3xl font-bold mb-4">
                ${(variant.priceMinor / 100).toFixed(2)}
              </p>
            )}
            <p className="text-muted-foreground mb-6">{productData.description}</p>
            {productData.variants && productData.variants.length > 1 && (
              <div className="mb-6">
                <h3 className="font-semibold mb-2">Variants</h3>
                <div className="flex gap-2">
                  {productData.variants.map((v: any, idx: number) => (
                    <button
                      key={v.id}
                      onClick={() => setSelectedVariant(String(idx))}
                      className={`px-4 py-2 border rounded ${
                        selectedVariant === String(idx) ? 'bg-primary text-primary-foreground' : ''
                      }`}
                    >
                      {v.sku}
                    </button>
                  ))}
                </div>
              </div>
            )}
            <div className="flex gap-2">
              <Button
                onClick={handleAddToCart}
                disabled={addingToCart || !variant}
                className="flex-1"
              >
                {addingToCart ? 'Adding...' : 'Add to Cart'}
              </Button>
              {isAuthenticated && (
                <Button
                  variant="outline"
                  onClick={handleAddToWishlist}
                  disabled={addingToWishlist || !variant}
                  title="Add to Wishlist"
                >
                  {addingToWishlist ? '...' : '♡'}
                </Button>
              )}
            </div>
          </div>
        </div>

        {/* Reviews Section */}
        <ProductReviews productId={productData.id} />
      </div>
    </>
  );
}

