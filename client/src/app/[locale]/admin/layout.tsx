'use client';

import { useAuth, usePermissions } from '@/contexts/AuthContext';
import { AdminNavigation } from '@/components/admin/AdminNavigation';
import { useRouter } from 'next/navigation';
import { useEffect, ReactNode, useState } from 'react';
import { userService } from '@/lib/user.service';
import { useTranslations } from 'next-intl';
import { ThemeSwitcher } from '@/components/ui/ThemeSwitcher';
import { LanguageSwitcher } from '@/components/ui/LanguageSwitcher';

interface AdminLayoutProps {
  children: ReactNode;
}

export default function AdminLayout({ children }: AdminLayoutProps) {
  const { user, loading, isAuthenticated } = useAuth();
  const { hasMinimumRoleLevel } = usePermissions();
  const router = useRouter();
  const t = useTranslations('AdminDashboard');
  
  // State for role checking
  const [userRoles, setUserRoles] = useState<any[]>([]);
  const [rolesLoading, setRolesLoading] = useState(true);
  const [roleError, setRoleError] = useState<string | null>(null);
  const [rolesFetched, setRolesFetched] = useState(false);

  // Check admin access permission
  const hasAdminAccess = userRoles.some(role => role.level >= 70) || hasMinimumRoleLevel(70);

  // Fetch user roles when user is authenticated
  useEffect(() => {
    const fetchUserRoles = async () => {
      if (user?.id && isAuthenticated) {
        try {
          setRolesLoading(true);
          setRoleError(null);
          setRolesFetched(false);
          console.log('🔄 Fetching user roles for admin access...', user.id);
          
          const roles = await userService.getUserRoles(user.id);
          console.log('✅ User roles fetched:', roles);
          setUserRoles(roles || []);
        } catch (error) {
          console.error('❌ Failed to fetch user roles:', error);
          setRoleError(error instanceof Error ? error.message : 'Failed to fetch roles');
          setUserRoles([]);
        } finally {
          setRolesLoading(false);
          setRolesFetched(true);
        }
      } else {
        setUserRoles([]);
        setRolesLoading(false);
        setRolesFetched(false);
      }
    };

    fetchUserRoles();
  }, [user?.id, isAuthenticated]);

  useEffect(() => {
    if (!loading && !rolesLoading && rolesFetched) {
      if (!isAuthenticated) {
        router.push('/auth/login?redirect=/admin/dashboard');
        return;
      }

      // Only check admin access after roles have been fetched
      if (isAuthenticated && user?.id && !hasAdminAccess) {
        console.log('❌ Admin access denied after roles fetch. User roles:', userRoles);
        router.push('/dashboard?error=access_denied');
        return;
      }
      
      if (hasAdminAccess) {
        console.log('✅ Admin access granted after roles fetch. User roles:', userRoles);
      }
    }
  }, [loading, rolesLoading, rolesFetched, isAuthenticated, hasAdminAccess, router, userRoles, user?.id]);

  if (loading || rolesLoading || (isAuthenticated && !rolesFetched)) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50 dark:bg-gray-900">
        <div className="text-center">
          <div className="animate-spin rounded-full h-16 w-16 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-gray-600 dark:text-gray-400">
            {loading ? t('loading.authenticating') : t('loading.checkingAccess')}
          </p>
        </div>
      </div>
    );
  }

  if (!isAuthenticated) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50 dark:bg-gray-900">
        <div className="text-center">
          <h1 className="text-2xl font-bold text-gray-900 dark:text-gray-100 mb-4">
            {t('access.pleaseLogin')}
          </h1>
          <p className="text-gray-600 dark:text-gray-400 mb-8">
            {t('access.loginRequired')}
          </p>
          <a
            href="/auth/login"
            className="bg-blue-600 text-white px-6 py-2 rounded-lg hover:bg-blue-700 transition-colors"
          >
            {t('actions.login')}
          </a>
        </div>
      </div>
    );
  }

  if (!hasAdminAccess) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50 dark:bg-gray-900">
        <div className="text-center">
          <div className="mx-auto w-24 h-24 bg-red-100 dark:bg-red-900/30 rounded-full flex items-center justify-center mb-6">
            <svg
              className="w-12 h-12 text-red-600 dark:text-red-400"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth="2"
                d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.732-.833-2.464 0L4.35 16.5c-.77.833.192 2.5 1.732 2.5z"
              />
            </svg>
          </div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-gray-100 mb-4">
            {t('access.denied')}
          </h1>
          <p className="text-gray-600 dark:text-gray-400 mb-2">
            {t('access.noPermission')}
          </p>
          <p className="text-sm text-gray-500 dark:text-gray-500 mb-2">
            {t('access.requiredRole')}
          </p>
          {userRoles.length > 0 ? (
            <div className="text-xs text-gray-400 dark:text-gray-600 mb-8 bg-gray-100 dark:bg-gray-800 p-3 rounded">
              <p className="font-medium">{t('access.currentRoles')}</p>
              {userRoles.map((role, index) => (
                <p key={index}>• {role.name} (Level {role.level})</p>
              ))}
            </div>
          ) : (
            <p className="text-xs text-gray-400 dark:text-gray-600 mb-8">
              {roleError ? `Lỗi: ${roleError}` : t('access.noRoles')}
            </p>
          )}
          <div className="space-x-4">
            <a
              href="/dashboard"
              className="bg-blue-600 text-white px-6 py-2 rounded-lg hover:bg-blue-700 transition-colors"
            >
              {t('actions.backToMain')}
            </a>
            <a
              href="/profile"
              className="bg-gray-600 dark:bg-gray-700 text-white px-6 py-2 rounded-lg hover:bg-gray-700 dark:hover:bg-gray-600 transition-colors"
            >
              {t('actions.profile')}
            </a>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="flex h-screen bg-gray-50 dark:bg-gray-900">
      {/* Sidebar */}
      <div className="flex-shrink-0">
        {/* Khi sidebar collapsed, phần Main sẽ tự mở rộng vì không cố định width */}
        <AdminNavigation />
      </div>

      {/* Main content */}
      <div className="flex-1 min-w-0 flex flex-col overflow-hidden">
        {/* Top bar */}
        <header className="bg-white dark:bg-gray-800 shadow-sm border-b border-gray-200 dark:border-gray-700">
          <div className="px-6 py-4">
            <div className="flex items-center justify-between">
              <div>
                <h1 className="text-xl font-semibold text-gray-900 dark:text-gray-100">
                  {t('title')}
                </h1>
                <p className="text-sm text-gray-600 dark:text-gray-400">
                  {t('welcome', { name: `${user?.firstName} ${user?.lastName}` })}
                </p>
              </div>

              <div className="flex items-center space-x-4">
                {/* Theme and Language Switchers */}
                <ThemeSwitcher />
                <LanguageSwitcher />

                {/* Notification badge */}
                <div className="relative">
                  <button className="p-2 text-gray-400 dark:text-gray-500 hover:text-gray-600 dark:hover:text-gray-300 transition-colors">
                    <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 17h5l-5 5v-5z"/>
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 7h6a2 2 0 012 2v9a2 2 0 01-2 2H5a2 2 0 01-2-2V9a2 2 0 012-2h4z"/>
                    </svg>
                  </button>
                  <span className="absolute -top-1 -right-1 w-3 h-3 bg-red-500 rounded-full"></span>
                </div>

                {/* User info */}
                <div className="flex items-center space-x-3">
                  <div className="text-right">
                    <p className="text-sm font-medium text-gray-900 dark:text-gray-100">
                      {user?.firstName} {user?.lastName}
                    </p>
                    <p className="text-xs text-gray-600 dark:text-gray-400">
                      Administrator
                    </p>
                  </div>
                  <div className="w-8 h-8 bg-blue-600 rounded-full flex items-center justify-center text-white text-sm font-medium">
                    {user?.firstName?.[0] || user?.email?.[0] || 'A'}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </header>

        {/* Page content */}
        <main className="flex-1 min-w-0 overflow-y-auto bg-gray-50 dark:bg-gray-900">
          <div className="p-6">
            {children}
          </div>
        </main>
      </div>
    </div>
  );
} 