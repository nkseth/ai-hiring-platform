import { NextResponse } from 'next/server';
import { signOut } from '@/auth';

export async function GET(request: Request) {
  // Get the base URL from environment variables or fallback
  const baseUrl = process.env.NEXTAUTH_URL || process.env.VERCEL_URL || new URL(request.url).origin;
  
  // Perform server-side sign out (this will clear cookies)
  await signOut({ redirect: false });
  // Redirect to sign-in page after logout
  const url = new URL('/auth/sign-in', baseUrl);
  return NextResponse.redirect(url);
}
