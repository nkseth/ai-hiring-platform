import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import { getToken } from 'next-auth/jwt';
import { getLocale, getLocaleFromPathname, removeLocaleFromPathname } from './i18n/locale';
import { defaultLocale, locales } from './i18n/config';

// Types for better type safety
interface UserData {
  role?: string;
  emailVerified?: boolean;
  mobileVerified?: boolean;
  currentOrganizationId?: number;
  currentOrgVerified?: boolean;
  currentOrgRoles?: {
    isCreator?: boolean;
  };
}

interface TokenData {
  accessToken?: string;
  error?: string;
  user?: UserData;
}

// Configuration constants
const PUBLIC_ROUTES = [
  '/auth/sign-in',
  '/auth/sign-up', 
  '/auth/forgot-password',
  '/auth/reset-password',
  '/join-organization',
  '/auth/admin-login',
  '/public/jobs',
  '/apply',
  '/public',
  '/privacy',
  '/terms',
  '/payment/success',
  '/payment/cancelled'
] as const;

const ADMIN_ROUTES = ['/admin', '/dashboard/admin'] as const;

const BYPASS_ROUTES = {
  LOGOUT: '/auth/logout',
  VERIFY_USER: '/onboarding/verify-user',
  CREATE_ORG: '/onboarding/create-organization',
  VERIFICATION_REQUIRED: '/dashboard/verification-required'
} as const;

// Helper functions for route checking
// IMPORTANT: Use exact match OR prefix + '/' to prevent greedy matching.
// Without this, a route like /publicXYZ would incorrectly match /public.
const isPublicRoute = (pathname: string): boolean => 
  PUBLIC_ROUTES.some(route => pathname === route || pathname.startsWith(route + '/'));

const isAdminRoute = (pathname: string): boolean => 
  ADMIN_ROUTES.some(route => pathname === route || pathname.startsWith(route + '/'));

const isAuthRoute = (pathname: string): boolean => 
  pathname === '/auth' || pathname.startsWith('/auth/');

// Helper functions for user state checking
const isAuthenticated = (token: TokenData | null): boolean => 
  !!token?.accessToken;

const isSessionExpired = (token: TokenData | null): boolean => 
  token?.error === 'TokenExpired';

const isAdmin = (user: UserData | undefined): boolean => 
  user?.role === 'ADMIN';

const needsEmailVerification = (user: UserData | undefined): boolean => 
  !user?.emailVerified;

// Feature flag: enable mobile verification via NEXT_PUBLIC_REQUIRE_MOBILE_VERIFICATION=true
const MOBILE_VERIFICATION_ENABLED = process.env.NEXT_PUBLIC_REQUIRE_MOBILE_VERIFICATION === 'true';

const needsMobileVerification = (user: UserData | undefined): boolean => 
  MOBILE_VERIFICATION_ENABLED && !user?.mobileVerified;

const hasNoOrganization = (user: UserData | undefined): boolean => 
  !user?.currentOrganizationId || user.currentOrganizationId === 0;

const isOrgVerified = (user: UserData | undefined): boolean => 
  !!user?.currentOrgVerified;

