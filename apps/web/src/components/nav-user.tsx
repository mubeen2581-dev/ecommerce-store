'use client';

import { useAuth } from '@/contexts/auth-context';
import Link from 'next/link';
import { Button } from '@ecommerce/ui';

export function NavUser() {
  const { user, isAuthenticated, logout } = useAuth();

  if (!isAuthenticated || !user) {
    return (
      <>
        <Link href="/login" className="hover:underline">
          Login
        </Link>
        <Link href="/register" className="hover:underline">
          Register
        </Link>
      </>
    );
  }

  return (
    <>
      <Link href="/account" className="hover:underline">
        {user.name || user.email}
      </Link>
      <Button variant="ghost" size="sm" onClick={() => logout()}>
        Logout
      </Button>
    </>
  );
}

