// ============================================================================
// ORGANIZATION REQUEST DETAIL COMPONENT
// ============================================================================

'use client';

import React from 'react';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { 
  XMarkIcon,
  BuildingOfficeIcon,
  UserGroupIcon,
  CurrencyDollarIcon,
  DocumentTextIcon,
  CalendarIcon,
  ChatBubbleLeftRightIcon
} from '@heroicons/react/24/outline';
import { OrganizationRequest, getStatusColor, getStatusLabel, formatCurrency, formatEmployeeCount } from '@/lib/organization.service';

// ============================================================================
// TYPES
// ============================================================================

interface OrganizationRequestDetailProps {
  request: OrganizationRequest;
  onClose: () => void;
  onUpdate: () => void;
}

// ============================================================================
// MAIN COMPONENT
// ============================================================================

const OrganizationRequestDetail: React.FC<OrganizationRequestDetailProps> = ({
  request,
  onClose,
  onUpdate
}) => {
  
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
          <div className="text-center p-4 bg-white rounded-lg">
            <UserGroupIcon className="h-8 w-8 mx-auto text-blue-600 mb-2" />
            <p className="text-2xl font-bold text-gray-900">
              {formatEmployeeCount(request.organizationData.employeeCount || 0)}
            </p>
            <p className="text-sm text-gray-600">Nhân viên hiện tại</p>
          </div>
          
          <div className="text-center p-4 bg-white rounded-lg">
            <CurrencyDollarIcon className="h-8 w-8 mx-auto text-green-600 mb-2" />
            <p className="text-2xl font-bold text-gray-900">
              {request.organizationData.annualRevenue ? 
                formatCurrency(request.organizationData.annualRevenue) : 
                'N/A'
              }
            </p>
            <p className="text-sm text-gray-600">Doanh thu năm</p>
          </div>
          
          <div className="text-center p-4 bg-white rounded-lg">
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
          <div className="bg-white p-3 rounded border">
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

  const renderStatusAndReview = () => (
    <div className="space-y-4">
      <h3 className="text-lg font-medium text-gray-900 flex items-center">
        <ChatBubbleLeftRightIcon className="h-5 w-5 mr-2 text-indigo-600" />
        Trạng thái & Đánh giá
      </h3>
      
      <div className="bg-gray-50 rounded-lg p-4 space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <label className="block text-sm font-medium text-gray-700">Trạng thái hiện tại</label>
            <span className={`inline-flex items-center px-3 py-1 rounded-full text-sm font-medium ${getStatusColor(request.status)}`}>
              {getStatusLabel(request.status)}
            </span>
          </div>
          
          <div className="text-right">
            <label className="block text-sm font-medium text-gray-700">Ngày tạo</label>
            <div className="flex items-center text-sm text-gray-900">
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
            <div className="flex items-center text-sm text-gray-900">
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
        
        {request.reviewer && (
          <div>
            <label className="block text-sm font-medium text-gray-700">Người đánh giá</label>
            <p className="text-sm text-gray-900">
              {request.reviewer.displayName || `${request.reviewer.firstName} ${request.reviewer.lastName}`}
            </p>
          </div>
        )}
        
        {request.reviewNotes && (
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Ghi chú từ admin</label>
            <div className="bg-white p-3 rounded border">
              <p className="text-sm text-gray-900 whitespace-pre-wrap">{request.reviewNotes}</p>
            </div>
          </div>
        )}
      </div>
    </div>
  );

  // ============================================================================
  // MAIN RENDER
  // ============================================================================

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <Card className="w-full max-w-4xl max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-gray-200">
          <div>
            <h2 className="text-xl font-semibold text-gray-900">Chi tiết yêu cầu tổ chức</h2>
            <p className="text-sm text-gray-600 mt-1">ID: {request.id}</p>
          </div>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600"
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
          {renderStatusAndReview()}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-end p-6 border-t border-gray-200 space-x-3">
          <Button variant="outline" onClick={onClose}>
            Đóng
          </Button>
          
          {request.status === 'more_info_required' && (
            <Button className="bg-blue-600 hover:bg-blue-700">
              Cập nhật thông tin
            </Button>
          )}
        </div>
      </Card>
    </div>
  );
};

export default OrganizationRequestDetail;