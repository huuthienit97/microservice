// ============================================================================
// ORGANIZATION REQUEST REVIEW MODAL COMPONENT
// ============================================================================

'use client';

import React, { useState } from 'react';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { 
  XMarkIcon,
  CheckCircleIcon,
  XCircleIcon,
  InformationCircleIcon,
  BuildingOfficeIcon,
  UserGroupIcon,
  CurrencyDollarIcon,
  DocumentTextIcon,
  CalendarIcon,
  UserIcon,
  ClockIcon
} from '@heroicons/react/24/outline';
import { OrganizationRequest, organizationService, getStatusColor, getStatusLabel, formatCurrency, formatEmployeeCount } from '@/lib/organization.service';

// ============================================================================
// TYPES
// ============================================================================

interface OrganizationRequestReviewModalProps {
  request: OrganizationRequest;
  onClose: () => void;
  onUpdate: () => void;
}

type ActionType = 'approve' | 'reject' | 'request_info' | null;

// ============================================================================
// MAIN COMPONENT
// ============================================================================

const OrganizationRequestReviewModal: React.FC<OrganizationRequestReviewModalProps> = ({
  request,
  onClose,
  onUpdate
}) => {
  const [activeAction, setActiveAction] = useState<ActionType>(null);
  const [reviewNotes, setReviewNotes] = useState('');
  const [loading, setLoading] = useState(false);

  // ============================================================================
  // ACTIONS
  // ============================================================================

  const handleApprove = async () => {
    try {
      setLoading(true);
      const response = await organizationService.approveRequest(request.id, reviewNotes);
      
      if (response.success) {
        onUpdate();
      } else {
        alert('Có lỗi xảy ra khi phê duyệt yêu cầu');
      }
    } catch (error) {
      console.error('Error approving request:', error);
      alert('Có lỗi xảy ra khi phê duyệt yêu cầu');
    } finally {
      setLoading(false);
    }
  };

  const handleReject = async () => {
    if (!reviewNotes.trim()) {
      alert('Vui lòng nhập lý do từ chối');
      return;
    }

    try {
      setLoading(true);
      const response = await organizationService.rejectRequest(request.id, reviewNotes);
      
      if (response.success) {
        onUpdate();
      } else {
        alert('Có lỗi xảy ra khi từ chối yêu cầu');
      }
    } catch (error) {
      console.error('Error rejecting request:', error);
      alert('Có lỗi xảy ra khi từ chối yêu cầu');
    } finally {
      setLoading(false);
    }
  };

  const handleRequestMoreInfo = async () => {
    if (!reviewNotes.trim()) {
      alert('Vui lòng nhập thông tin cần bổ sung');
      return;
    }

    try {
      setLoading(true);
      const response = await organizationService.requestMoreInfo(request.id, reviewNotes);
      
      if (response.success) {
        onUpdate();
      } else {
        alert('Có lỗi xảy ra khi yêu cầu thông tin bổ sung');
      }
    } catch (error) {
      console.error('Error requesting more info:', error);
      alert('Có lỗi xảy ra khi yêu cầu thông tin bổ sung');
    } finally {
      setLoading(false);
    }
  };

  const handleAction = () => {
    switch (activeAction) {
      case 'approve':
        return handleApprove();
      case 'reject':
        return handleReject();
      case 'request_info':
        return handleRequestMoreInfo();
      default:
        return;
    }
  };

  const getActionConfig = () => {
    switch (activeAction) {
      case 'approve':
        return {
          title: 'Phê duyệt yêu cầu',
          description: 'Phê duyệt yêu cầu tạo tổ chức này. Tổ chức sẽ được tạo trong hệ thống.',
          placeholder: 'Ghi chú phê duyệt (tùy chọn)...',
          buttonText: 'Phê duyệt',
          buttonClass: 'bg-green-600 hover:bg-green-700',
          icon: CheckCircleIcon,
          required: false
        };
      case 'reject':
        return {
          title: 'Từ chối yêu cầu',
          description: 'Từ chối yêu cầu tạo tổ chức này. Vui lòng nêu rõ lý do từ chối.',
          placeholder: 'Lý do từ chối (bắt buộc)...',
          buttonText: 'Từ chối',
          buttonClass: 'bg-red-600 hover:bg-red-700',
          icon: XCircleIcon,
          required: true
        };
      case 'request_info':
        return {
          title: 'Yêu cầu thông tin bổ sung',
          description: 'Yêu cầu người dùng cung cấp thêm thông tin để hoàn thiện yêu cầu.',
          placeholder: 'Thông tin cần bổ sung (bắt buộc)...',
          buttonText: 'Yêu cầu thông tin',
          buttonClass: 'bg-blue-600 hover:bg-blue-700',
          icon: InformationCircleIcon,
          required: true
        };
      default:
        return null;
    }
  };

  // ============================================================================
  // RENDER FUNCTIONS
  // ============================================================================

  const renderBasicInfo = () => (
    <div className="space-y-4">
      <h3 className="text-lg font-medium text-gray-900 flex items-center">
        <BuildingOfficeIcon className="h-5 w-5 mr-2 text-blue-600" />
        Thông tin cơ bản
      </h3>
      
      <div className="bg-gray-50 rounded-lg p-4 space-y-3">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700">Tên tổ chức</label>
            <p className="text-sm text-gray-900">{request.organizationData.name}</p>
          </div>
          
          {/* Slug field removed - not available in current data structure */}
          {/* <div>
            <label className="block text-sm font-medium text-gray-700">Slug</label>
            <p className="text-sm text-gray-900 font-mono">{request.organizationData.slug}</p>
          </div> */}
          
          <div>
            <label className="block text-sm font-medium text-gray-700">Loại hình doanh nghiệp</label>
            <p className="text-sm text-gray-900">{request.businessType}</p>
          </div>
          
          <div>
            <label className="block text-sm font-medium text-gray-700">Ngành nghề</label>
            <p className="text-sm text-gray-900">{request.organizationData.industry || 'Chưa cập nhật'}</p>
          </div>
          
          <div>
            <label className="block text-sm font-medium text-gray-700">Website</label>
            <p className="text-sm text-gray-900">
              {request.organizationData.website ? (
                <a 
                  href={request.organizationData.website} 
                  target="_blank" 
                  rel="noopener noreferrer"
                  className="text-blue-600 hover:underline"
                >
                  {request.organizationData.website}
                </a>
              ) : (
                'Chưa cập nhật'
              )}
            </p>
          </div>
          
          {/* Size category field removed - not available in current data structure */}
          {/* <div>
            <label className="block text-sm font-medium text-gray-700">Quy mô</label>
            <p className="text-sm text-gray-900">{request.organizationData.sizeCategory}</p>
          </div> */}
        </div>
        
        {request.organizationData.description && (
          <div>
            <label className="block text-sm font-medium text-gray-700">Mô tả</label>
            <p className="text-sm text-gray-900 mt-1">{request.organizationData.description}</p>
          </div>
        )}
      </div>
    </div>
  );

  const renderContactInfo = () => (
    <div className="space-y-4">
      <h3 className="text-lg font-medium text-gray-900">Thông tin liên hệ</h3>
      
      <div className="bg-gray-50 rounded-lg p-4">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700">Email</label>
            <p className="text-sm text-gray-900">{request.organizationData.email || 'Chưa cập nhật'}</p>
          </div>
          
          <div>
            <label className="block text-sm font-medium text-gray-700">Số điện thoại</label>
            <p className="text-sm text-gray-900">{request.organizationData.phone || 'Chưa cập nhật'}</p>
          </div>
          
          <div>
            <label className="block text-sm font-medium text-gray-700">Địa chỉ</label>
            <p className="text-sm text-gray-900">{request.organizationData.address || 'Chưa cập nhật'}</p>
          </div>
          
          <div>
            <label className="block text-sm font-medium text-gray-700">Thành phố, Quốc gia</label>
            <p className="text-sm text-gray-900">
              {[request.organizationData.city, request.organizationData.country].filter(Boolean).join(', ') || 'Chưa cập nhật'}
            </p>
          </div>
        </div>
      </div>
    </div>
  );

  const renderBusinessMetrics = () => (
    <div className="space-y-4">
      <h3 className="text-lg font-medium text-gray-900 flex items-center">
        <UserGroupIcon className="h-5 w-5 mr-2 text-green-600" />
        Quy mô kinh doanh
      </h3>
      
      <div className="bg-gray-50 rounded-lg p-4">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="text-center p-4 bg-white rounded-lg border">
            <UserGroupIcon className="h-8 w-8 mx-auto text-blue-600 mb-2" />
            <p className="text-2xl font-bold text-gray-900">
              {formatEmployeeCount(request.organizationData.employeeCount || 0)}
            </p>
            <p className="text-sm text-gray-600">Nhân viên hiện tại</p>
          </div>
          
          <div className="text-center p-4 bg-white rounded-lg border">
            <CurrencyDollarIcon className="h-8 w-8 mx-auto text-green-600 mb-2" />
            <p className="text-2xl font-bold text-gray-900">
              {request.organizationData.annualRevenue ? 
                formatCurrency(request.organizationData.annualRevenue) : 
                'N/A'
              }
            </p>
            <p className="text-sm text-gray-600">Doanh thu năm</p>
          </div>
          
          <div className="text-center p-4 bg-white rounded-lg border">
            <UserGroupIcon className="h-8 w-8 mx-auto text-purple-600 mb-2" />
            <p className="text-2xl font-bold text-gray-900">{request.expectedUsers}</p>
            <p className="text-sm text-gray-600">User dự kiến</p>
          </div>
        </div>
      </div>
    </div>
  );

  const renderJustificationAndDocs = () => (
    <div className="space-y-4">
      <h3 className="text-lg font-medium text-gray-900 flex items-center">
        <DocumentTextIcon className="h-5 w-5 mr-2 text-orange-600" />
        Lý do & Tài liệu
      </h3>
      
      <div className="bg-gray-50 rounded-lg p-4 space-y-4">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">Lý do tạo tổ chức</label>
          <div className="bg-white p-3 rounded border max-h-32 overflow-y-auto">
            <p className="text-sm text-gray-900 whitespace-pre-wrap">{request.businessJustification}</p>
          </div>
        </div>
        
        {request.documents && request.documents.length > 0 && (
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Tài liệu đính kèm</label>
            <div className="space-y-2">
              {request.documents.map((doc, index) => (
                <div key={index} className="flex items-center p-2 bg-white rounded border">
                  <DocumentTextIcon className="h-5 w-5 text-gray-400 mr-2" />
                  <span className="text-sm text-gray-900">{doc}</span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );

  const renderStatusAndTimeline = () => (
    <div className="space-y-4">
      <h3 className="text-lg font-medium text-gray-900 flex items-center">
        <ClockIcon className="h-5 w-5 mr-2 text-indigo-600" />
        Trạng thái & Timeline
      </h3>
      
      <div className="bg-gray-50 rounded-lg p-4 space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <label className="block text-sm font-medium text-gray-700">Trạng thái hiện tại</label>
            <span className={`inline-flex items-center mt-1 px-3 py-1 rounded-full text-sm font-medium ${getStatusColor(request.status)}`}>
              {getStatusLabel(request.status)}
            </span>
          </div>
          
          <div className="text-right">
            <label className="block text-sm font-medium text-gray-700">Ngày tạo</label>
            <div className="flex items-center text-sm text-gray-900 mt-1">
              <CalendarIcon className="h-4 w-4 mr-1" />
              {new Date(request.createdAt).toLocaleDateString('vi-VN', {
                year: 'numeric',
                month: 'long',
                day: 'numeric',
                hour: '2-digit',
                minute: '2-digit'
              })}
            </div>
          </div>
        </div>
        
        {request.reviewedAt && (
          <div>
            <label className="block text-sm font-medium text-gray-700">Ngày đánh giá</label>
            <div className="flex items-center text-sm text-gray-900 mt-1">
              <CalendarIcon className="h-4 w-4 mr-1" />
              {new Date(request.reviewedAt).toLocaleDateString('vi-VN', {
                year: 'numeric',
                month: 'long',
                day: 'numeric',
                hour: '2-digit',
                minute: '2-digit'
              })}
            </div>
          </div>
        )}
        
        {request.requester && (
          <div>
            <label className="block text-sm font-medium text-gray-700">Người yêu cầu</label>
            <div className="flex items-center text-sm text-gray-900 mt-1">
              <UserIcon className="h-4 w-4 mr-1" />
              {request.requester.displayName || `${request.requester.firstName} ${request.requester.lastName}`}
            </div>
          </div>
        )}
        
        {request.reviewer && (
          <div>
            <label className="block text-sm font-medium text-gray-700">Người đánh giá</label>
            <div className="flex items-center text-sm text-gray-900 mt-1">
              <UserIcon className="h-4 w-4 mr-1" />
              {request.reviewer.displayName || `${request.reviewer.firstName} ${request.reviewer.lastName}`}
            </div>
          </div>
        )}
        
        {request.reviewNotes && (
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Ghi chú đánh giá</label>
            <div className="bg-white p-3 rounded border">
              <p className="text-sm text-gray-900 whitespace-pre-wrap">{request.reviewNotes}</p>
            </div>
          </div>
        )}
      </div>
    </div>
  );

  const renderActionForm = () => {
    const config = getActionConfig();
    if (!config) return null;

    const Icon = config.icon;

    return (
      <div className="border-t pt-6">
        <div className="flex items-center mb-4">
          <Icon className="h-6 w-6 mr-2 text-gray-600" />
          <h3 className="text-lg font-medium text-gray-900">{config.title}</h3>
        </div>
        
        <p className="text-sm text-gray-600 mb-4">{config.description}</p>
        
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Ghi chú {config.required && <span className="text-red-500">*</span>}
            </label>
            <textarea
              value={reviewNotes}
              onChange={(e) => setReviewNotes(e.target.value)}
              rows={4}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              placeholder={config.placeholder}
            />
          </div>
          
          <div className="flex space-x-3">
            <Button
              onClick={handleAction}
              disabled={loading || (config.required && !reviewNotes.trim())}
              className={config.buttonClass}
            >
              {loading ? 'Đang xử lý...' : config.buttonText}
            </Button>
            
            <Button
              variant="outline"
              onClick={() => {
                setActiveAction(null);
                setReviewNotes('');
              }}
              disabled={loading}
            >
              Hủy
            </Button>
          </div>
        </div>
      </div>
    );
  };

  // ============================================================================
  // MAIN RENDER
  // ============================================================================

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <Card className="w-full max-w-6xl max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-gray-200">
          <div>
            <h2 className="text-xl font-semibold text-gray-900">Chi tiết yêu cầu tổ chức</h2>
            <p className="text-sm text-gray-600 mt-1">ID: {request.id}</p>
          </div>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600"
            disabled={loading}
          >
            <XMarkIcon className="h-6 w-6" />
          </button>
        </div>

        {/* Content */}
        <div className="p-6 space-y-8">
          {renderBasicInfo()}
          {renderContactInfo()}
          {renderBusinessMetrics()}
          {renderJustificationAndDocs()}
          {renderStatusAndTimeline()}
          
          {activeAction && renderActionForm()}
        </div>

        {/* Footer Actions */}
        {!activeAction && request.status === 'pending' && (
          <div className="flex items-center justify-end p-6 border-t border-gray-200 space-x-3">
            <Button variant="outline" onClick={onClose}>
              Đóng
            </Button>
            
            <Button
              variant="outline"
              onClick={() => setActiveAction('request_info')}
              className="text-blue-600 border-blue-600 hover:bg-blue-50"
            >
              <InformationCircleIcon className="h-4 w-4 mr-1" />
              Yêu cầu thông tin
            </Button>
            
            <Button
              variant="outline"
              onClick={() => setActiveAction('reject')}
              className="text-red-600 border-red-600 hover:bg-red-50"
            >
              <XCircleIcon className="h-4 w-4 mr-1" />
              Từ chối
            </Button>
            
            <Button
              onClick={() => setActiveAction('approve')}
              className="bg-green-600 hover:bg-green-700"
            >
              <CheckCircleIcon className="h-4 w-4 mr-1" />
              Phê duyệt
            </Button>
          </div>
        )}
        
        {!activeAction && request.status !== 'pending' && (
          <div className="flex items-center justify-end p-6 border-t border-gray-200">
            <Button variant="outline" onClick={onClose}>
              Đóng
            </Button>
          </div>
        )}
      </Card>
    </div>
  );
};

export default OrganizationRequestReviewModal;