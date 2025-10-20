// ============================================================================
// ORGANIZATION REQUEST FORM COMPONENT
// ============================================================================

'use client';

import React, { useState, useEffect } from 'react';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { 
  XMarkIcon,
  BuildingOfficeIcon,
  InformationCircleIcon,
  UserGroupIcon,
  DocumentTextIcon,
  CheckCircleIcon
} from '@heroicons/react/24/outline';
import { organizationService, BusinessType, CreateOrganizationRequest } from '@/lib/organization.service';

// ============================================================================
// TYPES
// ============================================================================

interface OrganizationRequestFormProps {
  onClose: () => void;
  onSuccess: () => void;
}

// ============================================================================
// CONSTANTS
// ============================================================================

const STEPS = [
  { id: 1, name: 'Thông tin cơ bản', icon: BuildingOfficeIcon },
  { id: 2, name: 'Chi tiết doanh nghiệp', icon: InformationCircleIcon },
  { id: 3, name: 'Quy mô & Nhân sự', icon: UserGroupIcon },
  { id: 4, name: 'Lý do & Tài liệu', icon: DocumentTextIcon },
  { id: 5, name: 'Xác nhận', icon: CheckCircleIcon },
];

const INDUSTRIES = [
  'Công nghệ thông tin',
  'Tài chính - Ngân hàng',
  'Thương mại điện tử',
  'Giáo dục',
  'Y tế - Chăm sóc sức khỏe',
  'Sản xuất',
  'Dịch vụ',
  'Bất động sản',
  'Du lịch - Khách sạn',
  'Logistics - Vận tải',
  'Khác'
];

// ============================================================================
// UTILITY FUNCTIONS
// ============================================================================

const generateSlug = (name: string): string => {
  return name
    .toLowerCase()
    .replace(/[^\w\s-]/g, '') // Remove special characters
    .replace(/\s+/g, '-') // Replace spaces with hyphens
    .replace(/-+/g, '-') // Replace multiple hyphens with single
    .trim();
};

const determineSizeCategory = (employeeCount: number): string => {
  if (employeeCount <= 10) return 'startup';
  if (employeeCount <= 50) return 'small';
  if (employeeCount <= 250) return 'medium';
  if (employeeCount <= 1000) return 'large';
  return 'enterprise';
};

// Fallback business types if API fails
const FALLBACK_BUSINESS_TYPES = [
  { value: 'small_business', label: 'Doanh nghiệp nhỏ', description: 'Dành cho doanh nghiệp có quy mô nhỏ dưới 50 nhân viên', defaultFeatures: [], maxUsers: 50, maxTeams: 5, maxProjects: 20 },
  { value: 'corporation', label: 'Tập đoàn', description: 'Dành cho tập đoàn và công ty lớn', defaultFeatures: [], maxUsers: 1000, maxTeams: 100, maxProjects: 500 },
  { value: 'educational', label: 'Cơ sở giáo dục', description: 'Dành cho trường học và cơ sở giáo dục', defaultFeatures: [], maxUsers: 500, maxTeams: 50, maxProjects: 200 },
  { value: 'startup', label: 'Startup', description: 'Dành cho công ty khởi nghiệp và startup', defaultFeatures: [], maxUsers: 25, maxTeams: 3, maxProjects: 10 },
  { value: 'nonprofit', label: 'Tổ chức phi lợi nhuận', description: 'Dành cho tổ chức phi lợi nhuận', defaultFeatures: [], maxUsers: 100, maxTeams: 10, maxProjects: 50 },
];

// ============================================================================
// MAIN COMPONENT
// ============================================================================

