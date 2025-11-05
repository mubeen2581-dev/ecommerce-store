'use client';

import { ProtectedRoute } from '@/components/protected-route';
import { useAuth } from '@/contexts/auth-context';
import { useQuery } from '@tanstack/react-query';
import { api } from '@/lib/api';
import Link from 'next/link';
import { Button } from '@ecommerce/ui';

export default function AdminDashboard() {
  const { user, logout, isAdmin, isLoading } = useAuth();

  // Fetch product count
  const { data: productsData } = useQuery({
    queryKey: ['admin-products-count'],
    queryFn: async () => {
      const result = await api.getAdminProducts({ page: 1, limit: 1 });
      return result;
    },
    enabled: isAdmin,
  });

  const productCount = (productsData as any)?.pagination?.total || 0;

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div>Loading...</div>
      </div>
    );
  }

  if (!isAdmin) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <h1 className="text-2xl font-bold mb-4">Access Denied</h1>
          <p className="text-muted-foreground mb-4">
            You need admin privileges to access this page.
          </p>
          <div className="flex gap-2 justify-center">
            <Link href="/login">
              <Button>Login</Button>
            </Link>
            <Link href="/">
              <Button variant="outline">Go to Home</Button>
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <ProtectedRoute requireAuth>
      <div className="min-h-screen bg-background">
        <header className="border-b">
          <div className="container mx-auto px-4 py-4 flex justify-between items-center">
            <h1 className="text-2xl font-bold">Admin Dashboard</h1>
            <div className="flex items-center space-x-4">
              <span className="text-sm text-muted-foreground">{user?.email}</span>
              <Button variant="outline" size="sm" onClick={() => logout()}>
                Logout
              </Button>
            </div>
          </div>
        </header>

        <main className="container mx-auto px-4 py-12">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
            <div className="border rounded-lg p-6">
              <h3 className="text-lg font-semibold mb-2">Total Revenue</h3>
              <p className="text-3xl font-bold">$0.00</p>
            </div>
            <div className="border rounded-lg p-6">
              <h3 className="text-lg font-semibold mb-2">Orders</h3>
              <p className="text-3xl font-bold">0</p>
            </div>
            <div className="border rounded-lg p-6">
              <h3 className="text-lg font-semibold mb-2">Products</h3>
              <p className="text-3xl font-bold">{productCount}</p>
            </div>
          </div>

          <section>
            <h2 className="text-2xl font-semibold mb-4">Quick Actions</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <Link href="/products" className="border rounded-lg p-6 hover:bg-accent block">
                <h3 className="font-semibold mb-2">Manage Products</h3>
                <p className="text-sm text-muted-foreground">Create and edit products</p>
              </Link>
              <Link href="/categories" className="border rounded-lg p-6 hover:bg-accent block">
                <h3 className="font-semibold mb-2">Manage Categories</h3>
                <p className="text-sm text-muted-foreground">Organize product categories</p>
              </Link>
              <Link href="/orders" className="border rounded-lg p-6 hover:bg-accent block">
                <h3 className="font-semibold mb-2">View Orders</h3>
                <p className="text-sm text-muted-foreground">Process and track orders</p>
              </Link>
            </div>
          </section>
        </main>
      </div>
    </ProtectedRoute>
  );
}

