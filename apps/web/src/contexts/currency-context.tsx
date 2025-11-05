'use client';

import { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '@/lib/api';
import { useAuth } from './auth-context';

interface CurrencyContextType {
  currency: string;
  setCurrency: (currency: string) => void;
  formatCurrency: (amountMinor: number) => string;
  getCurrencySymbol: () => string;
}

const CurrencyContext = createContext<CurrencyContextType | undefined>(undefined);

export function CurrencyProvider({ children }: { children: ReactNode }) {
  const { isAuthenticated } = useAuth();
  const queryClient = useQueryClient();
  const [currency, setCurrencyState] = useState<string>('USD');

  // Get user's currency preference if authenticated
  const { data: preference } = useQuery({
    queryKey: ['currency-preference'],
    queryFn: () => api.getCurrencyPreference(),
    enabled: isAuthenticated,
    staleTime: Infinity, // Currency preference doesn't change often
  });

  // Update currency from preference
  useEffect(() => {
    if (preference && (preference as any).currency) {
      setCurrencyState((preference as any).currency);
    } else {
      // Try to get from localStorage
      const saved = localStorage.getItem('currency');
      if (saved) {
        setCurrencyState(saved);
      }
    }
  }, [preference]);

  // Save to localStorage
  useEffect(() => {
    localStorage.setItem('currency', currency);
  }, [currency]);

  // Update user preference mutation
  const updateMutation = useMutation({
    mutationFn: (newCurrency: string) => api.updateCurrencyPreference(newCurrency),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['currency-preference'] });
    },
  });

  const setCurrency = (newCurrency: string) => {
    setCurrencyState(newCurrency);
    if (isAuthenticated) {
      updateMutation.mutate(newCurrency);
    }
  };

  const formatCurrency = (amountMinor: number): string => {
    const { formatCurrency: format } = require('@/lib/currency');
    return format(amountMinor, currency);
  };

  const getCurrencySymbol = (): string => {
    const { getCurrencySymbol: getSymbol } = require('@/lib/currency');
    return getSymbol(currency);
  };

  return (
    <CurrencyContext.Provider value={{ currency, setCurrency, formatCurrency, getCurrencySymbol }}>
      {children}
    </CurrencyContext.Provider>
  );
}

export function useCurrency() {
  const context = useContext(CurrencyContext);
  if (context === undefined) {
    throw new Error('useCurrency must be used within a CurrencyProvider');
  }
  return context;
}

