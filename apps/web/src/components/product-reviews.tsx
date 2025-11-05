'use client';

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { api } from '@/lib/api';
import { Button, Input } from '@ecommerce/ui';
import { useAuth } from '@/contexts/auth-context';
import Image from 'next/image';

interface ProductReviewsProps {
  productId: string;
}

export function ProductReviews({ productId }: ProductReviewsProps) {
  const { isAuthenticated } = useAuth();
  const queryClient = useQueryClient();
  const [showReviewForm, setShowReviewForm] = useState(false);
  const [rating, setRating] = useState(5);
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');

  const { data: reviewsData } = useQuery({
    queryKey: ['product-reviews', productId],
    queryFn: () => api.getProductReviews(productId, { page: 1, limit: 10 }),
  });

  const { data: statsData } = useQuery({
    queryKey: ['product-review-stats', productId],
    queryFn: () => api.getProductReviewStats(productId),
  });

  const createReviewMutation = useMutation({
    mutationFn: (data: any) => api.createReview(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['product-reviews', productId] });
      queryClient.invalidateQueries({ queryKey: ['product-review-stats', productId] });
      setShowReviewForm(false);
      setTitle('');
      setBody('');
      alert('Review submitted! It will be visible after approval.');
    },
  });

  const reviews = (reviewsData as any)?.data || [];
  const stats = statsData as any || { totalReviews: 0, averageRating: 0 };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await createReviewMutation.mutateAsync({
        productId,
        rating,
        title: title.trim() || undefined,
        body: body.trim() || undefined,
      });
    } catch (error: any) {
      alert(error?.message || 'Failed to submit review');
    }
  };

  return (
    <div className="mt-12 border-t pt-8">
      <h2 className="text-2xl font-bold mb-6">Customer Reviews</h2>

      {/* Review Stats */}
      {stats.totalReviews > 0 && (
        <div className="mb-6 p-4 bg-muted rounded-lg">
          <div className="flex items-center gap-4">
            <div>
              <div className="text-3xl font-bold">{stats.averageRating.toFixed(1)}</div>
              <div className="text-sm text-muted-foreground">out of 5</div>
            </div>
            <div className="flex-1">
              <div className="text-sm font-medium mb-1">{stats.totalReviews} reviews</div>
              <div className="flex gap-1">
                {[5, 4, 3, 2, 1].map((star) => (
                  <span key={star} className="text-yellow-400">
                    ★
                  </span>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Review Form */}
      {isAuthenticated && (
        <div className="mb-6">
          {!showReviewForm ? (
            <Button onClick={() => setShowReviewForm(true)} variant="outline">
              Write a Review
            </Button>
          ) : (
            <form onSubmit={handleSubmit} className="border rounded-lg p-6 space-y-4">
              <div>
                <label className="block mb-2 text-sm font-medium">Rating</label>
                <div className="flex gap-1">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <button
                      key={star}
                      type="button"
                      onClick={() => setRating(star)}
                      className={`text-2xl ${
                        star <= rating ? 'text-yellow-400' : 'text-gray-300'
                      }`}
                    >
                      ★
                    </button>
                  ))}
                </div>
              </div>
              <div>
                <label className="block mb-2 text-sm font-medium">Title (Optional)</label>
                <Input
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Summary of your experience"
                />
              </div>
              <div>
                <label className="block mb-2 text-sm font-medium">Review (Optional)</label>
                <textarea
                  value={body}
                  onChange={(e) => setBody(e.target.value)}
                  className="w-full px-3 py-2 border rounded min-h-[100px]"
                  placeholder="Share your thoughts about this product..."
                />
              </div>
              <div className="flex gap-2">
                <Button type="submit" disabled={createReviewMutation.isPending}>
                  {createReviewMutation.isPending ? 'Submitting...' : 'Submit Review'}
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => {
                    setShowReviewForm(false);
                    setTitle('');
                    setBody('');
                  }}
                >
                  Cancel
                </Button>
              </div>
            </form>
          )}
        </div>
      )}

      {/* Reviews List */}
      {reviews.length === 0 ? (
        <p className="text-muted-foreground">No reviews yet. Be the first to review!</p>
      ) : (
        <div className="space-y-6">
          {reviews.map((review: any) => (
            <div key={review.id} className="border-b pb-6 last:border-0">
              <div className="flex items-start justify-between mb-2">
                <div>
                  <p className="font-medium">{review.user?.name || 'Anonymous'}</p>
                  <p className="text-sm text-muted-foreground">
                    {new Date(review.createdAt).toLocaleDateString()}
                  </p>
                </div>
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
              </div>
              {review.title && (
                <h4 className="font-semibold mb-2">{review.title}</h4>
              )}
              {review.body && (
                <p className="text-muted-foreground mb-2">{review.body}</p>
              )}
              {review.photos && Array.isArray(review.photos) && review.photos.length > 0 && (
                <div className="flex gap-2 mt-2">
                  {review.photos.map((photo: string, idx: number) => (
                    <Image
                      key={idx}
                      src={photo}
                      alt={`Review photo ${idx + 1}`}
                      width={100}
                      height={100}
                      className="rounded object-cover"
                    />
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

