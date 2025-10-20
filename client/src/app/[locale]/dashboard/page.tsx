'use client';

import React, { useEffect, useState } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { ProtectedRoute } from '@/components/auth/ProtectedRoute';
import { useParams } from 'next/navigation';
import { NFTSocialDashboard } from '@/components/nft/NFTSocialDashboard';

export default function DashboardPage() {
  const { loading, isAuthenticated, user } = useAuth();
  const params = useParams();
  const locale = params.locale as string;
  const [authChecked, setAuthChecked] = useState(false);

  // Ensure authentication state is fully resolved
  useEffect(() => {
    if (!loading) {
      // Small delay to ensure state is fully updated
      const timer = setTimeout(() => {
        setAuthChecked(true);
      }, 100);
      return () => clearTimeout(timer);
    }
  }, [loading]);

  // Don't render anything until auth is checked
  if (!authChecked) {
    return (
      <div className="min-h-screen bg-gray-50 dark:bg-gray-900 flex items-center justify-center transition-colors duration-200">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-purple-600 dark:border-purple-400 mx-auto"></div>
          <p className="mt-4 text-gray-600 dark:text-gray-400">
            {locale === 'vi' ? 'Đang kiểm tra xác thực...' : 'Checking authentication...'}
          </p>
        </div>
      </div>
    );
  }

  // Show loading state
  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 dark:bg-gray-900 flex items-center justify-center transition-colors duration-200">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-purple-600 dark:border-purple-400 mx-auto"></div>
          <p className="mt-4 text-gray-600 dark:text-gray-400">
            {locale === 'vi' ? 'Đang tải NFT Dashboard...' : 'Loading NFT Dashboard...'}
          </p>
        </div>
      </div>
    );
  }

  // Show not authenticated state
  if (!isAuthenticated) {
    return (
      <div className="min-h-screen bg-gray-50 dark:bg-gray-900 flex items-center justify-center transition-colors duration-200">
        <div className="text-center">
          <div className="text-2xl font-bold text-gray-900 dark:text-white mb-4">
            {locale === 'vi' ? 'Vui lòng đăng nhập' : 'Please Sign In'}
          </div>
          <p className="text-gray-600 dark:text-gray-400 mb-8">
            {locale === 'vi'
              ? 'Bạn cần đăng nhập để truy cập NFT Dashboard'
              : 'You need to sign in to access the NFT Dashboard'
            }
          </p>
          <a
            href={`/${locale}/auth/login?redirect=/dashboard`}
            className="inline-flex items-center px-6 py-3 border border-transparent text-base font-medium rounded-md shadow-sm text-white bg-purple-600 hover:bg-purple-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-purple-500"
          >
            {locale === 'vi' ? 'Đăng nhập' : 'Sign In'}
          </a>
        </div>
      </div>
    );
  }

  return <NFTSocialDashboard locale={locale} />;
} 