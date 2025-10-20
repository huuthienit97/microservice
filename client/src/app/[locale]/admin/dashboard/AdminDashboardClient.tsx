"use client";

import { useAuth, usePermissions } from '@/contexts/AuthContext';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { userService } from '@/lib/user.service';
import { useEffect, useState } from 'react';
import { toast } from 'react-hot-toast';
import { useTranslations } from 'next-intl';
import { formatValueWithFallback } from '@/lib/utils';
import {
  UsersIcon,
  UserPlusIcon,
  ChartBarIcon,
  CogIcon,
  ShieldCheckIcon,
  ExclamationTriangleIcon,
  BellIcon,
  ClockIcon,
  ArrowTrendingUpIcon,
  EyeIcon,
  ServerIcon,
  CircleStackIcon,
  DocumentTextIcon,
  PhotoIcon,
  BuildingOfficeIcon,
  TrophyIcon,
  ArrowPathIcon
} from '@heroicons/react/24/outline';

interface SystemAlert {
  id: string;
  type: 'warning' | 'error' | 'info';
  title: string;
  message: string;
  timestamp: string;
}

interface ActivityLog {
  id: string;
  user: string;
  action: string;
  resource: string;
  timestamp: string;
  status: 'success' | 'failed';
}

export function AdminDashboardClient({ params }: { params: Promise<{ locale: string }> }) {
  const t = useTranslations("AdminDashboard");
  const { user, loading } = useAuth();
  const { hasPermission, hasRole } = usePermissions();

  const [systemAlerts, setSystemAlerts] = useState<SystemAlert[]>([]);
  const [recentActivity, setRecentActivity] = useState<ActivityLog[]>([]);
  const [servicesHealth, setServicesHealth] = useState({
    auth: false,
    user: false,
    redis: false,
    database: false,
    storage: false,
    blog: false,
    challenge: false,
    payment: false,
    nft: false,
    wallet: false,
    ppoint: false,
  });
  const [blogStats, setBlogStats] = useState({ total: null, published: null, draft: null });
  const [storageStats, setStorageStats] = useState({ files: null, size: null });
  const [orgStats, setOrgStats] = useState({ total: null, active: null });
  const [isLoading, setIsLoading] = useState(true);
  const [isHealthChecking, setIsHealthChecking] = useState(false);

  // State for role checking
  const [userRoles, setUserRoles] = useState<any[]>([]);
  const [rolesLoading, setRolesLoading] = useState(true);

  // Check if user has admin permissions - use actual role checking
  const isAdmin = userRoles.some(role => role.level >= 70) ||
                  hasRole('Super Admin') ||
                  hasRole('admin') ||
                  hasRole('role_super_admin') ||
                  hasPermission('user', 'read') ||
                  hasPermission('role', 'manage');

  // Fetch user roles when user is authenticated
  useEffect(() => {
    const fetchUserRoles = async () => {
      if (user?.id) {
        try {
          setRolesLoading(true);
          console.log('🔄 Fetching user roles for admin dashboard...', user.id);

          const roles = await userService.getUserRoles(user.id);
          console.log('✅ User roles fetched for admin dashboard:', roles);
          setUserRoles(roles || []);
        } catch (error) {
          console.error('❌ Failed to fetch user roles:', error);
          setUserRoles([]);
        } finally {
          setRolesLoading(false);
        }
      } else {
        setUserRoles([]);
        setRolesLoading(false);
      }
    };

    fetchUserRoles();
  }, [user?.id]);

  useEffect(() => {
    if (!loading && !rolesLoading) {
      console.log('🔍 Admin access check:', {
        isAdmin,
        userRoles,
        hasRoles: userRoles.length > 0,
        maxLevel: Math.max(...userRoles.map(r => r.level || 0), 0),
        loading,
        rolesLoading
      });

      // Only check admin access after roles are loaded AND we have attempted to fetch them
      if (!rolesLoading && user?.id && !isAdmin) {
        console.log('❌ Admin access denied. User roles:', userRoles);
        window.location.href = '/dashboard?error=access_denied';
        return;
      }

      // Only fetch dashboard data if admin access is granted and roles are loaded
      if (!rolesLoading && isAdmin && userRoles.length > 0) {
        console.log('✅ Admin access granted, loading dashboard data');
        fetchDashboardData();
      }
    }
  }, [loading, rolesLoading, isAdmin, userRoles]);

  // Service health check function
  const checkServiceHealth = async (serviceName: string, url: string): Promise<boolean> => {
    try {
      const response = await fetch(`${url}/health`, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
        },
        signal: AbortSignal.timeout(5000), // 5 second timeout
      });

      if (!response.ok) {
        console.warn(`${serviceName} health check failed: ${response.status}`);
        return false;
      }

      const data = await response.json();
      return data.status === 'ok' || data.success === true || data.healthy === true;
    } catch (error) {
      console.warn(`${serviceName} health check error:`, error);
      return false;
    }
  };

  // Check all services health
  const checkAllServicesHealth = async (): Promise<typeof servicesHealth> => {
    const baseUrl = process.env.NODE_ENV === 'production'
      ? 'http://localhost'
      : 'http://localhost';

    const servicesToCheck = {
      auth: `${baseUrl}:7001`,
      user: `${baseUrl}:7002`,
      storage: `${baseUrl}:7003`,
      blog: `${baseUrl}:7004`,
      payment: `${baseUrl}:7005`, // Assuming payment service port
      nft: `${baseUrl}:7010`,
      wallet: `${baseUrl}:7012`, // Assuming wallet service port
      ppoint: `${baseUrl}:7009`,
      challenge: `${baseUrl}:7011/api/v1`, // Assuming challenge service port
      redis: `${baseUrl}:6379`, // Redis doesn't have HTTP endpoint, assume working
      database: 'neondb', // Database connection, assume working if user service works
    };

    // Check services concurrently
    const results = await Promise.allSettled([
      checkServiceHealth('Auth Service', servicesToCheck.auth),
      userService.healthCheck(), // User service already has health check
      checkServiceHealth('Storage Service', servicesToCheck.storage),
      checkServiceHealth('Blog Service', servicesToCheck.blog),
      checkServiceHealth('Payment Service', servicesToCheck.payment),
      checkServiceHealth('NFT Service', servicesToCheck.nft),
      checkServiceHealth('Wallet Service', servicesToCheck.wallet),
      checkServiceHealth('PPoint Service', servicesToCheck.ppoint),
      checkServiceHealth('Challenge Service', servicesToCheck.challenge),
    ]);

    return {
      auth: results[0].status === 'fulfilled' ? results[0].value : false,
      user: results[1].status === 'fulfilled' ? results[1].value : false,
      storage: results[2].status === 'fulfilled' ? results[2].value : false,
      blog: results[3].status === 'fulfilled' ? results[3].value : false,
      payment: results[4].status === 'fulfilled' ? results[4].value : false,
      nft: results[5].status === 'fulfilled' ? results[5].value : false,
      wallet: results[6].status === 'fulfilled' ? results[6].value : false,
      ppoint: results[7].status === 'fulfilled' ? results[7].value : false,
      challenge: results[8].status === 'fulfilled' ? results[8].value : false,
      redis: true, // Assume Redis is working if other services are accessible
      database: results[1].status === 'fulfilled' && results[1].value, // Database works if user service works
    };
  };

  // Refresh health check function
  const refreshHealthCheck = async () => {
    try {
      setIsHealthChecking(true);
      const servicesHealthResult = await checkAllServicesHealth();
      setServicesHealth(servicesHealthResult);
      toast.success(t('messages.dataRefreshed'));
    } catch (error) {
      console.error('Error refreshing health check:', error);
      toast.error(t('messages.refreshError'));
    } finally {
      setIsHealthChecking(false);
    }
  };

  const fetchDashboardData = async () => {
    try {
      setIsLoading(true);

      // Check all services health
      const servicesHealthResult = await checkAllServicesHealth();
      setServicesHealth(servicesHealthResult);

      // TODO: Call real endpoints when available. For now, keep placeholders compatible with current system.
      setBlogStats({ total: null, published: null, draft: null }); // coming soon
      setStorageStats({ files: null, size: null }); // coming soon
      setOrgStats({ total: null, active: null }); // coming soon

      // Mock system alerts (in real app, fetch from API)
      setSystemAlerts([
        {
          id: '1',
          type: 'warning',
          title: t('alerts.highLoad.title'),
          message: t('alerts.highLoad.message'),
          timestamp: new Date().toISOString(),
        },
        {
          id: '2',
          type: 'info',
          title: t('alerts.update.title'),
          message: t('alerts.update.message'),
          timestamp: new Date(Date.now() - 3600000).toISOString(),
        },
      ]);

      // Mock recent activity (in real app, fetch from API)
      setRecentActivity([
        {
          id: '1',
          user: 'admin@example.com',
          action: t('activity.createUser'),
          resource: 'user_123',
          timestamp: new Date().toISOString(),
          status: 'success',
        },
        {
          id: '2',
          user: 'manager@example.com',
          action: t('activity.updateRole'),
          resource: 'role_456',
          timestamp: new Date(Date.now() - 1800000).toISOString(),
          status: 'success',
        },
        {
          id: '3',
          user: 'user@example.com',
          action: t('activity.loginFailed'),
          resource: 'auth',
          timestamp: new Date(Date.now() - 3600000).toISOString(),
          status: 'failed',
        },
      ]);

    } catch (error) {
      console.error('Error fetching dashboard data:', error);
      toast.error(t('messages.loadError'));
    } finally {
      setIsLoading(false);
    }
  };

  const getAlertIcon = (type: string) => {
    switch (type) {
      case 'error':
        return <ExclamationTriangleIcon className="h-5 w-5 text-red-500 dark:text-red-400" />;
      case 'warning':
        return <ExclamationTriangleIcon className="h-5 w-5 text-yellow-500 dark:text-yellow-400" />;
      case 'info':
        return <BellIcon className="h-5 w-5 text-blue-500 dark:text-blue-400" />;
      default:
        return <BellIcon className="h-5 w-5 text-gray-500 dark:text-gray-400" />;
    }
  };

  const getAlertBgColor = (type: string) => {
    switch (type) {
      case 'error':
        return 'bg-red-50 dark:bg-red-900/30 border-red-200 dark:border-red-700';
      case 'warning':
        return 'bg-yellow-50 dark:bg-yellow-900/30 border-yellow-200 dark:border-yellow-700';
      case 'info':
        return 'bg-blue-50 dark:bg-blue-900/30 border-blue-200 dark:border-blue-700';
      default:
        return 'bg-gray-50 dark:bg-gray-900/50 border-gray-200 dark:border-gray-700';
    }
  };

  if (loading || rolesLoading || isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50 dark:bg-gray-900">
        <div className="text-center">
          <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-gray-600 dark:text-gray-400">
            {loading ? t('loading.authenticating') :
             rolesLoading ? t('loading.checkingAccess') :
             t('loading.loadingDashboard')}
          </p>
        </div>
      </div>
    );
  }

  if (!isAdmin) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50 dark:bg-gray-900">
        <div className="text-center">
          <h1 className="text-2xl font-bold text-gray-900 dark:text-gray-100 mb-4">
            {t('access.denied')}
          </h1>
          <p className="text-gray-600 dark:text-gray-400 mb-4">
            {t('access.noPermission')}
          </p>
          <p className="text-sm text-gray-500 dark:text-gray-500 mb-4">
            {t('access.requiredRole')}
          </p>
          {userRoles.length > 0 ? (
            <div className="text-xs text-gray-400 dark:text-gray-600 mb-8 bg-gray-100 dark:bg-gray-800 p-4 rounded max-w-md mx-auto">
              <p className="font-medium mb-2">{t('access.currentRoles')}</p>
              {userRoles.map((role, index) => (
                <p key={index} className="mb-1">
                  • {role.name} (Level {role.level})
                </p>
              ))}
            </div>
          ) : (
            <p className="text-xs text-gray-400 dark:text-gray-600 mb-8">
              {t('access.noRoles')}
            </p>
          )}
          <Button onClick={() => window.location.href = '/dashboard'}>
            {t('actions.backToMain')}
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900">
      {/* Header */}
      <div className="bg-white dark:bg-gray-800 shadow border-b border-gray-200 dark:border-gray-700">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center py-6">
            <div className="flex items-center">
              <ShieldCheckIcon className="h-6 w-6 text-red-600 dark:text-red-400 mr-2" />
              <h1 className="text-2xl font-bold text-gray-900 dark:text-gray-100">{t('title')}</h1>
            </div>
            <div className="flex items-center space-x-4">
              <Button onClick={() => window.location.href = '/dashboard'} variant="outline" size="sm">
                ← {t('actions.backToMain')}
              </Button>
              <Button onClick={() => window.location.href = '/admin/users'} variant="default" size="sm">
                <UsersIcon className="h-4 w-4 mr-1" />
                {t('actions.manageUsers')}
              </Button>
            </div>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="max-w-7xl mx-auto py-6 sm:px-6 lg:px-8">
        <div className="px-4 py-6 sm:px-0">

          {/* Admin Overview Cards */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
            <Card className="p-6 bg-white dark:bg-gray-800 border-gray-200 dark:border-gray-700">
              <div className="flex items-center">
                <div className="flex-shrink-0">
                  <ShieldCheckIcon className="h-8 w-8 text-red-600 dark:text-red-400" />
                </div>
                <div className="ml-4">
                  <p className="text-sm font-medium text-gray-500 dark:text-gray-400">{t('overview.adminLevel')}</p>
                  <p className="text-2xl font-semibold text-gray-900 dark:text-gray-100">
                    {formatValueWithFallback(
                      Math.max(...userRoles.map(r => r.level || 0), 0),
                      (val) => `Level ${val}`,
                      t('status.comingSoon')
                    )}
                  </p>
                  <div className="flex items-center text-sm text-red-600 dark:text-red-400">
                    <ArrowTrendingUpIcon className="h-4 w-4 mr-1" />
                    {t('overview.adminAccess')}
                  </div>
                </div>
              </div>
            </Card>

            <Card className="p-6 bg-white dark:bg-gray-800 border-gray-200 dark:border-gray-700">
              <div className="flex items-center">
                <div className="flex-shrink-0">
                  <UsersIcon className="h-8 w-8 text-blue-600 dark:text-blue-400" />
                </div>
                <div className="ml-4">
                  <p className="text-sm font-medium text-gray-500 dark:text-gray-400">{t('overview.userManagement')}</p>
                  <p className="text-2xl font-semibold text-gray-900 dark:text-gray-100">{t('overview.ready')}</p>
                  <div className="flex items-center text-sm text-blue-600 dark:text-blue-400">
                    <ArrowTrendingUpIcon className="h-4 w-4 mr-1" />
                    {t('overview.active')}
                  </div>
                </div>
              </div>
            </Card>

            <Card className="p-6 bg-white dark:bg-gray-800 border-gray-200 dark:border-gray-700">
              <div className="flex items-center">
                <div className="flex-shrink-0">
                  <ServerIcon className="h-8 w-8 text-green-600 dark:text-green-400" />
                </div>
                <div className="ml-4">
                  <p className="text-sm font-medium text-gray-500 dark:text-gray-400">{t('overview.services')}</p>
                  <p className="text-2xl font-semibold text-gray-900 dark:text-gray-100">
                    {formatValueWithFallback(
                      Object.values(servicesHealth).filter(Boolean).length,
                      (val) => `${val}/9`,
                      t('status.comingSoon')
                    )}
                  </p>
                  <div className="flex items-center text-sm text-green-600 dark:text-green-400">
                    <ArrowTrendingUpIcon className="h-4 w-4 mr-1" />
                    {t('overview.online')}
                  </div>
                </div>
              </div>
            </Card>

            <Card className="p-6 bg-white dark:bg-gray-800 border-gray-200 dark:border-gray-700">
              <div className="flex items-center">
                <div className="flex-shrink-0">
                  <ClockIcon className="h-8 w-8 text-purple-600 dark:text-purple-400" />
                </div>
                <div className="ml-4">
                  <p className="text-sm font-medium text-gray-500 dark:text-gray-400">{t('overview.activity')}</p>
                  <p className="text-2xl font-semibold text-gray-900 dark:text-gray-100">
                    {formatValueWithFallback(
                      recentActivity.length,
                      (val) => val.toString(),
                      t('status.comingSoon')
                    )}
                  </p>
                  <div className="flex items-center text-sm text-purple-600 dark:text-purple-400">
                    <ArrowTrendingUpIcon className="h-4 w-4 mr-1" />
                    {t('overview.recent')}
                  </div>
                </div>
              </div>
            </Card>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
            {/* System Health */}
            <Card className="p-6 bg-white dark:bg-gray-800 border-gray-200 dark:border-gray-700">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg font-medium text-gray-900 dark:text-gray-100 flex items-center">
                  <ServerIcon className="h-5 w-5 mr-2 text-green-600 dark:text-green-400" />
                  {t('sections.systemHealth')}
                </h3>
                <Button
                  onClick={refreshHealthCheck}
                  disabled={isHealthChecking}
                  variant="outline"
                  size="sm"
                  className="flex items-center"
                >
                  <ArrowPathIcon
                    className={`h-4 w-4 mr-1 ${isHealthChecking ? 'animate-spin' : ''}`}
                  />
                  {isHealthChecking ? t('actions.refreshing') : t('actions.refreshStatus')}
                </Button>
              </div>
              <div className="space-y-4">
                <div className="flex items-center justify-between p-3 bg-gray-50 dark:bg-gray-900/50 rounded-lg">
                  <div className="flex items-center">
                    <CircleStackIcon className="h-5 w-5 mr-3 text-blue-600 dark:text-blue-400" />
                    <span className="font-medium text-gray-900 dark:text-gray-100">{t('services.auth')}</span>
                  </div>
                  <span className={`flex items-center ${
                    servicesHealth.auth ? 'text-green-600 dark:text-green-400' : 'text-red-600 dark:text-red-400'
                  }`}>
                    <div className={`w-2 h-2 rounded-full mr-2 ${
                      servicesHealth.auth ? 'bg-green-600' : 'bg-red-600'
                    }`}></div>
                    {servicesHealth.auth ? t('status.online') : t('status.offline')}
                  </span>
                </div>

                <div className="flex items-center justify-between p-3 bg-gray-50 dark:bg-gray-900/50 rounded-lg">
                  <div className="flex items-center">
                    <UsersIcon className="h-5 w-5 mr-3 text-purple-600 dark:text-purple-400" />
                    <span className="font-medium text-gray-900 dark:text-gray-100">{t('services.user')}</span>
                  </div>
                  <span className={`flex items-center ${
                    servicesHealth.user ? 'text-green-600 dark:text-green-400' : 'text-red-600 dark:text-red-400'
                  }`}>
                    <div className={`w-2 h-2 rounded-full mr-2 ${
                      servicesHealth.user ? 'bg-green-600' : 'bg-red-600'
                    }`}></div>
                    {servicesHealth.user ? t('status.online') : t('status.offline')}
                  </span>
                </div>

                <div className="flex items-center justify-between p-3 bg-gray-50 dark:bg-gray-900/50 rounded-lg">
                  <div className="flex items-center">
                    <CircleStackIcon className="h-5 w-5 mr-3 text-yellow-600 dark:text-yellow-400" />
                    <span className="font-medium text-gray-900 dark:text-gray-100">{t('services.database')}</span>
                  </div>
                  <span className={`flex items-center ${
                    servicesHealth.database ? 'text-green-600 dark:text-green-400' : 'text-red-600 dark:text-red-400'
                  }`}>
                    <div className={`w-2 h-2 rounded-full mr-2 ${
                      servicesHealth.database ? 'bg-green-600' : 'bg-red-600'
                    }`}></div>
                    {servicesHealth.database ? t('status.connected') : t('status.disconnected')}
                  </span>
                </div>

                <div className="flex items-center justify-between p-3 bg-gray-50 dark:bg-gray-900/50 rounded-lg">
                  <div className="flex items-center">
                    <ChartBarIcon className="h-5 w-5 mr-3 text-red-600 dark:text-red-400" />
                    <span className="font-medium text-gray-900 dark:text-gray-100">{t('services.redis')}</span>
                  </div>
                  <span className={`flex items-center ${
                    servicesHealth.redis ? 'text-green-600 dark:text-green-400' : 'text-red-600 dark:text-red-400'
                  }`}>
                    <div className={`w-2 h-2 rounded-full mr-2 ${
                      servicesHealth.redis ? 'bg-green-600' : 'bg-red-600'
                    }`}></div>
                    {servicesHealth.redis ? t('status.active') : t('status.inactive')}
                  </span>
                </div>

                <div className="flex items-center justify-between p-3 bg-gray-50 dark:bg-gray-900/50 rounded-lg">
                  <div className="flex items-center">
                    <ServerIcon className="h-5 w-5 mr-3 text-indigo-600 dark:text-indigo-400" />
                    <span className="font-medium text-gray-900 dark:text-gray-100">{t('services.storage')}</span>
                  </div>
                  <span className={`flex items-center ${
                    servicesHealth.storage ? 'text-green-600 dark:text-green-400' : 'text-red-600 dark:text-red-400'
                  }`}>
                    <div className={`w-2 h-2 rounded-full mr-2 ${
                      servicesHealth.storage ? 'bg-green-600' : 'bg-red-600'
                    }`}></div>
                    {servicesHealth.storage ? t('status.online') : t('status.offline')}
                  </span>
                </div>

                <div className="flex items-center justify-between p-3 bg-gray-50 dark:bg-gray-900/50 rounded-lg">
                  <div className="flex items-center">
                    <DocumentTextIcon className="h-5 w-5 mr-3 text-cyan-600 dark:text-cyan-400" />
                    <span className="font-medium text-gray-900 dark:text-gray-100">{t('services.blog')}</span>
                  </div>
                  <span className={`flex items-center ${
                    servicesHealth.blog ? 'text-green-600 dark:text-green-400' : 'text-red-600 dark:text-red-400'
                  }`}>
                    <div className={`w-2 h-2 rounded-full mr-2 ${
                      servicesHealth.blog ? 'bg-green-600' : 'bg-red-600'
                    }`}></div>
                    {servicesHealth.blog ? t('status.online') : t('status.offline')}
                  </span>
                </div>

                <div className="flex items-center justify-between p-3 bg-gray-50 dark:bg-gray-900/50 rounded-lg">
                  <div className="flex items-center">
                    <TrophyIcon className="h-5 w-5 mr-3 text-orange-600 dark:text-orange-400" />
                    <span className="font-medium text-gray-900 dark:text-gray-100">{t('services.challenge')}</span>
                  </div>
                  <span className={`flex items-center ${
                    servicesHealth.challenge ? 'text-green-600 dark:text-green-400' : 'text-red-600 dark:text-red-400'
                  }`}>
                    <div className={`w-2 h-2 rounded-full mr-2 ${
                      servicesHealth.challenge ? 'bg-green-600' : 'bg-red-600'
                    }`}></div>
                    {servicesHealth.challenge ? t('status.online') : t('status.offline')}
                  </span>
                </div>

                <div className="flex items-center justify-between p-3 bg-gray-50 dark:bg-gray-900/50 rounded-lg">
                  <div className="flex items-center">
                    <UsersIcon className="h-5 w-5 mr-3 text-emerald-600 dark:text-emerald-400" />
                    <span className="font-medium text-gray-900 dark:text-gray-100">{t('services.payment')}</span>
                  </div>
                  <span className={`flex items-center ${
                    servicesHealth.payment ? 'text-green-600 dark:text-green-400' : 'text-red-600 dark:text-red-400'
                  }`}>
                    <div className={`w-2 h-2 rounded-full mr-2 ${
                      servicesHealth.payment ? 'bg-green-600' : 'bg-red-600'
                    }`}></div>
                    {servicesHealth.payment ? t('status.online') : t('status.offline')}
                  </span>
                </div>

                <div className="flex items-center justify-between p-3 bg-gray-50 dark:bg-gray-900/50 rounded-lg">
                  <div className="flex items-center">
                    <PhotoIcon className="h-5 w-5 mr-3 text-pink-600 dark:text-pink-400" />
                    <span className="font-medium text-gray-900 dark:text-gray-100">{t('services.nft')}</span>
                  </div>
                  <span className={`flex items-center ${
                    servicesHealth.nft ? 'text-green-600 dark:text-green-400' : 'text-red-600 dark:text-red-400'
                  }`}>
                    <div className={`w-2 h-2 rounded-full mr-2 ${
                      servicesHealth.nft ? 'bg-green-600' : 'bg-red-600'
                    }`}></div>
                    {servicesHealth.nft ? t('status.online') : t('status.offline')}
                  </span>
                </div>

                <div className="flex items-center justify-between p-3 bg-gray-50 dark:bg-gray-900/50 rounded-lg">
                  <div className="flex items-center">
                    <CircleStackIcon className="h-5 w-5 mr-3 text-teal-600 dark:text-teal-400" />
                    <span className="font-medium text-gray-900 dark:text-gray-100">{t('services.wallet')}</span>
                  </div>
                  <span className={`flex items-center ${
                    servicesHealth.wallet ? 'text-green-600 dark:text-green-400' : 'text-red-600 dark:text-red-400'
                  }`}>
                    <div className={`w-2 h-2 rounded-full mr-2 ${
                      servicesHealth.wallet ? 'bg-green-600' : 'bg-red-600'
                    }`}></div>
                    {servicesHealth.wallet ? t('status.online') : t('status.offline')}
                  </span>
                </div>

                <div className="flex items-center justify-between p-3 bg-gray-50 dark:bg-gray-900/50 rounded-lg">
                  <div className="flex items-center">
                    <ChartBarIcon className="h-5 w-5 mr-3 text-amber-600 dark:text-amber-400" />
                    <span className="font-medium text-gray-900 dark:text-gray-100">{t('services.ppoint')}</span>
                  </div>
                  <span className={`flex items-center ${
                    servicesHealth.ppoint ? 'text-green-600 dark:text-green-400' : 'text-red-600 dark:text-red-400'
                  }`}>
                    <div className={`w-2 h-2 rounded-full mr-2 ${
                      servicesHealth.ppoint ? 'bg-green-600' : 'bg-red-600'
                    }`}></div>
                    {servicesHealth.ppoint ? t('status.online') : t('status.offline')}
                  </span>
                </div>
              </div>
            </Card>

            {/* System Alerts */}
            <Card className="p-6 bg-white dark:bg-gray-800 border-gray-200 dark:border-gray-700">
              <h3 className="text-lg font-medium text-gray-900 dark:text-gray-100 mb-4 flex items-center">
                <BellIcon className="h-5 w-5 mr-2 text-yellow-600 dark:text-yellow-400" />
                {t('sections.systemAlerts')}
              </h3>
              <div className="space-y-3">
                {systemAlerts.length === 0 ? (
                  <p className="text-gray-500 dark:text-gray-400 text-center py-4">
                    {t('alerts.noAlerts')}
                  </p>
                ) : (
                  systemAlerts.map((alert) => (
                    <div
                      key={alert.id}
                      className={`p-3 rounded-lg border ${getAlertBgColor(alert.type)}`}
                    >
                      <div className="flex items-start">
                        <div className="flex-shrink-0">
                          {getAlertIcon(alert.type)}
                        </div>
                        <div className="ml-3 flex-1">
                          <h4 className="text-sm font-medium text-gray-900 dark:text-gray-100">
                            {alert.title}
                          </h4>
                          <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">
                            {alert.message}
                          </p>
                          <p className="text-xs text-gray-500 dark:text-gray-500 mt-2">
                            {new Date(alert.timestamp).toLocaleString('vi-VN')}
                          </p>
                        </div>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </Card>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-8">
            {/* Recent Activity */}
            <Card className="p-6 bg-white dark:bg-gray-800 border-gray-200 dark:border-gray-700 lg:col-span-2">
              <h3 className="text-lg font-medium text-gray-900 dark:text-gray-100 mb-4 flex items-center">
                <ClockIcon className="h-5 w-5 mr-2 text-blue-600 dark:text-blue-400" />
                {t('sections.recentActivity')}
              </h3>
              <div className="space-y-3">
                {recentActivity.length === 0 ? (
                  <p className="text-gray-500 dark:text-gray-400 text-center py-4">
                    {t('activity.noActivity')}
                  </p>
                ) : (
                  recentActivity.map((activity) => (
                    <div
                      key={activity.id}
                      className="flex items-center justify-between p-3 bg-gray-50 dark:bg-gray-900/50 rounded-lg"
                    >
                      <div className="flex items-center">
                        <div className={`w-2 h-2 rounded-full mr-3 ${
                          activity.status === 'success' ? 'bg-green-600' : 'bg-red-600'
                        }`}></div>
                        <div>
                          <p className="text-sm font-medium text-gray-900 dark:text-gray-100">
                            {activity.action}
                          </p>
                          <p className="text-xs text-gray-600 dark:text-gray-400">
                            {activity.user} • {activity.resource}
                          </p>
                        </div>
                      </div>
                      <div className="text-right">
                        <p className="text-xs text-gray-500 dark:text-gray-500">
                          {new Date(activity.timestamp).toLocaleString('vi-VN')}
                        </p>
                        <span className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium ${
                          activity.status === 'success'
                            ? 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-300'
                            : 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-300'
                        }`}>
                          {activity.status === 'success' ? t('status.success') : t('status.failed')}
                        </span>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </Card>

            {/* Quick Actions */}
            <Card className="p-6 bg-white dark:bg-gray-800 border-gray-200 dark:border-gray-700">
              <h3 className="text-lg font-medium text-gray-900 dark:text-gray-100 mb-4 flex items-center">
                <CogIcon className="h-5 w-5 mr-2 text-purple-600 dark:text-purple-400" />
                {t('sections.quickActions')}
              </h3>
              <div className="space-y-3">
                <Button
                  className="w-full bg-gray-100 dark:bg-gray-700 hover:bg-gray-200 dark:hover:bg-gray-600 border-gray-300 dark:border-gray-600 text-gray-700 dark:text-gray-300"
                  variant="outline"
                  onClick={() => window.location.href = '/admin/users'}
                >
                  <UsersIcon className="h-4 w-4 mr-2" />
                  {t('actions.manageUsers')}
                </Button>
                <Button
                  className="w-full bg-gray-100 dark:bg-gray-700 hover:bg-gray-200 dark:hover:bg-gray-600 border-gray-300 dark:border-gray-600 text-gray-700 dark:text-gray-300"
                  variant="outline"
                  onClick={() => window.location.href = '/admin/users?tab=create'}
                >
                  <UserPlusIcon className="h-4 w-4 mr-2" />
                  {t('actions.createUser')}
                </Button>
                <Button
                  className="w-full bg-gray-100 dark:bg-gray-700 hover:bg-gray-200 dark:hover:bg-gray-600 border-gray-300 dark:border-gray-600 text-gray-700 dark:text-gray-300"
                  variant="outline"
                  onClick={() => window.location.href = '/profile'}
                >
                  <CogIcon className="h-4 w-4 mr-2" />
                  {t('actions.personalProfile')}
                </Button>
                <Button
                  className="w-full bg-gray-100 dark:bg-gray-700 hover:bg-gray-200 dark:hover:bg-gray-600 border-gray-300 dark:border-gray-600 text-gray-700 dark:text-gray-300"
                  variant="outline"
                  onClick={() => {
                    if (confirm(t('messages.confirmSystemCheck'))) {
                      fetchDashboardData();
                      toast.success(t('messages.dataRefreshed'));
                    }
                  }}
                >
                  <ServerIcon className="h-4 w-4 mr-2" />
                  {t('actions.checkSystem')}
                </Button>
                <Button
                  className="w-full bg-blue-600 hover:bg-blue-700 text-white"
                  variant="default"
                  onClick={() => fetchDashboardData()}
                >
                  <EyeIcon className="h-4 w-4 mr-2" />
                  {t('actions.refreshData')}
                </Button>
              </div>
            </Card>
          </div>

          {/* System Overview */}
          <Card className="p-6 bg-white dark:bg-gray-800 border-gray-200 dark:border-gray-700">
            <h3 className="text-lg font-medium text-gray-900 dark:text-gray-100 mb-4 flex items-center">
              <ChartBarIcon className="h-5 w-5 mr-2 text-indigo-600 dark:text-indigo-400" />
              {t('sections.systemOverview')}
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              <div className="text-center p-4 bg-blue-50 dark:bg-blue-900/30 rounded-lg border border-blue-200 dark:border-blue-700">
                <UsersIcon className="h-8 w-8 mx-auto mb-2 text-blue-600 dark:text-blue-400" />
                <p className="text-lg font-semibold text-gray-900 dark:text-gray-100">{t('modules.userManagement.title')}</p>
                <p className="text-sm text-gray-600 dark:text-gray-400">{t('modules.userManagement.description')}</p>
                <Button
                  className="mt-3 w-full"
                  size="sm"
                  onClick={() => window.location.href = '/admin/users'}
                >
                  {t('actions.access')}
                </Button>
              </div>

              <div className="text-center p-4 bg-green-50 dark:bg-green-900/30 rounded-lg border border-green-200 dark:border-green-700">
                <DocumentTextIcon className="h-8 w-8 mx-auto mb-2 text-green-600 dark:text-green-400" />
                <p className="text-lg font-semibold text-gray-900 dark:text-gray-100">{t('modules.blogManagement.title')}</p>
                <p className="text-sm text-gray-600 dark:text-gray-400">
                  {formatValueWithFallback(
                    blogStats.total,
                    (val) => t('modules.blogManagement.stats', { total: val, published: blogStats.published || 0, draft: blogStats.draft || 0 }),
                    t('status.comingSoon')
                  )}
                </p>
                <Button
                  className="mt-3 w-full"
                  size="sm"
                  onClick={() => window.location.href = '/admin/blogs'}
                >
                  {t('actions.access')}
                </Button>
              </div>

              <div className="text-center p-4 bg-teal-50 dark:bg-teal-900/30 rounded-lg border border-teal-200 dark:border-teal-700">
                <PhotoIcon className="h-8 w-8 mx-auto mb-2 text-teal-600 dark:text-teal-400" />
                <p className="text-lg font-semibold text-gray-900 dark:text-gray-100">{t('modules.storage.title')}</p>
                <p className="text-sm text-gray-600 dark:text-gray-400">
                  {formatValueWithFallback(
                    storageStats.files,
                    (val) => t('modules.storage.stats', { files: val, size: storageStats.size || 0 }),
                    t('status.comingSoon')
                  )}
                </p>
                <Button
                  className="mt-3 w-full"
                  size="sm"
                  onClick={() => window.location.href = '/admin/storage'}
                >
                  {t('actions.access')}
                </Button>
              </div>

              <div className="text-center p-4 bg-purple-50 dark:bg-purple-900/30 rounded-lg border border-purple-200 dark:border-purple-700">
                <p className="text-lg font-semibold text-gray-900 dark:text-gray-100">{t('modules.systemHealth.title')}</p>
                <p className="text-sm text-gray-600 dark:text-gray-400">{t('modules.systemHealth.description')}</p>
                <div className="mt-3 flex items-center justify-center">
                  <span className="text-sm font-medium text-green-600 dark:text-green-400">
                    {formatValueWithFallback(
                      Object.values(servicesHealth).filter(Boolean).length,
                      (val) => `${val}/9 ${t('modules.systemHealth.servicesOnline')}`,
                      t('status.comingSoon')
                    )}
                  </span>
                </div>
              </div>

              <div className="text-center p-4 bg-orange-50 dark:bg-orange-900/30 rounded-lg border border-orange-200 dark:border-orange-700">
                <BuildingOfficeIcon className="h-8 w-8 mx-auto mb-2 text-orange-600 dark:text-orange-400" />
                <p className="text-lg font-semibold text-gray-900 dark:text-gray-100">{t('modules.organizations.title')}</p>
                <p className="text-sm text-gray-600 dark:text-gray-400">
                  {formatValueWithFallback(
                    orgStats.total,
                    (val) => t('modules.organizations.stats', { total: val, active: orgStats.active || 0 }),
                    t('status.comingSoon')
                  )}
                </p>
                <Button
                  className="mt-3 w-full"
                  size="sm"
                  onClick={() => window.location.href = '/admin/organizations'}
                >
                  {t('actions.access')}
                </Button>
              </div>

              <div className="text-center p-4 bg-purple-50 dark:bg-purple-900/30 rounded-lg border border-purple-200 dark:border-purple-700">
                <ShieldCheckIcon className="h-8 w-8 mx-auto mb-2 text-purple-600 dark:text-purple-400" />
                <p className="text-lg font-semibold text-gray-900 dark:text-gray-100">{t('modules.security.title')}</p>
                <p className="text-sm text-gray-600 dark:text-gray-400">{t('modules.security.description')}</p>
                <div className="mt-3">
                  <span className="text-sm font-medium text-purple-600 dark:text-purple-400">
                    {formatValueWithFallback(
                      Math.max(...userRoles.map(r => r.level || 0), 0),
                      (val) => t('modules.security.level', { level: val }),
                      t('status.comingSoon')
                    )}
                  </span>
                </div>
              </div>
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}