const OrganizationRequestForm: React.FC<OrganizationRequestFormProps> = ({
  onClose,
  onSuccess
}) => {
  const [currentStep, setCurrentStep] = useState(1);
  const [businessTypes, setBusinessTypes] = useState<BusinessType[]>([]);
  const [loading, setLoading] = useState(false);
  const [businessTypesLoading, setBusinessTypesLoading] = useState(true);
  const [formData, setFormData] = useState<CreateOrganizationRequest>({
    organizationData: {
      name: '',
      slug: '',
      description: '',
      website: '',
      industry: '',
      businessType: '',
      sizeCategory: '',
      employeeCount: 0,
      annualRevenue: 0,
      address: '',
      city: '',
      country: 'VN',
      phoneNumber: '',
      email: '',
      expectedUsers: 1,
      customFields: {},
    },
    businessJustification: '',
    documents: [],
  });

  // ============================================================================
  // EFFECTS
  // ============================================================================

  useEffect(() => {
    fetchBusinessTypes();
  }, []);

  const fetchBusinessTypes = async () => {
    try {
      setBusinessTypesLoading(true);
      const response = await organizationService.getBusinessTypes();
      if (response.success && Array.isArray(response.data) && response.data.length > 0) {
        setBusinessTypes(response.data);
      } else {
        console.warn('Business types API response is not valid, using fallback:', response);
        setBusinessTypes(FALLBACK_BUSINESS_TYPES);
      }
    } catch (error) {
      console.error('Error fetching business types, using fallback:', error);
      setBusinessTypes(FALLBACK_BUSINESS_TYPES); // Use fallback types if API fails
    } finally {
      setBusinessTypesLoading(false);
    }
  };

  // ============================================================================
  // FORM HANDLERS
  // ============================================================================

  const handleInputChange = (field: string, value: any) => {
    if (field.startsWith('organizationData.')) {
      const orgField = field.replace('organizationData.', '');
      setFormData(prev => {
        const updatedOrgData = {
          ...prev.organizationData,
          [orgField]: value
        };
        
        // Auto-generate slug when name changes
        if (orgField === 'name') {
          updatedOrgData.slug = generateSlug(value);
        }
        
        // Auto-determine size category when employee count changes
        if (orgField === 'employeeCount') {
          updatedOrgData.sizeCategory = determineSizeCategory(value || 0);
        }
        
        return {
          ...prev,
          organizationData: updatedOrgData
        };
      });
    } else {
      setFormData(prev => ({
        ...prev,
        [field]: value
      }));
    }
  };

  const handleSubmit = async () => {
    try {
      setLoading(true);
      const response = await organizationService.createRequest(formData);
      if (response.success) {
        onSuccess();
      }
    } catch (error) {
      console.error('Error creating organization request:', error);
      alert('Có lỗi xảy ra khi tạo yêu cầu. Vui lòng thử lại.');
    } finally {
      setLoading(false);
    }
  };

  const canProceedToNext = () => {
    switch (currentStep) {
      case 1:
        return formData.organizationData.name && formData.organizationData.businessType;
      case 2:
        return formData.organizationData.industry && formData.organizationData.description;
      case 3:
        return (formData.organizationData.employeeCount || 0) > 0 && formData.organizationData.expectedUsers > 0;
      case 4:
        return formData.businessJustification.length >= 50;
      default:
        return true;
    }
  };

  // ============================================================================
  // RENDER STEP CONTENT
  // ============================================================================

  const renderStep1 = () => (
    <div className="space-y-6">
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-2">
          Tên tổ chức <span className="text-red-500">*</span>
        </label>
        <input
          type="text"
          value={formData.organizationData.name}
          onChange={(e) => handleInputChange('organizationData.name', e.target.value)}
          className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
          placeholder="VD: Công ty TNHH ABC"
        />
      </div>

      <div>
        <label className="block text-sm font-medium text-gray-700 mb-2">
          Loại hình doanh nghiệp <span className="text-red-500">*</span>
        </label>
        <select
          value={formData.organizationData.businessType}
          onChange={(e) => handleInputChange('organizationData.businessType', e.target.value)}
          className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
          disabled={businessTypesLoading}
        >
          <option value="">
            {businessTypesLoading ? 'Đang tải...' : 'Chọn loại hình doanh nghiệp'}
          </option>
          {Array.isArray(businessTypes) && businessTypes.map((type) => (
            <option key={type.value} value={type.value}>
              {type.label}
            </option>
          ))}
        </select>
        {formData.organizationData.businessType && Array.isArray(businessTypes) && (
          <div className="mt-2 p-3 bg-blue-50 rounded-md">
            <p className="text-xs text-blue-700">
              {businessTypes.find(t => t.value === formData.organizationData.businessType)?.description}
            </p>
          </div>
        )}
      </div>

      <div>
        <label className="block text-sm font-medium text-gray-700 mb-2">
          Website (nếu có)
        </label>
        <input
          type="url"
          value={formData.organizationData.website}
          onChange={(e) => handleInputChange('organizationData.website', e.target.value)}
          className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
          placeholder="https://example.com"
        />
      </div>
    </div>
  );

  const renderStep2 = () => (
    <div className="space-y-6">
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-2">
          Ngành nghề <span className="text-red-500">*</span>
        </label>
        <select
          value={formData.organizationData.industry}
          onChange={(e) => handleInputChange('organizationData.industry', e.target.value)}
          className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
        >
          <option value="">Chọn ngành nghề</option>
          {INDUSTRIES.map((industry) => (
            <option key={industry} value={industry}>
              {industry}
            </option>
          ))}
        </select>
      </div>

      <div>
        <label className="block text-sm font-medium text-gray-700 mb-2">
          Mô tả doanh nghiệp <span className="text-red-500">*</span>
        </label>
        <textarea
          value={formData.organizationData.description}
          onChange={(e) => handleInputChange('organizationData.description', e.target.value)}
          rows={4}
          className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
          placeholder="Mô tả ngắn gọn về hoạt động kinh doanh của tổ chức..."
        />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Số điện thoại
          </label>
          <input
            type="tel"
            value={formData.organizationData.phoneNumber}
            onChange={(e) => handleInputChange('organizationData.phoneNumber', e.target.value)}
            className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
            placeholder="0123456789"
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Email liên hệ
          </label>
          <input
            type="email"
            value={formData.organizationData.email}
            onChange={(e) => handleInputChange('organizationData.email', e.target.value)}
            className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
            placeholder="contact@example.com"
          />
        </div>
      </div>

      <div>
        <label className="block text-sm font-medium text-gray-700 mb-2">
          Địa chỉ
        </label>
        <input
          type="text"
          value={formData.organizationData.address}
          onChange={(e) => handleInputChange('organizationData.address', e.target.value)}
          className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
          placeholder="Địa chỉ chi tiết"
        />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Thành phố
          </label>
          <input
            type="text"
            value={formData.organizationData.city}
            onChange={(e) => handleInputChange('organizationData.city', e.target.value)}
            className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
            placeholder="Hà Nội, TP.HCM, ..."
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Quốc gia
          </label>
          <select
            value={formData.organizationData.country}
            onChange={(e) => handleInputChange('organizationData.country', e.target.value)}
            className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            <option value="VN">Việt Nam</option>
            <option value="US">Hoa Kỳ</option>
            <option value="SG">Singapore</option>
            <option value="TH">Thái Lan</option>
            <option value="MY">Malaysia</option>
          </select>
        </div>
      </div>
    </div>
  );

  const renderStep3 = () => (
    <div className="space-y-6">
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-2">
          Số lượng nhân viên hiện tại <span className="text-red-500">*</span>
        </label>
        <input
          type="number"
          min="1"
          value={formData.organizationData.employeeCount || ''}
          onChange={(e) => handleInputChange('organizationData.employeeCount', parseInt(e.target.value) || 0)}
          className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
          placeholder="VD: 50"
        />
      </div>

      <div>
        <label className="block text-sm font-medium text-gray-700 mb-2">
          Doanh thu hàng năm (VNĐ)
        </label>
        <input
          type="number"
          min="0"
          value={formData.organizationData.annualRevenue || ''}
          onChange={(e) => handleInputChange('organizationData.annualRevenue', parseInt(e.target.value) || 0)}
          className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
          placeholder="VD: 5000000000"
        />
        <p className="text-xs text-gray-500 mt-1">
          Ước tính doanh thu hàng năm (không bắt buộc)
        </p>
      </div>

      <div>
        <label className="block text-sm font-medium text-gray-700 mb-2">
          Số lượng user dự kiến sử dụng hệ thống <span className="text-red-500">*</span>
        </label>
        <input
          type="number"
          min="1"
          value={formData.organizationData.expectedUsers}
          onChange={(e) => handleInputChange('organizationData.expectedUsers', parseInt(e.target.value) || 1)}
          className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
          placeholder="VD: 20"
        />
        <p className="text-xs text-gray-500 mt-1">
          Số lượng người dùng dự kiến sẽ sử dụng hệ thống
        </p>
      </div>
    </div>
  );

  const renderStep4 = () => (
    <div className="space-y-6">
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-2">
          Lý do tạo tổ chức này <span className="text-red-500">*</span>
        </label>
        <textarea
          value={formData.businessJustification}
          onChange={(e) => handleInputChange('businessJustification', e.target.value)}
          rows={6}
          className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
          placeholder="Giải thích lý do tại sao bạn cần tạo tổ chức này, mục tiêu kinh doanh, kế hoạch phát triển..."
        />
        <p className="text-xs text-gray-500 mt-1">
          Tối thiểu 50 ký tự. Hiện tại: {formData.businessJustification.length} ký tự
        </p>
      </div>

      <div>
        <label className="block text-sm font-medium text-gray-700 mb-2">
          Tài liệu đính kèm (tuỳ chọn)
        </label>
        <div className="border-2 border-dashed border-gray-300 rounded-lg p-6 text-center">
          <DocumentTextIcon className="mx-auto h-12 w-12 text-gray-400" />
          <div className="mt-2">
            <p className="text-sm text-gray-600">
              Kéo thả tài liệu vào đây hoặc
            </p>
            <Button variant="outline" className="mt-2">
              Chọn tài liệu
            </Button>
          </div>
          <p className="text-xs text-gray-500 mt-2">
            Hỗ trợ: PDF, DOC, DOCX, JPG, PNG (Tối đa 10MB)
          </p>
        </div>
      </div>
    </div>
  );

  const renderStep5 = () => {
    const selectedBusinessType = Array.isArray(businessTypes) ? 
      businessTypes.find(t => t.value === formData.organizationData.businessType) : 
      null;
    
    return (
      <div className="space-y-6">
        <div className="bg-green-50 border border-green-200 rounded-lg p-4">
          <div className="flex">
            <CheckCircleIcon className="h-5 w-5 text-green-400" />
            <div className="ml-3">
              <p className="text-sm font-medium text-green-800">
                Thông tin đã được hoàn tất
              </p>
              <p className="text-xs text-green-700 mt-1">
                Xem lại thông tin trước khi gửi yêu cầu
              </p>
            </div>
          </div>
        </div>

        <div className="bg-white border border-gray-200 rounded-lg p-4 space-y-4">
          <h4 className="font-medium text-gray-900">Thông tin tổ chức</h4>
          <div className="grid grid-cols-2 gap-4 text-sm">
            <div>
              <span className="text-gray-500">Tên:</span>
              <p className="font-medium">{formData.organizationData.name}</p>
            </div>
            <div>
              <span className="text-gray-500">Loại hình:</span>
              <p className="font-medium">{selectedBusinessType?.label}</p>
            </div>
            <div>
              <span className="text-gray-500">Ngành nghề:</span>
              <p className="font-medium">{formData.organizationData.industry}</p>
            </div>
            <div>
              <span className="text-gray-500">Nhân viên:</span>
              <p className="font-medium">{formData.organizationData.employeeCount} người</p>
            </div>
            <div>
              <span className="text-gray-500">User dự kiến:</span>
              <p className="font-medium">{formData.organizationData.expectedUsers} người</p>
            </div>
            <div>
              <span className="text-gray-500">Website:</span>
              <p className="font-medium">{formData.organizationData.website || 'Không có'}</p>
            </div>
          </div>
        </div>

        <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4">
          <div className="flex">
            <InformationCircleIcon className="h-5 w-5 text-yellow-400" />
            <div className="ml-3">
              <p className="text-sm font-medium text-yellow-800">
                Lưu ý quan trọng
              </p>
              <ul className="text-xs text-yellow-700 mt-1 space-y-1">
                <li>• Yêu cầu sẽ được gửi đến admin để xem xét</li>
                <li>• Thời gian xử lý: 1-3 ngày làm việc</li>
                <li>• Bạn sẽ nhận được thông báo qua email khi có kết quả</li>
                <li>• Có thể cần bổ sung thông tin nếu admin yêu cầu</li>
              </ul>
            </div>
          </div>
        </div>
      </div>
    );
  };

  const renderStepContent = () => {
    switch (currentStep) {
      case 1: return renderStep1();
      case 2: return renderStep2();
      case 3: return renderStep3();
      case 4: return renderStep4();
      case 5: return renderStep5();
      default: return null;
    }
  };

  // ============================================================================
  // MAIN RENDER
  // ============================================================================

  return (
          <div className="fixed inset-0 bg-black bg-opacity-50 dark:bg-opacity-70 flex items-center justify-center z-50 p-4">
      <Card className="w-full max-w-4xl max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-gray-200">
          <h2 className="text-xl font-semibold text-gray-900">
            Tạo yêu cầu tổ chức doanh nghiệp
          </h2>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600"
          >
            <XMarkIcon className="h-6 w-6" />
          </button>
        </div>

        {/* Progress Steps */}
        <div className="px-6 py-4 border-b border-gray-200">
          <div className="flex items-center justify-between">
            {STEPS.map((step) => {
              const Icon = step.icon;
              const isActive = step.id === currentStep;
              const isCompleted = step.id < currentStep;
              
              return (
                <div key={step.id} className="flex flex-col items-center">
                  <div className={`w-10 h-10 rounded-full flex items-center justify-center ${
                    isActive ? 'bg-blue-600 text-white' :
                    isCompleted ? 'bg-green-600 text-white' :
                    'bg-gray-200 text-gray-600'
                  }`}>
                    <Icon className="w-5 h-5" />
                  </div>
                  <span className={`text-xs mt-1 ${
                    isActive ? 'text-blue-600 font-medium' :
                    isCompleted ? 'text-green-600' :
                    'text-gray-500'
                  }`}>
                    {step.name}
                  </span>
                </div>
              );
            })}
          </div>
        </div>

        {/* Step Content */}
        <div className="p-6">
          {renderStepContent()}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between p-6 border-t border-gray-200">
          <div className="text-sm text-gray-500">
            Bước {currentStep} / {STEPS.length}
          </div>
          
          <div className="space-x-3">
            {currentStep > 1 && (
              <Button
                variant="outline"
                onClick={() => setCurrentStep(currentStep - 1)}
                disabled={loading}
              >
                Quay lại
              </Button>
            )}
            
            {currentStep < STEPS.length ? (
              <Button
                onClick={() => setCurrentStep(currentStep + 1)}
                disabled={!canProceedToNext() || loading}
              >
                Tiếp tục
              </Button>
            ) : (
              <Button
                onClick={handleSubmit}
                disabled={loading}
                className="bg-green-600 hover:bg-green-700"
              >
                {loading ? 'Đang gửi...' : 'Gửi yêu cầu'}
              </Button>
            )}
          </div>
        </div>
      </Card>
    </div>
  );
};

export default OrganizationRequestForm;