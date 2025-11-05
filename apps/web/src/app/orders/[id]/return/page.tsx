'use client';

import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import { api } from '@/lib/api';
import { ProtectedRoute } from '@/components/protected-route';
import { Button, Input } from '@ecommerce/ui';

export default function ReturnRequestPage() {
  const params = useParams();
  const router = useRouter();
  const queryClient = useQueryClient();
  const orderId = params.id as string;
  const [reason, setReason] = useState('');

  const { data: order, isLoading: orderLoading } = useQuery({
    queryKey: ['order', orderId],
    queryFn: () => api.getOrder(orderId),
  });

  const createReturnMutation = useMutation({
    mutationFn: (data: { orderId: string; reason?: string }) => api.createReturn(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['order', orderId] });
      router.push(`/orders/${orderId}`);
    },
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await createReturnMutation.mutateAsync({
        orderId,
        reason: reason.trim() || undefined,
      });
    } catch (error: any) {
      alert(error?.message || 'Failed to create return request');
    }
  };

  if (orderLoading) {
    return (
      <ProtectedRoute requireAuth>
        <div className="min-h-screen bg-background">
          <div className="container mx-auto px-4 py-12">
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
          <div className="container mx-auto px-4 py-12">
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

  return (
    <ProtectedRoute requireAuth>
      <div className="min-h-screen bg-background">
        <main className="container mx-auto px-4 py-12 max-w-2xl">
          <Link href={`/orders/${orderId}`} className="text-muted-foreground hover:text-foreground mb-6 inline-block">
            ← Back to Order
          </Link>

          <h1 className="text-3xl font-bold mb-6">Request Return</h1>

          <div className="border rounded-lg p-6 mb-6">
            <h2 className="text-xl font-semibold mb-4">Order Information</h2>
            <p className="text-sm text-muted-foreground mb-2">
              Order #{orderData.id.slice(0, 8)}
            </p>
            <p className="text-sm text-muted-foreground">
              Placed on {new Date(orderData.createdAt).toLocaleDateString()}
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-6">
            <div>
              <label className="block mb-2 text-sm font-medium">
                Reason for Return (Optional)
              </label>
              <textarea
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                className="w-full px-3 py-2 border rounded min-h-[120px]"
                placeholder="Please provide details about why you're returning this order..."
              />
            </div>

            <div className="flex gap-4">
              <Button
                type="submit"
                disabled={createReturnMutation.isPending}
              >
                {createReturnMutation.isPending ? 'Submitting...' : 'Submit Return Request'}
              </Button>
              <Link href={`/orders/${orderId}`}>
                <Button variant="outline">Cancel</Button>
              </Link>
            </div>
          </form>
        </main>
      </div>
    </ProtectedRoute>
  );
}


