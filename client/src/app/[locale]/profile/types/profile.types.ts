// ============================================================================
// PROFILE PAGE TYPES
// ============================================================================

import { UserProfile } from '@/lib/user.service';

// ============================================================================
// FORM DATA TYPES
// ============================================================================

export interface ProfileFormData {
  firstName: string;
  lastName: string;
  displayName: string;
  bio: string;
  phone: string;
  dateOfBirth: string;
  address: string;
  city: string;
  country: string;
  timezone: string;
  language: string;
}

// ============================================================================
// COMPONENT PROP TYPES
// ============================================================================

export interface ProfileSectionProps {
  userProfile: UserProfile | null;
  formData: ProfileFormData;
  isEditing: boolean;
  onInputChange: (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => void;
}

export interface ProfileSidebarProps {
  userProfile: UserProfile | null;
  user: any;
  activeTab: string;
  onTabChange: (tab: string) => void;
  onAvatarUpload: (event: React.ChangeEvent<HTMLInputElement>) => void;
}

export interface ProfileHeaderProps {
  isEditing: boolean;
  isSaving: boolean;
  onEdit: () => void;
  onSave: () => void;
  onCancel: () => void;
}

// ============================================================================
// HOOK RETURN TYPES
// ============================================================================

export interface UseProfileReturn {
  userProfile: UserProfile | null;
  formData: ProfileFormData;
  isEditing: boolean;
  isSaving: boolean;
  setIsEditing: (editing: boolean) => void;
  handleInputChange: (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => void;
  handleSaveProfile: () => Promise<void>;
  handleCancelEdit: () => void;
  handleAvatarUpload: (event: React.ChangeEvent<HTMLInputElement>) => Promise<void>;
}

// ============================================================================
// VALIDATION TYPES
// ============================================================================

export interface ValidationError {
  field: string;
  message: string;
}

export interface ValidationResult {
  isValid: boolean;
  errors: ValidationError[];
}

// ============================================================================
// UTILITY TYPES
// ============================================================================

export type ProfileFormField = keyof ProfileFormData;

export interface SelectOption {
  value: string;
  label: string;
}

export interface FileUploadResult {
  success: boolean;
  message?: string;
  url?: string;
} 