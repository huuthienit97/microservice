// ============================================================================
// PROFILE PAGE UTILITIES
// ============================================================================

import { toast } from 'react-hot-toast';
import { UserProfile } from '@/lib/user.service';
import { 
  ProfileFormData, 
  ValidationError, 
  ValidationResult, 
  FileUploadResult 
} from '../types/profile.types';
import { VALIDATION_RULES } from '../constants/profile.constants';

// ============================================================================
// FORM DATA UTILITIES
// ============================================================================

export const initializeFormData = (userProfile: UserProfile | null): ProfileFormData => {
  return {
    firstName: userProfile?.firstName || '',
    lastName: userProfile?.lastName || '',
    displayName: userProfile?.displayName || '',
    bio: userProfile?.bio || '',
    phone: userProfile?.phone || '',
    dateOfBirth: userProfile?.dateOfBirth || '',
    address: userProfile?.address || '',
    city: userProfile?.city || '',
    country: userProfile?.country || '',
    timezone: userProfile?.timezone || '',
    language: userProfile?.language || 'vi',
  };
};

export const resetFormData = (userProfile: UserProfile | null): ProfileFormData => {
  return initializeFormData(userProfile);
};

// ============================================================================
// VALIDATION UTILITIES
// ============================================================================

export const validateFormData = (formData: ProfileFormData): ValidationResult => {
  const errors: ValidationError[] = [];

  // Validate required fields
  if (!formData.firstName.trim()) {
    errors.push({ field: 'firstName', message: 'Họ là bắt buộc' });
  }

  if (!formData.lastName.trim()) {
    errors.push({ field: 'lastName', message: 'Tên là bắt buộc' });
  }

  // Validate field lengths
  Object.entries(VALIDATION_RULES.FORM_FIELDS).forEach(([field, rules]) => {
    const value = formData[field as keyof ProfileFormData];
    
    if (value && value.length > rules.maxLength) {
      errors.push({ 
        field, 
        message: `${field} không được vượt quá ${rules.maxLength} ký tự` 
      });
    }
  });

  // Validate email format if phone is provided
  if (formData.phone && !isValidPhoneNumber(formData.phone)) {
    errors.push({ field: 'phone', message: 'Số điện thoại không hợp lệ' });
  }

  // Validate date of birth
  if (formData.dateOfBirth && !isValidDate(formData.dateOfBirth)) {
    errors.push({ field: 'dateOfBirth', message: 'Ngày sinh không hợp lệ' });
  }

  return {
    isValid: errors.length === 0,
    errors
  };
};

export const isValidPhoneNumber = (phone: string): boolean => {
  // Simple phone validation - starts with 0 and has 10-11 digits
  const phoneRegex = /^0\d{9,10}$/;
  return phoneRegex.test(phone.replace(/\s/g, ''));
};

export const isValidDate = (dateString: string): boolean => {
  const date = new Date(dateString);
  const now = new Date();
  
  // Check if date is valid and not in the future
  return !isNaN(date.getTime()) && date <= now;
};

// ============================================================================
// FILE UPLOAD UTILITIES
// ============================================================================

export const validateFileUpload = (file: File): FileUploadResult => {
  // Check file type
  if (!VALIDATION_RULES.ALLOWED_FILE_TYPES.includes(file.type as any)) {
    return {
      success: false,
      message: 'Chỉ chấp nhận file ảnh (JPEG, PNG, GIF, WebP)'
    };
  }

  // Check file size
  if (file.size > VALIDATION_RULES.MAX_FILE_SIZE) {
    return {
      success: false,
      message: 'Kích thước file không được vượt quá 2MB'
    };
  }

  return { success: true };
};

export const generateAvatarPreview = (file: File): Promise<string> => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    
    reader.onload = (e) => {
      const result = e.target?.result;
      if (typeof result === 'string') {
        resolve(result);
      } else {
        reject(new Error('Không thể tạo preview ảnh'));
      }
    };
    
    reader.onerror = () => reject(new Error('Lỗi đọc file'));
    reader.readAsDataURL(file);
  });
};

// ============================================================================
// TOAST UTILITIES
// ============================================================================

export const showSuccessToast = (message: string) => {
  toast.success(message, {
    duration: 3000,
    position: 'top-right',
  });
};

export const showErrorToast = (message: string) => {
  toast.error(message, {
    duration: 4000,
    position: 'top-right',
  });
};

export const showLoadingToast = (message: string) => {
  return toast.loading(message, {
    position: 'top-right',
  });
};

// ============================================================================
// FORMATTING UTILITIES
// ============================================================================

export const formatDate = (dateString: string): string => {
  if (!dateString) return 'Chưa cập nhật';
  
  try {
    return new Date(dateString).toLocaleDateString('vi-VN');
  } catch (error) {
    return 'Ngày không hợp lệ';
  }
};

export const formatProfileCompleteness = (profile: UserProfile | null): number => {
  if (!profile) return 0;
  
  const fields = [
    'firstName', 'lastName', 'displayName', 'bio', 'phone', 
    'dateOfBirth', 'address', 'city', 'country', 'timezone', 'language'
  ];
  
  const completedFields = fields.filter(field => {
    const value = profile[field as keyof UserProfile];
    return value && value.toString().trim() !== '';
  });
  
  return Math.round((completedFields.length / fields.length) * 100);
};

// ============================================================================
// COMPARISON UTILITIES
// ============================================================================

export const hasFormDataChanged = (
  original: ProfileFormData, 
  current: ProfileFormData
): boolean => {
  return Object.keys(original).some(key => {
    const field = key as keyof ProfileFormData;
    return original[field] !== current[field];
  });
};

export const getChangedFields = (
  original: ProfileFormData, 
  current: ProfileFormData
): Partial<ProfileFormData> => {
  const changes: Partial<ProfileFormData> = {};
  
  Object.keys(current).forEach(key => {
    const field = key as keyof ProfileFormData;
    if (original[field] !== current[field]) {
      changes[field] = current[field];
    }
  });
  
  return changes;
}; 