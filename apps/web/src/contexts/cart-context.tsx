'use client';

import React, { createContext, useContext, useState, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '@/lib/api';

interface CartItem {
  id: string;
  variantId: string;
  quantity: number;
  unitPriceMinor: number;
  variant?: {
    id: string;
    sku: string;
    product: {
      id: string;
      title: string;
      slug: string;
      images?: Array<{ url: string; alt: string | null }>;
    };
  };
}

interface Cart {
  id: string;
  items: CartItem[];
  totals?: {
    subtotalMinor: number;
    taxMinor: number;
    discountMinor: number;
    shippingMinor: number;
    totalMinor: number;
  };
}

interface CartContextType {
  cart: Cart | null;
  isLoading: boolean;
  itemCount: number;
  addItem: (variantId: string, quantity?: number) => Promise<void>;
  updateItem: (itemId: string, quantity: number) => Promise<void>;
  removeItem: (itemId: string) => Promise<void>;
  refreshCart: () => Promise<void>;
}

const CartContext = createContext<CartContextType | undefined>(undefined);

export function CartProvider({ children }: { children: React.ReactNode }) {
  const queryClient = useQueryClient();
  const [cart, setCart] = useState<Cart | null>(null);

  const { data: cartData, isLoading, refetch } = useQuery({
    queryKey: ['cart'],
    queryFn: () => api.getCart(),
    refetchOnWindowFocus: false,
    retry: 1,
  });

  useEffect(() => {
    if (cartData) {
      setCart(cartData as Cart);
    }
  }, [cartData]);

  const itemCount = cart?.items?.reduce((sum, item) => sum + item.quantity, 0) || 0;

  const addItemMutation = useMutation({
    mutationFn: ({ variantId, quantity }: { variantId: string; quantity: number }) =>
      api.addCartItem({ variantId, quantity }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['cart'] });
    },
  });

  const updateItemMutation = useMutation({
    mutationFn: ({ itemId, quantity }: { itemId: string; quantity: number }) =>
      api.updateCartItem(itemId, { quantity }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['cart'] });
    },
  });

  const removeItemMutation = useMutation({
    mutationFn: (itemId: string) => api.removeCartItem(itemId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['cart'] });
    },
  });

  const addItem = async (variantId: string, quantity: number = 1) => {
    try {
      await addItemMutation.mutateAsync({ variantId, quantity });
    } catch (error) {
      console.error('Failed to add item to cart:', error);
      throw error;
    }
  };

  const updateItem = async (itemId: string, quantity: number) => {
    if (quantity <= 0) {
      await removeItem(itemId);
      return;
    }
    try {
      await updateItemMutation.mutateAsync({ itemId, quantity });
    } catch (error) {
      console.error('Failed to update cart item:', error);
      throw error;
    }
  };

  const removeItem = async (itemId: string) => {
    try {
      await removeItemMutation.mutateAsync(itemId);
    } catch (error) {
      console.error('Failed to remove cart item:', error);
      throw error;
    }
  };

  const refreshCart = async () => {
    await refetch();
  };

  return (
    <CartContext.Provider
      value={{
        cart,
        isLoading,
        itemCount,
        addItem,
        updateItem,
        removeItem,
        refreshCart,
      }}
    >
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  const context = useContext(CartContext);
  if (context === undefined) {
    throw new Error('useCart must be used within a CartProvider');
  }
  return context;
}

