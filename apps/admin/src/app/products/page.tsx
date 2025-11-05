'use client';

import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import Image from 'next/image';
import { api } from '@/lib/api';
import { ProtectedRoute } from '@/components/protected-route';
import { Button, Input } from '@ecommerce/ui';

export default function AdminProductsPage() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const [page, setPage] = useState(1);
  const [status, setStatus] = useState<string>('all');
  const [search, setSearch] = useState('');
  const [searchInput, setSearchInput] = useState('');

  const { data, isLoading } = useQuery({
    queryKey: ['admin-products', page, status, search],
    queryFn: () => api.getAdminProducts({ page, limit: 20, status: status === 'all' ? undefined : status, search: search || undefined }),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => api.deleteAdminProduct(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-products'] });
    },
  });

  const products = (data as any)?.data || [];
  const pagination = (data as any)?.pagination || { total: 0, page: 1, limit: 20, totalPages: 1 };

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedSearch = searchInput.trim();
    setSearch(trimmedSearch);
    setPage(1);
  };

  const handleDelete = async (id: string, title: string) => {
    if (!confirm(`Delete product "${title}"? This action cannot be undone.`)) return;
    try {
      await deleteMutation.mutateAsync(id);
    } catch (err: any) {
      alert(err?.message || 'Failed to delete product');
    }
  };

  return (
    <ProtectedRoute requireAuth>
      <div className="min-h-screen bg-background">
        <header className="border-b">
          <div className="container mx-auto px-4 py-4 flex justify-between items-center">
            <Link href="/" className="text-muted-foreground hover:text-foreground">
              ← Back to Dashboard
            </Link>
            <div className="flex gap-4 items-center">
              <Link href="/products/new">
                <Button>Create Product</Button>
              </Link>
            </div>
          </div>
        </header>

        <main className="container mx-auto px-4 py-8">
          <div className="flex justify-between items-center mb-6">
            <h1 className="text-3xl font-bold">Products</h1>
            <div className="text-sm text-muted-foreground">
              {pagination.total} total products
            </div>
          </div>

          {/* Filters */}
          <div className="mb-6 space-y-4">
            <form onSubmit={handleSearch} className="flex gap-4">
              <Input
                type="text"
                placeholder="Search products..."
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                className="flex-1"
              />
              <Button type="submit">Search</Button>
              {search && (
                <Button type="button" variant="outline" onClick={() => { setSearch(''); setSearchInput(''); setPage(1); }}>
                  Clear
                </Button>
              )}
            </form>

            <div className="flex gap-2">
              <Button
                variant={status === 'all' ? 'default' : 'outline'}
                onClick={() => { setStatus('all'); setPage(1); }}
              >
                All
              </Button>
              <Button
                variant={status === 'published' ? 'default' : 'outline'}
                onClick={() => { setStatus('published'); setPage(1); }}
              >
                Published
              </Button>
              <Button
                variant={status === 'draft' ? 'default' : 'outline'}
                onClick={() => { setStatus('draft'); setPage(1); }}
              >
                Draft
              </Button>
              <Button
                variant={status === 'archived' ? 'default' : 'outline'}
                onClick={() => { setStatus('archived'); setPage(1); }}
              >
                Archived
              </Button>
            </div>
          </div>

          {isLoading ? (
            <div className="text-center py-12">Loading products...</div>
          ) : products.length === 0 ? (
            <div className="text-center py-12">
              <p className="text-muted-foreground mb-4">No products found</p>
              <Link href="/products/new">
                <Button>Create Your First Product</Button>
              </Link>
            </div>
          ) : (
            <>
              <div className="border rounded-lg overflow-hidden">
                <table className="w-full">
                  <thead className="bg-muted">
                    <tr>
                      <th className="px-4 py-3 text-left text-sm font-semibold">Product</th>
                      <th className="px-4 py-3 text-left text-sm font-semibold">SKU</th>
                      <th className="px-4 py-3 text-left text-sm font-semibold">Price</th>
                      <th className="px-4 py-3 text-left text-sm font-semibold">Status</th>
                      <th className="px-4 py-3 text-left text-sm font-semibold">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {products.map((product: any) => (
                      <tr key={product.id} className="border-t hover:bg-muted/50">
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-3">
                            {product.images?.[0] && (
                              <Image
                                src={product.images[0].url}
                                alt={product.images[0].alt || product.title}
                                width={50}
                                height={50}
                                className="w-12 h-12 object-cover rounded"
                                unoptimized
                              />
                            )}
                            <div>
                              <div className="font-medium">{product.title}</div>
                              <div className="text-sm text-muted-foreground">
                                {product.brand?.name || 'No brand'}
                              </div>
                            </div>
                          </div>
                        </td>
                        <td className="px-4 py-3 text-sm text-muted-foreground">
                          {product.variants?.[0]?.sku || 'N/A'}
                        </td>
                        <td className="px-4 py-3 text-sm">
                          {product.variants?.[0] ? (
                            <span>
                              ${(product.variants[0].priceMinor / 100).toFixed(2)} {product.variants[0].currency}
                            </span>
                          ) : (
                            <span className="text-muted-foreground">N/A</span>
                          )}
                        </td>
                        <td className="px-4 py-3">
                          <span className={`px-2 py-1 rounded text-xs font-medium ${
                            product.status === 'published' ? 'bg-green-100 text-green-800' :
                            product.status === 'draft' ? 'bg-yellow-100 text-yellow-800' :
                            'bg-gray-100 text-gray-800'
                          }`}>
                            {product.status}
                          </span>
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex gap-2">
                            <Link href={`/products/${product.id}/edit`}>
                              <Button variant="outline" size="sm">Edit</Button>
                            </Link>
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => handleDelete(product.id, product.title)}
                              disabled={deleteMutation.isPending}
                            >
                              Delete
                            </Button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Pagination */}
              {pagination.totalPages > 1 && (
                <div className="flex justify-between items-center mt-6">
                  <div className="text-sm text-muted-foreground">
                    Page {pagination.page} of {pagination.totalPages}
                  </div>
                  <div className="flex gap-2">
                    <Button
                      variant="outline"
                      onClick={() => setPage(p => Math.max(1, p - 1))}
                      disabled={pagination.page === 1}
                    >
                      Previous
                    </Button>
                    <Button
                      variant="outline"
                      onClick={() => setPage(p => Math.min(pagination.totalPages, p + 1))}
                      disabled={pagination.page === pagination.totalPages}
                    >
                      Next
                    </Button>
                  </div>
                </div>
              )}
            </>
          )}
        </main>
      </div>
    </ProtectedRoute>
  );
}

