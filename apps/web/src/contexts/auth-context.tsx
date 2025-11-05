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
  login: (email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  register: (email: string, password: string, name?: string) => Promise<void>;
  refreshUser: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const [accessToken, setAccessToken] = useState<string | null>(null);

  // Initialize token from localStorage
  useEffect(() => {
    const token = localStorage.getItem('accessToken');
    if (token) {
      setAccessToken(token);
      api.setAccessToken(token);
    }
  }, []);

  // Fetch current user
  const {
    data: user,
    isLoading,
    refetch: refetchUser,
  } = useQuery({
    queryKey: ['auth', 'me'],
    queryFn: async () => {
      try {
        const data = await api.getMe();
        return data as User;
      } catch (error: any) {
        if (error.code === 'UNAUTHORIZED') {
          // Token expired, try refresh
          try {
            const refreshData = await api.refreshToken();
            const newToken = (refreshData as any).accessToken;
            setAccessToken(newToken);
            api.setAccessToken(newToken);
            localStorage.setItem('accessToken', newToken);
            const userData = await api.getMe();
            return userData as User;
          } catch {
            // Refresh failed, clear auth
            setAccessToken(null);
            api.setAccessToken(null);
            localStorage.removeItem('accessToken');
            return null;
          }
        }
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
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['auth', 'me'] });
      router.push('/');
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
      router.push('/');
    },
  });

  const login = async (email: string, password: string) => {
    await loginMutation.mutateAsync({ email, password });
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

  return (
    <AuthContext.Provider
      value={{
        user: user || null,
        isLoading: isLoading || loginMutation.isPending || registerMutation.isPending,
        isAuthenticated: !!user,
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

