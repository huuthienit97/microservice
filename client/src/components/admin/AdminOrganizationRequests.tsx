// ============================================================================
// ADMIN ORGANIZATION REQUESTS COMPONENT
// ============================================================================

'use client';

import React, { useState, useEffect } from 'react';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { 
  ClockIcon,
  CheckCircleIcon,
  XCircleIcon,
  InformationCircleIcon,
  EyeIcon,
  UserIcon,
  BuildingOfficeIcon,
  CalendarIcon,
  CurrencyDollarIcon,
  UserGroupIcon
} from '@heroicons/react/24/outline';
import { organizationService, OrganizationRequest, getStatusColor, getStatusLabel, formatCurrency, formatEmployeeCount } from '@/lib/organization.service';
import OrganizationRequestReviewModal from './OrganizationRequestReviewModal';

// ============================================================================
// TYPES
// ============================================================================

interface AdminOrganizationRequestsProps {
  className?: string;
}

// ============================================================================
// MAIN COMPONENT
// ============================================================================

const AdminOrganizationRequests: React.FC<AdminOrganizationRequestsProps> = ({ className = '' }) => {
  const [requests, setRequests] = useState<OrganizationRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedRequest, setSelectedRequest] = useState<OrganizationRequest | null>(null);
  const [showReviewModal, setShowReviewModal] = useState(false);
  
  // Filters
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [typeFilter, setTypeFilter] = useState<string>('all');
  const [searchTerm, setSearchTerm] = useState('');

  // ============================================================================
  // DATA FETCHING
  // ============================================================================

  const fetchRequests = async () => {
    try {
      setLoading(true);
      setError(null);
      const response = await organizationService.getAdminRequests();
      
      if (response.success && Array.isArray(response.data)) {
        setRequests(response.data);
      } else {
        console.warn('Admin requests API response is not valid:', response);
        setRequests([]);
        setError('Dữ liệu không hợp lệ từ server');
      }
    } catch (error) {
      console.error('Error fetching admin organization requests:', error);
      setRequests([]);
      
      const errorMessage = error instanceof Error ? error.message : 'Có lỗi xảy ra khi tải dữ liệu';
      
      if (errorMessage.includes('Invalid or expired token') || errorMessage.includes('401')) {
        setError('Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.');
      } else if (errorMessage.includes('403') || errorMessage.includes('Forbidden')) {
        setError('Bạn không có quyền truy cập tính năng này.');
      } else {
        setError(errorMessage);
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchRequests();
  }, []);

  // ============================================================================
  // FILTERING
  // ============================================================================

  const filteredRequests = requests.filter(request => {
    const matchesStatus = statusFilter === 'all' || request.status === statusFilter;
    const matchesType = typeFilter === 'all' || request.requestType === typeFilter;
    const matchesSearch = !searchTerm || 
      request.organizationData.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      request.organizationData.industry?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      request.businessType.toLowerCase().includes(searchTerm.toLowerCase());
    
    return matchesStatus && matchesType && matchesSearch;
  });

  // ============================================================================
  // EVENT HANDLERS
  // ============================================================================

  const handleViewRequest = (request: OrganizationRequest) => {
    setSelectedRequest(request);
    setShowReviewModal(true);
  };

  const handleRequestUpdate = () => {
    setShowReviewModal(false);
    setSelectedRequest(null);
    fetchRequests(); // Refresh list
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'pending':
        return <ClockIcon className="w-5 h-5 text-yellow-600" />;
      case 'approved':
        return <CheckCircleIcon className="w-5 h-5 text-green-600" />;
      case 'rejected':
        return <XCircleIcon className="w-5 h-5 text-red-600" />;
      case 'more_info_required':
        return <InformationCircleIcon className="w-5 h-5 text-blue-600" />;
      default:
        return <ClockIcon className="w-5 h-5 text-gray-600" />;
    }
  };

  const getPriorityColor = (request: OrganizationRequest) => {
    const daysOld = Math.floor(
      (new Date().getTime() - new Date(request.createdAt).getTime()) / (1000 * 60 * 60 * 24)
    );
    
    if (daysOld >= 7) return 'border-l-red-500 bg-red-50';
    if (daysOld >= 3) return 'border-l-yellow-500 bg-yellow-50';
    return 'border-l-green-500 bg-green-50';
  };

  // ============================================================================
  // RENDER FUNCTIONS
  // ============================================================================

  const renderStats = () => {
    const stats = {
      total: requests.length,
      newRequests: requests.filter(r => r.requestType === 'new').length,
      modifyRequests: requests.filter(r => r.requestType === 'modify').length,
      pending: requests.filter(r => r.status === 'pending').length,
      approved: requests.filter(r => r.status === 'approved').length,
      rejected: requests.filter(r => r.status === 'rejected').length,
      needsInfo: requests.filter(r => r.status === 'more_info_required').length,
    };

    return (
      <div className="space-y-6 mb-6">
        {/* Request Type Stats */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <Card className="p-4 text-center">
            <div className="text-2xl font-bold text-gray-900">{stats.total}</div>
            <div className="text-sm text-gray-600">Tổng yêu cầu</div>
          </Card>
          <Card className="p-4 text-center border-blue-200 bg-blue-50">
            <div className="text-2xl font-bold text-blue-600">{stats.newRequests}</div>
            <div className="text-sm text-gray-600">Tạo mới</div>
          </Card>
          <Card className="p-4 text-center border-purple-200 bg-purple-50">
            <div className="text-2xl font-bold text-purple-600">{stats.modifyRequests}</div>
            <div className="text-sm text-gray-600">Chỉnh sửa</div>
          </Card>
        </div>

        {/* Status Stats */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <Card className="p-4 text-center">
            <div className="text-2xl font-bold text-yellow-600">{stats.pending}</div>
            <div className="text-sm text-gray-600">Chờ duyệt</div>
          </Card>
          <Card className="p-4 text-center">
            <div className="text-2xl font-bold text-green-600">{stats.approved}</div>
            <div className="text-sm text-gray-600">Đã duyệt</div>
          </Card>
          <Card className="p-4 text-center">
            <div className="text-2xl font-bold text-red-600">{stats.rejected}</div>
            <div className="text-sm text-gray-600">Từ chối</div>
          </Card>
          <Card className="p-4 text-center">
            <div className="text-2xl font-bold text-blue-600">{stats.needsInfo}</div>
            <div className="text-sm text-gray-600">Cần thông tin</div>
          </Card>
        </div>
      </div>
    );
  };

  const renderFilters = () => (
    <Card className="p-4 mb-6">
      <div className="flex flex-col md:flex-row gap-4">
        <div className="flex-1">
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Tìm kiếm
          </label>
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Tên tổ chức, ngành nghề, loại hình..."
            className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>
        
        <div className="w-full md:w-48">
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Loại yêu cầu
          </label>
          <select
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value)}
            className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            <option value="all">Tất cả</option>
            <option value="new">Tạo mới</option>
            <option value="modify">Chỉnh sửa</option>
          </select>
        </div>
        
        <div className="w-full md:w-48">
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Trạng thái
          </label>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            <option value="all">Tất cả</option>
            <option value="pending">Chờ duyệt</option>
            <option value="approved">Đã duyệt</option>
            <option value="rejected">Từ chối</option>
            <option value="more_info_required">Cần thông tin</option>
          </select>
        </div>
      </div>
    </Card>
  );

  const renderRequestCard = (request: OrganizationRequest) => (
    <Card key={request.id} className={`p-6 border-l-4 ${getPriorityColor(request)} hover:shadow-md transition-shadow`}>
      <div className="flex items-start justify-between">
        <div className="flex-1">
          {/* Header */}
          <div className="flex items-center space-x-3 mb-3">
            {getStatusIcon(request.status)}
            <div className="flex-1">
              <div className="flex items-center space-x-2 mb-1">
                <h3 className="text-lg font-semibold text-gray-900">
                  {request.organizationData.name}
                </h3>
                <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                  request.requestType === 'modify' 
                    ? 'bg-purple-100 text-purple-800' 
                    : 'bg-blue-100 text-blue-800'
                }`}>
                  {request.requestType === 'modify' ? 'Chỉnh sửa' : 'Tạo mới'}
                </span>
              </div>
              <p className="text-sm text-gray-600">
                ID: {request.id}
              </p>
            </div>
          </div>

          {/* Basic Info */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4">
            <div className="flex items-center space-x-2">
              <BuildingOfficeIcon className="h-4 w-4 text-gray-400" />
              <span className="text-sm text-gray-600">
                {request.businessType} • {request.organizationData.industry}
              </span>
            </div>
            
            <div className="flex items-center space-x-2">
              <UserGroupIcon className="h-4 w-4 text-gray-400" />
              <span className="text-sm text-gray-600">
                {formatEmployeeCount(request.organizationData.employeeCount || 0)} nhân viên • 
                {request.expectedUsers} users
              </span>
            </div>

            <div className="flex items-center space-x-2">
              <CalendarIcon className="h-4 w-4 text-gray-400" />
              <span className="text-sm text-gray-600">
                {new Date(request.createdAt).toLocaleDateString('vi-VN')}
              </span>
            </div>
          </div>

          {/* Business Info */}
          <div className="text-sm text-gray-700 mb-3">
            <p className="line-clamp-2">{request.organizationData.description}</p>
          </div>

          {/* Requester Info */}
          <div className="flex items-center space-x-2 text-sm text-gray-600">
            <UserIcon className="h-4 w-4" />
            <span>
              Người yêu cầu: {request.requester?.displayName || 
                `${request.requester?.firstName} ${request.requester?.lastName}`.trim() || 
                'N/A'}
            </span>
          </div>

          {/* Review Info */}
          {request.reviewNotes && (
            <div className="mt-3 p-3 bg-gray-100 rounded-md">
              <p className="text-sm text-gray-700">
                <strong>Ghi chú:</strong> {request.reviewNotes}
              </p>
              {request.reviewedAt && (
                <p className="text-xs text-gray-500 mt-1">
                  Đánh giá lúc: {new Date(request.reviewedAt).toLocaleString('vi-VN')}
                </p>
              )}
            </div>
          )}
        </div>

        {/* Actions */}
        <div className="flex flex-col space-y-2 ml-4">
          <span className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-medium ${getStatusColor(request.status)}`}>
            {getStatusLabel(request.status)}
          </span>
          
          <Button
            variant="outline"
            size="sm"
            onClick={() => handleViewRequest(request)}
            className="w-full"
          >
            <EyeIcon className="h-4 w-4 mr-1" />
            Xem chi tiết
          </Button>
        </div>
      </div>
    </Card>
  );

  const renderEmptyState = () => (
    <Card className="p-12 text-center">
      <BuildingOfficeIcon className="mx-auto h-12 w-12 text-gray-400" />
      <h3 className="mt-2 text-sm font-medium text-gray-900">
        Không có yêu cầu tổ chức nào
      </h3>
      <p className="mt-1 text-sm text-gray-500">
        {statusFilter === 'all' 
          ? 'Chưa có yêu cầu tạo tổ chức nào trong hệ thống.'
          : `Không có yêu cầu nào với trạng thái "${getStatusLabel(statusFilter)}".`
        }
      </p>
    </Card>
  );

  const renderErrorState = () => {
    const isAuthError = error?.includes('Phiên đăng nhập đã hết hạn') || error?.includes('không có quyền');
    
    return (
      <Card className="p-12 text-center">
        <XCircleIcon className="mx-auto h-12 w-12 text-red-400" />
        <h3 className="mt-2 text-sm font-medium text-gray-900">
          {isAuthError ? 'Lỗi xác thực' : 'Lỗi tải dữ liệu'}
        </h3>
        <p className="mt-1 text-sm text-gray-500">{error}</p>
        <div className="mt-6">
          {isAuthError ? (
            <Button 
              onClick={() => window.location.href = '/en/auth/login'}
              className="bg-blue-600 hover:bg-blue-700"
            >
              Đăng nhập lại
            </Button>
          ) : (
            <Button onClick={fetchRequests} variant="outline">
              Thử lại
            </Button>
          )}
        </div>
      </Card>
    );
  };

  // ============================================================================
  // MAIN RENDER
  // ============================================================================

  if (loading) {
    return (
      <div className={className}>
        <Card className="p-12 text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto"></div>
          <p className="mt-2 text-sm text-gray-600">Đang tải danh sách yêu cầu...</p>
        </Card>
      </div>
    );
  }

  if (error) {
    return (
      <div className={className}>
        {renderErrorState()}
      </div>
    );
  }

  return (
    <div className={className}>
      {/* Header */}
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-900">
          Quản lý yêu cầu tổ chức
        </h1>
        <p className="text-gray-600">
          Xem xét và phê duyệt các yêu cầu tạo tổ chức từ người dùng
        </p>
      </div>

      {/* Stats */}
      {renderStats()}

      {/* Filters */}
      {renderFilters()}

      {/* Requests List */}
      <div className="space-y-4">
        {filteredRequests.length === 0 ? (
          renderEmptyState()
        ) : (
          filteredRequests.map(renderRequestCard)
        )}
      </div>

      {/* Review Modal */}
      {showReviewModal && selectedRequest && (
        <OrganizationRequestReviewModal
          request={selectedRequest}
          onClose={() => {
            setShowReviewModal(false);
            setSelectedRequest(null);
          }}
          onUpdate={handleRequestUpdate}
        />
      )}
    </div>
  );
};

export default AdminOrganizationRequests;