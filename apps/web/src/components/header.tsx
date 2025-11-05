'use client';

import Link from 'next/link';
import { CartIcon } from './cart-icon';
import { NavUser } from './nav-user';
import { SearchBar } from './search-bar';
import { CurrencySelector } from './currency-selector';

export function Header() {
  return (
    <header className="border-b sticky top-0 z-40 bg-background">
      <div className="container mx-auto px-4 py-4">
        <div className="flex flex-col md:flex-row gap-4 items-center justify-between">
          <Link href="/" className="text-2xl font-bold">
            E-Commerce Store
          </Link>
          
          <div className="flex-1 max-w-2xl w-full">
            <SearchBar />
          </div>

          <nav className="flex items-center space-x-4">
            <Link href="/products" className="hover:underline text-sm">
              Products
            </Link>
            <Link href="/wishlist" className="hover:underline text-sm">
              Wishlist
            </Link>
            <CurrencySelector />
            <CartIcon />
            <NavUser />
          </nav>
        </div>
      </div>
      <div className="container mx-auto px-4 pb-2 border-b">
        <div className="flex justify-center gap-6 text-xs text-muted-foreground">
          <Link href="/terms" className="hover:underline">Terms</Link>
          <Link href="/privacy" className="hover:underline">Privacy</Link>
          <Link href="/cookies" className="hover:underline">Cookies</Link>
        </div>
      </div>
    </header>
  );
}

