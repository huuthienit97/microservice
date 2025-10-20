// ============================================================================
// ORGANIZATION UTILITY FUNCTIONS
// ============================================================================

/**
 * Generate URL-friendly slug from organization name
 */
export const generateSlug = (name: string): string => {
  return name
    .toLowerCase()
    .trim()
    .replace(/[^\w\s-]/g, '') // Remove special characters
    .replace(/[\s_-]+/g, '-') // Replace spaces and underscores with hyphens
    .replace(/^-+|-+$/g, ''); // Remove leading/trailing hyphens
};

/**
 * Determine size category based on employee count
 */
export const determineSizeCategory = (employeeCount: number): string => {
  if (employeeCount === 0) return 'startup';
  if (employeeCount <= 10) return 'small';
  if (employeeCount <= 100) return 'medium';
  if (employeeCount <= 1000) return 'large';
  return 'enterprise';
};

/**
 * Format employee count for display
 */
export const formatEmployeeCount = (count: number): string => {
  if (count < 1000) {
    return count.toString();
  } else if (count < 1000000) {
    return `${(count / 1000).toFixed(1)}K`;
  } else {
    return `${(count / 1000000).toFixed(1)}M`;
  }
};

/**
 * Format annual revenue for display
 */
export const formatAnnualRevenue = (revenue: number): string => {
  if (revenue === 0) return 'Không công khai';
  
  if (revenue < 1000) {
    return `$${revenue}`;
  } else if (revenue < 1000000) {
    return `$${(revenue / 1000).toFixed(1)}K`;
  } else if (revenue < 1000000000) {
    return `$${(revenue / 1000000).toFixed(1)}M`;
  } else {
    return `$${(revenue / 1000000000).toFixed(1)}B`;
  }
};

/**
 * Validate organization name
 */
export const validateOrganizationName = (name: string): string | null => {
  if (!name || name.trim().length < 2) {
    return 'Tên tổ chức phải có ít nhất 2 ký tự';
  }
  
  if (name.length > 100) {
    return 'Tên tổ chức không được quá 100 ký tự';
  }
  
  // Check for invalid characters
  if (!/^[a-zA-Z0-9\s\-_.,&()]+$/.test(name)) {
    return 'Tên tổ chức chứa ký tự không hợp lệ';
  }
  
  return null;
};

/**
 * Validate website URL
 */
export const validateWebsite = (website: string): string | null => {
  if (!website) return null; // Optional field
  
  try {
    const url = new URL(website);
    if (!['http:', 'https:'].includes(url.protocol)) {
      return 'Website phải bắt đầu bằng http:// hoặc https://';
    }
    return null;
  } catch {
    return 'URL website không hợp lệ';
  }
};

/**
 * Validate email address
 */
export const validateEmail = (email: string): string | null => {
  if (!email) return null; // Optional field
  
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!emailRegex.test(email)) {
    return 'Địa chỉ email không hợp lệ';
  }
  
  return null;
};

/**
 * Validate phone number
 */
export const validatePhoneNumber = (phone: string): string | null => {
  if (!phone) return null; // Optional field
  
  // Simple phone validation - allows various formats
  const phoneRegex = /^[\+]?[0-9\s\-\(\)]{8,15}$/;
  if (!phoneRegex.test(phone.replace(/\s/g, ''))) {
    return 'Số điện thoại không hợp lệ';
  }
  
  return null;
};

/**
 * Get business type label in Vietnamese
 */
export const getBusinessTypeLabel = (businessType: string): string => {
  const labels: Record<string, string> = {
    'small_business': 'Doanh nghiệp nhỏ',
    'corporation': 'Công ty',
    'conglomerate': 'Tập đoàn',
    'educational': 'Giáo dục',
    'nonprofit': 'Phi lợi nhuận',
    'government': 'Chính phủ',
    'startup': 'Khởi nghiệp',
    'freelancer': 'Freelancer'
  };
  
  return labels[businessType] || businessType;
};

/**
 * Get size category label in Vietnamese
 */
export const getSizeCategoryLabel = (sizeCategory: string): string => {
  const labels: Record<string, string> = {
    'startup': 'Khởi nghiệp',
    'small': 'Nhỏ',
    'medium': 'Vừa',
    'large': 'Lớn',
    'enterprise': 'Doanh nghiệp'
  };
  
  return labels[sizeCategory] || sizeCategory;
};

/**
 * Get country label from country code
 */
export const getCountryLabel = (countryCode: string): string => {
  const labels: Record<string, string> = {
    'VN': 'Việt Nam',
    'US': 'Hoa Kỳ',
    'GB': 'Vương Quốc Anh',
    'SG': 'Singapore',
    'MY': 'Malaysia',
    'TH': 'Thái Lan',
    'ID': 'Indonesia',
    'PH': 'Philippines',
    'CN': 'Trung Quốc',
    'JP': 'Nhật Bản',
    'KR': 'Hàn Quốc',
    'AU': 'Úc',
    'CA': 'Canada',
    'DE': 'Đức',
    'FR': 'Pháp'
  };
  
  return labels[countryCode] || countryCode;
};

/**
 * Compare two organization objects to detect changes
 */
export const detectOrganizationChanges = (original: any, modified: any): string[] => {
  const changes: string[] = [];
  const fields: Record<string, string> = {
    name: 'Tên tổ chức',
    description: 'Mô tả',
    website: 'Website',
    email: 'Email',
    phoneNumber: 'Số điện thoại',
    industry: 'Ngành nghề',
    businessType: 'Loại hình doanh nghiệp',
    employeeCount: 'Số nhân viên',
    annualRevenue: 'Doanh thu hàng năm',
    address: 'Địa chỉ',
    city: 'Thành phố',
    country: 'Quốc gia'
  };
  
  Object.keys(fields).forEach(field => {
    if (original[field] !== modified[field]) {
      changes.push(fields[field]);
    }
  });
  
  return changes;
};