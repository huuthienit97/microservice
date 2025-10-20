import React, { useState, useEffect } from 'react';
import { X, Search, User, Crown, Check } from 'lucide-react';
import { userService } from '@/lib/user.service';

interface User {
  id: string;
  userId: string;
  firstName: string;
  lastName: string;
  displayName?: string;
  email?: string;
  organizationId: string;
}

interface AssignOwnerModalProps {
  isOpen: boolean;
  onClose: () => void;
  organization: {
    id: string;
    name: string;
    owner?: {
      id: string;
      firstName: string;
      lastName: string;
      displayName?: string;
    } | null;
  };
  onOwnerAssigned: () => void;
}

export default function AssignOwnerModal({
  isOpen,
  onClose,
  organization,
  onOwnerAssigned
}: AssignOwnerModalProps) {
  const [users, setUsers] = useState<User[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [loading, setLoading] = useState(false);
  const [assigning, setAssigning] = useState(false);
  const [selectedUserId, setSelectedUserId] = useState<string | null>(null);

  // Load users when modal opens
  useEffect(() => {
    if (isOpen) {
      loadUsers();
    }
  }, [isOpen]);

  const loadUsers = async () => {
    setLoading(true);
    try {
      const response = await userService.adminGetUsers({ limit: 100 });
      if (response.success && response.data?.users) {
        // Filter out users not in this organization and current owner
        const eligibleUsers = response.data.users.filter((user: User) => {
          const isInOrganization = user.organizationId === organization.id;
          const isNotCurrentOwner = organization.owner?.id !== user.id;
          return isInOrganization && isNotCurrentOwner;
        });
        setUsers(eligibleUsers);
      } else {
        console.error('Failed to load users:', response);
        setUsers([]);
      }
    } catch (error) {
      console.error('Error loading users:', error);
      setUsers([]);
    } finally {
      setLoading(false);
    }
  };

  const handleAssignOwner = async () => {
    if (!selectedUserId) return;

    setAssigning(true);
    try {
      const selectedUser = users.find(u => u.userId === selectedUserId);
      if (!selectedUser) {
        throw new Error('Selected user not found');
      }

      const response = await userService.assignOrganizationOwner(
        organization.id,
        selectedUserId,
        'current_admin_user' // TODO: Get from auth context
      );

      if (response.success) {
        onOwnerAssigned();
        onClose();
        setSelectedUserId(null);
        setSearchTerm('');
      } else {
        throw new Error(response.message || 'Failed to assign owner');
      }
    } catch (error) {
      console.error('Error assigning owner:', error);
      alert('Lỗi: Không thể gán owner. Vui lòng thử lại.');
    } finally {
      setAssigning(false);
    }
  };

  // Filter users based on search term
  const filteredUsers = users.filter(user => {
    const fullName = `${user.firstName} ${user.lastName}`.toLowerCase();
    const displayName = user.displayName?.toLowerCase() || '';
    const email = user.email?.toLowerCase() || '';
    const search = searchTerm.toLowerCase();
    
    return fullName.includes(search) || 
           displayName.includes(search) || 
           email.includes(search);
  });

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
      <div className="bg-white rounded-lg shadow-xl w-full max-w-2xl max-h-[80vh] overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-gray-200">
          <div className="flex items-center">
            <Crown className="w-6 h-6 text-yellow-500 mr-3" />
            <div>
              <h2 className="text-xl font-semibold text-gray-900">
                Gán Owner cho Organization
              </h2>
              <p className="text-sm text-gray-500 mt-1">
                {organization.name}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600 transition-colors"
          >
            <X className="w-6 h-6" />
          </button>
        </div>

        {/* Content */}
        <div className="p-6">
          {/* Current Owner Info */}
          {organization.owner && (
            <div className="mb-6 p-4 bg-yellow-50 border border-yellow-200 rounded-lg">
              <div className="flex items-center">
                <Crown className="w-5 h-5 text-yellow-600 mr-2" />
                <span className="text-sm font-medium text-yellow-800">
                  Owner hiện tại: {organization.owner.displayName || `${organization.owner.firstName} ${organization.owner.lastName}`}
                </span>
              </div>
              <p className="text-xs text-yellow-700 mt-1">
                Gán owner mới sẽ thay thế owner hiện tại
              </p>
            </div>
          )}

          {/* Search */}
          <div className="mb-6">
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Tìm kiếm thành viên
            </label>
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Tìm theo tên hoặc email..."
                className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
            </div>
          </div>

          {/* Users List */}
          <div className="mb-6">
            <label className="block text-sm font-medium text-gray-700 mb-3">
              Chọn thành viên ({filteredUsers.length} người)
            </label>
            
            {loading ? (
              <div className="flex items-center justify-center py-8">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
                <span className="ml-3 text-gray-500">Đang tải danh sách...</span>
              </div>
            ) : filteredUsers.length === 0 ? (
              <div className="text-center py-8 text-gray-500">
                <User className="w-12 h-12 mx-auto mb-3 text-gray-300" />
                <p>Không tìm thấy thành viên phù hợp</p>
                <p className="text-sm mt-1">
                  {searchTerm ? 'Thử từ khóa khác' : 'Tổ chức chưa có thành viên nào'}
                </p>
              </div>
            ) : (
              <div className="max-h-64 overflow-y-auto border border-gray-200 rounded-lg">
                {filteredUsers.map((user) => (
                  <div
                    key={user.userId}
                    className={`flex items-center p-3 hover:bg-gray-50 cursor-pointer border-b border-gray-100 last:border-b-0 ${
                      selectedUserId === user.userId ? 'bg-blue-50 border-blue-200' : ''
                    }`}
                    onClick={() => setSelectedUserId(user.userId)}
                  >
                    <div className="flex-shrink-0 mr-3">
                      <div className={`rounded-full border-2 transition-colors ${
                        selectedUserId === user.userId 
                          ? 'border-blue-600 bg-blue-600' 
                          : 'border-gray-300'
                      }`}>
                        {selectedUserId === user.userId ? (
                          <Check className="w-4 h-4 text-white m-1" />
                        ) : (
                          <div className="w-6 h-6"></div>
                        )}
                      </div>
                    </div>
                    
                    <div className="flex-grow">
                      <div className="flex items-center">
                        <User className="w-4 h-4 text-gray-400 mr-2" />
                        <span className="font-medium text-gray-900">
                          {user.displayName || `${user.firstName} ${user.lastName}`}
                        </span>
                      </div>
                      {user.email && (
                        <p className="text-sm text-gray-500 mt-1">{user.email}</p>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-end space-x-3 px-6 py-4 bg-gray-50 border-t border-gray-200">
          <button
            onClick={onClose}
            className="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-md hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
          >
            Hủy
          </button>
          <button
            onClick={handleAssignOwner}
            disabled={!selectedUserId || assigning}
            className="px-4 py-2 text-sm font-medium text-white bg-yellow-600 border border-transparent rounded-md hover:bg-yellow-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-yellow-500 disabled:opacity-50 disabled:cursor-not-allowed flex items-center"
          >
            {assigning ? (
              <>
                <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                Đang gán...
              </>
            ) : (
              <>
                <Crown className="w-4 h-4 mr-2" />
                Gán làm Owner
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
} 