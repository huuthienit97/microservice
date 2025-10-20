'use client';

import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { userService, UserRole, UserPermission } from '@/lib/user.service';
import { toast } from 'react-hot-toast';
import { 
  ShieldCheckIcon, 
  KeyIcon, 
  PlusIcon, 
  TrashIcon,
  CheckCircleIcon,
  XCircleIcon,
  UserGroupIcon,
  LockClosedIcon
} from '@heroicons/react/24/outline';

interface RolePermissionManagerProps {
  userId: string;
  onRolesChange?: (roles: UserRole[]) => void;
  onPermissionsChange?: (permissions: UserPermission[]) => void;
}

export function RolePermissionManager({ 
  userId, 
  onRolesChange, 
  onPermissionsChange 
}: RolePermissionManagerProps) {
  const [userRoles, setUserRoles] = useState<UserRole[]>([]);
  const [userPermissions, setUserPermissions] = useState<UserPermission[]>([]);
  const [availableRoles, setAvailableRoles] = useState<UserRole[]>([]);
  const [availablePermissions, setAvailablePermissions] = useState<UserPermission[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [selectedRole, setSelectedRole] = useState('');
  const [selectedPermission, setSelectedPermission] = useState('');

  useEffect(() => {
    fetchData();
  }, [userId]);

  const fetchData = async () => {
    try {
      setIsLoading(true);
      const [userRolesData, userPermissionsData, allRoles] = await Promise.all([
        userService.getUserRoles(userId),
        userService.getUserPermissions(userId),
        userService.getRoles(),
      ]);

      setUserRoles(userRolesData);
      setUserPermissions(userPermissionsData);
      setAvailableRoles(allRoles);
      // Skip getPermissions() call since endpoint may not exist
      setAvailablePermissions([]);

      // Callback để parent component biết về thay đổi
      onRolesChange?.(userRolesData);
      onPermissionsChange?.(userPermissionsData);
    } catch (error) {
      console.error('Error fetching role/permission data:', error);
      toast.error('Không thể tải dữ liệu phân quyền');
    } finally {
      setIsLoading(false);
    }
  };

  const handleAssignRole = async () => {
    if (!selectedRole) {
      toast.error('Vui lòng chọn vai trò');
      return;
    }

    try {
      // Use default organization for now - in production this would come from user context
      const organizationId = 'org_demo_company'; // Default organization

      await userService.assignUserRole({
        userId,
        roleId: selectedRole,
        organizationId,
        teamId: undefined
      });
      toast.success('Gán vai trò thành công');
      setSelectedRole('');
      fetchData();
    } catch (error) {
      console.error('Error assigning role:', error);
      toast.error('Không thể gán vai trò');
    }
  };

  const handleRemoveRole = async (roleId: string) => {
    try {
      await userService.removeUserRole(userId, roleId);
      toast.success('Xóa vai trò thành công');
      fetchData();
    } catch (error) {
      console.error('Error removing role:', error);
      toast.error('Không thể xóa vai trò');
    }
  };

  const getRoleColor = (roleLevel: number) => {
    if (roleLevel >= 90) return 'bg-red-100 text-red-800 border-red-200';
    if (roleLevel >= 70) return 'bg-orange-100 text-orange-800 border-orange-200';
    if (roleLevel >= 50) return 'bg-yellow-100 text-yellow-800 border-yellow-200';
    return 'bg-green-100 text-green-800 border-green-200';
  };

  const getPermissionColor = (resource: string) => {
    const colors = {
      'users': 'bg-blue-100 text-blue-800 border-blue-200',
      'roles': 'bg-purple-100 text-purple-800 border-purple-200',
      'permissions': 'bg-indigo-100 text-indigo-800 border-indigo-200',
      'settings': 'bg-gray-100 text-gray-800 border-gray-200',
      'admin': 'bg-red-100 text-red-800 border-red-200',
    };
    return colors[resource as keyof typeof colors] || 'bg-gray-100 text-gray-800 border-gray-200';
  };

  if (isLoading) {
    return (
      <div className="flex justify-center items-center py-8">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* User Roles */}
      <Card className="p-6">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-medium text-gray-900 flex items-center">
            <UserGroupIcon className="h-5 w-5 mr-2 text-blue-600" />
            Vai trò người dùng
          </h3>
          <span className="text-sm text-gray-500">
            {userRoles?.length || 0} vai trò
          </span>
        </div>

        {/* Current Roles */}
        <div className="space-y-3 mb-4">
          {(!userRoles || userRoles.length === 0) ? (
            <p className="text-gray-500 text-center py-4">
              Người dùng chưa có vai trò nào
            </p>
          ) : (
            userRoles.map((role) => (
              <div 
                key={role.id}
                className={`flex items-center justify-between p-3 rounded-lg border ${getRoleColor(role.level)}`}
              >
                <div className="flex items-center">
                  <ShieldCheckIcon className="h-5 w-5 mr-3" />
                  <div>
                    <div className="font-medium">{role.name}</div>
                    <div className="text-sm opacity-75">{role.description}</div>
                    <div className="text-xs opacity-60">
                      Cấp độ: {role.level} | {role.permissions?.length || 0} quyền
                    </div>
                  </div>
                </div>
                <div className="flex items-center space-x-2">
                  <span className={`px-2 py-1 rounded-full text-xs ${
                    role.isActive ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-800'
                  }`}>
                    {role.isActive ? 'Hoạt động' : 'Tạm dừng'}
                  </span>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => handleRemoveRole(role.id)}
                    className="text-red-600 hover:text-red-700"
                  >
                    <TrashIcon className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            ))
          )}
        </div>

        {/* Add Role */}
        <div className="flex items-center space-x-2 pt-4 border-t border-gray-200">
          <select
            value={selectedRole}
            onChange={(e) => setSelectedRole(e.target.value)}
            className="flex-1 px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            <option value="">Chọn vai trò để gán</option>
            {(availableRoles || [])
              .filter(role => !(userRoles || []).find(ur => ur.id === role.id))
              .map(role => (
                <option key={role.id} value={role.id}>
                  {role.name} (Cấp {role.level})
                </option>
              ))
            }
          </select>
          <Button
            onClick={handleAssignRole}
            disabled={!selectedRole}
            size="sm"
          >
            <PlusIcon className="h-4 w-4 mr-1" />
            Gán vai trò
          </Button>
        </div>
      </Card>

      {/* User Permissions */}
      <Card className="p-6">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-medium text-gray-900 flex items-center">
            <LockClosedIcon className="h-5 w-5 mr-2 text-purple-600" />
            Quyền truy cập
          </h3>
          <span className="text-sm text-gray-500">
            {userPermissions?.length || 0} quyền
          </span>
        </div>

        {/* Current Permissions */}
        <div className="space-y-3 mb-4">
          {(!userPermissions || userPermissions.length === 0) ? (
            <p className="text-gray-500 text-center py-4">
              Người dùng chưa có quyền truy cập nào
            </p>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {userPermissions.map((permission) => (
                <div 
                  key={permission.id}
                  className={`flex items-center justify-between p-3 rounded-lg border ${getPermissionColor(permission.resource)}`}
                >
                  <div className="flex items-center">
                    <KeyIcon className="h-4 w-4 mr-3" />
                    <div>
                      <div className="font-medium text-sm">{permission.name}</div>
                      <div className="text-xs opacity-75">{permission.description}</div>
                      <div className="text-xs opacity-60">
                        {permission.resource}.{permission.action}
                      </div>
                    </div>
                  </div>
                  <CheckCircleIcon className="h-4 w-4 text-green-500" />
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Permission Summary */}
        <div className="pt-4 border-t border-gray-200">
          <h4 className="text-sm font-medium text-gray-900 mb-2">
            Tóm tắt quyền theo tài nguyên:
          </h4>
          <div className="flex flex-wrap gap-2">
            {Object.entries(
              (userPermissions || []).reduce((acc, permission) => {
                if (!acc[permission.resource]) {
                  acc[permission.resource] = [];
                }
                acc[permission.resource].push(permission.action);
                return acc;
              }, {} as Record<string, string[]>)
            ).map(([resource, actions]) => (
              <div 
                key={resource}
                className={`px-3 py-1 rounded-full text-xs ${getPermissionColor(resource)}`}
              >
                {resource}: {actions.join(', ')}
              </div>
            ))}
          </div>
        </div>
      </Card>

      {/* Role Hierarchy Info */}
      <Card className="p-6">
        <h3 className="text-lg font-medium text-gray-900 mb-4 flex items-center">
          <ShieldCheckIcon className="h-5 w-5 mr-2 text-indigo-600" />
          Hệ thống phân cấp vai trò
        </h3>
        <div className="space-y-2 text-sm">
          <div className="flex items-center justify-between p-2 bg-red-50 rounded">
            <span className="font-medium">Super Admin (100)</span>
            <span className="text-red-600">Quyền tối cao</span>
          </div>
          <div className="flex items-center justify-between p-2 bg-orange-50 rounded">
            <span className="font-medium">Admin (90)</span>
            <span className="text-orange-600">Quản trị hệ thống</span>
          </div>
          <div className="flex items-center justify-between p-2 bg-yellow-50 rounded">
            <span className="font-medium">Manager (70)</span>
            <span className="text-yellow-600">Quản lý nhóm</span>
          </div>
          <div className="flex items-center justify-between p-2 bg-green-50 rounded">
            <span className="font-medium">User (10)</span>
            <span className="text-green-600">Người dùng thường</span>
          </div>
        </div>
      </Card>
    </div>
  );
} 