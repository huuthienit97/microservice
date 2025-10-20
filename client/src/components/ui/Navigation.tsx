'use client';

import { useState, Fragment } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { Button } from './Button';
import { LanguageSwitcher } from './LanguageSwitcher';
import { ThemeSwitcher } from './ThemeSwitcher';
import { useTranslations } from 'next-intl';
import {
  Bars3Icon,
  XMarkIcon,
  UserCircleIcon,
  ChevronDownIcon,
  CogIcon,
  ArrowRightOnRectangleIcon,
  ShieldCheckIcon,
  UsersIcon,
  HomeIcon,
  FolderIcon,
  TrophyIcon,
  ServerIcon,
  DocumentTextIcon
} from '@heroicons/react/24/outline';
import { Brain } from 'lucide-react';
import { Menu, Transition } from '@headlessui/react';

interface NavigationProps {
  title?: string;
  showUserMenu?: boolean;
}

export function Navigation({ title, showUserMenu = true }: NavigationProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const { user, logout, isAuthenticated } = useAuth();
  const t = useTranslations('Navigation');
  const tLang = useTranslations('Language');
  
  // Use translation for title, fallback to prop or default
  const displayTitle = title || t('enterpriseSystem');

  const handleLogout = async () => {
    try {
      await logout();
    } catch (error) {
      console.error('Logout error:', error);
    }
  };

  const navigation = [
    { name: t('dashboard'), href: '/dashboard', icon: HomeIcon, current: false },
    { name: t('blogs'), href: '/blog', icon: DocumentTextIcon, current: false },
    { name: t('nftChallenge'), href: '/nft-challenge', icon: TrophyIcon, current: false },
  ];

  const adminNavigation = [
    { name: t('adminDashboard'), href: '/admin/dashboard', icon: ShieldCheckIcon, current: false },
    { name: t('blogManagement'), href: '/admin/blogs', icon: DocumentTextIcon, current: false },
    { name: t('userManagement'), href: '/admin/users', icon: UsersIcon, current: false },
    { name: t('storageManagement'), href: '/admin/storage', icon: ServerIcon, current: false },
    { name: t('challengeManagement'), href: '/admin/challenges', icon: TrophyIcon, current: false },
  ];

  const userMenuItems = [
    { name: t('drive'), href: '/dashboard/storage', icon: FolderIcon },
    { name: t('personalProfile'), href: '/profile', icon: UserCircleIcon },
    { name: t('settings'), href: '/settings', icon: CogIcon },
  ];

  return (
    <nav className="bg-white dark:bg-gray-800 shadow-sm border-b border-gray-200 dark:border-gray-700 transition-colors duration-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between h-16">
          {/* Logo and main navigation */}
          <div className="flex">
            {/* Logo */}
            <div className="flex-shrink-0 flex items-center">
              <div className="flex items-center space-x-3">
                <div className="flex items-center justify-center w-10 h-10 bg-gradient-to-br from-blue-500 to-purple-600 rounded-lg shadow-lg">
                  <Brain className="h-6 w-6 text-white" />
                </div>
                <h1 className="text-xl font-bold text-gray-900 dark:text-gray-100 transition-colors duration-200">{displayTitle}</h1>
              </div>
            </div>

            {/* Desktop navigation */}
            {isAuthenticated && (
              <div className="hidden md:ml-6 md:flex md:space-x-8">
                {navigation.map((item) => {
                  const Icon = item.icon;
                  return (
                    <a
                      key={item.name}
                      href={item.href}
                      className={`inline-flex items-center px-1 pt-1 border-b-2 text-sm font-medium transition-colors duration-200 ${
                        item.current
                          ? 'border-blue-500 text-gray-900 dark:text-gray-100'
                          : 'border-transparent text-gray-500 dark:text-gray-400 hover:border-gray-300 dark:hover:border-gray-600 hover:text-gray-700 dark:hover:text-gray-300'
                      }`}
                    >
                      <Icon className="h-4 w-4 mr-2" />
                      {item.name}
                    </a>
                  );
                })}

                {/* Admin navigation - only show for admin users */}
                {user && (user as any).roles?.some((role: any) => role.name === 'admin') && (
                  <>
                    <div className="border-l border-gray-300 ml-6 pl-6">
                      {adminNavigation.map((item) => {
                        const Icon = item.icon;
                        return (
                          <a
                            key={item.name}
                            href={item.href}
                            className={`inline-flex items-center px-1 pt-1 border-b-2 text-sm font-medium mr-8 ${
                              item.current
                                ? 'border-red-500 text-red-900'
                                : 'border-transparent text-red-600 hover:border-red-300 hover:text-red-700'
                            }`}
                          >
                            <Icon className="h-4 w-4 mr-2" />
                            {item.name}
                          </a>
                        );
                      })}
                    </div>
                  </>
                )}
              </div>
            )}
          </div>

          {/* Right side */}
          <div className="flex items-center space-x-4">
            {/* Theme and Language Switchers */}
            <div className="hidden md:flex md:items-center md:space-x-3">
              <ThemeSwitcher />
              <LanguageSwitcher variant="default" />
            </div>
            <div className="md:hidden flex items-center space-x-2">
              <ThemeSwitcher />
              <LanguageSwitcher variant="minimal" />
            </div>

            {isAuthenticated && showUserMenu ? (
              <>
                {/* Desktop user menu */}
                <div className="hidden md:ml-4 md:flex-shrink-0 md:flex md:items-center">
                  <Menu as={"div" as any} className="ml-3 relative z-40">
                    <div>
                      <Menu.Button className="bg-white dark:bg-gray-800 rounded-full flex text-sm focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 dark:focus:ring-blue-400 dark:focus:ring-offset-gray-800 transition-colors">
                        <span className="sr-only">Open user menu</span>
                        <div className="flex items-center space-x-3 py-2 px-3 rounded-md hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors">
                          {user?.avatar ? (
                            <img 
                              src={user.avatar} 
                              alt="Avatar" 
                              className="h-8 w-8 rounded-full object-cover"
                            />
                          ) : (
                            <UserCircleIcon className="h-8 w-8 text-gray-400 dark:text-gray-500" />
                          )}
                          <div className="text-left">
                            <div className="text-sm font-medium text-gray-900 dark:text-gray-100">
                              {user?.firstName} {user?.lastName}
                            </div>
                            <div className="text-xs text-gray-500 dark:text-gray-400">{user?.email}</div>
                          </div>
                          <ChevronDownIcon className="h-4 w-4 text-gray-400 dark:text-gray-500" />
                        </div>
                      </Menu.Button>
                    </div>
                    <Transition
                      as={Fragment}
                      enter="transition ease-out duration-200"
                      enterFrom="transform opacity-0 scale-95"
                      enterTo="transform opacity-100 scale-100"
                      leave="transition ease-in duration-75"
                      leaveFrom="transform opacity-100 scale-100"
                      leaveTo="transform opacity-0 scale-95"
                    >
                      <Menu.Items className="origin-top-right absolute right-0 mt-2 w-48 rounded-md shadow-lg bg-white dark:bg-gray-800 ring-1 ring-black dark:ring-gray-700 ring-opacity-5 dark:ring-opacity-50 focus:outline-none transition-colors z-50">
                        <div className="py-1">
                          {userMenuItems.map((item) => {
                            const Icon = item.icon;
                            return (
                              <Menu.Item key={item.name}>
                                {({ active }: { active: boolean }) => (
                                  <a
                                    href={item.href}
                                    className={`${
                                      active ? 'bg-gray-100 dark:bg-gray-700' : ''
                                    } flex items-center px-4 py-2 text-sm text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors`}
                                  >
                                    <Icon className="h-4 w-4 mr-3" />
                                    {item.name}
                                  </a>
                                )}
                              </Menu.Item>
                            );
                          })}
                          <Menu.Item>
                            {({ active }: { active: boolean }) => (
                              <button
                                onClick={handleLogout}
                                className={`${
                                  active ? 'bg-gray-100 dark:bg-gray-700' : ''
                                } flex items-center w-full text-left px-4 py-2 text-sm text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors`}
                              >
                                <ArrowRightOnRectangleIcon className="h-4 w-4 mr-3" />
                                {t('logout')}
                              </button>
                            )}
                          </Menu.Item>
                        </div>
                      </Menu.Items>
                    </Transition>
                  </Menu>
                </div>

                {/* Mobile menu button */}
                <div className="md:hidden">
                  <button
                    type="button"
                    className="bg-white dark:bg-gray-800 rounded-md p-2 inline-flex items-center justify-center text-gray-400 dark:text-gray-500 hover:text-gray-500 dark:hover:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700 focus:outline-none focus:ring-2 focus:ring-inset focus:ring-blue-500 dark:focus:ring-blue-400 transition-colors duration-200"
                    onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
                  >
                    <span className="sr-only">Open main menu</span>
                    {mobileMenuOpen ? (
                      <XMarkIcon className="block h-6 w-6" aria-hidden="true" />
                    ) : (
                      <Bars3Icon className="block h-6 w-6" aria-hidden="true" />
                    )}
                  </button>
                </div>
              </>
            ) : (
              /* Not authenticated */
              <div className="flex items-center space-x-4">
                <a 
                  href="/auth/login"
                  className="text-gray-600 hover:text-gray-900 px-3 py-2 rounded-md text-sm font-medium"
                >
                  {t('login')}
                </a>
                <Button 
                  onClick={() => window.location.href = '/auth/register'}
                  variant="default"
                  size="sm"
                >
                  {t('register')}
                </Button>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Mobile menu */}
      {mobileMenuOpen && isAuthenticated && (
        <div className="md:hidden bg-white dark:bg-gray-800 border-t border-gray-200 dark:border-gray-700 transition-colors">
          <div className="pt-2 pb-3 space-y-1">
            {/* Mobile Logo */}
            <div className="px-4 py-3 border-b border-gray-200 dark:border-gray-700">
              <div className="flex items-center space-x-3">
                <div className="flex items-center justify-center w-8 h-8 bg-gradient-to-br from-blue-500 to-purple-600 rounded-lg shadow-lg">
                  <Brain className="h-5 w-5 text-white" />
                </div>
                <h1 className="text-lg font-bold text-gray-900 dark:text-gray-100">{displayTitle}</h1>
              </div>
            </div>

            {/* User info */}
            <div className="px-4 py-3 border-b border-gray-200 dark:border-gray-700">
              <div className="flex items-center space-x-3">
                {user?.avatar ? (
                  <img
                    src={user.avatar}
                    alt="Avatar"
                    className="h-10 w-10 rounded-full object-cover"
                  />
                ) : (
                  <UserCircleIcon className="h-10 w-10 text-gray-400 dark:text-gray-500" />
                )}
                <div>
                  <div className="text-base font-medium text-gray-900 dark:text-gray-100">
                    {user?.firstName} {user?.lastName}
                  </div>
                  <div className="text-sm text-gray-500 dark:text-gray-400">{user?.email}</div>
                </div>
              </div>
            </div>

            {/* Navigation items */}
            {navigation.map((item) => {
              const Icon = item.icon;
              return (
                <a
                  key={item.name}
                  href={item.href}
                  className={`flex items-center px-4 py-2 text-base font-medium transition-colors ${
                    item.current
                      ? 'text-blue-600 dark:text-blue-400 bg-blue-50 dark:bg-blue-900/30 border-r-4 border-blue-600 dark:border-blue-400'
                      : 'text-gray-600 dark:text-gray-300 hover:text-gray-900 dark:hover:text-gray-100 hover:bg-gray-50 dark:hover:bg-gray-700'
                  }`}
                >
                  <Icon className="h-5 w-5 mr-3" />
                  {item.name}
                </a>
              );
            })}

            {/* Admin navigation for mobile */}
            {user && (user as any).roles?.some((role: any) => role.name === 'admin') && (
              <>
                <div className="border-t border-gray-200 dark:border-gray-700 pt-4">
                  <div className="px-4 py-2">
                    <div className="text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                      {t('admin')}
                    </div>
                  </div>
                  {adminNavigation.map((item) => {
                    const Icon = item.icon;
                    return (
                      <a
                        key={item.name}
                        href={item.href}
                        className="flex items-center px-4 py-2 text-base font-medium text-red-600 dark:text-red-400 hover:text-red-900 dark:hover:text-red-300 hover:bg-red-50 dark:hover:bg-red-900/20 transition-colors"
                      >
                        <Icon className="h-5 w-5 mr-3" />
                        {item.name}
                      </a>
                    );
                  })}
                </div>
              </>
            )}

            {/* User menu items */}
            <div className="border-t border-gray-200 dark:border-gray-700 pt-4">
              {userMenuItems.map((item) => {
                const Icon = item.icon;
                return (
                  <a
                    key={item.name}
                    href={item.href}
                    className="flex items-center px-4 py-2 text-base font-medium text-gray-600 dark:text-gray-300 hover:text-gray-900 dark:hover:text-gray-100 hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors"
                  >
                    <Icon className="h-5 w-5 mr-3" />
                    {item.name}
                  </a>
                );
              })}
              <button
                onClick={handleLogout}
                className="flex items-center w-full text-left px-4 py-2 text-base font-medium text-gray-600 dark:text-gray-300 hover:text-gray-900 dark:hover:text-gray-100 hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors"
              >
                <ArrowRightOnRectangleIcon className="h-5 w-5 mr-3" />
                {t('logout')}
              </button>
            </div>

            {/* Language Switcher in Mobile Menu */}
            <div className="border-t border-gray-200 pt-4">
              <div className="px-4 py-2">
                <div className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-2">
                  {tLang('switch')}
                </div>
                <LanguageSwitcher variant="minimal" />
              </div>
            </div>
          </div>
        </div>
      )}
    </nav>
  );
} 