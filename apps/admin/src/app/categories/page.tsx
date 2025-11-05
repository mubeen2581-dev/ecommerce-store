'use client';

import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { api } from '@/lib/api';
import { ProtectedRoute } from '@/components/protected-route';
import { Button, Input } from '@ecommerce/ui';

export default function AdminCategoriesPage() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [name, setName] = useState('');
  const [slug, setSlug] = useState('');
  const [parentId, setParentId] = useState('');

  const { data, isLoading } = useQuery({
    queryKey: ['admin-categories'],
    queryFn: () => api.getAdminCategories(),
  });

  const createMutation = useMutation({
    mutationFn: (data: { name: string; slug: string; parentId?: string }) =>
      api.createCategory(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-categories'] });
      setShowCreateForm(false);
      setName('');
      setSlug('');
      setParentId('');
    },
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, data }: { id: string; data: { name?: string; slug?: string; parentId?: string } }) =>
      api.updateCategory(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-categories'] });
      setEditingId(null);
      setName('');
      setSlug('');
      setParentId('');
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => api.deleteCategory(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-categories'] });
    },
  });

  const categories = (data as any)?.data || [];

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (editingId) {
      updateMutation.mutate({
        id: editingId,
        data: { name, slug, parentId: parentId || undefined },
      });
    } else {
      createMutation.mutate({
        name,
        slug,
        parentId: parentId || undefined,
      });
    }
  };

  const handleEdit = (category: any) => {
    setEditingId(category.id);
    setName(category.name);
    setSlug(category.slug);
    setParentId(category.parentId || '');
    setShowCreateForm(true);
  };

  const handleDelete = async (id: string, name: string) => {
    if (!confirm(`Delete category "${name}"?`)) return;
    try {
      await deleteMutation.mutateAsync(id);
    } catch (err) {
      alert('Failed to delete category');
    }
  };

  const generateSlug = (text: string) => {
    return text
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)/g, '');
  };

  return (
    <ProtectedRoute requireAuth>
      <div className="min-h-screen bg-background">
        <header className="border-b">
          <div className="container mx-auto px-4 py-4 flex justify-between items-center">
            <Link href="/" className="text-muted-foreground hover:text-foreground">
              ← Dashboard
            </Link>
            <Button onClick={() => {
              setShowCreateForm(true);
              setEditingId(null);
              setName('');
              setSlug('');
              setParentId('');
            }}>
              New Category
            </Button>
          </div>
        </header>

        <main className="container mx-auto px-4 py-8">
          {showCreateForm && (
            <div className="mb-6 border rounded-lg p-6 bg-card">
              <h2 className="text-xl font-bold mb-4">
                {editingId ? 'Edit Category' : 'New Category'}
              </h2>
              <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                  <label className="block mb-2 text-sm font-medium">Name</label>
                  <Input
                    value={name}
                    onChange={(e) => {
                      setName(e.target.value);
                      if (!editingId) setSlug(generateSlug(e.target.value));
                    }}
                    required
                  />
                </div>
                <div>
                  <label className="block mb-2 text-sm font-medium">Slug</label>
                  <Input
                    value={slug}
                    onChange={(e) => setSlug(e.target.value)}
                    required
                    pattern="^[a-z0-9-]+$"
                  />
                </div>
                <div>
                  <label className="block mb-2 text-sm font-medium">Parent Category</label>
                  <select
                    value={parentId}
                    onChange={(e) => setParentId(e.target.value)}
                    className="w-full px-4 py-2 border rounded-md"
                  >
                    <option value="">None</option>
                    {categories
                      .filter((c: any) => c.id !== editingId)
                      .map((c: any) => (
                        <option key={c.id} value={c.id}>
                          {c.name}
                        </option>
                      ))}
                  </select>
                </div>
                <div className="flex gap-2">
                  <Button
                    type="submit"
                    disabled={createMutation.isPending || updateMutation.isPending}
                  >
                    {editingId ? 'Update' : 'Create'}
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => {
                      setShowCreateForm(false);
                      setEditingId(null);
                    }}
                  >
                    Cancel
                  </Button>
                </div>
              </form>
            </div>
          )}

          {isLoading && <div className="text-center py-12">Loading categories...</div>}

          {!isLoading && (
            <div className="border rounded-lg overflow-hidden">
              <table className="w-full">
                <thead className="bg-muted">
                  <tr>
                    <th className="text-left p-4">Name</th>
                    <th className="text-left p-4">Slug</th>
                    <th className="text-left p-4">Parent</th>
                    <th className="text-left p-4">Products</th>
                    <th className="text-left p-4">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {categories.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="text-center p-8 text-muted-foreground">
                        No categories found
                      </td>
                    </tr>
                  ) : (
                    categories.map((category: any) => (
                      <tr key={category.id} className="border-t">
                        <td className="p-4">{category.name}</td>
                        <td className="p-4">
                          <code className="text-xs bg-muted px-2 py-1 rounded">{category.slug}</code>
                        </td>
                        <td className="p-4">{category.parent?.name || '-'}</td>
                        <td className="p-4">{category.productCount || 0}</td>
                        <td className="p-4">
                          <div className="flex gap-2">
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => handleEdit(category)}
                            >
                              Edit
                            </Button>
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => handleDelete(category.id, category.name)}
                              disabled={deleteMutation.isPending}
                            >
                              Delete
                            </Button>
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          )}
        </main>
      </div>
    </ProtectedRoute>
  );
}

