import { createApiClient } from '@ecommerce/sdk';

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000/api/v1';

export const api = createApiClient(API_URL);

// Set access token helper (client-side only)
if (typeof window !== 'undefined') {
  const token = localStorage.getItem('accessToken');
  if (token) {
    api.setAccessToken(token);
  }
}
