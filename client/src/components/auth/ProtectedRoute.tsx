'use client';

// ============================================================================
// PROTECTED ROUTE COMPONENT
// ============================================================================

import React, { useEffect } from 'react';
import { useRouter, useParams } from 'next/navigation';
import { useAuth } from '@/contexts/AuthContext';

interface ProtectedRouteProps {
  children: React.ReactNode;
  fallback?: React.ReactNode;
  redirectTo?: string;
}

export function ProtectedRoute({ 
  children, 
  fallback, 
  redirectTo = '/auth/login' 
}: ProtectedRouteProps) {
  const { isAuthenticated, loading, user } = useAuth();
  const router = useRouter();
  const params = useParams();
  const locale = params.locale as string;

  useEffect(() => {
    // Only redirect if definitely not authenticated and not loading
    if (!loading && !isAuthenticated) {
      console.log('🔒 ProtectedRoute: User not authenticated, redirecting to login');
      
      // Construct redirect URL with current page as return destination
      const currentPath = window.location.pathname;
      const redirectUrl = `/${locale}${redirectTo}?redirect=${encodeURIComponent(currentPath)}`;
      
      console.log('🔄 ProtectedRoute redirecting to:', redirectUrl);
      router.push(redirectUrl);
    }
  }, [isAuthenticated, loading, router, locale, redirectTo]);

  // Show loading state
  if (loading) {
    return fallback || (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-16 w-16 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-gray-600">Đang xác thực...</p>
        </div>
      </div>
    );
  }

  // Show nothing while redirecting
  if (!isAuthenticated) {
    return fallback || (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-16 w-16 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-gray-600">Đang chuyển hướng đến trang đăng nhập...</p>
        </div>
      </div>
    );
  }

  // User is authenticated, render children
  console.log('✅ ProtectedRoute: User authenticated, rendering content');
  return <>{children}</>;
}

export default ProtectedRoute;