'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/contexts/auth-context';

interface ProtectedRouteProps {
  children: React.ReactNode;
  requireAuth?: boolean;
  requireRole?: string;
  redirectTo?: string;
}

export function ProtectedRoute({
  children,
  requireAuth = true,
  requireRole,
  redirectTo = '/login',
}: ProtectedRouteProps) {
  const { user, isLoading, isAuthenticated, isAdmin } = useAuth();
  const router = useRouter();
  const [mounted, setMounted] = useState(false);

  // Prevent hydration mismatch by only rendering after mount
  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    // Don't redirect while still loading - wait for auth state to be determined
    // This prevents redirecting when the user query is still in progress
    if (!isLoading) {
      // If auth is required but user is not authenticated, redirect
      if (requireAuth && !isAuthenticated) {
        router.push(redirectTo);
      } 
      // If a specific role is required, check it
      else if (requireRole && user?.role !== requireRole && !isAdmin) {
        router.push(redirectTo);
      }
      // For admin routes, user must be an admin
      else if (requireAuth && !isAdmin) {
        router.push(redirectTo);
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isLoading, isAuthenticated, user, isAdmin, requireAuth, requireRole]);

  // Prevent hydration mismatch - show loading until mounted
  if (!mounted || isLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div>Loading...</div>
      </div>
    );
  }

  if (requireAuth && !isAuthenticated) {
    return null;
  }

  if (requireRole && user?.role !== requireRole && !isAdmin) {
    return null;
  }

  if (requireAuth && !isAdmin) {
    return null;
  }

  return <>{children}</>;
}

