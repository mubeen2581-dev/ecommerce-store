'use client';

import { useState, useEffect, useRef } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import Image from 'next/image';
import { api } from '@/lib/api';
import { Input } from '@ecommerce/ui';

interface SearchBarProps {
  className?: string;
}

export function SearchBar({ className }: SearchBarProps) {
  const router = useRouter();
  const [query, setQuery] = useState('');
  const [isOpen, setIsOpen] = useState(false);
  const [debouncedQuery, setDebouncedQuery] = useState('');
  const searchRef = useRef<HTMLDivElement>(null);

  // Debounce search query
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedQuery(query);
    }, 300);

    return () => clearTimeout(timer);
  }, [query]);

  // Fetch autocomplete suggestions
  const { data: suggestions, isLoading } = useQuery({
    queryKey: ['autocomplete', debouncedQuery],
    queryFn: () => api.autocomplete(debouncedQuery, 8),
    enabled: debouncedQuery.length >= 2,
  });

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (searchRef.current && !searchRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (query.trim()) {
      setIsOpen(false);
      router.push(`/search?q=${encodeURIComponent(query.trim())}`);
    }
  };

  const handleSelect = (slug: string, type: 'product' | 'category' | 'brand') => {
    setIsOpen(false);
    setQuery('');
    if (type === 'product') {
      router.push(`/products/${slug}`);
    } else if (type === 'category') {
      router.push(`/products?category=${slug}`);
    } else if (type === 'brand') {
      router.push(`/products?brand=${slug}`);
    }
  };

  const suggestionsData = suggestions as any;
  const hasResults =
    suggestionsData &&
    (suggestionsData.products?.length > 0 ||
      suggestionsData.categories?.length > 0 ||
      suggestionsData.brands?.length > 0);

  return (
    <div ref={searchRef} className={`relative ${className || ''}`}>
      <form onSubmit={handleSubmit} className="relative">
        <Input
          type="text"
          placeholder="Search products..."
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setIsOpen(true);
          }}
          onFocus={() => {
            if (hasResults) setIsOpen(true);
          }}
          className="w-full"
        />
        <button
          type="submit"
          className="absolute right-2 top-1/2 -translate-y-1/2 px-3 py-1 text-sm text-muted-foreground hover:text-foreground"
        >
          🔍
        </button>
      </form>

      {/* Autocomplete Dropdown */}
      {isOpen && debouncedQuery.length >= 2 && (
        <div className="absolute z-50 w-full mt-1 bg-background border rounded-lg shadow-lg max-h-96 overflow-y-auto">
          {isLoading ? (
            <div className="p-4 text-center text-sm text-muted-foreground">Searching...</div>
          ) : hasResults ? (
            <div className="py-2">
              {/* Products */}
              {suggestionsData.products?.length > 0 && (
                <div>
                  <div className="px-4 py-2 text-xs font-semibold text-muted-foreground uppercase">
                    Products
                  </div>
                  {suggestionsData.products.map((product: any) => (
                    <button
                      key={product.id}
                      onClick={() => handleSelect(product.slug, 'product')}
                      className="w-full px-4 py-2 text-left hover:bg-muted flex items-center gap-3"
                    >
                      {product.image && (
                        <Image
                          src={product.image}
                          alt={product.title}
                          width={40}
                          height={40}
                          className="rounded object-cover"
                        />
                      )}
                      <span className="text-sm">{product.title}</span>
                    </button>
                  ))}
                </div>
              )}

              {/* Categories */}
              {suggestionsData.categories?.length > 0 && (
                <div>
                  <div className="px-4 py-2 text-xs font-semibold text-muted-foreground uppercase">
                    Categories
                  </div>
                  {suggestionsData.categories.map((category: any) => (
                    <button
                      key={category.id}
                      onClick={() => handleSelect(category.slug, 'category')}
                      className="w-full px-4 py-2 text-left hover:bg-muted text-sm"
                    >
                      {category.name}
                    </button>
                  ))}
                </div>
              )}

              {/* Brands */}
              {suggestionsData.brands?.length > 0 && (
                <div>
                  <div className="px-4 py-2 text-xs font-semibold text-muted-foreground uppercase">
                    Brands
                  </div>
                  {suggestionsData.brands.map((brand: any) => (
                    <button
                      key={brand.id}
                      onClick={() => handleSelect(brand.slug, 'brand')}
                      className="w-full px-4 py-2 text-left hover:bg-muted text-sm"
                    >
                      {brand.name}
                    </button>
                  ))}
                </div>
              )}

              {/* View All Results */}
              <div className="border-t mt-2">
                <button
                  onClick={handleSubmit}
                  className="w-full px-4 py-2 text-left hover:bg-muted text-sm font-medium"
                >
                  View all results for &quot;{debouncedQuery}&quot;
                </button>
              </div>
            </div>
          ) : debouncedQuery.length >= 2 ? (
            <div className="p-4 text-center text-sm text-muted-foreground">
              No results found
            </div>
          ) : null}
        </div>
      )}
    </div>
  );
}

