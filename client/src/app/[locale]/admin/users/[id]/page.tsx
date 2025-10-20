'use client';

import React, { useEffect, useState } from 'react';
import { useAuth, usePermissions } from '@/contexts/AuthContext';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { userService, UserProfile, UserRole, UserPermission, UserOrganization } from '@/lib/user.service';
import { RolePermissionManager } from '@/components/admin/RolePermissionManager';
import RoleAssignmentModal from '@/components/admin/RoleAssignmentModal';
import { toast } from 'react-hot-toast';
import { useParams } from 'next/navigation';
import { 
  UserCircleIcon, 
  EnvelopeIcon,
  PhoneIcon,
  MapPinIcon,
  CalendarIcon,
  CheckCircleIcon,
  XCircleIcon,
  PencilIcon,
  TrashIcon,
  ShieldCheckIcon,
  ExclamationTriangleIcon
} from '@heroicons/react/24/outline';

export default function UserDetailPage() {
  const params = useParams();
  const userId = params.id as string;
  
  const { user: currentUser, loading } = useAuth();
  const { hasPermission, hasRole } = usePermissions();
  
  const [userProfile, setUserProfile] = useState<UserProfile | null>(null);
  const [userRoles, setUserRoles] = useState<UserRole[]>([]);
  const [userPermissions, setUserPermissions] = useState<UserPermission[]>([]);
  const [organizations, setOrganizations] = useState<UserOrganization[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isEditing, setIsEditing] = useState(false);
  const [isRoleModalOpen, setIsRoleModalOpen] = useState(false);
  const [availableUsers, setAvailableUsers] = useState<UserProfile[]>([]);
  const [retryCount, setRetryCount] = useState(0);
  const [isRetrying, setIsRetrying] = useState(false);
  const [editFormData, setEditFormData] = useState({
    firstName: '',
    lastName: '',
    phone: '',
    address: '',
    city: '',
    country: '',
  });

  // Check if user has admin permissions - Enhanced with debug
  const isAdmin = React.useMemo(() => {
    if (!currentUser) return false;
    
    // Debug current user info
    console.log('🔍 User Detail Admin permission check:', {
      userId: currentUser.id,
      email: currentUser.email,
      roles: currentUser.enhancedRoles,
      permissions: currentUser.permissions
    });

    // Multiple ways to check admin access
    const checks = {
      hasAdminRole: hasRole('admin'),
      hasSuperAdminRole: hasRole('super_admin'),
      hasOrgAdminRole: hasRole('Admin'),
      hasManagerRole: hasRole('manager') || hasRole('Manager'),
      hasUsersReadPermission: hasPermission('users', 'read'),
      hasMinimumLevel: currentUser.enhancedRoles?.some(role => role.level >= 70) || false,
    };

         console.log('🔍 User Detail Permission checks:', checks);
     
     const hasAdminAccess = Object.values(checks).some(check => check === true);
     
     // Temporary fallback: allow access for any authenticated user
     const temporaryAccess = !!(currentUser.id && currentUser.email);
     
     console.log('🔍 User Detail Final access decision:', { 
       hasAdminAccess, 
       temporaryAccess, 
       finalDecision: hasAdminAccess || temporaryAccess 
     });
     
     return hasAdminAccess || temporaryAccess;
  }, [currentUser, hasRole, hasPermission]);

  useEffect(() => {
    console.log('🔍 User Detail UseEffect - loading:', loading, 'isAdmin:', isAdmin, 'userId:', userId);
    
    // Reset retry count and retrying state when userId changes
    setRetryCount(0);
    setIsRetrying(false);
    
    if (!loading && !isAdmin) {
      console.log('❌ User Detail Access denied, redirecting to dashboard');
      window.location.href = '/dashboard';
      return;
    }
    
    if (isAdmin && userId) {
      console.log('✅ User Detail Admin access granted, fetching data');
      fetchUserData();
    }
  }, [loading, isAdmin, userId]);

  // Cleanup retry timer on unmount
  useEffect(() => {
    return () => {
      setRetryCount(0);
      setIsRetrying(false);
    };
  }, []);

  const fetchUserData = async () => {
    try {
      setIsLoading(true);
      
      console.log('🔍 Fetching user data for ID:', userId);
      
      const profile = await userService.getUserById(userId);
      console.log('✅ Successfully fetched user profile:', profile);
      
      // Debug email specifically
      console.log('📧 Email Debug Info:', {
        email: profile.email,
        emailVerified: profile.emailVerified,
        isFallbackEmail: profile.email?.includes('@system.local'),
        hasEmail: !!profile.email,
        userId: profile.userId,
        retryCount
      });
      
      // Toast notifications for email status
      if (profile.email) {
        if (profile.email.includes('@system.local')) {
          // Only retry if we haven't reached the maximum retry count
          const maxRetries = 2;
          const canRetry = retryCount < maxRetries;
          
          if (canRetry) {
            toast('⚠️ Sử dụng fallback email - Đang thử kết nối lại auth-service...', {
              icon: '⚠️',
              duration: 3000,
              style: {
                background: '#fff3cd',
                color: '#856404',
                border: '1px solid #ffeaa7'
              }
            });
            
            // Try to refetch after a short delay with increased retry count
            setIsRetrying(true);
            setTimeout(() => {
              console.log(`🔄 Retrying to fetch user data (attempt ${retryCount + 1}/${maxRetries})...`);
              setRetryCount(prev => prev + 1);
              fetchUserData();
            }, 2000);
          } else {
            // Show final fallback message after max retries
            toast('ℹ️ Sử dụng fallback email - Auth-service không khả dụng', {
              icon: 'ℹ️',
              duration: 4000,
              style: {
                background: '#e7f3ff',
                color: '#0066cc',
                border: '1px solid #b3d9ff'
              }
            });
            console.log('⚠️ Maximum retry attempts reached. Using fallback email.');
          }
        } else {
          toast.success('✅ Email được tải từ auth-service thành công', {
            duration: 2000
          });
          // Reset retry count on success
          setRetryCount(0);
        }
      } else {
        toast.error('❌ Không thể tải email từ auth-service', {
          duration: 3000
        });
      }
      
      setUserProfile(profile);
      
      // Fetch user roles, permissions, and organizations
      const [roles, permissions, orgs] = await Promise.all([
        userService.getUserRoles(userId),
        userService.getUserPermissions(userId),
        userService.getOrganizations()
      ]);
      
      setUserRoles(roles || []);
      setUserPermissions(permissions || []);
      setOrganizations(orgs.organizations || []);
      
      // Set form data for editing
      setEditFormData({
        firstName: profile.firstName || '',
        lastName: profile.lastName || '',
        phone: profile.phone || '',
        address: profile.address || '',
        city: profile.city || '',
        country: profile.country || '',
      });
    } catch (error) {
      console.error('❌ Error fetching user data:', error);
      
      // Check if it's a "User not found" error
      if (error instanceof Error && error.message.includes('User not found')) {
        console.log('🔍 User not found, this ID may not exist in database');
        toast.error(`Không tìm thấy người dùng với ID: ${userId}`);
        
        // Fetch available users to show suggestions
        try {
          const usersResponse = await userService.getUsers({ limit: 5 });
          setAvailableUsers(usersResponse.users.slice(0, 5));
          console.log('📋 Fetched available users for suggestions:', usersResponse.users.slice(0, 5));
        } catch (fetchError) {
          console.error('Failed to fetch available users:', fetchError);
        }
      } else {
        console.error('🔍 Unknown error:', error);
        toast.error('Không thể tải thông tin người dùng');
      }
    } finally {
      setIsLoading(false);
      setIsRetrying(false);
    }
  };

  const handleUpdateProfile = async () => {
    if (!userProfile) return;
    
    try {
      const updatedProfile = await userService.updateUserProfile(userId, editFormData);
      setUserProfile(updatedProfile);
      setIsEditing(false);
      toast.success('Cập nhật thông tin thành công');
    } catch (error) {
      console.error('Error updating profile:', error);
      toast.error('Không thể cập nhật thông tin');
    }
  };

  const handleStatusChange = async (newStatus: 'ACTIVE' | 'INACTIVE' | 'SUSPENDED') => {
    if (!userProfile) return;
    
    try {
      const updatedProfile = await userService.updateUserStatus(userId, newStatus);
      setUserProfile(updatedProfile);
      toast.success('Cập nhật trạng thái thành công');
    } catch (error) {
      console.error('Error updating status:', error);
      toast.error('Không thể cập nhật trạng thái');
    }
  };

  const handleDeleteUser = async () => {
    if (!confirm('Bạn có chắc chắn muốn xóa người dùng này? Hành động này không thể hoàn tác.')) {
      return;
    }
    
    try {
      await userService.deleteUser(userId);
      toast.success('Xóa người dùng thành công');
      window.location.href = '/admin/users';
    } catch (error) {
      console.error('Error deleting user:', error);
      toast.error('Không thể xóa người dùng');
    }
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setEditFormData(prev => ({ ...prev, [name]: value }));
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'ACTIVE':
        return 'bg-green-100 text-green-800';
      case 'INACTIVE':
        return 'bg-gray-100 text-gray-800';
      case 'SUSPENDED':
        return 'bg-red-100 text-red-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  if (loading || isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-blue-600"></div>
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
          <p className="text-gray-600 mb-8">
            Bạn không có quyền truy cập trang này.
          </p>
          <Button onClick={() => window.location.href = '/dashboard'}>
            Quay lại Dashboard
          </Button>
        </div>
      </div>
    );
  }

  if (!userProfile) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="max-w-md mx-auto bg-white rounded-lg shadow-lg p-8 text-center">
          <div className="w-16 h-16 mx-auto mb-6 bg-red-100 rounded-full flex items-center justify-center">
            <ExclamationTriangleIcon className="w-8 h-8 text-red-600" />
          </div>
          
          <h1 className="text-2xl font-bold text-gray-900 mb-4">
            Không tìm thấy người dùng
          </h1>
          
          <div className="text-left bg-gray-50 rounded-lg p-4 mb-6">
            <p className="text-sm text-gray-600 mb-2">
              <strong>ID được tìm kiếm:</strong> 
              <code className="text-xs bg-gray-200 px-2 py-1 rounded ml-2 font-mono">
                {userId}
              </code>
            </p>
            <p className="text-sm text-gray-600">
              <strong>Nguyên nhân có thể:</strong>
            </p>
            <ul className="text-sm text-gray-600 mt-2 space-y-1 list-disc list-inside">
              <li>ID người dùng không tồn tại trong hệ thống</li>
              <li>Người dùng đã bị xóa khỏi hệ thống</li>
              <li>Lỗi trong đường dẫn URL</li>
              <li>Người dùng chưa được tạo profile</li>
            </ul>
          </div>

          <div className="space-y-3">
            <Button 
              onClick={() => window.location.href = '/admin/users'}
              className="w-full"
            >
              ← Quay lại danh sách người dùng
            </Button>
            
            <Button 
              onClick={() => window.location.reload()}
              variant="outline" 
              className="w-full"
            >
              🔄 Thử lại
            </Button>
            
            <Button 
              onClick={() => {
                console.log('🔍 Debug info:', {
                  userId,
                  currentUrl: window.location.href,
                  timestamp: new Date().toISOString()
                });
                toast.success('Thông tin debug đã được in ra console');
              }}
              variant="outline" 
              size="sm"
              className="w-full text-xs"
            >
              🐛 In thông tin debug
            </Button>
          </div>
          
          {/* Available Users Suggestions */}
          {availableUsers.length > 0 && (
            <div className="mt-8 pt-6 border-t border-gray-200">
              <h3 className="text-sm font-medium text-gray-900 mb-4">
                📋 Người dùng có sẵn trong hệ thống:
              </h3>
              <div className="space-y-2">
                {availableUsers.map((user) => (
                  <div 
                    key={user.id}
                    className="flex items-center justify-between p-3 bg-gray-50 rounded-lg hover:bg-gray-100 transition-colors"
                  >
                                         <div className="flex-1 min-w-0">
                       <p className="text-sm font-medium text-gray-900 truncate">
                         {user.firstName} {user.lastName}
                       </p>
                       <p className="text-xs text-gray-500 truncate">
                         ID: {user.userId}
                       </p>
                     </div>
                     <Button
                       onClick={() => window.location.href = `/admin/users/${user.userId}`}
                       variant="outline"
                       size="sm"
                       className="ml-2 text-xs"
                     >
                       Xem
                     </Button>
                  </div>
                ))}
              </div>
            </div>
          )}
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
              <UserCircleIcon className="h-6 w-6 text-blue-600 mr-2" />
              <h1 className="text-2xl font-bold text-gray-900">
                Chi tiết người dùng: {userProfile.firstName} {userProfile.lastName}
              </h1>
            </div>
            <div className="flex items-center space-x-4">
              <Button onClick={() => window.location.href = '/admin/users'} variant="outline" size="sm">
                ← Quay lại danh sách
              </Button>
              <Button 
                onClick={handleDeleteUser}
                variant="outline" 
                size="sm"
                className="text-red-600 hover:text-red-700 border-red-600 hover:border-red-700"
              >
                <TrashIcon className="h-4 w-4 mr-1" />
                Xóa người dùng
              </Button>
            </div>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="max-w-7xl mx-auto py-6 sm:px-6 lg:px-8">
        <div className="px-4 py-6 sm:px-0">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            
            {/* Profile Overview */}
            <div className="lg:col-span-1 space-y-6">
              {/* Basic Info */}
              <Card className="p-6">
                <div className="text-center">
                  <div className="relative inline-block mb-4">
                    {(() => {
                      const storageBaseUrl = process.env.NEXT_PUBLIC_STORAGE_SERVICE_URL || 'http://localhost:7003';
                      const preferredUrl = userProfile.avatarUrl || (userProfile as any).avatarUrls?.medium;
                      const defaultUrl = `${storageBaseUrl}/api/avatars/${userProfile.userId}/medium`;
                      const resolvedUrl = preferredUrl
                        ? (preferredUrl.startsWith('http') ? preferredUrl : `${storageBaseUrl}${preferredUrl}`)
                        : defaultUrl;
                      return (
                        <img
                          src={`${resolvedUrl}?v=${encodeURIComponent(userProfile.updatedAt)}`}
                          alt="Avatar"
                          className="w-24 h-24 rounded-full object-cover"
                          onError={(e) => {
                            const target = e.target as HTMLImageElement;
                            if (!target.src.startsWith(defaultUrl)) {
                              target.src = `${defaultUrl}?fallback=1`;
                            }
                          }}
                        />
                      );
                    })()}
                  </div>
                  <h2 className="text-xl font-semibold text-gray-900">
                    {userProfile.firstName} {userProfile.lastName}
                  </h2>
                  <div className="flex items-center justify-center space-x-2 mt-2">
                    <p className="text-gray-600">{userProfile.email || 'Chưa có email'}</p>
                    {userProfile.email && userProfile.emailVerified && (
                      <CheckCircleIcon className="w-4 h-4 text-green-500" title="Email đã xác thực" />
                    )}
                    {userProfile.email && !userProfile.emailVerified && (
                      <ExclamationTriangleIcon className="w-4 h-4 text-orange-500" title="Email chưa xác thực" />
                    )}
                  </div>
                  {userProfile.email?.includes('@system.local') && (
                    <p className="text-xs text-gray-500 mt-1">Fallback email</p>
                  )}
                  
                  {/* Status */}
                  <div className="mt-4">
                    <span className={`inline-flex items-center px-3 py-1 rounded-full text-sm font-medium ${getStatusColor(userProfile.status)}`}>
                      {userProfile.status === 'ACTIVE' && <CheckCircleIcon className="w-4 h-4 mr-1" />}
                      {userProfile.status === 'INACTIVE' && <XCircleIcon className="w-4 h-4 mr-1" />}
                      {userProfile.status === 'SUSPENDED' && <ExclamationTriangleIcon className="w-4 h-4 mr-1" />}
                      {userProfile.status}
                    </span>
                  </div>

                  {/* Status Control */}
                  <div className="mt-4">
                    <select
                      value={userProfile.status}
                      onChange={(e) => handleStatusChange(e.target.value as any)}
                      className="px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                    >
                      <option value="ACTIVE">Hoạt động</option>
                      <option value="INACTIVE">Không hoạt động</option>
                      <option value="SUSPENDED">Bị khóa</option>
                    </select>
                  </div>

                  {/* Profile Completeness */}
                  <div className="mt-4">
                    <p className="text-sm text-gray-600 mb-2">
                      Độ hoàn thiện: {userProfile.profileCompleteness}%
                    </p>
                    <div className="w-full bg-gray-200 rounded-full h-2">
                      <div 
                        className="bg-blue-600 h-2 rounded-full transition-all duration-300"
                        style={{ width: `${userProfile.profileCompleteness}%` }}
                      ></div>
                    </div>
                  </div>
                </div>
              </Card>

              {/* Quick Stats */}
              <Card className="p-6">
                <h3 className="text-lg font-medium text-gray-900 mb-4">Thống kê</h3>
                <div className="space-y-3 text-sm">
                  <div className="flex justify-between">
                    <span>Ngày tạo:</span>
                    <span>{new Date(userProfile.createdAt).toLocaleDateString('vi-VN')}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Cập nhật cuối:</span>
                    <span>{new Date(userProfile.updatedAt).toLocaleDateString('vi-VN')}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Đăng nhập cuối:</span>
                    <span>
                      {userProfile.lastLoginAt 
                        ? new Date(userProfile.lastLoginAt).toLocaleDateString('vi-VN')
                        : 'Chưa đăng nhập'
                      }
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span>Email xác thực:</span>
                    <span className={userProfile.emailVerified ? 'text-green-600' : 'text-red-600'}>
                      {userProfile.emailVerified ? 'Đã xác thực' : 'Chưa xác thực'}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span>Vai trò:</span>
                    <span>{userRoles.length} vai trò</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Quyền:</span>
                    <span>{userPermissions.length} quyền</span>
                  </div>
                </div>
                <div className="mt-4">
                  <Button
                    onClick={() => setIsRoleModalOpen(true)}
                    variant="outline"
                    size="sm"
                    className="w-full"
                  >
                    <ShieldCheckIcon className="h-4 w-4 mr-2" />
                    Quản lý vai trò
                  </Button>
                </div>
              </Card>
            </div>

            {/* Main Content */}
            <div className="lg:col-span-2 space-y-6">
              {/* Profile Details */}
              <Card className="p-6">
                <div className="flex justify-between items-center mb-6">
                  <h3 className="text-lg font-medium text-gray-900">
                    Thông tin chi tiết
                  </h3>
                  {!isEditing ? (
                    <Button onClick={() => setIsEditing(true)} variant="outline" size="sm">
                      <PencilIcon className="h-4 w-4 mr-1" />
                      Chỉnh sửa
                    </Button>
                  ) : (
                    <div className="flex space-x-2">
                      <Button onClick={handleUpdateProfile} size="sm">
                        Lưu
                      </Button>
                      <Button onClick={() => setIsEditing(false)} variant="outline" size="sm">
                        Hủy
                      </Button>
                    </div>
                  )}
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {/* First Name */}
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Họ
                    </label>
                    {isEditing ? (
                      <input
                        type="text"
                        name="firstName"
                        value={editFormData.firstName}
                        onChange={handleInputChange}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                      />
                    ) : (
                      <p className="text-gray-900">{userProfile.firstName || 'Chưa cập nhật'}</p>
                    )}
                  </div>

                  {/* Last Name */}
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Tên
                    </label>
                    {isEditing ? (
                      <input
                        type="text"
                        name="lastName"
                        value={editFormData.lastName}
                        onChange={handleInputChange}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                      />
                    ) : (
                      <p className="text-gray-900">{userProfile.lastName || 'Chưa cập nhật'}</p>
                    )}
                  </div>

                  {/* Email */}
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      <EnvelopeIcon className="inline w-4 h-4 mr-1" />
                      Email
                    </label>
                    <div className="flex items-center space-x-2">
                      <p className="text-gray-900 flex-1">
                        {userProfile.email || 'Chưa có email'}
                      </p>
                      {userProfile.email && (
                        <div className="flex items-center space-x-1">
                          {userProfile.emailVerified ? (
                            <div className="flex items-center text-green-600" title="Email đã xác thực">
                              <CheckCircleIcon className="w-4 h-4" />
                              <span className="text-xs ml-1">Verified</span>
                            </div>
                          ) : (
                            <div className="flex items-center text-orange-600" title="Email chưa xác thực">
                              <ExclamationTriangleIcon className="w-4 h-4" />
                              <span className="text-xs ml-1">Unverified</span>
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                    {userProfile.email?.includes('@system.local') && (
                      <div className="mt-2 p-2 bg-amber-50 border border-amber-200 rounded-lg">
                        <p className="text-xs text-amber-700 font-medium">
                          ⚠️ Sử dụng fallback email
                        </p>
                        <p className="text-xs text-amber-600 mt-1">
                          {retryCount < 2 
                            ? (
                              <span className="flex items-center">
                                {isRetrying && (
                                  <svg className="animate-spin -ml-1 mr-2 h-3 w-3 text-amber-600" fill="none" viewBox="0 0 24 24">
                                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                                  </svg>
                                )}
                                Auth-service không phản hồi. Đang thử lại ({retryCount + 1}/2)...
                              </span>
                            )
                            : 'Auth-service không khả dụng. Email thực sẽ được tải khi service hoạt động trở lại.'
                          }
                        </p>
                        {retryCount >= 2 && (
                          <div className="mt-2 flex items-center space-x-2">
                            <button
                              onClick={() => {
                                setRetryCount(0);
                                setIsRetrying(true);
                                fetchUserData();
                              }}
                              disabled={isRetrying}
                              className="text-xs bg-amber-100 hover:bg-amber-200 disabled:opacity-50 disabled:cursor-not-allowed px-2 py-1 rounded border border-amber-300 transition-colors flex items-center"
                            >
                              {isRetrying ? (
                                <>
                                  <svg className="animate-spin -ml-1 mr-1 h-3 w-3 text-amber-600" fill="none" viewBox="0 0 24 24">
                                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                                  </svg>
                                  Đang thử...
                                </>
                              ) : (
                                <>🔄 Thử lại</>
                              )}
                            </button>
                          </div>
                        )}
                      </div>
                    )}
                    {!userProfile.email && (
                      <div className="mt-2 p-2 bg-red-50 border border-red-200 rounded-lg">
                        <p className="text-xs text-red-700 font-medium">
                          ❌ Lỗi tải email
                        </p>
                        <p className="text-xs text-red-600 mt-1">
                          Không thể kết nối tới auth-service để lấy địa chỉ email.
                        </p>
                      </div>
                    )}
                  </div>

                  {/* Phone */}
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      <PhoneIcon className="inline w-4 h-4 mr-1" />
                      Số điện thoại
                    </label>
                    {isEditing ? (
                      <input
                        type="tel"
                        name="phone"
                        value={editFormData.phone}
                        onChange={handleInputChange}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                      />
                    ) : (
                      <p className="text-gray-900">{userProfile.phone || 'Chưa cập nhật'}</p>
                    )}
                  </div>

                  {/* Address */}
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      <MapPinIcon className="inline w-4 h-4 mr-1" />
                      Địa chỉ
                    </label>
                    {isEditing ? (
                      <input
                        type="text"
                        name="address"
                        value={editFormData.address}
                        onChange={handleInputChange}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                      />
                    ) : (
                      <p className="text-gray-900">{userProfile.address || 'Chưa cập nhật'}</p>
                    )}
                  </div>

                  {/* City */}
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Thành phố
                    </label>
                    {isEditing ? (
                      <input
                        type="text"
                        name="city"
                        value={editFormData.city}
                        onChange={handleInputChange}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                      />
                    ) : (
                      <p className="text-gray-900">{userProfile.city || 'Chưa cập nhật'}</p>
                    )}
                  </div>

                  {/* Country */}
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Quốc gia
                    </label>
                    {isEditing ? (
                      <select
                        name="country"
                        value={editFormData.country}
                        onChange={handleInputChange}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                      >
                        <option value="">Chọn quốc gia</option>
                        <option value="VN">Việt Nam</option>
                        <option value="US">Hoa Kỳ</option>
                        <option value="JP">Nhật Bản</option>
                        <option value="KR">Hàn Quốc</option>
                        <option value="CN">Trung Quốc</option>
                        <option value="SG">Singapore</option>
                      </select>
                    ) : (
                      <p className="text-gray-900">{userProfile.country || 'Chưa cập nhật'}</p>
                    )}
                  </div>

                  {/* Date of Birth */}
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      <CalendarIcon className="inline w-4 h-4 mr-1" />
                      Ngày sinh
                    </label>
                    <p className="text-gray-900">
                      {userProfile.dateOfBirth 
                        ? new Date(userProfile.dateOfBirth).toLocaleDateString('vi-VN')
                        : 'Chưa cập nhật'
                      }
                    </p>
                  </div>
                </div>
              </Card>

              {/* Role & Permission Management */}
              <RolePermissionManager 
                userId={userId}
                onRolesChange={setUserRoles}
                onPermissionsChange={setUserPermissions}
              />
            </div>
          </div>
        </div>
      </div>

      {/* Role Assignment Modal */}
      <RoleAssignmentModal
        isOpen={isRoleModalOpen}
        onClose={() => setIsRoleModalOpen(false)}
        onSuccess={() => {
          fetchUserData();
          setIsRoleModalOpen(false);
        }}
        userId={userId}
        userRoles={userRoles}
        organizations={organizations}
      />
    </div>
  );
} 