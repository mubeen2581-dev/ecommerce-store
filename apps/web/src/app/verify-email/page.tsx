'use client';

import { useState, useEffect, Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { Button } from '@ecommerce/ui';
import { api } from '@/lib/api';

function VerifyEmailContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const token = searchParams.get('token');
  const [status, setStatus] = useState<'idle' | 'verifying' | 'success' | 'error'>('idle');
  const [message, setMessage] = useState('');

  const handleVerify = async () => {
    if (!token) return;

    setStatus('verifying');
    try {
      await api.verifyEmail({ token });
      setStatus('success');
      setMessage('Email verified successfully!');
      setTimeout(() => {
        router.push('/login');
      }, 2000);
    } catch (err: any) {
      setStatus('error');
      setMessage(err.message || 'Failed to verify email');
    }
  };

  useEffect(() => {
    if (token) {
      handleVerify();
    } else {
      setStatus('error');
      setMessage('Invalid verification link');
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token]);

  return (
    <div className="min-h-screen flex items-center justify-center bg-background">
      <div className="w-full max-w-md p-8 border rounded-lg bg-card text-center">
        <h1 className="text-2xl font-bold mb-6">Verify Email</h1>

        {status === 'verifying' && (
          <div>
            <p>Verifying your email...</p>
          </div>
        )}

        {status === 'success' && (
          <div>
            <p className="text-green-600 mb-4">✓ {message}</p>
            <p className="text-sm text-muted-foreground">Redirecting to login...</p>
          </div>
        )}

        {status === 'error' && (
          <div>
            <p className="text-destructive mb-4">{message}</p>
            <Button onClick={() => router.push('/login')}>Go to Login</Button>
          </div>
        )}
      </div>
    </div>
  );
}

export default function VerifyEmailPage() {
  return (
    <Suspense fallback={<div className="min-h-screen flex items-center justify-center">Loading...</div>}>
      <VerifyEmailContent />
    </Suspense>
  );
}