// Build the base URL for all redirects.
// SECURITY: In production, always set NEXTAUTH_URL to prevent open-redirect attacks
// via Host header spoofing. The request-derived fallback is only safe in development.
const getBaseUrl = (request: NextRequest): string => {
  if (process.env.NEXTAUTH_URL) {
    return process.env.NEXTAUTH_URL;
  }

  if (process.env.NODE_ENV === 'production') {
    // eslint-disable-next-line no-console
    console.warn('[middleware] NEXTAUTH_URL is not set in production — falling back to request host');
  }

  return `${request.nextUrl.protocol}//${request.nextUrl.host}`;
};

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const baseUrl = getBaseUrl(request);

  // STEP 0: Handle internationalization
  const pathnameIsMissingLocale = locales.every(
    (locale) => !pathname.startsWith(`/${locale}/`) && pathname !== `/${locale}`
  );

  // Redirect if there is no locale
  if (pathnameIsMissingLocale) {
    const locale = getLocale(request);
    
    // Safety net: skip locale prefix for API routes, Next.js internals, and static files.
    // Note: config.matcher already excludes most of these, but this handles edge cases.
    // We test for file extensions with a regex instead of pathname.includes('.')
    // to avoid false positives on routes like /user/john.doe/profile.
    if (pathname.startsWith('/api') || 
        pathname.startsWith('/_next') || 
        pathname === '/favicon.ico' ||
        /\.\w{2,4}$/.test(pathname)) {
      return NextResponse.next();
    }
    
    // Preserve search params when redirecting
    const searchParams = request.nextUrl.searchParams.toString();
    const newPath = `/${locale}${pathname.startsWith('/') ? '' : '/'}${pathname}`;
    const newUrl = searchParams ? `${newPath}?${searchParams}` : newPath;
    
    return NextResponse.redirect(
      new URL(newUrl, request.url)
    );
  }

  // Extract locale from pathname for further processing
  const currentLocale = getLocaleFromPathname(pathname);
  const pathnameWithoutLocale = removeLocaleFromPathname(pathname);

  // Get the token
  const token = await getToken({
    req: request,
    secret: process.env.NEXTAUTH_SECRET,
    cookieName: 'hireflow-session-token'
  });

  const user = token?.user;
  
  // Use pathname without locale for route checking
  const checkPath = pathnameWithoutLocale;
  const locale = currentLocale || defaultLocale;

  // ─────────────────────────────────────────────────────────────────────────────
  // STEP 1: Public routes — accessible to everyone
  // Authenticated users hitting auth pages (e.g., /auth/sign-in) are bounced
  // to the dashboard so they don't see the login form again.
  // ─────────────────────────────────────────────────────────────────────────────
  if (isPublicRoute(checkPath)) {
    // Always allow /join-organization regardless of auth status
    if (checkPath.startsWith('/join-organization')) {
      return NextResponse.next();
    }

    // Redirect authenticated users away from auth pages (except logout)
    if (isAuthenticated(token) && 
        isAuthRoute(checkPath) && 
        !checkPath.startsWith('/auth/logout')) {
      return NextResponse.redirect(new URL(`/${locale}/dashboard/overview`, baseUrl));
    }
    return NextResponse.next();
  }

  // ─────────────────────────────────────────────────────────────────────────────
  // STEP 2: Session expiration (MUST run before the general auth check)
  // An expired token may still exist but with accessToken cleared, causing the
  // auth check below to redirect to /sign-in without the session_expired reason.
  // Handling expiry first ensures the user sees the correct "session expired" UX.
  // ─────────────────────────────────────────────────────────────────────────────
  if (isSessionExpired(token)) {
    if (!checkPath.startsWith(BYPASS_ROUTES.LOGOUT)) {
      return NextResponse.redirect(
        new URL(`/${locale}/auth/logout?reason=session_expired`, baseUrl)
      );
    }
    return NextResponse.next();
  }

  // ─────────────────────────────────────────────────────────────────────────────
  // STEP 3: Unauthenticated users
  // No expired session, no valid token → redirect to sign-in.
  // ─────────────────────────────────────────────────────────────────────────────
  if (!isAuthenticated(token)) {
    return NextResponse.redirect(new URL(`/${locale}/auth/sign-in`, baseUrl));
  }

  // ─────────────────────────────────────────────────────────────────────────────
  // STEP 4: Guard against corrupted / tampered session
  // The token has an accessToken (isAuthenticated = true) but no user payload.
  // This can occur if the JWT was manually edited or the session is corrupted.
  // Force a clean logout so the user can re-authenticate.
  // ─────────────────────────────────────────────────────────────────────────────
  if (!user) {
    // eslint-disable-next-line no-console
    console.warn('[middleware] Authenticated token has no user data — forcing logout');
    return NextResponse.redirect(
      new URL(`/${locale}/auth/logout?reason=invalid_session`, baseUrl)
    );
  }

  // ─────────────────────────────────────────────────────────────────────────────
  // STEP 5: Authenticated user checks (in priority order)
  // ─────────────────────────────────────────────────────────────────────────────

  // Always allow the logout route to proceed without further checks
  if (checkPath.startsWith(BYPASS_ROUTES.LOGOUT)) {
    return NextResponse.next();
  }

  // PRIORITY 1: Email / mobile verification
  // Unverified users are forced to the verification page. We exempt:
  //   - The verification page itself (VERIFY_USER)
  //   - All /onboarding/* routes (prevents redirect loops between verify ↔ create-org)
  //   - Auth routes and /join-organization
  if ((needsEmailVerification(user) || needsMobileVerification(user)) &&
      !checkPath.startsWith(BYPASS_ROUTES.VERIFY_USER) &&
      !checkPath.startsWith('/onboarding/') &&
      !isAuthRoute(checkPath) &&
      !checkPath.startsWith('/join-organization')) {
    return NextResponse.redirect(new URL(`/${locale}/onboarding/verify-user`, baseUrl));
  }

  // PRIORITY 2: Organization requirement (skipped for ADMIN users)
  // Users without an org are redirected to create one. Onboarding and
  // join-org routes are exempt so the user can actually complete the flow.
  if (hasNoOrganization(user) && 
      !isAdmin(user) &&
      !checkPath.startsWith(BYPASS_ROUTES.CREATE_ORG) &&
      !checkPath.startsWith(BYPASS_ROUTES.VERIFY_USER) &&
      !checkPath.startsWith('/onboarding/') &&
      !checkPath.startsWith('/join-organization')) {
    return NextResponse.redirect(
      new URL(`/${locale}/onboarding/create-organization`, baseUrl)
    );
  }

  // PRIORITY 3: Organization verification (skipped for ADMIN users)
  // Users in an unverified org can only access the verification-required page,
  // admin routes, onboarding, and join-org.
  if (!isOrgVerified(user) &&
      !isAdmin(user) &&
      !checkPath.includes('/admin') &&
      !checkPath.startsWith(BYPASS_ROUTES.VERIFICATION_REQUIRED) &&
      !checkPath.startsWith('/onboarding/') &&
      !checkPath.startsWith('/join-organization')) {
    return NextResponse.redirect(
      new URL(`/${locale}/dashboard/verification-required`, baseUrl)
    );
  }

  // PRIORITY 4: Redirect verified users away from the verification-required page
  // If the org is now verified, there's no reason to stay on this page.
  if (isOrgVerified(user) &&
      checkPath.startsWith(BYPASS_ROUTES.VERIFICATION_REQUIRED)) {
    return NextResponse.redirect(new URL(`/${locale}/dashboard/overview`, baseUrl));
  }

  // STEP 6: Admin route protection
  // Non-admin users trying to access admin routes are redirected to the dashboard.
  if (isAdminRoute(checkPath) && !isAdmin(user)) {
    return NextResponse.redirect(new URL(`/${locale}/dashboard/overview`, baseUrl));
  }

  // ─────────────────────────────────────────────────────────────────────────────
  // STEP 7: All checks passed — allow the request to proceed
  // ─────────────────────────────────────────────────────────────────────────────
  return NextResponse.next();
}

// Configuration for which routes this middleware should run on
export const config = {
  matcher: [
    /*
     * Match all request paths except for the ones starting with:
     * - api (API routes)
     * - _next/static (static files)
     * - _next/image (image optimization files)
     * - favicon.ico (favicon file)
     * - Static assets (images, fonts, etc.)
     */
    '/((?!api|_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico|css|js)$).*)'
  ]
};
