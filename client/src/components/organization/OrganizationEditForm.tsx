// ============================================================================
// ORGANIZATION EDIT FORM - MODIFICATION REQUEST FORM
// ============================================================================

'use client';

import React, { useState, useEffect } from 'react';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { 
  XMarkIcon,
  BuildingOfficeIcon,
  InformationCircleIcon,
  ExclamationTriangleIcon
} from '@heroicons/react/24/outline';
import { organizationService } from '@/lib/organization.service';
import { generateSlug, determineSizeCategory } from '../organization/utils/organization.utils';

// ============================================================================
// TYPES
// ============================================================================

interface Organization {
  id: string;
  name: string;
  slug: string;
  description?: string;
  website?: string;
  email?: string;
  phoneNumber?: string;
  address?: string;
  city?: string;
  country?: string;
  industry?: string;
  businessType?: string;
  sizeCategory?: string;
  employeeCount?: number;
  annualRevenue?: number;
}

interface OrganizationEditFormProps {
  organization: Organization;
  onClose: () => void;
  onSuccess: () => void;
}

// ============================================================================
// BUSINESS TYPES & INDUSTRIES
// ============================================================================

const BUSINESS_TYPES = [
  { value: 'small_business', label: 'Doanh nghiệp nhỏ' },
  { value: 'corporation', label: 'Công ty' },
  { value: 'conglomerate', label: 'Tập đoàn' },
  { value: 'educational', label: 'Giáo dục' },
  { value: 'nonprofit', label: 'Phi lợi nhuận' },
  { value: 'government', label: 'Chính phủ' },
  { value: 'startup', label: 'Khởi nghiệp' },
  { value: 'freelancer', label: 'Freelancer' }
];

const INDUSTRIES = [
  'Công nghệ thông tin',
  'Tài chính - Ngân hàng',
  'Y tế - Chăm sóc sức khỏe',
  'Giáo dục - Đào tạo',
  'Thương mại điện tử',
  'Sản xuất - Chế tạo',
  'Xây dựng - Bất động sản',
  'Du lịch - Khách sạn',
  'Vận tải - Logistics',
  'Năng lượng - Môi trường',
  'Truyền thông - Quảng cáo',
  'Nông nghiệp - Thực phẩm',
  'Dịch vụ chuyên nghiệp',
  'Bán lẻ - Tiêu dùng',
  'Khác'
];

const COUNTRIES = [
  { value: 'VN', label: 'Việt Nam' },
  { value: 'US', label: 'Hoa Kỳ' },
  { value: 'GB', label: 'Vương Quốc Anh' },
  { value: 'SG', label: 'Singapore' },
  { value: 'MY', label: 'Malaysia' },
  { value: 'TH', label: 'Thái Lan' },
  { value: 'ID', label: 'Indonesia' },
  { value: 'PH', label: 'Philippines' },
  { value: 'CN', label: 'Trung Quốc' },
  { value: 'JP', label: 'Nhật Bản' },
  { value: 'KR', label: 'Hàn Quốc' },
  { value: 'AU', label: 'Úc' },
  { value: 'CA', label: 'Canada' },
  { value: 'DE', label: 'Đức' },
  { value: 'FR', label: 'Pháp' }
];

// ============================================================================
// MAIN COMPONENT
// ============================================================================

