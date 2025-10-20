'use client';

import React, { useState, useEffect } from 'react';
import { useAuth, usePermissions } from '@/contexts/AuthContext';
import { useRouter, usePathname } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { ThemeSwitcher } from '@/components/ui/ThemeSwitcher';
import { LanguageSwitcher } from '@/components/ui/LanguageSwitcher';
import {
  HomeIcon,
  UsersIcon,
  ShieldCheckIcon,
  UserPlusIcon,
  ChartBarIcon,
  CogIcon,
  ArrowLeftOnRectangleIcon,
  HeartIcon,
  UserCircleIcon,
  BuildingOfficeIcon,
  ServerIcon,
  DocumentCheckIcon,
  DocumentTextIcon,
  TrophyIcon,
  ArrowPathIcon,
  ClipboardDocumentCheckIcon
} from '@heroicons/react/24/outline';
import { BellIcon, ClockIcon } from '@heroicons/react/24/outline';

interface NavItem {
  name: string;
  href: string;
  icon: any;
  minRoleLevel?: number;
  description?: string;
}

// Navigation items với translation keys
const createNavigationItems = (t: (key: string) => string) => [
  {
    name: t('navItems.dashboard'),
    href: '/admin/dashboard',
    icon: HomeIcon,
    minRoleLevel: 70,
    description: t('navDescriptions.dashboard')
  },
  {
    name: t('navItems.userManagement'),
    href: '/admin/users',
    icon: UsersIcon,
    minRoleLevel: 70,
    description: t('navDescriptions.userManagement')
  },
  {
    name: t('navItems.organizationManagement'),
    href: '/admin/organizations',
    icon: BuildingOfficeIcon,
    minRoleLevel: 85,
    description: t('navDescriptions.organizationManagement')
  },
  {
    name: t('navItems.organizationRequests'),
    href: '/admin/organization-requests',
    icon: DocumentCheckIcon,
    minRoleLevel: 85,
    description: t('navDescriptions.organizationRequests')
  },
  {
    name: t('navItems.storageManagement'),
    href: '/admin/storage',
    icon: ServerIcon,
    minRoleLevel: 70,
    description: t('navDescriptions.storageManagement')
  },
  {
    name: t('navItems.blogManagement'),
    href: '/admin/blogs',
    icon: DocumentTextIcon,
    minRoleLevel: 70,
    description: t('navDescriptions.blogManagement')
  },
  {
    name: t('navItems.challengeManagement'),
    href: '/admin/challenges',
    icon: TrophyIcon,
    minRoleLevel: 70,
    description: t('navDescriptions.challengeManagement')
  },
];

// Action items với translation keys
const createActionItems = (t: (key: string) => string) => [
  {
    name: t('navItems.createNewUser'),
    href: '/admin/users?action=create',
    icon: UserPlusIcon,
    minRoleLevel: 85,
    description: t('navDescriptions.createNewUser')
  },
  {
    name: t('navItems.rolesPermissions'),
    href: '/admin/users?tab=roles',
    icon: ShieldCheckIcon,
    minRoleLevel: 85,
    description: t('navDescriptions.rolesPermissions')
  }
];

