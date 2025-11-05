'use client';

import { useQuery } from '@tanstack/react-query';
import { api } from '@/lib/api';
import Link from 'next/link';
import Image from 'next/image';
import { Card, CardContent, CardHeader, CardTitle } from '@ecommerce/ui';
import { Header } from '@/components/header';
import { useCurrency } from '@/contexts/currency-context';

export function ProductsContent() {
  const { formatCurrency } = useCurrency();
  const { data, isLoading } = useQuery({
    queryKey: ['products'],
    queryFn: () => api.getProducts(),
  });

  if (isLoading) {
    return (
      <>
        <Header />
        <div className="container mx-auto px-4 py-12">Loading products...</div>
      </>
    );
  }

  return (
    <>
      <Header />
      <div className="container mx-auto px-4 py-12">
        <h1 className="text-3xl font-bold mb-8">Products</h1>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {(data as any)?.data?.map((product: any) => (
            <Link key={product.id} href={`/products/${product.slug}`}>
              <Card className="hover:shadow-lg transition-shadow">
                <CardHeader>
                  {product.images?.[0] && (
                    <Image
                      src={product.images[0].url}
                      alt={product.images[0].alt || product.title}
                      width={400}
                      height={300}
                      className="w-full h-48 object-cover rounded"
                      unoptimized
                    />
                  )}
                </CardHeader>
                <CardContent>
                  <CardTitle>{product.title}</CardTitle>
                  <p className="text-muted-foreground mt-2">
                    {product.variants?.[0] && (
                      <span className="text-lg font-bold">
                        {formatCurrency(product.variants[0].priceMinor)}
                      </span>
                    )}
                  </p>
                </CardContent>
              </Card>
            </Link>
          ))}
        </div>
      </div>
    </>
  );
}

