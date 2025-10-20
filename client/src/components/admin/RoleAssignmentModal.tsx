'use client';

import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/Button';
import { userService, UserRole, UserOrganization } from '@/lib/user.service';
import { toast } from 'react-hot-toast';
import { 
  XMarkIcon,
  ShieldCheckIcon,
  PlusIcon,
  TrashIcon
} from '@heroicons/react/24/outline';

interface RoleAssignmentModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  userId: string;
  userRoles: any[];
  organizations: UserOrganization[];
}

export default function RoleAssignmentModal({ 
  isOpen, 
  onClose, 
  onSuccess,
  userId,
  userRoles,
  organizations
}: RoleAssignmentModalProps) {
  const [availableRoles, setAvailableRoles] = useState<UserRole[]>([]);
  const [selectedRoleId, setSelectedRoleId] = useState('');
  const [selectedOrgId, setSelectedOrgId] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    if (isOpen) {
      fetchAvailableRoles();
    }
  }, [isOpen]);

  const fetchAvailableRoles = async () => {
    try {
      const roles = await userService.getRoles();
      setAvailableRoles(roles);
    } catch (error) {
      console.error('Error fetching roles:', error);
      toast.error('Không thể tải danh sách roles');
    }
  };

  const handleAssignRole = async () => {
    if (!selectedRoleId) {
      toast.error('Vui lòng chọn vai trò');
      return;
    }

    try {
      setIsLoading(true);
      
      await userService.assignUserRole({
        userId,
        roleId: selectedRoleId,
        organizationId: selectedOrgId || '',
      });
      
      toast.success('Phân quyền thành công');
      onSuccess();
      
      // Reset form
      setSelectedRoleId('');
      setSelectedOrgId('');
      
    } catch (error) {
      console.error('Error assigning role:', error);
      toast.error(error instanceof Error ? error.message : 'Không thể phân quyền');
    } finally {
      setIsLoading(false);
    }
  };

  const handleRemoveRole = async (roleId: string) => {
    if (!confirm('Bạn có chắc chắn muốn xóa vai trò này?')) {
      return;
    }

    try {
      await userService.removeUserRole(userId, roleId);
      toast.success('Xóa vai trò thành công');
      onSuccess();
    } catch (error) {
      console.error('Error removing role:', error);
      toast.error('Không thể xóa vai trò');
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto">
      <div className="flex items-center justify-center min-h-screen px-4 pt-4 pb-20 text-center sm:block sm:p-0">
        <div className="fixed inset-0 transition-opacity bg-gray-500 bg-opacity-75" onClick={onClose}></div>

        <span className="hidden sm:inline-block sm:align-middle sm:h-screen">&#8203;</span>

        <div className="inline-block align-bottom bg-white rounded-lg px-4 pt-5 pb-4 text-left overflow-hidden shadow-xl transform transition-all sm:my-8 sm:align-middle sm:max-w-2xl sm:w-full sm:p-6">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center">
              <ShieldCheckIcon className="h-6 w-6 text-blue-600 mr-2" />
              <h3 className="text-lg font-semibold text-gray-900">
                Quản lý vai trò
              </h3>
            </div>
            <button
              onClick={onClose}
              className="rounded-md p-2 hover:bg-gray-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <XMarkIcon className="h-5 w-5 text-gray-400" />
            </button>
          </div>

          {/* Current Roles */}
          <div className="mb-6">
            <h4 className="text-sm font-medium text-gray-700 mb-3">
              Vai trò hiện tại
            </h4>
            {userRoles.length > 0 ? (
              <div className="space-y-2">
                {userRoles.map((userRole) => (
                  <div key={userRole.id} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                    <div className="flex items-center">
                      <ShieldCheckIcon className="h-5 w-5 text-blue-600 mr-2" />
                      <div>
                        <p className="font-medium text-gray-900">
                          {userRole.role?.name || 'Unknown Role'}
                        </p>
                        <p className="text-sm text-gray-500">
                          {userRole.role?.description || 'No description'}
                        </p>
                      </div>
                    </div>
                    <Button
                      onClick={() => handleRemoveRole(userRole.roleId)}
                      variant="outline"
                      size="sm"
                      className="text-red-600 hover:text-red-700 border-red-600 hover:border-red-700"
                    >
                      <TrashIcon className="h-4 w-4" />
                    </Button>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-gray-500 text-sm">Chưa có vai trò nào được phân quyền</p>
            )}
          </div>

          {/* Assign New Role */}
          <div className="border-t pt-4">
            <h4 className="text-sm font-medium text-gray-700 mb-3">
              Phân quyền mới
            </h4>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Vai trò
                </label>
                <select
                  value={selectedRoleId}
                  onChange={(e) => setSelectedRoleId(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                >
                  <option value="">Chọn vai trò</option>
                  {availableRoles.map(role => (
                    <option key={role.id} value={role.id}>
                      {role.name} - {role.description}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Tổ chức
                </label>
                <select
                  value={selectedOrgId}
                  onChange={(e) => setSelectedOrgId(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                >
                  <option value="">Tất cả tổ chức</option>
                  {organizations.map(org => (
                    <option key={org.id} value={org.id}>
                      {org.name}
                    </option>
                  ))}
                </select>
              </div>

              <Button
                onClick={handleAssignRole}
                disabled={isLoading || !selectedRoleId}
                className="w-full"
              >
                {isLoading ? (
                  <>
                    <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                    Đang phân quyền...
                  </>
                ) : (
                  <>
                    <PlusIcon className="h-4 w-4 mr-2" />
                    Phân quyền
                  </>
                )}
              </Button>
            </div>
          </div>

          <div className="mt-6 flex justify-end">
            <Button
              onClick={onClose}
              variant="outline"
            >
              Đóng
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
} 