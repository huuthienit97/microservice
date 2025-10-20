'use client';

import { useState, useEffect } from 'react';
import { userService } from '@/lib/user.service';
import AssignOwnerModal from './AssignOwnerModal';
import { 
  XMarkIcon, 
  UsersIcon, 
  StarIcon,
  UserPlusIcon,
  CalendarIcon,
  BuildingOfficeIcon
} from '@heroicons/react/24/outline';

interface Organization {
  id: string;
  name: string;
  slug: string;
  description?: string;
  subscription: string;
  memberCount: number;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

interface Member {
  userId: string;
  firstName?: string;
  lastName?: string;
  displayName?: string;
  roles: Array<{
    name: string;
    level: number;
    assignedAt: string;
  }>;
  joinedAt: string;
}

interface ViewOrganizationModalProps {
  isOpen: boolean;
  onClose: () => void;
  organization: Organization;
}

export function ViewOrganizationModal({
  isOpen,
  onClose,
  organization
}: ViewOrganizationModalProps) {
  const [activeTab, setActiveTab] = useState<'info' | 'members'>('info');
  const [members, setMembers] = useState<Member[]>([]);
  const [membersLoading, setMembersLoading] = useState(false);
  const [assignOwnerModalOpen, setAssignOwnerModalOpen] = useState(false);

  const fetchMembers = async () => {
    if (activeTab !== 'members') return;

    setMembersLoading(true);
    try {
      const membersData = await userService.getOrganizationMembers(organization.id);
      setMembers(membersData);
    } catch (error) {
      console.error('Failed to fetch members:', error);
    } finally {
      setMembersLoading(false);
    }
  };

  useEffect(() => {
    if (isOpen && activeTab === 'members') {
      fetchMembers();
    }
  }, [isOpen, activeTab, organization.id]);

  const getSubscriptionBadge = (subscription: string) => {
    const colors = {
      free: 'bg-gray-100 text-gray-800',
      basic: 'bg-blue-100 text-blue-800',
      premium: 'bg-purple-100 text-purple-800',
      enterprise: 'bg-amber-100 text-amber-800'
    };
    
    return (
      <span className={`px-2 py-1 text-xs font-medium rounded-full ${colors[subscription as keyof typeof colors] || colors.free}`}>
        {subscription.charAt(0).toUpperCase() + subscription.slice(1)}
      </span>
    );
  };

  const isOwner = (member: Member) => {
    return member.roles.some(role => role.name === 'Organization Admin');
  };

  const handleRemoveMember = async (userId: string) => {
    if (!confirm('Bạn có chắc chắn muốn xóa thành viên này khỏi tổ chức?')) {
      return;
    }

    try {
      await userService.removeOrganizationMember(organization.id, userId);
      setMembers(prev => prev.filter(member => member.userId !== userId));
    } catch (error: any) {
      console.error('Failed to remove member:', error);
      alert(error.message || 'Không thể xóa thành viên');
    }
  };

  if (!isOpen) return null;

  return (
    <>
      <div className="fixed inset-0 z-50 overflow-y-auto">
        <div className="flex items-center justify-center min-h-screen pt-4 px-4 pb-20 text-center">
          <div className="fixed inset-0 bg-gray-500 bg-opacity-75 transition-opacity" onClick={onClose}></div>

          <div className="relative bg-white rounded-lg text-left overflow-hidden shadow-xl transform transition-all sm:my-8 sm:max-w-4xl sm:w-full">
            <div className="bg-white">
              {/* Header */}
              <div className="px-6 py-4 border-b border-gray-200">
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-3">
                    <BuildingOfficeIcon className="w-8 h-8 text-gray-400" />
                    <div>
                      <h3 className="text-lg font-medium text-gray-900">
                        {organization.name}
                      </h3>
                      <p className="text-sm text-gray-500">
                        {organization.slug}
                      </p>
                    </div>
                  </div>
                  <button
                    onClick={onClose}
                    className="text-gray-400 hover:text-gray-600 transition-colors"
                  >
                    <XMarkIcon className="w-6 h-6" />
                  </button>
                </div>
              </div>

              {/* Tabs */}
              <div className="border-b border-gray-200">
                <nav className="flex space-x-8 px-6">
                  <button
                    onClick={() => setActiveTab('info')}
                    className={`py-4 px-1 border-b-2 font-medium text-sm ${
                      activeTab === 'info'
                        ? 'border-blue-500 text-blue-600'
                        : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                    }`}
                  >
                    Thông tin
                  </button>
                  <button
                    onClick={() => setActiveTab('members')}
                    className={`py-4 px-1 border-b-2 font-medium text-sm flex items-center ${
                      activeTab === 'members'
                        ? 'border-blue-500 text-blue-600'
                        : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                    }`}
                  >
                    <UsersIcon className="w-4 h-4 mr-1" />
                    Thành viên ({organization.memberCount})
                  </button>
                </nav>
              </div>

              {/* Content */}
              <div className="px-6 py-6">
                {activeTab === 'info' && (
                  <div className="space-y-6">
                    {/* Basic Info */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      <div>
                        <h4 className="text-sm font-medium text-gray-900 mb-3">Thông tin cơ bản</h4>
                        <dl className="space-y-3">
                          <div>
                            <dt className="text-xs font-medium text-gray-500 uppercase tracking-wider">Tên tổ chức</dt>
                            <dd className="mt-1 text-sm text-gray-900">{organization.name}</dd>
                          </div>
                          <div>
                            <dt className="text-xs font-medium text-gray-500 uppercase tracking-wider">Slug</dt>
                            <dd className="mt-1 text-sm text-gray-900 font-mono">{organization.slug}</dd>
                          </div>
                          <div>
                            <dt className="text-xs font-medium text-gray-500 uppercase tracking-wider">Gói dịch vụ</dt>
                            <dd className="mt-1">{getSubscriptionBadge(organization.subscription)}</dd>
                          </div>
                          <div>
                            <dt className="text-xs font-medium text-gray-500 uppercase tracking-wider">Trạng thái</dt>
                            <dd className="mt-1">
                              <span className={`px-2 py-1 text-xs font-medium rounded-full ${
                                organization.isActive ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'
                              }`}>
                                {organization.isActive ? 'Hoạt động' : 'Tạm dừng'}
                              </span>
                            </dd>
                          </div>
                        </dl>
                      </div>

                      <div>
                        <h4 className="text-sm font-medium text-gray-900 mb-3">Thống kê</h4>
                        <dl className="space-y-3">
                          <div>
                            <dt className="text-xs font-medium text-gray-500 uppercase tracking-wider">Số thành viên</dt>
                            <dd className="mt-1 text-sm text-gray-900 flex items-center">
                              <UsersIcon className="w-4 h-4 mr-1 text-gray-400" />
                              {organization.memberCount}
                            </dd>
                          </div>
                          <div>
                            <dt className="text-xs font-medium text-gray-500 uppercase tracking-wider">Ngày tạo</dt>
                            <dd className="mt-1 text-sm text-gray-900 flex items-center">
                              <CalendarIcon className="w-4 h-4 mr-1 text-gray-400" />
                              {new Date(organization.createdAt).toLocaleDateString('vi-VN')}
                            </dd>
                          </div>
                          <div>
                            <dt className="text-xs font-medium text-gray-500 uppercase tracking-wider">Cập nhật lần cuối</dt>
                            <dd className="mt-1 text-sm text-gray-900">
                              {new Date(organization.updatedAt).toLocaleDateString('vi-VN')}
                            </dd>
                          </div>
                        </dl>
                      </div>
                    </div>

                    {/* Description */}
                    {organization.description && (
                      <div>
                        <h4 className="text-sm font-medium text-gray-900 mb-3">Mô tả</h4>
                        <p className="text-sm text-gray-600 bg-gray-50 p-4 rounded-lg">
                          {organization.description}
                        </p>
                      </div>
                    )}

                    {/* Owner Assignment */}
                    <div>
                      <h4 className="text-sm font-medium text-gray-900 mb-3">Quản lý Owner</h4>
                      <button
                        onClick={() => setAssignOwnerModalOpen(true)}
                        className="inline-flex items-center px-3 py-2 border border-transparent text-sm leading-4 font-medium rounded-md text-white bg-yellow-600 hover:bg-yellow-700 focus:outline-none focus:ring-2 focus:ring-yellow-500"
                      >
                        <StarIcon className="w-4 h-4 mr-1" />
                        Gán Organization Owner
                      </button>
                    </div>
                  </div>
                )}

                {activeTab === 'members' && (
                  <div>
                    <div className="flex items-center justify-between mb-4">
                      <h4 className="text-sm font-medium text-gray-900">
                        Danh sách thành viên ({members.length})
                      </h4>
                      <button
                        onClick={() => fetchMembers()}
                        className="text-sm text-blue-600 hover:text-blue-800"
                      >
                        Làm mới
                      </button>
                    </div>

                    {membersLoading ? (
                      <div className="flex items-center justify-center py-8">
                        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
                      </div>
                    ) : members.length === 0 ? (
                      <div className="text-center py-8">
                        <UsersIcon className="mx-auto h-12 w-12 text-gray-400" />
                        <h3 className="mt-2 text-sm font-medium text-gray-900">Chưa có thành viên</h3>
                        <p className="mt-1 text-sm text-gray-500">
                          Tổ chức này chưa có thành viên nào.
                        </p>
                      </div>
                    ) : (
                      <div className="space-y-3">
                        {members.map((member) => (
                          <div key={member.userId} className="flex items-center justify-between p-4 bg-gray-50 rounded-lg">
                            <div className="flex items-center space-x-3">
                              <div className="flex-shrink-0">
                                <div className="w-8 h-8 bg-blue-100 rounded-full flex items-center justify-center">
                                  <span className="text-sm font-medium text-blue-600">
                                    {member.displayName?.[0] || member.firstName?.[0] || 'U'}
                                  </span>
                                </div>
                              </div>
                              <div>
                                <p className="text-sm font-medium text-gray-900">
                                  {member.displayName || `${member.firstName || ''} ${member.lastName || ''}`.trim() || 'Chưa có tên'}
                                  {isOwner(member) && (
                                    <StarIcon className="inline w-4 h-4 ml-1 text-yellow-500" />
                                  )}
                                </p>
                                <div className="flex items-center space-x-2 mt-1">
                                  {member.roles.map((role, index) => (
                                    <span key={index} className="px-2 py-1 text-xs font-medium bg-blue-100 text-blue-800 rounded">
                                      {role.name}
                                    </span>
                                  ))}
                                </div>
                                <p className="text-xs text-gray-500 mt-1">
                                  Tham gia: {new Date(member.joinedAt).toLocaleDateString('vi-VN')}
                                </p>
                              </div>
                            </div>
                            <div className="flex items-center space-x-2">
                              {!isOwner(member) && (
                                <button
                                  onClick={() => handleRemoveMember(member.userId)}
                                  className="text-red-600 hover:text-red-800 text-sm"
                                >
                                  Xóa
                                </button>
                              )}
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>

              {/* Footer */}
              <div className="px-6 py-4 bg-gray-50 border-t border-gray-200 flex justify-end">
                <button
                  onClick={onClose}
                  className="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  Đóng
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>

             {/* Assign Owner Modal */}
      <AssignOwnerModal
        isOpen={assignOwnerModalOpen}
        onClose={() => setAssignOwnerModalOpen(false)}
        organization={{
          id: organization.id,
          name: organization.name,
          owner: null // TODO: Get from organization data
        }}
        onOwnerAssigned={() => {
          setAssignOwnerModalOpen(false);
          fetchMembers(); // Refresh members list
        }}
      />
    </>
  );
} 