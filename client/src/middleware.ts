import createMiddleware from 'next-intl/middleware';
import { NextRequest, NextResponse } from 'next/server';
import { locales, defaultLocale } from './i18n/config';

console.log('🔧 Middleware loaded with config:', { locales, defaultLocale });

// Protected routes that require authentication
const PROTECTED_ROUTES = [
  '/dashboard',
  '/profile',
  '/admin',
  '/shared',
];

// Public routes that don't require authentication
const PUBLIC_ROUTES = [
  '/auth/login',
  '/auth/register',
  '/auth/forgot-password',
  '/auth/reset-password',
  '/',
];

// Create i18n middleware
const intlMiddleware = createMiddleware({
  locales,
  defaultLocale,
  localePrefix: 'always'
});

function isAuthenticatedUser(request: NextRequest): boolean {
  // Check for tokens in cookies and headers
  const cookieToken = request.cookies.get('auth_token')?.value;
  const headerToken = request.headers.get('authorization')?.replace('Bearer ', '');
  
  // Check for localStorage token via custom header (set by client)
  const localStorageToken = request.headers.get('x-auth-token');
  
  const hasToken = !!(cookieToken || headerToken || localStorageToken);
  
  console.log('🔐 Middleware auth check:', {
    cookieToken: !!cookieToken,
    headerToken: !!headerToken,
    localStorageToken: !!localStorageToken,
    hasToken
  });
  
  return hasToken;
}

function isProtectedRoute(pathname: string): boolean {
  // Remove locale prefix to check the actual route
  const pathWithoutLocale = pathname.replace(/^\/[a-z]{2}/, '');
  
  return PROTECTED_ROUTES.some(route => 
    pathWithoutLocale.startsWith(route)
  );
}

function isPublicRoute(pathname: string): boolean {
  // Remove locale prefix to check the actual route
  const pathWithoutLocale = pathname.replace(/^\/[a-z]{2}/, '');
  
  return PUBLIC_ROUTES.some(route => 
    pathWithoutLocale === route || pathWithoutLocale.startsWith(route)
  );
}

export default function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;
  
  console.log('🔧 Middleware called for:', pathname);

  // DISABLED: Server-side auth check causes infinite loops
  // Client-side AuthContext handles all authentication routing
  
  // Check if route requires authentication (disabled for now)
  if (false && isProtectedRoute(pathname)) {
    const isAuthenticated = isAuthenticatedUser(request);
    
    console.log('🔐 Protected route detected:', pathname, 'Authenticated:', isAuthenticated);
    
    if (!isAuthenticated) {
      console.log('❌ User not authenticated, redirecting to login');
      
      // Get the locale from the pathname
      const locale = pathname.split('/')[1];
      const isValidLocale = locales.includes(locale as any);
      const redirectLocale = isValidLocale ? locale : defaultLocale;
      
      // Redirect to login page with locale
      const loginUrl = new URL(`/${redirectLocale}/auth/login`, request.url);
      loginUrl.searchParams.set('redirect', pathname);
      
      return NextResponse.redirect(loginUrl);
    }
  }

  // DISABLED: Auth page redirect also causes conflicts
  // Client-side AuthContext handles authenticated user redirects
  
  // If user is authenticated and trying to access auth pages, redirect to dashboard (disabled)
  if (false && isPublicRoute(pathname) && pathname.includes('/auth/') && !pathname.includes('/auth/logout')) {
    const isAuthenticated = isAuthenticatedUser(request);
    
    // Skip redirect if this is a fresh login (check for specific header or timing)
    const isLoginRedirect = request.headers.get('x-login-redirect') === 'true';
    
    if (isAuthenticated && !isLoginRedirect) {
      console.log('✅ User already authenticated, redirecting from auth page to dashboard');
      
      // Get the locale from the pathname
      const locale = pathname.split('/')[1];
      const isValidLocale = locales.includes(locale as any);
      const redirectLocale = isValidLocale ? locale : defaultLocale;
      
      const dashboardUrl = new URL(`/${redirectLocale}/dashboard`, request.url);
      return NextResponse.redirect(dashboardUrl);
    }
  }

  // Continue with i18n middleware
  return intlMiddleware(request);
}

export const config = {
  matcher: [
    '/',
    '/((?!api|_next|_vercel|.*\\..*).*)'
  ]
};