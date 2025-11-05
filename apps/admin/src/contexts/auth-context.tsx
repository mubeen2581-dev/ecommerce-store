'use client';

import React, { createContext, useContext, useState, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '@/lib/api';
import { useRouter } from 'next/navigation';

interface User {
  id: string;
  email: string;
  name: string | null;
  phone: string | null;
  role: string;
  emailVerified: boolean;
  createdAt: string;
}

interface AuthContextType {
  user: User | null;
  isLoading: boolean;
  isAuthenticated: boolean;
  isAdmin: boolean;
  login: (email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  register: (email: string, password: string, name?: string) => Promise<void>;
  refreshUser: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const queryClient = useQueryClient();
  // Initialize from localStorage immediately (for SSR compatibility)
  const [accessToken, setAccessToken] = useState<string | null>(() => {
    if (typeof window !== 'undefined') {
      const token = localStorage.getItem('accessToken');
      if (token) {
        api.setAccessToken(token);
        return token;
      }
    }
    return null;
  });

  // Sync API client when token changes
  useEffect(() => {
    if (accessToken) {
      api.setAccessToken(accessToken);
    }
  }, [accessToken]);

  const {
    data: user,
    isLoading,
    refetch: refetchUser,
  } = useQuery({
    queryKey: ['auth', 'me'],
    queryFn: async () => {
      try {
        const data = await api.getMe();
        const userData = data as User;
        // Check if user is admin
        if (!['owner', 'admin', 'manager'].includes(userData.role)) {
          setAccessToken(null);
          api.setAccessToken(null);
          localStorage.removeItem('accessToken');
          router.push('/login');
          return null;
        }
        return userData;
      } catch (error: any) {
        if (error.code === 'UNAUTHORIZED') {
          try {
            const refreshData = await api.refreshToken();
            const newToken = (refreshData as any).accessToken;
            setAccessToken(newToken);
            api.setAccessToken(newToken);
            localStorage.setItem('accessToken', newToken);
            const userData = await api.getMe();
            const user = userData as User;
            if (!['owner', 'admin', 'manager'].includes(user.role)) {
              setAccessToken(null);
              api.setAccessToken(null);
              localStorage.removeItem('accessToken');
              router.push('/login');
              return null;
            }
            return user;
          } catch {
            setAccessToken(null);
            api.setAccessToken(null);
            localStorage.removeItem('accessToken');
            router.push('/login');
            return null;
          }
        }
        setAccessToken(null);
        api.setAccessToken(null);
        localStorage.removeItem('accessToken');
        return null;
      }
    },
    enabled: !!accessToken,
    retry: false,
  });

  const loginMutation = useMutation({
    mutationFn: async ({ email, password }: { email: string; password: string }) => {
      const response = await api.login({ email, password });
      const token = (response as any).accessToken;
      setAccessToken(token);
      api.setAccessToken(token);
      localStorage.setItem('accessToken', token);
      return response;
    },
    onSuccess: async (response) => {
      try {
        const user = (response as any).user;
        if (!['owner', 'admin', 'manager'].includes(user?.role)) {
          // Clear tokens but don't logout (to avoid errors)
          setAccessToken(null);
          api.setAccessToken(null);
          localStorage.removeItem('accessToken');
          router.push('/login');
          return;
        }
        router.push('/');
        queryClient.invalidateQueries({ queryKey: ['auth', 'me'] });
      } catch (error) {
        console.error('Login success handler error:', error);
      }
    },
    onError: (error: any) => {
      console.error('Login mutation error:', error);
    },
  });

  const registerMutation = useMutation({
    mutationFn: async ({
      email,
      password,
      name,
    }: {
      email: string;
      password: string;
      name?: string;
    }) => {
      const response = await api.register({ email, password, name });
      const token = (response as any).accessToken;
      if (token) {
        setAccessToken(token);
        api.setAccessToken(token);
        localStorage.setItem('accessToken', token);
      }
      return response;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['auth', 'me'] });
    },
  });

  const logoutMutation = useMutation({
    mutationFn: async () => {
      await api.logout();
    },
    onSuccess: () => {
      setAccessToken(null);
      api.setAccessToken(null);
      localStorage.removeItem('accessToken');
      queryClient.clear();
      router.push('/login');
    },
  });

  const login = async (email: string, password: string) => {
    try {
      await loginMutation.mutateAsync({ email, password });
    } catch (error: any) {
      // Re-throw with better error message
      throw new Error(error?.message || error?.code || 'Login failed. Please check your credentials.');
    }
  };

  const register = async (email: string, password: string, name?: string) => {
    await registerMutation.mutateAsync({ email, password, name });
  };

  const logout = async () => {
    await logoutMutation.mutateAsync();
  };

  const refreshUser = async () => {
    await refetchUser();
  };

  const isAdmin = user ? ['owner', 'admin', 'manager'].includes(user.role) : false;
  // isAuthenticated should be true if we have a user (and it's an admin)
  // OR if we have a token (user might still be loading - don't redirect until query completes)
  const isAuthenticated = !!user && isAdmin;
  // If we have a token but no user yet, we're still "authenticating" - don't redirect yet
  const hasToken = !!accessToken || (typeof window !== 'undefined' && !!localStorage.getItem('accessToken'));

  return (
    <AuthContext.Provider
      value={{
        user: user || null,
        isLoading: isLoading || loginMutation.isPending || registerMutation.isPending,
        isAuthenticated,
        isAdmin,
        login,
        logout,
        register,
        refreshUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}

