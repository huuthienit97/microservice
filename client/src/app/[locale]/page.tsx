'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/contexts/AuthContext';
import { useTranslations } from 'next-intl';
import { useParams } from 'next/navigation';

export default function LocaleHomePage() {
  const { isAuthenticated, loading } = useAuth();
  const router = useRouter();
  const t = useTranslations('HomePage');
  const params = useParams();
  const locale = params.locale as string;

  useEffect(() => {
    if (!loading) {
      if (isAuthenticated) {
        // Redirect to dashboard if authenticated
        console.log('User authenticated, redirecting to dashboard');
        router.push(`/${locale}/dashboard`);
      } else {
        // Redirect to login if not authenticated
        console.log('User not authenticated, redirecting to login');
        router.push(`/${locale}/auth/login`);
      }
    }
  }, [loading, isAuthenticated, router, locale]);

  // Loading state while checking auth and redirecting
  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50">
      <div className="text-center">
        <div className="animate-spin rounded-full h-16 w-16 border-b-2 border-blue-600 mx-auto mb-4"></div>
        <p className="text-gray-600 mb-2">
          {loading ? t('checkingAuth') : (isAuthenticated ? t('redirectingToDashboard') : t('redirectingToLogin'))}
        </p>
        <p className="text-sm text-gray-500">
          {t('locale')}: {locale.toUpperCase()}
        </p>
      </div>
    </div>
  );
}