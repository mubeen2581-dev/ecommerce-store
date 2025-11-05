'use client';

import { ProtectedRoute } from '@/components/protected-route';
import { useAuth } from '@/contexts/auth-context';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '@/lib/api';
import { Button, Input, Card, CardContent, CardHeader, CardTitle } from '@ecommerce/ui';
import { useState } from 'react';

function AccountProfile() {
  const { user, refreshUser } = useAuth();
  const queryClient = useQueryClient();
  const [name, setName] = useState(user?.name || '');
  const [phone, setPhone] = useState(user?.phone || '');

  const updateMutation = useMutation({
    mutationFn: async (data: { name?: string; phone?: string }) => {
      return api.updateProfile(data);
    },
    onSuccess: () => {
      refreshUser();
      alert('Profile updated successfully');
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    updateMutation.mutate({ name: name || undefined, phone: phone || undefined });
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle>Profile Information</CardTitle>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block mb-2 text-sm font-medium">Email</label>
            <Input value={user?.email || ''} disabled />
            {!user?.emailVerified && (
              <p className="text-xs text-yellow-600 mt-1">
                Email not verified. Check your email for verification link.
              </p>
            )}
          </div>
          <div>
            <label className="block mb-2 text-sm font-medium">Name</label>
            <Input value={name} onChange={(e) => setName(e.target.value)} />
          </div>
          <div>
            <label className="block mb-2 text-sm font-medium">Phone</label>
            <Input value={phone} onChange={(e) => setPhone(e.target.value)} />
          </div>
          <Button type="submit" disabled={updateMutation.isPending}>
            {updateMutation.isPending ? 'Saving...' : 'Save Changes'}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}

function AddressList() {
  const { data: addresses, isLoading } = useQuery({
    queryKey: ['addresses'],
    queryFn: () => api.getAddresses(),
  });

  if (isLoading) return <div>Loading addresses...</div>;

  return (
    <Card>
      <CardHeader>
        <CardTitle>Addresses</CardTitle>
      </CardHeader>
      <CardContent>
        {!addresses || (addresses as any[]).length === 0 ? (
          <p className="text-muted-foreground">No addresses saved</p>
        ) : (
          <div className="space-y-4">
            {(addresses as any[]).map((address) => (
              <div key={address.id} className="border rounded p-4">
                <div className="flex justify-between items-start">
                  <div>
                    <p className="font-semibold">{address.type}</p>
                    <p>{address.line1}</p>
                    {address.line2 && <p>{address.line2}</p>}
                    <p>
                      {address.city}, {address.region} {address.zip}
                    </p>
                    <p>{address.country}</p>
                    {address.isDefault && (
                      <span className="text-xs text-primary">Default</span>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}

export default function AccountPage() {
  const { user, logout } = useAuth();

  return (
    <ProtectedRoute>
      <div className="container mx-auto px-4 py-12">
        <div className="flex justify-between items-center mb-8">
          <h1 className="text-3xl font-bold">My Account</h1>
          <Button variant="outline" onClick={() => logout()}>
            Logout
          </Button>
        </div>

        <div className="space-y-6">
          <AccountProfile />
          <AddressList />
        </div>
      </div>
    </ProtectedRoute>
  );
}

