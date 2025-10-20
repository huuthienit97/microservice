// ============================================================================
// PROFILE MANAGEMENT HOOK
// ============================================================================

import { useState, useEffect } from 'react';
import { toast } from 'react-hot-toast';
import { useAuth } from '@/contexts/AuthContext';
import { userService, UserProfile } from '@/lib/user.service';
import { 
  ProfileFormData, 
  UseProfileReturn 
} from '../types/profile.types';
import { 
  initializeFormData, 
  resetFormData, 
  validateFormData, 
  validateFileUpload,
  showSuccessToast,
  showErrorToast,
  showLoadingToast
} from '../utils/profile.utils';

// ============================================================================
// PROFILE HOOK
// ============================================================================

export const useProfile = (): UseProfileReturn => {
  const { user, updateUser } = useAuth();
  const [userProfile, setUserProfile] = useState<UserProfile | null>(null);
  const [formData, setFormData] = useState<ProfileFormData>(initializeFormData(null));
  const [isEditing, setIsEditing] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [originalFormData, setOriginalFormData] = useState<ProfileFormData>(initializeFormData(null));

  // ============================================================================
  // PROFILE LOADING EFFECT
  // ============================================================================

  useEffect(() => {
    const fetchProfile = async () => {
      if (!user) return;
      
      try {
        console.log('📥 Fetching user profile...');
        const profile = await userService.getCurrentUserProfile();
        
        if (profile) {
          console.log('✅ Profile loaded successfully');
          setUserProfile(profile);
          const initialData = initializeFormData(profile);
          setFormData(initialData);
          setOriginalFormData(initialData);
        }
      } catch (error) {
        console.error('❌ Error fetching profile:', error);
        
        // Auto-create profile if not exists
        try {
          console.log('🔄 Auto-creating profile...');
          const createdProfile = await userService.createCurrentUserProfile();
          
          console.log('✅ Profile auto-created successfully');
          setUserProfile(createdProfile);
          const initialData = initializeFormData(createdProfile);
          setFormData(initialData);
          setOriginalFormData(initialData);
        } catch (createError) {
          console.error('❌ Error auto-creating profile:', createError);
          showErrorToast('Unable to load profile information');
        }
      }
    };

    fetchProfile();
  }, [user]);

  // ============================================================================
  // FORM HANDLING
  // ============================================================================

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleSaveProfile = async () => {
    if (!userProfile) return;
    
    try {
      // Validate form data
      const validation = validateFormData(formData);
      if (!validation.isValid) {
        validation.errors.forEach(error => {
          showErrorToast(error.message);
        });
        return;
      }

      const loadingToast = showLoadingToast('Updating information...');
      setIsSaving(true);

      console.log('💾 Saving profile changes...');
      const updatedProfile = await userService.updateCurrentUserProfile(formData);
      
      console.log('✅ Profile updated successfully');
      setUserProfile(updatedProfile);
      setOriginalFormData(formData);
      setIsEditing(false);
      
      // Update auth context
      updateUser({
        firstName: updatedProfile.firstName,
        lastName: updatedProfile.lastName,
      });

      // Close loading toast and show success
      if (loadingToast) {
        toast.dismiss(loadingToast);
      }
      showSuccessToast('Profile updated successfully!');
      
    } catch (error) {
      console.error('❌ Error updating profile:', error);
      showErrorToast('Unable to update profile information');
    } finally {
      setIsSaving(false);
    }
  };

  const handleCancelEdit = () => {
    console.log('🔄 Canceling edit mode');
    setFormData(originalFormData);
    setIsEditing(false);
  };

  // ============================================================================
  // AVATAR HANDLING
  // ============================================================================

  const handleAvatarUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    try {
      // Validate file
      const validation = validateFileUpload(file);
      if (!validation.success) {
        showErrorToast(validation.message || 'Invalid file');
        return;
      }

      const loadingToast = showLoadingToast('Uploading avatar...');
      
      console.log('📤 Uploading avatar...');
      const updatedProfile = await userService.uploadCurrentUserAvatar(file);
      
      console.log('✅ Avatar uploaded successfully');
      console.log('📊 Updated profile data:', updatedProfile);
      console.log('🖼️ New avatarUrl:', updatedProfile.avatarUrl);
      setUserProfile(updatedProfile);
      
      // Close loading toast and show success
      if (loadingToast) {
        toast.dismiss(loadingToast);
      }
      showSuccessToast('Avatar updated successfully!');
      
    } catch (error) {
      console.error('❌ Error uploading avatar:', error);
      showErrorToast('Unable to upload avatar');
    }
  };

  // ============================================================================
  // RETURN HOOK INTERFACE
  // ============================================================================

  return {
    userProfile,
    formData,
    isEditing,
    isSaving,
    setIsEditing,
    handleInputChange,
    handleSaveProfile,
    handleCancelEdit,
    handleAvatarUpload,
  };
}; 