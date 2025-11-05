'use client';

import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import { api } from '@/lib/api';
import { ProtectedRoute } from '@/components/protected-route';
import { Button, Input } from '@ecommerce/ui';

export default function AdminReturnPage() {
  const params = useParams();
  const router = useRouter();
  const queryClient = useQueryClient();
  const returnId = params.id as string;

  const { data: return_, isLoading } = useQuery({
    queryKey: ['admin-return', returnId],
    queryFn: () => api.getAdminReturn(returnId),
  });

  const [status, setStatus] = useState('');
  const [refundMinor, setRefundMinor] = useState('');

  const processMutation = useMutation({
    mutationFn: (data: any) => api.processReturn(returnId, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-return', returnId] });
      queryClient.invalidateQueries({ queryKey: ['admin-order'] });
      queryClient.invalidateQueries({ queryKey: ['admin-returns'] });
    },
  });

  const formatCurrency = (minor: number, currency: string = 'USD') => {
    return new Intl.NumberFormat('en-US', { style: 'currency', currency }).format(minor / 100);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await processMutation.mutateAsync({
        status,
        refundMinor: refundMinor ? parseInt(refundMinor) * 100 : undefined,
      });
      alert('Return processed successfully');
    } catch (error: any) {
      alert(error?.message || 'Failed to process return');
    }
  };

  if (isLoading || !return_) {
    return (
      <ProtectedRoute requireAuth>
        <div className="min-h-screen bg-background">
          <div className="container mx-auto px-4 py-8">
            <div className="text-center">Loading return...</div>
          </div>
        </div>
      </ProtectedRoute>
    );
  }

  const returnData = return_ as any;
  const orderTotals = (returnData.order?.totals as any) || {};

  return (
    <ProtectedRoute requireAuth>
      <div className="min-h-screen bg-background">
        <header className="border-b">
          <div className="container mx-auto px-4 py-4">
            <Link href={`/orders/${returnData.order?.id}`} className="text-muted-foreground hover:text-foreground">
              ← Back to Order
            </Link>
          </div>
        </header>

        <main className="container mx-auto px-4 py-8 max-w-2xl">
          <h1 className="text-3xl font-bold mb-6">Process Return</h1>

          <div className="border rounded-lg p-6 mb-6">
            <h2 className="text-xl font-semibold mb-4">Order Information</h2>
            <p className="text-sm text-muted-foreground">
              Order #{returnData.order?.id?.slice(0, 8)}
            </p>
            <p className="text-sm text-muted-foreground">
              Customer: {returnData.order?.user?.email || returnData.order?.email}
            </p>
            <p className="text-sm font-medium mt-2">
              Order Total: {formatCurrency(orderTotals.totalMinor || 0, returnData.order?.currency || 'USD')}
            </p>
          </div>

          <div className="border rounded-lg p-6 mb-6">
            <h2 className="text-xl font-semibold mb-4">Return Request</h2>
            <p className="text-sm text-muted-foreground mb-2">
              Status: <span className="capitalize font-medium">{returnData.status}</span>
            </p>
            {returnData.reason && (
              <div className="mt-2">
                <p className="text-sm font-medium">Reason:</p>
                <p className="text-sm text-muted-foreground">{returnData.reason}</p>
              </div>
            )}
            {returnData.refundMinor && (
              <p className="text-sm font-medium mt-2">
                Refund Amount: {formatCurrency(returnData.refundMinor, returnData.order?.currency || 'USD')}
              </p>
            )}
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block mb-2 text-sm font-medium">Status</label>
              <select
                value={status || returnData.status}
                onChange={(e) => setStatus(e.target.value)}
                className="w-full px-3 py-2 border rounded"
              >
                <option value="pending">Pending</option>
                <option value="approved">Approved</option>
                <option value="rejected">Rejected</option>
                <option value="completed">Completed</option>
              </select>
            </div>

            {status === 'completed' && (
              <div>
                <label className="block mb-2 text-sm font-medium">Refund Amount (USD)</label>
                <Input
                  type="number"
                  step="0.01"
                  value={refundMinor || (returnData.refundMinor ? returnData.refundMinor / 100 : '')}
                  onChange={(e) => setRefundMinor(e.target.value)}
                  placeholder="Enter refund amount"
                />
                <p className="text-xs text-muted-foreground mt-1">
                  Enter the amount to refund in dollars (e.g., 29.99)
                </p>
              </div>
            )}

            <div className="flex gap-4">
              <Button type="submit" disabled={processMutation.isPending}>
                {processMutation.isPending ? 'Processing...' : 'Process Return'}
              </Button>
              <Link href={`/orders/${returnData.order?.id}`}>
                <Button variant="outline">Cancel</Button>
              </Link>
            </div>
          </form>
        </main>
      </div>
    </ProtectedRoute>
  );
}