const OrganizationEditForm: React.FC<OrganizationEditFormProps> = ({
  organization,
  onClose,
  onSuccess
}) => {
  const [formData, setFormData] = useState({
    name: organization.name || '',
    description: organization.description || '',
    website: organization.website || '',
    email: organization.email || '',
    phoneNumber: organization.phoneNumber || '',
    industry: organization.industry || '',
    businessType: organization.businessType || 'small_business',
    employeeCount: organization.employeeCount || 0,
    annualRevenue: organization.annualRevenue || 0,
    address: organization.address || '',
    city: organization.city || '',
    country: organization.country || 'VN'
  });

  const [businessJustification, setBusinessJustification] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // ============================================================================
  // FORM HANDLERS
  // ============================================================================

  const handleInputChange = (field: string, value: string | number) => {
    setFormData(prev => {
      const updated = { ...prev, [field]: value };
      return updated;
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!businessJustification.trim()) {
      setError('Vui lòng nhập lý do chỉnh sửa thông tin');
      return;
    }

    if (formData.name.length < 2) {
      setError('Tên tổ chức phải có ít nhất 2 ký tự');
      return;
    }

    try {
      setLoading(true);
      setError(null);

      // Generate slug and size category
      const slug = generateSlug(formData.name);
      const sizeCategory = determineSizeCategory(formData.employeeCount);

      // Prepare organization data
      const organizationData = {
        name: formData.name,
        slug,
        description: formData.description,
        website: formData.website,
        email: formData.email,
        phoneNumber: formData.phoneNumber,
        industry: formData.industry,
        businessType: formData.businessType,
        sizeCategory,
        employeeCount: formData.employeeCount,
        annualRevenue: formData.annualRevenue,
        address: formData.address,
        city: formData.city,
        country: formData.country,
        expectedUsers: 100 // Default value since maxUsers property doesn't exist
      };

      // Create modification request
      const response = await organizationService.createModificationRequest(
        organization.id,
        {
          organizationData,
          businessJustification,
          documents: []
        }
      );

      if (response.success) {
        onSuccess();
      } else {
        setError(response.error || 'Có lỗi xảy ra khi gửi yêu cầu');
      }
    } catch (error) {
      console.error('Error submitting modification request:', error);
      setError('Có lỗi xảy ra khi gửi yêu cầu chỉnh sửa');
    } finally {
      setLoading(false);
    }
  };

  // ============================================================================
  // RENDER FUNCTIONS
  // ============================================================================

  const renderBasicInfoSection = () => (
    <div className="space-y-4">
      <h3 className="text-lg font-medium text-gray-900 dark:text-gray-100">Thông tin cơ bản</h3>
      
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Organization Name */}
        <div>
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
            Tên tổ chức <span className="text-red-500">*</span>
          </label>
          <input
            type="text"
            value={formData.name}
            onChange={(e) => handleInputChange('name', e.target.value)}
            className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-blue-500 dark:focus:ring-blue-400"
            placeholder="Tên tổ chức của bạn"
            required
          />
        </div>

        {/* Business Type */}
        <div>
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
            Loại hình doanh nghiệp <span className="text-red-500">*</span>
          </label>
          <select
            value={formData.businessType}
            onChange={(e) => handleInputChange('businessType', e.target.value)}
            className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-blue-500 dark:focus:ring-blue-400"
            required
          >
            {BUSINESS_TYPES.map(type => (
              <option key={type.value} value={type.value}>
                {type.label}
              </option>
            ))}
          </select>
        </div>

        {/* Industry */}
        <div>
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
            Ngành nghề <span className="text-red-500">*</span>
          </label>
          <select
            value={formData.industry}
            onChange={(e) => handleInputChange('industry', e.target.value)}
            className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-blue-500 dark:focus:ring-blue-400"
            required
          >
            <option value="">Chọn ngành nghề</option>
            {INDUSTRIES.map(industry => (
              <option key={industry} value={industry}>
                {industry}
              </option>
            ))}
          </select>
        </div>

        {/* Employee Count */}
        <div>
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
            Số lượng nhân viên
          </label>
          <input
            type="number"
            value={formData.employeeCount}
            onChange={(e) => handleInputChange('employeeCount', parseInt(e.target.value) || 0)}
            className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-blue-500 dark:focus:ring-blue-400"
            placeholder="0"
            min="0"
          />
        </div>
      </div>

      {/* Description */}
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">
          Mô tả tổ chức
        </label>
        <textarea
          value={formData.description}
          onChange={(e) => handleInputChange('description', e.target.value)}
          rows={3}
          className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
          placeholder="Mô tả ngắn gọn về tổ chức của bạn..."
        />
      </div>
    </div>
  );

  const renderContactInfoSection = () => (
    <div className="space-y-4">
      <h3 className="text-lg font-medium text-gray-900">Thông tin liên hệ</h3>
      
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Website */}
        <div>
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
            Website
          </label>
          <input
            type="url"
            value={formData.website}
            onChange={(e) => handleInputChange('website', e.target.value)}
            className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-blue-500 dark:focus:ring-blue-400"
            placeholder="https://example.com"
          />
        </div>

        {/* Email */}
        <div>
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
            Email
          </label>
          <input
            type="email"
            value={formData.email}
            onChange={(e) => handleInputChange('email', e.target.value)}
            className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-blue-500 dark:focus:ring-blue-400"
            placeholder="contact@example.com"
          />
        </div>

        {/* Phone */}
        <div>
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
            Số điện thoại
          </label>
          <input
            type="tel"
            value={formData.phoneNumber}
            onChange={(e) => handleInputChange('phoneNumber', e.target.value)}
            className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-blue-500 dark:focus:ring-blue-400"
            placeholder="+84 123 456 789"
          />
        </div>

        {/* Country */}
        <div>
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
            Quốc gia
          </label>
          <select
            value={formData.country}
            onChange={(e) => handleInputChange('country', e.target.value)}
            className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-blue-500 dark:focus:ring-blue-400"
          >
            {COUNTRIES.map(country => (
              <option key={country.value} value={country.value}>
                {country.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Address */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
            Địa chỉ
          </label>
          <input
            type="text"
            value={formData.address}
            onChange={(e) => handleInputChange('address', e.target.value)}
            className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-blue-500 dark:focus:ring-blue-400"
            placeholder="123 Đường ABC"
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
            Thành phố
          </label>
          <input
            type="text"
            value={formData.city}
            onChange={(e) => handleInputChange('city', e.target.value)}
            className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-blue-500 dark:focus:ring-blue-400"
            placeholder="Hà Nội"
          />
        </div>
      </div>
    </div>
  );

  const renderBusinessMetricsSection = () => (
    <div className="space-y-4">
      <h3 className="text-lg font-medium text-gray-900">Thông tin kinh doanh</h3>
      
      <div className="grid grid-cols-1 md:grid-cols-1 gap-4">
        {/* Annual Revenue */}
        <div>
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
            Doanh thu hàng năm (USD)
          </label>
          <input
            type="number"
            value={formData.annualRevenue}
            onChange={(e) => handleInputChange('annualRevenue', parseInt(e.target.value) || 0)}
            className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-blue-500 dark:focus:ring-blue-400"
            placeholder="0"
            min="0"
          />
          <p className="text-xs text-gray-500 mt-1">
            Nhập 0 nếu không muốn công khai thông tin này
          </p>
        </div>
      </div>
    </div>
  );

  const renderJustificationSection = () => (
    <div className="space-y-4">
      <h3 className="text-lg font-medium text-gray-900">Lý do chỉnh sửa</h3>
      
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">
          Lý do yêu cầu chỉnh sửa thông tin <span className="text-red-500">*</span>
        </label>
        <textarea
          value={businessJustification}
          onChange={(e) => setBusinessJustification(e.target.value)}
          rows={4}
          className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
          placeholder="Vui lòng mô tả lý do tại sao bạn muốn chỉnh sửa thông tin tổ chức này..."
          required
        />
        <p className="text-xs text-gray-500 mt-1">
          Minimum 20 ký tự. Thông tin này sẽ được gửi tới Super Admin để xem xét.
        </p>
      </div>

      <div className="bg-yellow-50 border border-yellow-200 rounded-md p-4">
        <div className="flex">
          <InformationCircleIcon className="h-5 w-5 text-yellow-400 mr-2 flex-shrink-0 mt-0.5" />
          <div className="text-sm text-yellow-800">
            <p className="font-medium mb-1">Lưu ý quan trọng:</p>
            <ul className="list-disc list-inside space-y-1 text-xs">
              <li>Yêu cầu chỉnh sửa sẽ được gửi tới Super Admin để duyệt</li>
              <li>Thông tin tổ chức sẽ không thay đổi cho đến khi được phê duyệt</li>
              <li>Bạn sẽ nhận được thông báo khi yêu cầu được xử lý</li>
              <li>Chỉ được gửi một yêu cầu chỉnh sửa tại một thời điểm</li>
            </ul>
          </div>
        </div>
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
          <div className="flex items-center space-x-3">
            <BuildingOfficeIcon className="h-6 w-6 text-blue-600" />
            <div>
              <h2 className="text-xl font-semibold text-gray-900">
                Chỉnh sửa thông tin tổ chức
              </h2>
              <p className="text-sm text-gray-600">
                {organization.name}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600"
            disabled={loading}
          >
            <XMarkIcon className="h-6 w-6" />
          </button>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="p-6 space-y-8">
          {error && (
            <div className="bg-red-50 border border-red-200 rounded-md p-4">
              <div className="flex">
                <ExclamationTriangleIcon className="h-5 w-5 text-red-400 mr-2" />
                <span className="text-sm text-red-800">{error}</span>
              </div>
            </div>
          )}

          {renderBasicInfoSection()}
          {renderContactInfoSection()}
          {renderBusinessMetricsSection()}
          {renderJustificationSection()}

          {/* Actions */}
          <div className="flex items-center justify-end space-x-4 pt-6 border-t">
            <Button
              type="button"
              variant="outline"
              onClick={onClose}
              disabled={loading}
            >
              Hủy bỏ
            </Button>
            <Button
              type="submit"
              disabled={loading || !businessJustification.trim() || businessJustification.length < 20}
              className="bg-blue-600 hover:bg-blue-700"
            >
              {loading ? 'Đang gửi...' : 'Gửi yêu cầu chỉnh sửa'}
            </Button>
          </div>
        </form>
      </Card>
    </div>
  );
};

export default OrganizationEditForm;