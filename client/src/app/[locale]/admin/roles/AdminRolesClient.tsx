'use client';

import { useAuth, usePermissions } from '@/contexts/AuthContext';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { useEffect, useState } from 'react';
import { toast } from 'react-hot-toast';
import { 
  ShieldCheckIcon,
  PlusIcon,
  PencilIcon,
  TrashIcon,
  CheckCircleIcon,
  XCircleIcon,
  KeyIcon,
  UsersIcon,
  ExclamationTriangleIcon,
  ChevronRightIcon,
  ChevronDownIcon
} from '@heroicons/react/24/outline';

interface Role {
  id: string;
  name: string;
  description: string;
  level: number;
  organizationId?: string;
  isSystem: boolean;
  isCustom: boolean;
  isActive: boolean;
  permissions: Permission[];
  userCount: number;
  createdAt: string;
  updatedAt: string;
}

interface Permission {
  id: string;
  name: string;
  resource: string;
  action: string;
  category: string;
  description: string;
  isActive: boolean;
}

interface CreateRoleData {
  name: string;
  description: string;
  level: number;
  organizationId?: string;
  permissions: string[];
}

export function AdminRolesClient({ params }: { params: Promise<{ locale: string }> }) {
  const { user, loading } = useAuth();
  const { hasPermission, hasMinimumRoleLevel } = usePermissions();
  
  const [roles, setRoles] = useState<Role[]>([]);
  const [permissions, setPermissions] = useState<Permission[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [editingRole, setEditingRole] = useState<Role | null>(null);
  const [expandedRole, setExpandedRole] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [levelFilter, setLevelFilter] = useState('');
  const [typeFilter, setTypeFilter] = useState('');

  // Permission check
  const canManageRoles = hasPermission('roles', 'write') || hasMinimumRoleLevel(85);
  const canViewRoles = hasPermission('roles', 'read') || hasMinimumRoleLevel(70);

  useEffect(() => {
    if (!loading && !canViewRoles) {
      window.location.href = '/admin/dashboard';
      return;
    }
    
    if (canViewRoles) {
      fetchData();
    }
  }, [loading, canViewRoles]);

  const fetchData = async () => {
    try {
      setIsLoading(true);
      
      // Mock API calls - replace with actual service calls
      const rolesResponse = await fetch('http://localhost:7002/api/users/admin/roles');
      const permissionsResponse = await fetch('http://localhost:7002/api/users/admin/permissions');
      
      if (rolesResponse.ok) {
        const rolesData = await rolesResponse.json();
        setRoles(rolesData.data || []);
      }
      
      if (permissionsResponse.ok) {
        const permissionsData = await permissionsResponse.json();
        setPermissions(permissionsData.data || []);
      }
      
    } catch (error) {
      console.error('Error fetching data:', error);
      toast.error('Không thể tải dữ liệu');
    } finally {
      setIsLoading(false);
    }
  };

  const handleCreateRole = async (roleData: CreateRoleData) => {
    try {
      const response = await fetch('http://localhost:7002/api/users/admin/roles', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(roleData),
      });

      if (response.ok) {
        toast.success('Tạo vai trò thành công');
        setShowCreateModal(false);
        fetchData();
      } else {
        throw new Error('Failed to create role');
      }
    } catch (error) {
      console.error('Error creating role:', error);
      toast.error('Không thể tạo vai trò');
    }
  };

  const handleUpdateRole = async (roleId: string, updateData: Partial<CreateRoleData>) => {
    try {
      const response = await fetch(`http://localhost:7002/api/users/admin/roles/${roleId}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(updateData),
      });

      if (response.ok) {
        toast.success('Cập nhật vai trò thành công');
        setEditingRole(null);
        fetchData();
      } else {
        throw new Error('Failed to update role');
      }
    } catch (error) {
      console.error('Error updating role:', error);
      toast.error('Không thể cập nhật vai trò');
    }
  };

  const handleDeleteRole = async (roleId: string) => {
    if (!confirm('Bạn có chắc chắn muốn xóa vai trò này? Hành động này không thể hoàn tác.')) {
      return;
    }

    try {
      const response = await fetch(`http://localhost:7002/api/users/admin/roles/${roleId}`, {
        method: 'DELETE',
      });

      if (response.ok) {
        toast.success('Xóa vai trò thành công');
        fetchData();
      } else {
        throw new Error('Failed to delete role');
      }
    } catch (error) {
      console.error('Error deleting role:', error);
      toast.error('Không thể xóa vai trô');
    }
  };

  const getRoleColor = (level: number) => {
    if (level >= 100) return 'bg-red-100 text-red-800 border-red-200';
    if (level >= 85) return 'bg-orange-100 text-orange-800 border-orange-200';
    if (level >= 70) return 'bg-yellow-100 text-yellow-800 border-yellow-200';
    return 'bg-green-100 text-green-800 border-green-200';
  };

  const getRoleIcon = (level: number) => {
    if (level >= 100) return '👑';
    if (level >= 85) return '🛡️';
    if (level >= 70) return '⭐';
    return '👤';
  };

  const filteredRoles = roles.filter(role => {
    const matchesSearch = role.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         role.description.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesLevel = !levelFilter || 
                        (levelFilter === 'high' && role.level >= 85) ||
                        (levelFilter === 'medium' && role.level >= 50 && role.level < 85) ||
                        (levelFilter === 'low' && role.level < 50);
    const matchesType = !typeFilter ||
                       (typeFilter === 'system' && role.isSystem) ||
                       (typeFilter === 'custom' && role.isCustom);
    
    return matchesSearch && matchesLevel && matchesType;
  });

  if (loading || isLoading) {
    return (
      <div className="flex items-center justify-center py-8">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  if (!canViewRoles) {
    return (
      <div className="text-center py-8">
        <ExclamationTriangleIcon className="mx-auto h-12 w-12 text-red-600 mb-4" />
        <h3 className="text-lg font-medium text-gray-900 mb-2">
          Truy cập bị từ chối
        </h3>
        <p className="text-gray-600">
          Bạn không có quyền xem danh sách vai trò.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 flex items-center">
            <ShieldCheckIcon className="h-8 w-8 mr-3 text-blue-600" />
            Quản lý vai trò
          </h1>
          <p className="text-gray-600 mt-1">
            Quản lý vai trò và phân quyền trong hệ thống
          </p>
        </div>
        
        {canManageRoles && (
          <Button
            onClick={() => setShowCreateModal(true)}
            className="flex items-center"
          >
            <PlusIcon className="h-5 w-5 mr-2" />
            Tạo vai trò mới
          </Button>
        )}
      </div>

      {/* Filters */}
      <Card className="p-4">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Tìm kiếm
            </label>
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Tên vai trò hoặc mô tả..."
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
          
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Cấp độ
            </label>
            <select
              value={levelFilter}
              onChange={(e) => setLevelFilter(e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="">Tất cả cấp độ</option>
              <option value="high">Cao (85+)</option>
              <option value="medium">Trung bình (50-84)</option>
              <option value="low">Thấp (&lt;50)</option>
            </select>
          </div>
          
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Loại vai trò
            </label>
            <select
              value={typeFilter}
              onChange={(e) => setTypeFilter(e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="">Tất cả loại</option>
              <option value="system">Hệ thống</option>
              <option value="custom">Tùy chỉnh</option>
            </select>
          </div>
          
          <div className="flex items-end">
            <Button
              variant="outline"
              onClick={() => {
                setSearchTerm('');
                setLevelFilter('');
                setTypeFilter('');
              }}
              className="w-full"
            >
              Xóa bộ lọc
            </Button>
          </div>
        </div>
      </Card>

      {/* Roles List */}
      <div className="space-y-4">
        {filteredRoles.length === 0 ? (
          <Card className="p-8 text-center">
            <ShieldCheckIcon className="mx-auto h-12 w-12 text-gray-400 mb-4" />
            <h3 className="text-lg font-medium text-gray-900 mb-2">
              Không tìm thấy vai trò
            </h3>
            <p className="text-gray-600">
              Không có vai trò nào phù hợp với bộ lọc hiện tại.
            </p>
          </Card>
        ) : (
          filteredRoles.map((role) => (
            <Card key={role.id} className="overflow-hidden">
              <div className="p-6">
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-4">
                    <div className="text-2xl">
                      {getRoleIcon(role.level)}
                    </div>
                    
                    <div className="flex-1">
                      <div className="flex items-center space-x-3">
                        <h3 className="text-lg font-semibold text-gray-900">
                          {role.name}
                        </h3>
                        
                        <span className={`px-2 py-1 rounded-full text-xs font-medium border ${getRoleColor(role.level)}`}>
                          Level {role.level}
                        </span>
                        
                        {role.isSystem && (
                          <span className="px-2 py-1 rounded-full text-xs font-medium bg-gray-100 text-gray-800 border border-gray-200">
                            Hệ thống
                          </span>
                        )}
                        
                        {!role.isActive && (
                          <span className="px-2 py-1 rounded-full text-xs font-medium bg-red-100 text-red-800 border border-red-200">
                            Tạm dừng
                          </span>
                        )}
                      </div>
                      
                      <p className="text-gray-600 mt-1">
                        {role.description}
                      </p>
                      
                      <div className="flex items-center space-x-4 mt-2 text-sm text-gray-500">
                        <span className="flex items-center">
                          <KeyIcon className="h-4 w-4 mr-1" />
                          {role.permissions?.length || 0} quyền
                        </span>
                        <span className="flex items-center">
                          <UsersIcon className="h-4 w-4 mr-1" />
                          {role.userCount || 0} người dùng
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center space-x-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setExpandedRole(
                        expandedRole === role.id ? null : role.id
                      )}
                    >
                      {expandedRole === role.id ? (
                        <ChevronDownIcon className="h-4 w-4" />
                      ) : (
                        <ChevronRightIcon className="h-4 w-4" />
                      )}
                    </Button>
                    
                    {canManageRoles && !role.isSystem && (
                      <>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => setEditingRole(role)}
                        >
                          <PencilIcon className="h-4 w-4" />
                        </Button>
                        
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => handleDeleteRole(role.id)}
                          className="text-red-600 hover:text-red-700"
                        >
                          <TrashIcon className="h-4 w-4" />
                        </Button>
                      </>
                    )}
                  </div>
                </div>

                {/* Expanded content */}
                {expandedRole === role.id && (
                  <div className="mt-6 pt-6 border-t border-gray-200">
                    <h4 className="font-medium text-gray-900 mb-3">
                      Quyền của vai trò này:
                    </h4>
                    
                    {role.permissions && role.permissions.length > 0 ? (
                      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2">
                        {role.permissions.map((permission) => (
                          <div
                            key={permission.id}
                            className="flex items-center p-2 bg-gray-50 rounded-lg"
                          >
                            <CheckCircleIcon className="h-4 w-4 text-green-600 mr-2" />
                            <span className="text-sm text-gray-700">
                              {permission.name}
                            </span>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <p className="text-gray-500 text-sm">
                        Vai trò này chưa có quyền nào được gán.
                      </p>
                    )}
                  </div>
                )}
              </div>
            </Card>
          ))
        )}
      </div>

      {/* Create Role Modal */}
      {showCreateModal && (
        <CreateRoleModal
          permissions={permissions}
          onClose={() => setShowCreateModal(false)}
          onSubmit={handleCreateRole}
        />
      )}

      {/* Edit Role Modal */}
      {editingRole && (
        <EditRoleModal
          role={editingRole}
          permissions={permissions}
          onClose={() => setEditingRole(null)}
          onSubmit={(updateData) => handleUpdateRole(editingRole.id, updateData)}
        />
      )}
    </div>
  );
}

// Create Role Modal Component
function CreateRoleModal({
  permissions,
  onClose,
  onSubmit
}: {
  permissions: Permission[];
  onClose: () => void;
  onSubmit: (data: CreateRoleData) => void;
}) {
  const [formData, setFormData] = useState<CreateRoleData>({
    name: '',
    description: '',
    level: 50,
    permissions: []
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSubmit(formData);
  };

  const togglePermission = (permissionId: string) => {
    setFormData(prev => ({
      ...prev,
      permissions: prev.permissions.includes(permissionId)
        ? prev.permissions.filter(id => id !== permissionId)
        : [...prev.permissions, permissionId]
    }));
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white rounded-lg p-6 w-full max-w-2xl max-h-[90vh] overflow-y-auto">
        <h2 className="text-xl font-bold text-gray-900 mb-4">
          Tạo vai trò mới
        </h2>
        
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Tên vai trò *
            </label>
            <input
              type="text"
              value={formData.name}
              onChange={(e) => setFormData(prev => ({ ...prev, name: e.target.value }))}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
              required
            />
          </div>
          
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Mô tả
            </label>
            <textarea
              value={formData.description}
              onChange={(e) => setFormData(prev => ({ ...prev, description: e.target.value }))}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
              rows={3}
            />
          </div>
          
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Cấp độ (1-99) *
            </label>
            <input
              type="number"
              min="1"
              max="99"
              value={formData.level}
              onChange={(e) => setFormData(prev => ({ ...prev, level: parseInt(e.target.value) }))}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
              required
            />
          </div>
          
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Quyền
            </label>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-2 max-h-40 overflow-y-auto border border-gray-200 rounded-lg p-3">
              {permissions.map((permission) => (
                <label key={permission.id} className="flex items-center">
                  <input
                    type="checkbox"
                    checked={formData.permissions.includes(permission.id)}
                    onChange={() => togglePermission(permission.id)}
                    className="mr-2"
                  />
                  <span className="text-sm text-gray-700">
                    {permission.name}
                  </span>
                </label>
              ))}
            </div>
          </div>
          
          <div className="flex justify-end space-x-3 pt-4">
            <Button
              type="button"
              variant="outline"
              onClick={onClose}
            >
              Hủy
            </Button>
            <Button type="submit">
              Tạo vai trò
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}

// Edit Role Modal Component
function EditRoleModal({
  role,
  permissions,
  onClose,
  onSubmit
}: {
  role: Role;
  permissions: Permission[];
  onClose: () => void;
  onSubmit: (data: Partial<CreateRoleData>) => void;
}) {
  const [formData, setFormData] = useState<CreateRoleData>({
    name: role.name,
    description: role.description,
    level: role.level,
    permissions: role.permissions?.map(p => p.id) || []
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSubmit(formData);
  };

  const togglePermission = (permissionId: string) => {
    setFormData(prev => ({
      ...prev,
      permissions: prev.permissions.includes(permissionId)
        ? prev.permissions.filter(id => id !== permissionId)
        : [...prev.permissions, permissionId]
    }));
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white rounded-lg p-6 w-full max-w-2xl max-h-[90vh] overflow-y-auto">
        <h2 className="text-xl font-bold text-gray-900 mb-4">
          Chỉnh sửa vai trò: {role.name}
        </h2>
        
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Tên vai trò *
            </label>
            <input
              type="text"
              value={formData.name}
              onChange={(e) => setFormData(prev => ({ ...prev, name: e.target.value }))}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
              required
            />
          </div>
          
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Mô tả
            </label>
            <textarea
              value={formData.description}
              onChange={(e) => setFormData(prev => ({ ...prev, description: e.target.value }))}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
              rows={3}
            />
          </div>
          
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Cấp độ (1-99) *
            </label>
            <input
              type="number"
              min="1"
              max="99"
              value={formData.level}
              onChange={(e) => setFormData(prev => ({ ...prev, level: parseInt(e.target.value) }))}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
              required
              disabled={role.isSystem}
            />
            {role.isSystem && (
              <p className="text-xs text-gray-500 mt-1">
                Không thể thay đổi cấp độ của vai trò hệ thống
              </p>
            )}
          </div>
          
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Quyền
            </label>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-2 max-h-40 overflow-y-auto border border-gray-200 rounded-lg p-3">
              {permissions.map((permission) => (
                <label key={permission.id} className="flex items-center">
                  <input
                    type="checkbox"
                    checked={formData.permissions.includes(permission.id)}
                    onChange={() => togglePermission(permission.id)}
                    className="mr-2"
                  />
                  <span className="text-sm text-gray-700">
                    {permission.name}
                  </span>
                </label>
              ))}
            </div>
          </div>
          
          <div className="flex justify-end space-x-3 pt-4">
            <Button
              type="button"
              variant="outline"
              onClick={onClose}
            >
              Hủy
            </Button>
            <Button type="submit">
              Cập nhật vai trò
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
} 