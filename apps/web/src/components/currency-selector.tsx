'use client';

import { useState, useEffect } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useCurrency } from '@/contexts/currency-context';
import { api } from '@/lib/api';
import { SUPPORTED_CURRENCIES } from '@/lib/currency';

export function CurrencySelector() {
  const { currency, setCurrency } = useCurrency();
  const [isOpen, setIsOpen] = useState(false);

  const { data: supported } = useQuery({
    queryKey: ['supported-currencies'],
    queryFn: () => api.getSupportedCurrencies(),
    staleTime: Infinity,
  });

  const currencies = (supported as any)?.currencies || SUPPORTED_CURRENCIES;
  const currentCurrency = currencies.find((c: any) => c.code === currency) || currencies[0];

  return (
    <div className="relative">
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="flex items-center gap-1 px-2 py-1 text-sm hover:bg-muted rounded"
      >
        <span>{currentCurrency?.symbol || '$'}</span>
        <span className="text-xs">{currency}</span>
        <svg
          className={`w-4 h-4 transition-transform ${isOpen ? 'rotate-180' : ''}`}
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
        >
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
        </svg>
      </button>

      {isOpen && (
        <>
          <div
            className="fixed inset-0 z-10"
            onClick={() => setIsOpen(false)}
          />
          <div className="absolute right-0 mt-1 w-48 bg-background border rounded-lg shadow-lg z-20 max-h-64 overflow-y-auto">
            {currencies.map((curr: any) => (
              <button
                key={curr.code}
                onClick={() => {
                  setCurrency(curr.code);
                  setIsOpen(false);
                }}
                className={`w-full px-4 py-2 text-left hover:bg-muted flex items-center justify-between ${
                  currency === curr.code ? 'bg-muted' : ''
                }`}
              >
                <div className="flex items-center gap-2">
                  <span className="font-medium">{curr.symbol}</span>
                  <span className="text-sm">{curr.code}</span>
                </div>
                <span className="text-xs text-muted-foreground">{curr.name}</span>
              </button>
            ))}
          </div>
        </>
      )}
    </div>
  );
}