export function AdminNavigation() {
  const { user, logout } = useAuth();
  const { hasMinimumRoleLevel } = usePermissions();
  const router = useRouter();
  const pathname = usePathname();
  const t = useTranslations('AdminDashboard');
  const [collapsed, setCollapsed] = React.useState(false);

  // Services health state
  const [servicesHealth, setServicesHealth] = useState({
    auth: false,
    user: false,
    storage: false,
    blog: false,
    challenge: false,
    payment: false,
    nft: false,
    wallet: false,
    ppoint: false,
  });
  const [isHealthChecking, setIsHealthChecking] = useState(false);

  // Check single service health
  const checkServiceHealth = async (serviceName: string, url: string): Promise<boolean> => {
    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 5000); // 5s timeout

      const response = await fetch(url, {
        method: 'GET',
        signal: controller.signal,
        headers: {
          'Content-Type': 'application/json',
        },
      });

      clearTimeout(timeoutId);
      return response.ok;
    } catch (error) {
      console.error(`Health check failed for ${serviceName}:`, error);
      return false;
    }
  };

  // Check all services health
  const checkAllServicesHealth = async () => {
    const baseUrl = process.env.NODE_ENV === 'production'
      ? 'http://localhost'
      : 'http://localhost';

    const servicesToCheck = {
      auth: `${baseUrl}:7001/health`,
      user: `${baseUrl}:7002/health`,
      storage: `${baseUrl}:7003/health`,
      blog: `${baseUrl}:7004/health`,
      payment: `${baseUrl}:7005/health`,
      nft: `${baseUrl}:7010/health`,
      wallet: `${baseUrl}:7012/health`,
      ppoint: `${baseUrl}:7009/health`,
      challenge: `${baseUrl}:7011/api/v1/health`,
    };

    const results = await Promise.allSettled(
      Object.entries(servicesToCheck).map(async ([serviceName, url]) => ({
        serviceName,
        isHealthy: await checkServiceHealth(serviceName, url),
      }))
    );

    const newHealthStatus: typeof servicesHealth = { ...servicesHealth };

    results.forEach((result) => {
      if (result.status === 'fulfilled') {
        const { serviceName, isHealthy } = result.value;
        newHealthStatus[serviceName as keyof typeof servicesHealth] = isHealthy;
      }
    });

    return newHealthStatus;
  };

  // Refresh health status
  const refreshHealthStatus = async () => {
    try {
      setIsHealthChecking(true);
      const newHealthStatus = await checkAllServicesHealth();
      setServicesHealth(newHealthStatus);
    } catch (error) {
      console.error('Failed to refresh health status:', error);
    } finally {
      setIsHealthChecking(false);
    }
  };

  // Load health status on component mount
  useEffect(() => {
    refreshHealthStatus();
  }, []);

  const canAccessItem = (item: NavItem): boolean => {
    if (item.minRoleLevel) {
      return hasMinimumRoleLevel(item.minRoleLevel);
    }
    return true;
  };

  const getVisibleItems = (items: NavItem[]): NavItem[] => {
    return items.filter(canAccessItem);
  };

  const handleLogout = async () => {
    try {
      await logout();
      router.push('/auth/login');
    } catch (error) {
      console.error('Logout error:', error);
    }
  };

  const isActive = (href: string): boolean => {
    const baseHref = href.split('?')[0]; // Remove query params for comparison
    return pathname === baseHref || pathname.startsWith(baseHref + '/');
  };
  const onDashboard = isActive('/admin/dashboard');

  // Robust role normalization (supports many shapes from AuthContext/JWT/User Service)
  const normalizeRoleName = (name?: string): string => {
    if (!name) return '';
    const n = name.toUpperCase().replace(/\s+/g, '_');
    if (n.includes('SUPER') && n.includes('ADMIN')) return 'SUPER_ADMIN';
    if (n.includes('ORG') && n.includes('ADMIN')) return 'ORG_ADMIN';
    if (n.includes('MANAGER')) return 'MANAGER';
    return 'MEMBER';
  };

  const levelFromRole = (roleName?: string): number => {
    const r = normalizeRoleName(roleName);
    if (r === 'SUPER_ADMIN') return 100;
    if (r === 'ORG_ADMIN') return 85;
    if (r === 'MANAGER') return 70;
    return 20;
  };

  // Robust role level detection: support token level, roles array (string or object), or single role name
  const getUserHighestRoleLevel = (): number => {
    // Prefer enhancedRoles from AuthContext if available
    const enhancedRoles = (user as any)?.enhancedRoles;
    if (Array.isArray(enhancedRoles) && enhancedRoles.length > 0) {
      const levels = enhancedRoles.map((r: any) => r?.level).filter((n: any) => typeof n === 'number');
      if (levels.length > 0) return Math.max(...levels);
    }
    const tokenLevel = (user as any)?.permissionLevel;
    if (typeof tokenLevel === 'number' && tokenLevel > 0) return tokenLevel;
    const rolesAny = (user as any)?.roles;
    if (Array.isArray(rolesAny) && rolesAny.length > 0) {
      const levels: number[] = rolesAny.map((r: any) => {
        if (typeof r === 'string') return levelFromRole(r);
        if (typeof r?.level === 'number') return r.level;
        if (typeof r?.role?.level === 'number') return r.role.level;
        if (r?.role?.name) return levelFromRole(r.role.name);
        if (r?.name) return levelFromRole(r.name);
        return 0;
      }).filter((n) => n > 0);
      if (levels.length > 0) return Math.max(...levels);
    }
    const roleName = (user as any)?.role || '';
    return levelFromRole(roleName);
  };

  const getUserRoleBadgeColor = (): string => {
    const level = getUserHighestRoleLevel();
    if (level >= 100) return 'bg-red-100 text-red-800 border-red-200';
    if (level >= 85) return 'bg-orange-100 text-orange-800 border-orange-200';
    if (level >= 70) return 'bg-yellow-100 text-yellow-800 border-yellow-200';
    return 'bg-green-100 text-green-800 border-green-200';
  };

  const getUserRoleName = (): string => {
    const level = getUserHighestRoleLevel();
    if (level >= 100) return t('roles.superAdmin');
    if (level >= 85) return t('roles.orgAdmin');
    if (level >= 70) return t('roles.manager');
    return t('roles.member');
  };

  // Create navigation items with translations
  const navigationItems = createNavigationItems(t);
  const actionItems = createActionItems(t);

  const visibleMainItems = getVisibleItems(navigationItems);
  const visibleActionItems = getVisibleItems(actionItems);

  return (
    <div className={`bg-white dark:bg-gray-800 shadow-lg h-full flex flex-col ${collapsed ? 'w-16' : 'w-64'} transition-[width] duration-200 relative border-r border-gray-200 dark:border-gray-700`}>
      {/* Header */}
      <div className="p-4 border-b border-gray-200 dark:border-gray-700 relative">
        <div className="flex items-center">
          <div className="bg-blue-600 rounded-lg p-2 mr-3">
            <ShieldCheckIcon className="h-6 w-6 text-white" />
          </div>
          {!collapsed && (
            <div>
              <h1 className="text-lg font-semibold text-gray-900 dark:text-gray-100">{t('navigation.title')}</h1>
              <p className="text-sm text-gray-600 dark:text-gray-400">{t('navigation.subtitle')}</p>
            </div>
          )}
        </div>
        <button
          onClick={() => setCollapsed(!collapsed)}
          className="absolute -right-3 top-1/2 -translate-y-1/2 z-30 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-600 shadow rounded-full w-6 h-6 flex items-center justify-center text-xs text-gray-600 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-gray-700"
          aria-label="Toggle sidebar"
          title={collapsed ? t('navigation.expand') : t('navigation.collapse')}
        >
          {collapsed ? '›' : '‹'}
        </button>
      </div>

      {/* Theme & Language Controls */}
      {!collapsed && (
        <div className="p-4 border-b border-gray-200 dark:border-gray-700">
          <div className="space-y-3">
            {/* Theme Control */}
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                {t('controls.theme')}
              </span>
              <ThemeSwitcher />
            </div>

            {/* Language Control */}
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                {t('controls.language')}
              </span>
              <LanguageSwitcher />
            </div>
          </div>
        </div>
      )}

      {/* User Info */}
      <div className="p-4 border-b border-gray-200 dark:border-gray-700">
        <div className="flex items-center space-x-3">
          <div className="w-10 h-10 bg-blue-600 rounded-full flex items-center justify-center text-white font-medium">
            {user?.firstName?.[0] || user?.email?.[0] || 'A'}
          </div>
          {!collapsed && (
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium text-gray-900 dark:text-gray-100 truncate">
                {user?.firstName} {user?.lastName}
              </p>
              <p className="text-xs text-gray-600 dark:text-gray-400 truncate">{user?.email}</p>
              <div className="mt-1 flex items-center space-x-2">
                <span className={`inline-flex px-2 py-1 rounded-full text-xs font-medium border ${getUserRoleBadgeColor()}`}>
                  {getUserRoleName()}
                </span>
                <span className="text-xs text-gray-500 dark:text-gray-400">L{getUserHighestRoleLevel()}</span>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Navigation */}
      <nav className={`flex-1 p-4 space-y-6 overflow-y-auto ${collapsed ? 'px-2' : 'px-4'}`}>
        {/* Main Navigation */}
        <div>
          {!collapsed && (
            <h3 className="text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider mb-3">
              {t('navigation.main')}
            </h3>
          )}
          <div className="space-y-1">
            {visibleMainItems.map((item) => {
              const Icon = item.icon;
              const active = isActive(item.href);

              return (
                <a
                  key={item.name}
                  href={item.href}
                  className={`
                    group flex items-center ${collapsed ? 'justify-center' : ''} px-3 py-2 text-sm font-medium rounded-lg transition-colors
                    ${active ? 'bg-blue-50 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300' : 'text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700 hover:text-gray-900 dark:hover:text-gray-100'}
                  `}
                  title={item.description}
                >
                  <Icon
                    className={`
                      ${collapsed ? 'mr-0' : 'mr-3'} h-5 w-5 transition-colors
                      ${active ? 'text-blue-500 dark:text-blue-400' : 'text-gray-400 dark:text-gray-500 group-hover:text-gray-500 dark:group-hover:text-gray-400'}
                    `}
                  />
                  {!collapsed && <span className="truncate">{item.name}</span>}
                </a>
              );
            })}
          </div>
        </div>

        {/* Action Items */}
        {visibleActionItems.length > 0 && (
          <div>
            {!collapsed && (
              <h3 className="text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider mb-3">
                {t('navigation.quickActions')}
              </h3>
            )}
            <div className="space-y-1">
              {visibleActionItems.map((item) => {
                const Icon = item.icon;

                return (
                  <a
                    key={item.name}
                    href={item.href}
                    className={`group flex items-center ${collapsed ? 'justify-center' : ''} px-3 py-2 text-sm font-medium text-gray-700 dark:text-gray-300 rounded-lg hover:bg-blue-50 dark:hover:bg-blue-900/30 hover:text-blue-700 dark:hover:text-blue-300 transition-colors`}
                    title={item.description}
                  >
                    <Icon className={`${collapsed ? 'mr-0' : 'mr-3'} h-5 w-5 text-gray-400 dark:text-gray-500 group-hover:text-blue-500 dark:group-hover:text-blue-400`} />
                    {!collapsed && <span className="truncate">{item.name}</span>}
                  </a>
                );
              })}
            </div>
          </div>
        )}

        {/* System Status */}
        {!collapsed && (
          <div>
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                {t('navigation.system')}
              </h3>
              <button
                onClick={refreshHealthStatus}
                disabled={isHealthChecking}
                className="p-1 text-gray-400 hover:text-gray-600 dark:hover:text-gray-300 disabled:opacity-50 disabled:cursor-not-allowed"
                title={t('refreshStatus')}
              >
                <ArrowPathIcon className={`h-3 w-3 ${isHealthChecking ? 'animate-spin' : ''}`} />
              </button>
            </div>
            <div className="space-y-2">
              <div className="flex items-center px-3 py-2 text-sm text-gray-600 dark:text-gray-400">
                <HeartIcon className={`mr-3 h-5 w-5 ${servicesHealth.auth ? 'text-green-500' : 'text-red-500'}`} />
                <span>{t('services.auth')}</span>
                <span className={`ml-auto text-xs font-medium ${
                  servicesHealth.auth
                    ? 'text-green-600 dark:text-green-400'
                    : 'text-red-600 dark:text-red-400'
                }`}>
                  {servicesHealth.auth ? t('overview.online') : t('overview.offline')}
                </span>
              </div>
              <div className="flex items-center px-3 py-2 text-sm text-gray-600 dark:text-gray-400">
                <HeartIcon className={`mr-3 h-5 w-5 ${servicesHealth.user ? 'text-green-500' : 'text-red-500'}`} />
                <span>{t('services.user')}</span>
                <span className={`ml-auto text-xs font-medium ${
                  servicesHealth.user
                    ? 'text-green-600 dark:text-green-400'
                    : 'text-red-600 dark:text-red-400'
                }`}>
                  {servicesHealth.user ? t('overview.online') : t('overview.offline')}
                </span>
              </div>
              <div className="flex items-center px-3 py-2 text-sm text-gray-600 dark:text-gray-400">
                <HeartIcon className={`mr-3 h-5 w-5 ${servicesHealth.storage ? 'text-green-500' : 'text-red-500'}`} />
                <span>{t('services.storage')}</span>
                <span className={`ml-auto text-xs font-medium ${
                  servicesHealth.storage
                    ? 'text-green-600 dark:text-green-400'
                    : 'text-red-600 dark:text-red-400'
                }`}>
                  {servicesHealth.storage ? t('overview.online') : t('overview.offline')}
                </span>
              </div>
              <div className="flex items-center px-3 py-2 text-sm text-gray-600 dark:text-gray-400">
                <HeartIcon className={`mr-3 h-5 w-5 ${servicesHealth.blog ? 'text-green-500' : 'text-red-500'}`} />
                <span>{t('services.blog')}</span>
                <span className={`ml-auto text-xs font-medium ${
                  servicesHealth.blog
                    ? 'text-green-600 dark:text-green-400'
                    : 'text-red-600 dark:text-red-400'
                }`}>
                  {servicesHealth.blog ? t('overview.online') : t('overview.offline')}
                </span>
              </div>
              <div className="flex items-center px-3 py-2 text-sm text-gray-600 dark:text-gray-400">
                <HeartIcon className={`mr-3 h-5 w-5 ${servicesHealth.challenge ? 'text-green-500' : 'text-red-500'}`} />
                <span>{t('services.challenge')}</span>
                <span className={`ml-auto text-xs font-medium ${
                  servicesHealth.challenge
                    ? 'text-green-600 dark:text-green-400'
                    : 'text-red-600 dark:text-red-400'
                }`}>
                  {servicesHealth.challenge ? t('overview.online') : t('overview.offline')}
                </span>
              </div>
              <div className="flex items-center px-3 py-2 text-sm text-gray-600 dark:text-gray-400">
                <HeartIcon className={`mr-3 h-5 w-5 ${servicesHealth.payment ? 'text-green-500' : 'text-red-500'}`} />
                <span>{t('services.payment')}</span>
                <span className={`ml-auto text-xs font-medium ${
                  servicesHealth.payment
                    ? 'text-green-600 dark:text-green-400'
                    : 'text-red-600 dark:text-red-400'
                }`}>
                  {servicesHealth.payment ? t('overview.online') : t('overview.offline')}
                </span>
              </div>
              <div className="flex items-center px-3 py-2 text-sm text-gray-600 dark:text-gray-400">
                <HeartIcon className={`mr-3 h-5 w-5 ${servicesHealth.nft ? 'text-green-500' : 'text-red-500'}`} />
                <span>{t('services.nft')}</span>
                <span className={`ml-auto text-xs font-medium ${
                  servicesHealth.nft
                    ? 'text-green-600 dark:text-green-400'
                    : 'text-red-600 dark:text-red-400'
                }`}>
                  {servicesHealth.nft ? t('overview.online') : t('overview.offline')}
                </span>
              </div>
              <div className="flex items-center px-3 py-2 text-sm text-gray-600 dark:text-gray-400">
                <HeartIcon className={`mr-3 h-5 w-5 ${servicesHealth.wallet ? 'text-green-500' : 'text-red-500'}`} />
                <span>{t('services.wallet')}</span>
                <span className={`ml-auto text-xs font-medium ${
                  servicesHealth.wallet
                    ? 'text-green-600 dark:text-green-400'
                    : 'text-red-600 dark:text-red-400'
                }`}>
                  {servicesHealth.wallet ? t('overview.online') : t('overview.offline')}
                </span>
              </div>
              <div className="flex items-center px-3 py-2 text-sm text-gray-600 dark:text-gray-400">
                <HeartIcon className={`mr-3 h-5 w-5 ${servicesHealth.ppoint ? 'text-green-500' : 'text-red-500'}`} />
                <span>{t('services.ppoint')}</span>
                <span className={`ml-auto text-xs font-medium ${
                  servicesHealth.ppoint
                    ? 'text-green-600 dark:text-green-400'
                    : 'text-red-600 dark:text-red-400'
                }`}>
                  {servicesHealth.ppoint ? t('overview.online') : t('overview.offline')}
                </span>
              </div>
            </div>
          </div>
        )}

        {/* Dashboard Sections (only on dashboard route) */}
        {!collapsed && onDashboard && (
          <div>
            <h3 className="text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider mb-3">
              {t('navItems.dashboard')}
            </h3>
            <div className="space-y-1">
              <div className="flex items-center px-3 py-2 text-sm text-gray-700 dark:text-gray-300">
                <ServerIcon className="mr-3 h-5 w-5 text-green-600 dark:text-green-400" />
                <span>{t('sections.systemHealth')}</span>
              </div>
              <div className="flex items-center px-3 py-2 text-sm text-gray-700 dark:text-gray-300">
                <BellIcon className="mr-3 h-5 w-5 text-yellow-600 dark:text-yellow-400" />
                <span>{t('sections.systemAlerts')}</span>
              </div>
              <div className="flex items-center px-3 py-2 text-sm text-gray-700 dark:text-gray-300">
                <ClockIcon className="mr-3 h-5 w-5 text-blue-600 dark:text-blue-400" />
                <span>{t('sections.recentActivity')}</span>
              </div>
              <div className="flex items-center px-3 py-2 text-sm text-gray-700 dark:text-gray-300">
                <CogIcon className="mr-3 h-5 w-5 text-purple-600 dark:text-purple-400" />
                <span>{t('sections.quickActions')}</span>
              </div>
              <div className="flex items-center px-3 py-2 text-sm text-gray-700 dark:text-gray-300">
                <ChartBarIcon className="mr-3 h-5 w-5 text-indigo-600 dark:text-indigo-400" />
                <span>{t('sections.systemOverview')}</span>
              </div>
            </div>
          </div>
        )}
      </nav>

      {/* Footer Actions */}
      <div className="p-4 border-t border-gray-200 dark:border-gray-700 space-y-2">
        <a
          href="/profile"
          className="group flex items-center px-3 py-2 text-sm font-medium text-gray-700 dark:text-gray-300 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700 hover:text-gray-900 dark:hover:text-gray-100 transition-colors"
        >
          <UserCircleIcon className="mr-3 h-5 w-5 text-gray-400 dark:text-gray-500 group-hover:text-gray-500 dark:group-hover:text-gray-400" />
          {!collapsed && t('actions.profile')}
        </a>

        <a
          href="/dashboard"
          className="group flex items-center px-3 py-2 text-sm font-medium text-gray-700 dark:text-gray-300 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700 hover:text-gray-900 dark:hover:text-gray-100 transition-colors"
        >
          <HomeIcon className="mr-3 h-5 w-5 text-gray-400 dark:text-gray-500 group-hover:text-gray-500 dark:group-hover:text-gray-400" />
          {!collapsed && t('actions.backToMain')}
        </a>

        <button
          onClick={handleLogout}
          className="w-full group flex items-center px-3 py-2 text-sm font-medium text-red-700 dark:text-red-400 rounded-lg hover:bg-red-50 dark:hover:bg-red-900/30 transition-colors"
        >
          <ArrowLeftOnRectangleIcon className="mr-3 h-5 w-5 text-red-500 dark:text-red-400" />
          {!collapsed && t('actions.logout')}
        </button>
      </div>
    </div>
  );
} 