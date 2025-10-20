'use client';

import { useTranslations } from 'next-intl';
import { useAuth } from '@/contexts/AuthContext';
import { Navigation } from '@/components/ui/Navigation';
import { ThemeSwitcher } from '@/components/ui/ThemeSwitcher';
import { LanguageSwitcher } from '@/components/ui/LanguageSwitcher';

export default function SettingsPage() {
  const t = useTranslations('Settings');
  const { user } = useAuth();

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900 transition-colors duration-200">
      <Navigation showUserMenu={true} />

      <main className="max-w-7xl mx-auto py-6 sm:px-6 lg:px-8">
        <div className="px-4 py-6 sm:px-0">
          <div className="mb-8">
            <h1 className="text-3xl font-bold text-gray-900 dark:text-gray-100 transition-colors duration-200">
              {t('title') || 'Settings'}
            </h1>
            <p className="mt-2 text-sm text-gray-600 dark:text-gray-400 transition-colors duration-200">
              {t('description') || 'Manage your account settings and preferences'}
            </p>
          </div>

          <div className="bg-white dark:bg-gray-800 shadow-sm rounded-lg transition-colors duration-200">
            <div className="px-4 py-5 sm:p-6">
              <div className="space-y-6">
                {/* User Profile Section */}
                <div>
                  <h3 className="text-lg font-medium text-gray-900 dark:text-gray-100 transition-colors duration-200">
                    {t('profile') || 'Profile'}
                  </h3>
                  <div className="mt-4 space-y-4">
                    <div className="flex items-center space-x-4">
                      <div className="flex-shrink-0">
                        {user?.avatar ? (
                          <img
                            src={user.avatar}
                            alt="Avatar"
                            className="h-16 w-16 rounded-full object-cover"
                          />
                        ) : (
                          <div className="h-16 w-16 rounded-full bg-gray-300 dark:bg-gray-600 flex items-center justify-center">
                            <span className="text-xl font-medium text-gray-700 dark:text-gray-300">
                              {user?.firstName?.[0] || user?.email?.[0] || 'U'}
                            </span>
                          </div>
                        )}
                      </div>
                      <div>
                        <h4 className="text-lg font-medium text-gray-900 dark:text-gray-100">
                          {user?.firstName} {user?.lastName}
                        </h4>
                        <p className="text-sm text-gray-500 dark:text-gray-400">
                          {user?.email}
                        </p>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Preferences Section */}
                <div className="border-t border-gray-200 dark:border-gray-700 pt-6">
                  <h3 className="text-lg font-medium text-gray-900 dark:text-gray-100 transition-colors duration-200">
                    {t('preferences') || 'Preferences'}
                  </h3>
                  <div className="mt-4 space-y-4">
                    <div className="flex items-center justify-between">
                      <div>
                        <h4 className="text-sm font-medium text-gray-900 dark:text-gray-100">
                          {t('theme') || 'Theme'}
                        </h4>
                        <p className="text-sm text-gray-500 dark:text-gray-400">
                          {t('themeDescription') || 'Choose your preferred theme'}
                        </p>
                      </div>
                      <ThemeSwitcher />
                    </div>

                    <div className="flex items-center justify-between">
                      <div>
                        <h4 className="text-sm font-medium text-gray-900 dark:text-gray-100">
                          {t('language') || 'Language'}
                        </h4>
                        <p className="text-sm text-gray-500 dark:text-gray-400">
                          {t('languageDescription') || 'Select your preferred language'}
                        </p>
                      </div>
                      <LanguageSwitcher variant="default" />
                    </div>
                  </div>
                </div>

                {/* Account Section */}
                <div className="border-t border-gray-200 dark:border-gray-700 pt-6">
                  <h3 className="text-lg font-medium text-gray-900 dark:text-gray-100 transition-colors duration-200">
                    {t('account') || 'Account'}
                  </h3>
                  <div className="mt-4 space-y-4">
                    <div className="text-sm text-gray-500 dark:text-gray-400">
                      <p>{t('accountDescription') || 'Manage your account settings and security preferences.'}</p>
                    </div>
                    <div className="flex space-x-4">
                      <button className="inline-flex items-center px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-md shadow-sm text-sm font-medium text-gray-700 dark:text-gray-300 bg-white dark:bg-gray-700 hover:bg-gray-50 dark:hover:bg-gray-600 transition-colors duration-200">
                        {t('changePassword') || 'Change Password'}
                      </button>
                      <button className="inline-flex items-center px-4 py-2 border border-red-300 dark:border-red-600 rounded-md shadow-sm text-sm font-medium text-red-700 dark:text-red-300 bg-white dark:bg-gray-700 hover:bg-red-50 dark:hover:bg-red-600 transition-colors duration-200">
                        {t('deleteAccount') || 'Delete Account'}
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
