'use client';

import { useAuth, usePermissions } from '@/contexts/AuthContext';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { userService } from '@/lib/user.service';
import { useEffect, useState } from 'react';
import { toast } from 'react-hot-toast';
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
  BuildingOfficeIcon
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

export default function AdminDashboardPage() {
  const { user, loading } = useAuth();
  const { hasPermission, hasRole } = usePermissions();
  

  const [systemAlerts, setSystemAlerts] = useState<SystemAlert[]>([]);
  const [recentActivity, setRecentActivity] = useState<ActivityLog[]>([]);
  const [servicesHealth, setServicesHealth] = useState({
    auth: false,
    user: false,
    redis: false,
    database: false,
  });
  const [blogStats, setBlogStats] = useState({ total: 0, published: 0, draft: 0 });
  const [storageStats, setStorageStats] = useState({ files: 0, size: 0 });
  const [orgStats, setOrgStats] = useState({ total: 0, active: 0 });
  const [isLoading, setIsLoading] = useState(true);
  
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

  const fetchDashboardData = async () => {
    try {
      setIsLoading(true);
      
      // Check services health
      const userServiceHealth = await userService.healthCheck();
      setServicesHealth({
        auth: true, // Auth service is working if user is authenticated
        user: userServiceHealth,
        redis: true, // Assume Redis is working if other services are
        database: true, // Assume database is working if we can connect
      });

      // TODO: Call real endpoints when available. For now, keep placeholders compatible with current system.
      setBlogStats({ total: 6, published: 4, draft: 2 });
      setStorageStats({ files: 0, size: 0 });
      setOrgStats({ total: 1, active: 1 });

      // Mock system alerts (in real app, fetch from API)
      setSystemAlerts([
        {
          id: '1',
          type: 'warning',
          title: 'Tải cao',
          message: 'Hệ thống đang có tải cao, cần theo dõi hiệu suất',
          timestamp: new Date().toISOString(),
        },
        {
          id: '2',
          type: 'info',
          title: 'Cập nhật hệ thống',
          message: 'Bản cập nhật mới đã có sẵn',
          timestamp: new Date(Date.now() - 3600000).toISOString(),
        },
      ]);

      // Mock recent activity (in real app, fetch from API)
      setRecentActivity([
        {
          id: '1',
          user: 'admin@example.com',
          action: 'Tạo người dùng',
          resource: 'user_123',
          timestamp: new Date().toISOString(),
          status: 'success',
        },
        {
          id: '2',
          user: 'manager@example.com',
          action: 'Cập nhật vai trò',
          resource: 'role_456',
          timestamp: new Date(Date.now() - 1800000).toISOString(),
          status: 'success',
        },
        {
          id: '3',
          user: 'user@example.com',
          action: 'Đăng nhập thất bại',
          resource: 'auth',
          timestamp: new Date(Date.now() - 3600000).toISOString(),
          status: 'failed',
        },
      ]);
      
    } catch (error) {
      console.error('Error fetching dashboard data:', error);
      toast.error('Không thể tải dữ liệu dashboard');
    } finally {
      setIsLoading(false);
    }
  };

  const getAlertIcon = (type: string) => {
    switch (type) {
      case 'error':
        return <ExclamationTriangleIcon className="h-5 w-5 text-red-500" />;
      case 'warning':
        return <ExclamationTriangleIcon className="h-5 w-5 text-yellow-500" />;
      case 'info':
        return <BellIcon className="h-5 w-5 text-blue-500" />;
      default:
        return <BellIcon className="h-5 w-5 text-gray-500" />;
    }
  };

  const getAlertBgColor = (type: string) => {
    switch (type) {
      case 'error':
        return 'bg-red-50 border-red-200';
      case 'warning':
        return 'bg-yellow-50 border-yellow-200';
      case 'info':
        return 'bg-blue-50 border-blue-200';
      default:
        return 'bg-gray-50 border-gray-200';
    }
  };

  if (loading || rolesLoading || isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-gray-600">
            {loading ? 'Đang xác thực...' : 
             rolesLoading ? 'Đang kiểm tra quyền truy cập...' :
             'Đang tải dashboard...'}
          </p>
        </div>
      </div>
    );
  }

  if (!isAdmin) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <h1 className="text-2xl font-bold text-gray-900 mb-4">
            Truy cập bị từ chối
          </h1>
          <p className="text-gray-600 mb-4">
            Bạn không có quyền truy cập trang quản trị.
          </p>
          <p className="text-sm text-gray-500 mb-4">
            Cần có vai trò Manager (Level 70) trở lên để truy cập.
          </p>
          {userRoles.length > 0 ? (
            <div className="text-xs text-gray-400 mb-8 bg-gray-100 p-4 rounded max-w-md mx-auto">
              <p className="font-medium mb-2">Vai trò hiện tại:</p>
              {userRoles.map((role, index) => (
                <p key={index} className="mb-1">
                  • {role.name} (Level {role.level})
                </p>
              ))}
            </div>
          ) : (
            <p className="text-xs text-gray-400 mb-8">
              Chưa có vai trò nào được gán
            </p>
          )}
          <Button onClick={() => window.location.href = '/dashboard'}>
            Quay lại Dashboard
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white shadow">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center py-6">
            <div className="flex items-center">
              <ShieldCheckIcon className="h-6 w-6 text-red-600 mr-2" />
              <h1 className="text-2xl font-bold text-gray-900">Admin Dashboard</h1>
            </div>
            <div className="flex items-center space-x-4">
              <Button onClick={() => window.location.href = '/dashboard'} variant="outline" size="sm">
                ← Dashboard chính
              </Button>
              <Button onClick={() => window.location.href = '/admin/users'} variant="default" size="sm">
                <UsersIcon className="h-4 w-4 mr-1" />
                Quản lý Users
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
            <Card className="p-6">
              <div className="flex items-center">
                <div className="flex-shrink-0">
                  <ShieldCheckIcon className="h-8 w-8 text-red-600" />
                </div>
                <div className="ml-4">
                  <p className="text-sm font-medium text-gray-500">Quyền quản trị</p>
                  <p className="text-2xl font-semibold text-gray-900">Level {Math.max(...userRoles.map(r => r.level || 0), 0)}</p>
                  <div className="flex items-center text-sm text-red-600">
                    <ArrowTrendingUpIcon className="h-4 w-4 mr-1" />
                    Admin Access
                  </div>
                </div>
              </div>
            </Card>

            <Card className="p-6">
              <div className="flex items-center">
                <div className="flex-shrink-0">
                  <UsersIcon className="h-8 w-8 text-blue-600" />
                </div>
                <div className="ml-4">
                  <p className="text-sm font-medium text-gray-500">User Management</p>
                  <p className="text-2xl font-semibold text-gray-900">Ready</p>
                  <div className="flex items-center text-sm text-blue-600">
                    <ArrowTrendingUpIcon className="h-4 w-4 mr-1" />
                    Hoạt động
                  </div>
                </div>
              </div>
            </Card>

            <Card className="p-6">
              <div className="flex items-center">
                <div className="flex-shrink-0">
                  <ServerIcon className="h-8 w-8 text-green-600" />
                </div>
                <div className="ml-4">
                  <p className="text-sm font-medium text-gray-500">Services</p>
                  <p className="text-2xl font-semibold text-gray-900">
                    {Object.values(servicesHealth).filter(Boolean).length}/4
                  </p>
                  <div className="flex items-center text-sm text-green-600">
                    <ArrowTrendingUpIcon className="h-4 w-4 mr-1" />
                    Online
                  </div>
                </div>
              </div>
            </Card>

            <Card className="p-6">
              <div className="flex items-center">
                <div className="flex-shrink-0">
                  <ClockIcon className="h-8 w-8 text-purple-600" />
                </div>
                <div className="ml-4">
                  <p className="text-sm font-medium text-gray-500">Hoạt động</p>
                  <p className="text-2xl font-semibold text-gray-900">{recentActivity.length}</p>
                  <div className="flex items-center text-sm text-purple-600">
                    <ArrowTrendingUpIcon className="h-4 w-4 mr-1" />
                    Gần đây
                  </div>
                </div>
              </div>
            </Card>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
            {/* System Health */}
            <Card className="p-6">
              <h3 className="text-lg font-medium text-gray-900 mb-4 flex items-center">
                <ServerIcon className="h-5 w-5 mr-2 text-green-600" />
                Trạng thái hệ thống
              </h3>
              <div className="space-y-4">
                <div className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                  <div className="flex items-center">
                    <CircleStackIcon className="h-5 w-5 mr-3 text-blue-600" />
                    <span className="font-medium">Auth Service</span>
                  </div>
                  <span className={`flex items-center ${
                    servicesHealth.auth ? 'text-green-600' : 'text-red-600'
                  }`}>
                    <div className={`w-2 h-2 rounded-full mr-2 ${
                      servicesHealth.auth ? 'bg-green-600' : 'bg-red-600'
                    }`}></div>
                    {servicesHealth.auth ? 'Online' : 'Offline'}
                  </span>
                </div>

                <div className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                  <div className="flex items-center">
                    <UsersIcon className="h-5 w-5 mr-3 text-purple-600" />
                    <span className="font-medium">User Service</span>
                  </div>
                  <span className={`flex items-center ${
                    servicesHealth.user ? 'text-green-600' : 'text-red-600'
                  }`}>
                    <div className={`w-2 h-2 rounded-full mr-2 ${
                      servicesHealth.user ? 'bg-green-600' : 'bg-red-600'
                    }`}></div>
                    {servicesHealth.user ? 'Online' : 'Offline'}
                  </span>
                </div>

                <div className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                  <div className="flex items-center">
                    <CircleStackIcon className="h-5 w-5 mr-3 text-yellow-600" />
                    <span className="font-medium">Database</span>
                  </div>
                  <span className={`flex items-center ${
                    servicesHealth.database ? 'text-green-600' : 'text-red-600'
                  }`}>
                    <div className={`w-2 h-2 rounded-full mr-2 ${
                      servicesHealth.database ? 'bg-green-600' : 'bg-red-600'
                    }`}></div>
                    {servicesHealth.database ? 'Connected' : 'Disconnected'}
                  </span>
                </div>

                <div className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                  <div className="flex items-center">
                    <ChartBarIcon className="h-5 w-5 mr-3 text-red-600" />
                    <span className="font-medium">Redis Cache</span>
                  </div>
                  <span className={`flex items-center ${
                    servicesHealth.redis ? 'text-green-600' : 'text-red-600'
                  }`}>
                    <div className={`w-2 h-2 rounded-full mr-2 ${
                      servicesHealth.redis ? 'bg-green-600' : 'bg-red-600'
                    }`}></div>
                    {servicesHealth.redis ? 'Active' : 'Inactive'}
                  </span>
                </div>
              </div>
            </Card>

            {/* System Alerts */}
            <Card className="p-6">
              <h3 className="text-lg font-medium text-gray-900 mb-4 flex items-center">
                <BellIcon className="h-5 w-5 mr-2 text-yellow-600" />
                Cảnh báo hệ thống
              </h3>
              <div className="space-y-3">
                {systemAlerts.length === 0 ? (
                  <p className="text-gray-500 text-center py-4">
                    Không có cảnh báo nào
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
                          <h4 className="text-sm font-medium text-gray-900">
                            {alert.title}
                          </h4>
                          <p className="text-sm text-gray-600 mt-1">
                            {alert.message}
                          </p>
                          <p className="text-xs text-gray-500 mt-2">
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
            <Card className="p-6 lg:col-span-2">
              <h3 className="text-lg font-medium text-gray-900 mb-4 flex items-center">
                <ClockIcon className="h-5 w-5 mr-2 text-blue-600" />
                Hoạt động gần đây
              </h3>
              <div className="space-y-3">
                {recentActivity.length === 0 ? (
                  <p className="text-gray-500 text-center py-4">
                    Không có hoạt động nào
                  </p>
                ) : (
                  recentActivity.map((activity) => (
                    <div 
                      key={activity.id}
                      className="flex items-center justify-between p-3 bg-gray-50 rounded-lg"
                    >
                      <div className="flex items-center">
                        <div className={`w-2 h-2 rounded-full mr-3 ${
                          activity.status === 'success' ? 'bg-green-600' : 'bg-red-600'
                        }`}></div>
                        <div>
                          <p className="text-sm font-medium text-gray-900">
                            {activity.action}
                          </p>
                          <p className="text-xs text-gray-600">
                            {activity.user} • {activity.resource}
                          </p>
                        </div>
                      </div>
                      <div className="text-right">
                        <p className="text-xs text-gray-500">
                          {new Date(activity.timestamp).toLocaleString('vi-VN')}
                        </p>
                        <span className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium ${
                          activity.status === 'success' 
                            ? 'bg-green-100 text-green-800' 
                            : 'bg-red-100 text-red-800'
                        }`}>
                          {activity.status === 'success' ? 'Thành công' : 'Thất bại'}
                        </span>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </Card>

            {/* Quick Actions */}
            <Card className="p-6">
              <h3 className="text-lg font-medium text-gray-900 mb-4 flex items-center">
                <CogIcon className="h-5 w-5 mr-2 text-purple-600" />
                Thao tác nhanh
              </h3>
              <div className="space-y-3">
                <Button 
                  className="w-full" 
                  variant="outline"
                  onClick={() => window.location.href = '/admin/users'}
                >
                  <UsersIcon className="h-4 w-4 mr-2" />
                  Quản lý người dùng
                </Button>
                <Button 
                  className="w-full" 
                  variant="outline"
                  onClick={() => window.location.href = '/admin/users?tab=create'}
                >
                  <UserPlusIcon className="h-4 w-4 mr-2" />
                  Tạo người dùng mới
                </Button>
                <Button 
                  className="w-full" 
                  variant="outline"
                  onClick={() => window.location.href = '/profile'}
                >
                  <CogIcon className="h-4 w-4 mr-2" />
                  Hồ sơ cá nhân
                </Button>
                <Button 
                  className="w-full" 
                  variant="outline"
                  onClick={() => {
                    if (confirm('Bạn có muốn kiểm tra tình trạng hệ thống?')) {
                      fetchDashboardData();
                      toast.success('Đã làm mới dữ liệu hệ thống');
                    }
                  }}
                >
                  <ServerIcon className="h-4 w-4 mr-2" />
                  Kiểm tra hệ thống
                </Button>
                <Button 
                  className="w-full" 
                  variant="default"
                  onClick={() => fetchDashboardData()}
                >
                  <EyeIcon className="h-4 w-4 mr-2" />
                  Làm mới dữ liệu
                </Button>
              </div>
            </Card>
          </div>

          {/* System Overview */}
          <Card className="p-6">
            <h3 className="text-lg font-medium text-gray-900 mb-4 flex items-center">
              <ChartBarIcon className="h-5 w-5 mr-2 text-indigo-600" />
              Tổng quan hệ thống
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              <div className="text-center p-4 bg-blue-50 rounded-lg border border-blue-200">
                <UsersIcon className="h-8 w-8 mx-auto mb-2 text-blue-600" />
                <p className="text-lg font-semibold text-gray-900">User Management</p>
                <p className="text-sm text-gray-600">Quản lý người dùng & phân quyền</p>
                <Button 
                  className="mt-3 w-full" 
                  size="sm"
                  onClick={() => window.location.href = '/admin/users'}
                >
                  Truy cập
                </Button>
              </div>
              
              <div className="text-center p-4 bg-green-50 rounded-lg border border-green-200">
                <DocumentTextIcon className="h-8 w-8 mx-auto mb-2 text-green-600" />
                <p className="text-lg font-semibold text-gray-900">Blog Management</p>
                <p className="text-sm text-gray-600">Bài viết: {blogStats.total} • Xuất bản: {blogStats.published} • Nháp: {blogStats.draft}</p>
                <Button 
                  className="mt-3 w-full" 
                  size="sm"
                  onClick={() => window.location.href = '/admin/blogs'}
                >
                  Truy cập
                </Button>
              </div>
              
              <div className="text-center p-4 bg-teal-50 rounded-lg border border-teal-200">
                <PhotoIcon className="h-8 w-8 mx-auto mb-2 text-teal-600" />
                <p className="text-lg font-semibold text-gray-900">Storage</p>
                <p className="text-sm text-gray-600">Files: {storageStats.files} • Size: {storageStats.size}B</p>
                <Button 
                  className="mt-3 w-full" 
                  size="sm"
                  onClick={() => window.location.href = '/admin/storage'}
                >
                  Truy cập
                </Button>
              </div>
              
              <div className="text-center p-4 bg-purple-50 rounded-lg border border-purple-200">
                <p className="text-lg font-semibold text-gray-900">System Health</p>
                <p className="text-sm text-gray-600">Theo dõi tình trạng services</p>
                <div className="mt-3 flex items-center justify-center">
                  <span className="text-sm font-medium text-green-600">
                    {Object.values(servicesHealth).filter(Boolean).length}/4 Services Online
                  </span>
                </div>
              </div>
              
              <div className="text-center p-4 bg-orange-50 rounded-lg border border-orange-200">
                <BuildingOfficeIcon className="h-8 w-8 mx-auto mb-2 text-orange-600" />
                <p className="text-lg font-semibold text-gray-900">Organizations</p>
                <p className="text-sm text-gray-600">Tổng: {orgStats.total} • Active: {orgStats.active}</p>
                <Button 
                  className="mt-3 w-full" 
                  size="sm"
                  onClick={() => window.location.href = '/admin/organizations'}
                >
                  Truy cập
                </Button>
              </div>

              <div className="text-center p-4 bg-purple-50 rounded-lg border border-purple-200">
                <ShieldCheckIcon className="h-8 w-8 mx-auto mb-2 text-purple-600" />
                <p className="text-lg font-semibold text-gray-900">Security & Roles</p>
                <p className="text-sm text-gray-600">Kiểm soát truy cập & bảo mật</p>
                <div className="mt-3">
                  <span className="text-sm font-medium text-purple-600">
                    Cấp độ: {Math.max(...userRoles.map(r => r.level || 0), 0)}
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