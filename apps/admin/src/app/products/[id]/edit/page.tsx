'use client';

import { useState, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useRouter, useParams } from 'next/navigation';
import Link from 'next/link';
import { api } from '@/lib/api';
import { ProtectedRoute } from '@/components/protected-route';
import { Button, Input } from '@ecommerce/ui';

export default function EditProductPage() {
  const router = useRouter();
  const params = useParams();
  const productId = params.id as string;
  const queryClient = useQueryClient();
  
  const [title, setTitle] = useState('');
  const [slug, setSlug] = useState('');
  const [description, setDescription] = useState('');
  const [brandId, setBrandId] = useState('');
  const [status, setStatus] = useState('draft');
  const [categoryIds, setCategoryIds] = useState<string[]>([]);
  const [variants, setVariants] = useState<Array<{
    sku: string;
    priceMinor: number;
    currency: string;
    barcode: string;
    weight?: number;
    dimensions?: { width: number; height: number; length: number };
    attributes?: Record<string, unknown>;
  }>>([
    { sku: '', priceMinor: 0, currency: 'USD', barcode: '', weight: undefined, attributes: {} },
  ]);
  const [images, setImages] = useState([{ url: '', alt: '', sort: 0 }]);

  const { data: productData, isLoading: loadingProduct } = useQuery({
    queryKey: ['admin-product', productId],
    queryFn: () => api.getAdminProduct(productId),
    enabled: !!productId,
  });

  const { data: brandsData } = useQuery({
    queryKey: ['admin-brands'],
    queryFn: () => api.getAdminBrands(),
  });

  const { data: categoriesData } = useQuery({
    queryKey: ['admin-categories'],
    queryFn: () => api.getAdminCategories(),
  });

  useEffect(() => {
    if (productData) {
      const product = productData as any;
      setTitle(product.title || '');
      setSlug(product.slug || '');
      setDescription(product.description || '');
      setBrandId(product.brandId || '');
      setStatus(product.status || 'draft');
      setCategoryIds(product.categories?.map((c: any) => c.id) || []);
      setVariants(
        product.variants?.length > 0
          ? product.variants.map((v: any) => ({
              sku: v.sku || '',
              priceMinor: v.priceMinor || 0,
              currency: v.currency || 'USD',
              barcode: v.barcode || '',
              weight: v.weight,
              dimensions: v.dimensions,
              attributes: v.attributes || {},
            }))
          : [{ sku: '', priceMinor: 0, currency: 'USD', barcode: '', weight: undefined, attributes: {} }]
      );
      setImages(
        product.images?.length > 0
          ? product.images.map((img: any) => ({
              url: img.url || '',
              alt: img.alt || '',
              sort: img.sort || 0,
            }))
          : [{ url: '', alt: '', sort: 0 }]
      );
    }
  }, [productData]);

  const updateMutation = useMutation({
    mutationFn: (data: any) => api.updateProduct(productId, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-products'] });
      queryClient.invalidateQueries({ queryKey: ['admin-product', productId] });
      router.push('/products');
    },
    onError: (error: any) => {
      console.error('Update product mutation error:', error);
    },
  });

  const brands = (brandsData as any)?.data || [];
  const categories = (categoriesData as any)?.data || [];

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    // Ensure currency is exactly 3 characters for validation
    const validVariants = variants
      .filter((v) => v.sku && v.priceMinor > 0)
      .map((v) => ({
        sku: v.sku.trim(),
        barcode: v.barcode?.trim() || undefined,
        priceMinor: parseInt(String(v.priceMinor)) || 0,
        currency: (v.currency || 'USD').substring(0, 3).toUpperCase(),
        weight: v.weight ? parseFloat(String(v.weight)) : undefined,
        dimensions: v.dimensions || undefined,
        attributes: v.attributes || undefined,
      }));

    const productUpdateData: any = {
      title: title.trim(),
      slug: slug.trim(),
      description: description?.trim() || undefined,
      brandId: brandId || undefined,
      status,
    };

    // Only include variants if we have valid ones (for updates, can be omitted to keep existing)
    if (validVariants.length > 0) {
      productUpdateData.variants = validVariants;
    }

    // Only include images if we have valid ones
    const validImages = images
      .filter((img) => img.url?.trim())
      .map((img, index) => ({
        url: img.url.trim(),
        alt: img.alt?.trim() || undefined,
        sort: img.sort ?? index,
      }));
    
    if (validImages.length > 0) {
      productUpdateData.images = validImages;
    }

    // Only include categories if we have any
    const validCategoryIds = categoryIds.filter(Boolean);
    if (validCategoryIds.length > 0) {
      productUpdateData.categoryIds = validCategoryIds;
    }

    try {
      await updateMutation.mutateAsync(productUpdateData);
    } catch (err: any) {
      console.error('Update product error:', err);
      console.error('Validation errors:', err?.errors);
      console.error('Data sent:', productUpdateData);
      
      let errorMessage = 'Failed to update product';
      if (err?.errors && Array.isArray(err.errors) && err.errors.length > 0) {
        // Show detailed validation errors
        const errorDetails = err.errors.map((e: any) => `${e.path?.join('.') || 'field'}: ${e.message}`).join('\n');
        errorMessage = `Validation errors:\n${errorDetails}`;
      } else if (err?.message) {
        errorMessage = err.message;
      } else if (err?.code) {
        errorMessage = err.code;
      }
      alert(errorMessage);
    }
  };

  const addVariant = () => {
    setVariants([...variants, { sku: '', priceMinor: 0, currency: 'USD', barcode: '', weight: undefined, attributes: {} }]);
  };

  const removeVariant = (index: number) => {
    setVariants(variants.filter((_, i) => i !== index));
  };

  const updateVariant = (index: number, field: string, value: any) => {
    const updated = [...variants];
    updated[index] = { ...updated[index], [field]: value };
    setVariants(updated);
  };

  const addImage = () => {
    setImages([...images, { url: '', alt: '', sort: images.length }]);
  };

  const removeImage = (index: number) => {
    setImages(images.filter((_, i) => i !== index).map((img, idx) => ({ ...img, sort: idx })));
  };

  const updateImage = (index: number, field: string, value: string) => {
    const updated = [...images];
    updated[index] = { ...updated[index], [field]: value };
    setImages(updated);
  };

  if (loadingProduct) {
    return (
      <ProtectedRoute requireAuth>
        <div className="min-h-screen bg-background flex items-center justify-center">
          <div>Loading product...</div>
        </div>
      </ProtectedRoute>
    );
  }

  return (
    <ProtectedRoute requireAuth>
      <div className="min-h-screen bg-background">
        <header className="border-b">
          <div className="container mx-auto px-4 py-4 flex justify-between items-center">
            <Link href="/products" className="text-muted-foreground hover:text-foreground">
              ← Back to Products
            </Link>
            <h1 className="text-2xl font-bold">Edit Product</h1>
          </div>
        </header>

        <main className="container mx-auto px-4 py-8 max-w-4xl">
          <form onSubmit={handleSubmit} className="space-y-6">
            <div className="border rounded-lg p-6 space-y-4">
              <h2 className="text-xl font-bold">Basic Information</h2>
              
              <div>
                <label className="block mb-2 text-sm font-medium">Title *</label>
                <Input
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  required
                />
              </div>

              <div>
                <label className="block mb-2 text-sm font-medium">Slug *</label>
                <Input
                  value={slug}
                  onChange={(e) => setSlug(e.target.value)}
                  required
                  pattern="^[a-z0-9-]+$"
                />
              </div>

              <div>
                <label className="block mb-2 text-sm font-medium">Description</label>
                <textarea
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="w-full px-4 py-2 border rounded-md min-h-[100px]"
                />
              </div>

              <div>
                <label className="block mb-2 text-sm font-medium">Brand</label>
                <select
                  value={brandId}
                  onChange={(e) => setBrandId(e.target.value)}
                  className="w-full px-4 py-2 border rounded-md"
                >
                  <option value="">None</option>
                  {brands.map((brand: any) => (
                    <option key={brand.id} value={brand.id}>
                      {brand.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block mb-2 text-sm font-medium">Status *</label>
                <select
                  value={status}
                  onChange={(e) => setStatus(e.target.value)}
                  className="w-full px-4 py-2 border rounded-md"
                  required
                >
                  <option value="draft">Draft</option>
                  <option value="published">Published</option>
                  <option value="archived">Archived</option>
                </select>
              </div>

              <div>
                <label className="block mb-2 text-sm font-medium">Categories</label>
                <div className="space-y-2 max-h-40 overflow-y-auto border rounded p-2">
                  {categories.map((category: any) => (
                    <label key={category.id} className="flex items-center space-x-2">
                      <input
                        type="checkbox"
                        checked={categoryIds.includes(category.id)}
                        onChange={(e) => {
                          if (e.target.checked) {
                            setCategoryIds([...categoryIds, category.id]);
                          } else {
                            setCategoryIds(categoryIds.filter((id) => id !== category.id));
                          }
                        }}
                      />
                      <span>{category.name}</span>
                    </label>
                  ))}
                </div>
              </div>
            </div>

            <div className="border rounded-lg p-6 space-y-4">
              <div className="flex justify-between items-center">
                <h2 className="text-xl font-bold">Variants *</h2>
                <Button type="button" variant="outline" onClick={addVariant}>
                  Add Variant
                </Button>
              </div>
              
              {variants.map((variant, index) => (
                <div key={index} className="border rounded p-4 space-y-3">
                  <div className="flex justify-between items-center mb-2">
                    <span className="font-medium">Variant {index + 1}</span>
                    {variants.length > 1 && (
                      <Button type="button" variant="outline" size="sm" onClick={() => removeVariant(index)}>
                        Remove
                      </Button>
                    )}
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block mb-1 text-xs font-medium">SKU *</label>
                      <Input
                        value={variant.sku}
                        onChange={(e) => updateVariant(index, 'sku', e.target.value)}
                        required
                      />
                    </div>
                    <div>
                      <label className="block mb-1 text-xs font-medium">Price (cents) *</label>
                      <Input
                        type="number"
                        value={variant.priceMinor}
                        onChange={(e) => updateVariant(index, 'priceMinor', parseInt(e.target.value) || 0)}
                        required
                        min="1"
                      />
                    </div>
                    <div>
                      <label className="block mb-1 text-xs font-medium">Currency</label>
                      <Input value={variant.currency} onChange={(e) => updateVariant(index, 'currency', e.target.value)} />
                    </div>
                    <div>
                      <label className="block mb-1 text-xs font-medium">Barcode</label>
                      <Input value={variant.barcode} onChange={(e) => updateVariant(index, 'barcode', e.target.value)} />
                    </div>
                  </div>
                </div>
              ))}
            </div>

            <div className="border rounded-lg p-6 space-y-4">
              <div className="flex justify-between items-center">
                <h2 className="text-xl font-bold">Images</h2>
                <Button type="button" variant="outline" onClick={addImage}>
                  Add Image
                </Button>
              </div>
              
              {images.map((image, index) => (
                <div key={index} className="border rounded p-4 space-y-2">
                  <div className="flex justify-between items-center mb-2">
                    <span className="font-medium">Image {index + 1}</span>
                    <Button type="button" variant="outline" size="sm" onClick={() => removeImage(index)}>
                      Remove
                    </Button>
                  </div>
                  <div>
                    <label className="block mb-1 text-xs font-medium">URL *</label>
                    <Input
                      value={image.url}
                      onChange={(e) => updateImage(index, 'url', e.target.value)}
                      type="url"
                    />
                  </div>
                  <div>
                    <label className="block mb-1 text-xs font-medium">Alt Text</label>
                    <Input
                      value={image.alt}
                      onChange={(e) => updateImage(index, 'alt', e.target.value)}
                    />
                  </div>
                </div>
              ))}
            </div>

            <div className="flex gap-4">
              <Button type="submit" disabled={updateMutation.isPending}>
                {updateMutation.isPending ? 'Updating...' : 'Update Product'}
              </Button>
              <Link href="/products">
                <Button type="button" variant="outline">
                  Cancel
                </Button>
              </Link>
            </div>
          </form>
        </main>
      </div>
    </ProtectedRoute>
  );
}

