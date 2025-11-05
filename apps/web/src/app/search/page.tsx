'use client';

import { useState, Suspense } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import { Header } from '@/components/header';
import { useQuery } from '@tanstack/react-query';
import Link from 'next/link';
import Image from 'next/image';
import { api } from '@/lib/api';
import { Button, Input } from '@ecommerce/ui';
import { SearchBar } from '@/components/search-bar';

function SearchPageContent() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const [page, setPage] = useState(1);
  const [sort, setSort] = useState<'relevance' | 'price-asc' | 'price-desc' | 'newest' | 'oldest'>('relevance');
  const query = searchParams.get('q') || '';

  const { data, isLoading } = useQuery({
    queryKey: ['search', query, page, sort],
    queryFn: () => api.searchProducts({ q: query, page, limit: 20, sort }),
    enabled: query.length > 0,
  });

  const formatCurrency = (minor: number, currency: string = 'USD') => {
    return new Intl.NumberFormat('en-US', { style: 'currency', currency }).format(minor / 100);
  };

  const searchData = data as any;
  const products = searchData?.data || [];
  const pagination = searchData?.pagination || { total: 0, page: 1, limit: 20, totalPages: 1 };

  if (!query) {
    return (
      <>
        <Header />
        <div className="container mx-auto px-4 py-12">
          <div className="max-w-2xl mx-auto">
            <h1 className="text-3xl font-bold mb-6">Search Products</h1>
            <SearchBar className="mb-8" />
            <p className="text-center text-muted-foreground">Enter a search term to find products</p>
          </div>
        </div>
      </>
    );
  }

  return (
    <>
      <Header />
      <div className="container mx-auto px-4 py-12">
      <div className="mb-6">
        <h1 className="text-3xl font-bold mb-4">
          Search Results for &quot;{query}&quot;
        </h1>
        <div className="flex items-center justify-between">
          <p className="text-muted-foreground">
            {pagination.total} {pagination.total === 1 ? 'result' : 'results'} found
          </p>
          <select
            value={sort}
            onChange={(e) => {
              setSort(e.target.value as any);
              setPage(1);
            }}
            className="px-3 py-2 border rounded text-sm"
          >
            <option value="relevance">Relevance</option>
            <option value="price-asc">Price: Low to High</option>
            <option value="price-desc">Price: High to Low</option>
            <option value="newest">Newest</option>
            <option value="oldest">Oldest</option>
          </select>
        </div>
      </div>

      <SearchBar className="mb-8" />

      {isLoading ? (
        <div className="text-center py-12">Loading search results...</div>
      ) : products.length === 0 ? (
        <div className="text-center py-12">
          <p className="text-muted-foreground mb-4">No products found</p>
          <Link href="/products">
            <Button>Browse All Products</Button>
          </Link>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6 mb-8">
            {products.map((product: any) => {
              const variant = product.variants?.[0];
              const image = product.images?.[0];

              return (
                <Link key={product.id} href={`/products/${product.slug}`}>
                  <div className="border rounded-lg overflow-hidden hover:shadow-md transition-shadow">
                    {image && (
                      <Image
                        src={image.url}
                        alt={image.alt || product.title}
                        width={300}
                        height={300}
                        className="w-full h-48 object-cover"
                        unoptimized={image.url.includes('via.placeholder.com') || image.url.includes('unsplash.com')}
                      />
                    )}
                    <div className="p-4">
                      <h3 className="font-medium mb-2 line-clamp-2">{product.title}</h3>
                      {product.brand && (
                        <p className="text-sm text-muted-foreground mb-2">{product.brand.name}</p>
                      )}
                      {variant && (
                        <p className="text-lg font-semibold">
                          {formatCurrency(variant.priceMinor, variant.currency)}
                        </p>
                      )}
                    </div>
                  </div>
                </Link>
              );
            })}
          </div>

          {/* Pagination */}
          {pagination.totalPages > 1 && (
            <div className="flex justify-center gap-2">
              <Button
                variant="outline"
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                disabled={page === 1}
              >
                Previous
              </Button>
              <span className="px-4 py-2 text-sm text-muted-foreground">
                Page {page} of {pagination.totalPages}
              </span>
              <Button
                variant="outline"
                onClick={() => setPage((p) => Math.min(pagination.totalPages, p + 1))}
                disabled={page === pagination.totalPages}
              >
                Next
              </Button>
            </div>
          )}
        </>
      )}
      </div>
    </>
  );
}

export default function SearchPage() {
  return (
    <Suspense fallback={
      <>
        <Header />
        <div className="container mx-auto px-4 py-12">
          <div className="text-center">Loading...</div>
        </div>
      </>
    }>
      <SearchPageContent />
    </Suspense>
  );
}

