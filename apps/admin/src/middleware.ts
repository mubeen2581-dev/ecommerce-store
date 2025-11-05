import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';

export function middleware(request: NextRequest) {
  // Add admin route protection here when auth is implemented
  // For now, just allow access
  return NextResponse.next();
}

export const config = {
  matcher: '/admin/:path*',
};

