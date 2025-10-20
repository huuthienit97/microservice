'use client';

// ============================================================================
// PROFILE PAGE - REFACTORED VERSION
// ============================================================================

import React, { useState } from 'react';
import { useTranslations } from 'next-intl';
import { useAuth } from '@/contexts/AuthContext';
import { Button } from '@/components/ui/Button';
import { Card, Navigation } from '@/components/ui';
import PasswordChange from '@/components/profile/PasswordChange';
import SecuritySettings from '@/components/profile/SecuritySettings';
import OrganizationManagement from '@/components/organization/OrganizationManagement';

// Refactored components
import ProfileSidebar from './components/ProfileSidebar';
import ProfileHeader from './components/ProfileHeader';
import {
  BasicInformationSection,
  ContactInformationSection,
  AddressInformationSection,
  PreferencesSection,
  OrganizationSection
} from './components/ProfileSections';

// Hooks and utilities
import { useProfile } from './hooks/useProfile';
import { TabType } from './constants/profile.constants';

// ============================================================================
// MAIN PROFILE PAGE COMPONENT
// ============================================================================

export default function ProfilePage() {
  const t = useTranslations('Profile');
  const { user, loading } = useAuth();
  const [activeTab, setActiveTab] = useState<TabType>('profile');
  
  // Use custom hook for profile management
  const {
    userProfile,
    formData,
    isEditing,
    isSaving,
    setIsEditing,
    handleInputChange,
    handleSaveProfile,
    handleCancelEdit,
    handleAvatarUpload
  } = useProfile();

  // ============================================================================
  // LOADING STATE
  // ============================================================================

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  // ============================================================================
  // AUTHENTICATION CHECK
  // ============================================================================

  if (!user) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <h1 className="text-2xl font-bold text-gray-900 dark:text-gray-100 mb-4">
            {t('messages.accessDenied')}
          </h1>
          <p className="text-gray-600 dark:text-gray-400 mb-8">
            {t('messages.loginRequired')}
          </p>
          <a 
            href="/auth/login"
            className="bg-blue-600 text-white px-6 py-2 rounded-lg hover:bg-blue-700 transition-colors"
          >
            {t('messages.goToLogin')}
          </a>
        </div>
      </div>
    );
  }

  // ============================================================================
  // TAB CONTENT RENDERING
  // ============================================================================

  const renderTabContent = () => {
    switch (activeTab) {
      case 'profile':
        return (
          <Card className="p-6">
            <ProfileHeader
              isEditing={isEditing}
              isSaving={isSaving}
              onEdit={() => setIsEditing(true)}
              onSave={handleSaveProfile}
              onCancel={handleCancelEdit}
            />

            <div className="space-y-8">
              <BasicInformationSection
                userProfile={userProfile}
                formData={formData}
                isEditing={isEditing}
                onInputChange={handleInputChange}
              />

              <ContactInformationSection
                userProfile={userProfile}
                formData={formData}
                isEditing={isEditing}
                onInputChange={handleInputChange}
              />

              <AddressInformationSection
                userProfile={userProfile}
                formData={formData}
                isEditing={isEditing}
                onInputChange={handleInputChange}
              />

              <PreferencesSection
                userProfile={userProfile}
                formData={formData}
                isEditing={isEditing}
                onInputChange={handleInputChange}
              />

              <OrganizationSection
                userProfile={userProfile}
              />
            </div>
          </Card>
        );

      case 'organization':
        return <OrganizationManagement />;

      case 'password':
        return <PasswordChange />;

      case 'security':
        return <SecuritySettings />;

      default:
        return null;
    }
  };

  // ============================================================================
  // MAIN RENDER
  // ============================================================================

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900">
      {/* Navigation */}
      <Navigation title={t('headers.accountSettings')} />

      {/* Main Content */}
      <div className="max-w-7xl mx-auto py-6 sm:px-6 lg:px-8">
        <div className="px-4 py-6 sm:px-0">
          <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
            
            {/* Sidebar */}
            <ProfileSidebar
              userProfile={userProfile}
              user={user}
              activeTab={activeTab}
              onTabChange={(tab) => setActiveTab(tab as TabType)}
              onAvatarUpload={handleAvatarUpload}
            />

            {/* Main Content Area */}
            <div className="lg:col-span-3">
              {renderTabContent()}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
} 