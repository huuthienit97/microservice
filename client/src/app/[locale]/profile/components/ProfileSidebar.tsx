// ============================================================================
// PROFILE SIDEBAR COMPONENT
// ============================================================================

import React, { useEffect } from 'react';
import { useTranslations } from 'next-intl';
import { Card } from '@/components/ui/Card';
import { 
  UserCircleIcon, 
  CameraIcon, 
  CheckCircleIcon,
  XCircleIcon
} from '@heroicons/react/24/outline';
import { PROFILE_TABS } from '../constants/profile.constants';
import { formatProfileCompleteness } from '../utils/profile.utils';
import { ProfileSidebarProps } from '../types/profile.types';

// ============================================================================
// PROFILE SIDEBAR COMPONENT
// ============================================================================

const ProfileSidebar: React.FC<ProfileSidebarProps> = ({
  userProfile,
  user,
  activeTab,
  onTabChange,
  onAvatarUpload
}) => {
  const t = useTranslations('Profile');
  const profileCompleteness = formatProfileCompleteness(userProfile);

  // Debug: Log userProfile changes
  useEffect(() => {
    console.log('🖼️ ProfileSidebar: userProfile updated:', userProfile);
    console.log('🔗 ProfileSidebar: avatarUrl:', userProfile?.avatarUrl);
  }, [userProfile]);

  return (
    <Card className="p-6 lg:col-span-1">
      <div className="text-center">
        {/* Avatar Section */}
        <div className="relative inline-block mb-4">
          {userProfile?.avatarUrl ? (
            <img 
              src={`${userProfile.avatarUrl}?t=${Date.now()}`} 
              alt="Avatar" 
              className="w-24 h-24 rounded-full object-cover"
              onLoad={() => {
                console.log('✅ Avatar loaded successfully:', userProfile.avatarUrl);
              }}
              onError={(e) => {
                console.log('❌ Avatar load failed for:', userProfile.avatarUrl);
                // Fallback to public storage URL if current URL fails
                const target = e.target as HTMLImageElement;
                if (!target.src.includes('/api/avatars/')) {
                  const fallbackUrl = `${process.env.NEXT_PUBLIC_STORAGE_SERVICE_URL || 'http://localhost:7003'}/api/avatars/${userProfile.userId}/medium`;
                  console.log('🔄 Using fallback URL:', fallbackUrl);
                  target.src = fallbackUrl;
                }
              }}
            />
          ) : (
            <UserCircleIcon className="w-24 h-24 text-gray-300 dark:text-gray-600" />
          )}
          <label 
            className="absolute bottom-0 right-0 bg-blue-600 text-white p-2 rounded-full cursor-pointer hover:bg-blue-700 transition-colors"
            title={t('actions.changeAvatar')}
          >
            <CameraIcon className="w-4 h-4" />
            <input
              type="file"
              accept="image/*"
              onChange={onAvatarUpload}
              className="hidden"
            />
          </label>
        </div>

        {/* User Info */}
        <h2 className="text-xl font-semibold text-gray-900 dark:text-gray-100">
          {userProfile?.firstName} {userProfile?.lastName}
        </h2>
        <p className="text-gray-600 dark:text-gray-400">{user?.email}</p>

        {/* Email Verification Status */}
        <div className="flex items-center justify-center mt-2">
          {user?.emailVerified ? (
            <span className="flex items-center text-green-600 text-sm">
              <CheckCircleIcon className="w-4 h-4 mr-1" />
              {t('verification.emailVerified')}
            </span>
          ) : (
            <span className="flex items-center text-red-600 text-sm">
              <XCircleIcon className="w-4 h-4 mr-1" />
              {t('verification.emailNotVerified')}
            </span>
          )}
        </div>

        {/* Profile Completeness */}
        {userProfile && (
          <div className="mt-4">
            <p className="text-sm text-gray-600 dark:text-gray-400 mb-2">
              {t('headers.profileCompletion')}: {profileCompleteness}%
            </p>
            <div className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-2">
              <div 
                className="bg-blue-600 dark:bg-blue-500 h-2 rounded-full transition-all duration-300"
                style={{ width: `${profileCompleteness}%` }}
              ></div>
            </div>
          </div>
        )}
      </div>

      {/* Tab Navigation */}
      <div className="mt-8 space-y-2">
        {PROFILE_TABS.map((tab) => {
          const Icon = tab.icon;
          return (
            <button
              key={tab.id}
              onClick={() => onTabChange(tab.id)}
              className={`w-full flex items-center px-4 py-3 text-left rounded-lg transition-colors ${
                activeTab === tab.id
                  ? 'bg-blue-100 dark:bg-blue-900 text-blue-700 dark:text-blue-300 border-blue-300 dark:border-blue-600'
                  : 'text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800'
              }`}
            >
              <Icon className="w-5 h-5 mr-3" />
              {t(tab.labelKey)}
            </button>
          );
        })}
      </div>
    </Card>
  );
};

export default ProfileSidebar; 