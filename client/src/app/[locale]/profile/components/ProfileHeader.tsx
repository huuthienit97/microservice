// ============================================================================
// PROFILE HEADER COMPONENT
// ============================================================================

import React from 'react';
import { useTranslations } from 'next-intl';
import { Button } from '@/components/ui/Button';
import { ProfileHeaderProps } from '../types/profile.types';

// ============================================================================
// PROFILE HEADER COMPONENT
// ============================================================================

const ProfileHeader: React.FC<ProfileHeaderProps> = ({
  isEditing,
  isSaving,
  onEdit,
  onSave,
  onCancel
}) => {
  const t = useTranslations('Profile');

  return (
    <div className="flex justify-between items-center mb-6">
      <h3 className="text-lg font-medium text-gray-900 dark:text-gray-100">
        {t('headers.profileDetails')}
      </h3>
      
      {!isEditing ? (
        <Button 
          onClick={onEdit} 
          variant="outline" 
          size="sm"
          className="hover:bg-blue-50 dark:hover:bg-blue-900 hover:border-blue-300 dark:hover:border-blue-600 transition-colors"
        >
          {t('actions.edit')}
        </Button>
      ) : (
        <div className="flex space-x-2">
          <Button 
            onClick={onSave} 
            disabled={isSaving}
            size="sm"
            className="bg-blue-600 hover:bg-blue-700 dark:bg-blue-500 dark:hover:bg-blue-600 text-white disabled:opacity-50"
          >
            {isSaving ? (
              <>
                <svg className="animate-spin -ml-1 mr-2 h-4 w-4 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                </svg>
                {t('actions.saving')}
              </>
            ) : (
              t('actions.save')
            )}
          </Button>
          <Button 
            onClick={onCancel} 
            variant="outline"
            size="sm"
            className="hover:bg-gray-50 dark:hover:bg-gray-800 hover:border-gray-300 dark:hover:border-gray-600 transition-colors"
          >
            {t('actions.cancel')}
          </Button>
        </div>
      )}
    </div>
  );
};

export default ProfileHeader; 