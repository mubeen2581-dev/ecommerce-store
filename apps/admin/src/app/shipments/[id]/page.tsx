'use client';

import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import { api } from '@/lib/api';
import { ProtectedRoute } from '@/components/protected-route';
import { Button, Input } from '@ecommerce/ui';

export default function AdminShipmentPage() {
  const params = useParams();
  const router = useRouter();
  const queryClient = useQueryClient();
  const shipmentId = params.id as string;

  const { data: shipment, isLoading } = useQuery({
    queryKey: ['admin-shipment', shipmentId],
    queryFn: () => api.getShipment(shipmentId),
  });

  const [carrier, setCarrier] = useState('');
  const [service, setService] = useState('');
  const [tracking, setTracking] = useState('');
  const [status, setStatus] = useState('');

  const updateMutation = useMutation({
    mutationFn: (data: any) => api.updateShipment(shipmentId, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-shipment', shipmentId] });
      queryClient.invalidateQueries({ queryKey: ['admin-order'] });
    },
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await updateMutation.mutateAsync({
        carrier: carrier || undefined,
        service: service || undefined,
        tracking: tracking || undefined,
        status: status || undefined,
      });
      alert('Shipment updated successfully');
    } catch (error: any) {
      alert(error?.message || 'Failed to update shipment');
    }
  };

  if (isLoading || !shipment) {
    return (
      <ProtectedRoute requireAuth>
        <div className="min-h-screen bg-background">
          <div className="container mx-auto px-4 py-8">
            <div className="text-center">Loading shipment...</div>
          </div>
        </div>
      </ProtectedRoute>
    );
  }

  const shipmentData = shipment as any;

  return (
    <ProtectedRoute requireAuth>
      <div className="min-h-screen bg-background">
        <header className="border-b">
          <div className="container mx-auto px-4 py-4">
            <Link href={`/orders/${shipmentData.order?.id}`} className="text-muted-foreground hover:text-foreground">
              ← Back to Order
            </Link>
          </div>
        </header>

        <main className="container mx-auto px-4 py-8 max-w-2xl">
          <h1 className="text-3xl font-bold mb-6">Shipment Management</h1>

          <div className="border rounded-lg p-6 mb-6">
            <h2 className="text-xl font-semibold mb-4">Order Information</h2>
            <p className="text-sm text-muted-foreground">
              Order #{shipmentData.order?.id?.slice(0, 8)}
            </p>
            <p className="text-sm text-muted-foreground">
              Customer: {shipmentData.order?.user?.email || shipmentData.order?.email}
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block mb-2 text-sm font-medium">Carrier</label>
              <Input
                type="text"
                value={carrier || shipmentData.carrier || ''}
                onChange={(e) => setCarrier(e.target.value)}
                placeholder="e.g., UPS, FedEx, USPS"
              />
            </div>

            <div>
              <label className="block mb-2 text-sm font-medium">Service</label>
              <Input
                type="text"
                value={service || shipmentData.service || ''}
                onChange={(e) => setService(e.target.value)}
                placeholder="e.g., Ground, Express, Priority"
              />
            </div>

            <div>
              <label className="block mb-2 text-sm font-medium">Tracking Number</label>
              <Input
                type="text"
                value={tracking || shipmentData.tracking || ''}
                onChange={(e) => setTracking(e.target.value)}
                placeholder="Enter tracking number"
              />
            </div>

            <div>
              <label className="block mb-2 text-sm font-medium">Status</label>
              <select
                value={status || shipmentData.status || 'pending'}
                onChange={(e) => setStatus(e.target.value)}
                className="w-full px-3 py-2 border rounded"
              >
                <option value="pending">Pending</option>
                <option value="in_transit">In Transit</option>
                <option value="delivered">Delivered</option>
                <option value="failed">Failed</option>
              </select>
            </div>

            <div className="flex gap-4">
              <Button type="submit" disabled={updateMutation.isPending}>
                {updateMutation.isPending ? 'Updating...' : 'Update Shipment'}
              </Button>
              <Link href={`/orders/${shipmentData.order?.id}`}>
                <Button variant="outline">Cancel</Button>
              </Link>
            </div>
          </form>
        </main>
      </div>
    </ProtectedRoute>
  );
}



