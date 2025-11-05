'use client';

import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { api } from '@/lib/api';
import { ProtectedRoute } from '@/components/protected-route';
import { Button } from '@ecommerce/ui';

export default function AdminReviewsPage() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const [page, setPage] = useState(1);
  const [status, setStatus] = useState<string>('all');

  const { data, isLoading } = useQuery({
    queryKey: ['admin-reviews', page, status],
    queryFn: () => api.getAdminReviews({ page, limit: 20, status: status === 'all' ? undefined : status }),
  });

  const updateStatusMutation = useMutation({
    mutationFn: ({ id, status }: { id: string; status: 'pending' | 'approved' | 'rejected' }) =>
      api.updateReviewStatus(id, status),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-reviews'] });
    },
  });

  const reviews = (data as any)?.data || [];
  const pagination = (data as any)?.pagination || { total: 0, page: 1, limit: 20, totalPages: 1 };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'pending':
        return 'bg-yellow-100 text-yellow-800';
      case 'approved':
        return 'bg-green-100 text-green-800';
      case 'rejected':
        return 'bg-red-100 text-red-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  const handleStatusChange = async (id: string, newStatus: 'pending' | 'approved' | 'rejected') => {
    if (confirm(`Change review status to ${newStatus}?`)) {
      try {
        await updateStatusMutation.mutateAsync({ id, status: newStatus });
      } catch (error: any) {
        alert(error?.message || 'Failed to update review status');
      }
    }
  };

  return (
    <ProtectedRoute requireAuth>
      <div className="min-h-screen bg-background">
        <header className="border-b">
          <div className="container mx-auto px-4 py-4">
            <Link href="/" className="text-muted-foreground hover:text-foreground">
              ← Back to Dashboard
            </Link>
          </div>
        </header>

        <main className="container mx-auto px-4 py-8">
          <div className="flex justify-between items-center mb-6">
            <h1 className="text-3xl font-bold">Reviews</h1>
            <div className="text-sm text-muted-foreground">
              {pagination.total} total reviews
            </div>
          </div>

          {/* Filters */}
          <div className="mb-6 flex gap-2">
            <Button
              variant={status === 'all' ? 'default' : 'outline'}
              onClick={() => { setStatus('all'); setPage(1); }}
            >
              All
            </Button>
            <Button
              variant={status === 'pending' ? 'default' : 'outline'}
              onClick={() => { setStatus('pending'); setPage(1); }}
            >
              Pending
            </Button>
            <Button
              variant={status === 'approved' ? 'default' : 'outline'}
              onClick={() => { setStatus('approved'); setPage(1); }}
            >
              Approved
            </Button>
            <Button
              variant={status === 'rejected' ? 'default' : 'outline'}
              onClick={() => { setStatus('rejected'); setPage(1); }}
            >
              Rejected
            </Button>
          </div>

          {/* Reviews Table */}
          {isLoading ? (
            <div className="text-center py-12">Loading reviews...</div>
          ) : reviews.length === 0 ? (
            <div className="text-center py-12 text-muted-foreground">No reviews found</div>
          ) : (
            <div className="border rounded-lg overflow-hidden">
              <table className="w-full">
                <thead className="bg-muted">
                  <tr>
                    <th className="px-4 py-3 text-left text-sm font-medium">Product</th>
                    <th className="px-4 py-3 text-left text-sm font-medium">User</th>
                    <th className="px-4 py-3 text-left text-sm font-medium">Rating</th>
                    <th className="px-4 py-3 text-left text-sm font-medium">Title</th>
                    <th className="px-4 py-3 text-left text-sm font-medium">Status</th>
                    <th className="px-4 py-3 text-left text-sm font-medium">Date</th>
                    <th className="px-4 py-3 text-left text-sm font-medium">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y">
                  {reviews.map((review: any) => (
                    <tr key={review.id} className="hover:bg-muted/50">
                      <td className="px-4 py-3 text-sm">
                        <Link href={`/products/${review.product?.slug}`} className="hover:underline">
                          {review.product?.title || 'N/A'}
                        </Link>
                      </td>
                      <td className="px-4 py-3 text-sm">
                        {review.user?.name || review.user?.email || 'Anonymous'}
                      </td>
                      <td className="px-4 py-3 text-sm">
                        <div className="flex gap-1">
                          {[1, 2, 3, 4, 5].map((star) => (
                            <span
                              key={star}
                              className={star <= review.rating ? 'text-yellow-400' : 'text-gray-300'}
                            >
                              ★
                            </span>
                          ))}
                        </div>
                      </td>
                      <td className="px-4 py-3 text-sm">{review.title || '-'}</td>
                      <td className="px-4 py-3 text-sm">
                        <span className={`px-2 py-1 rounded-full text-xs font-medium ${getStatusColor(review.status)}`}>
                          {review.status}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-sm">
                        {new Date(review.createdAt).toLocaleDateString()}
                      </td>
                      <td className="px-4 py-3 text-sm">
                        <div className="flex gap-2">
                          {review.status !== 'approved' && (
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => handleStatusChange(review.id, 'approved')}
                              disabled={updateStatusMutation.isPending}
                            >
                              Approve
                            </Button>
                          )}
                          {review.status !== 'rejected' && (
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => handleStatusChange(review.id, 'rejected')}
                              disabled={updateStatusMutation.isPending}
                            >
                              Reject
                            </Button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {/* Pagination */}
          {pagination.totalPages > 1 && (
            <div className="mt-6 flex justify-center gap-2">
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
        </main>
      </div>
    </ProtectedRoute>
  );
}

