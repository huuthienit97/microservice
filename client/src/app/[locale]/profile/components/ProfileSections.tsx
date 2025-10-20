// ============================================================================
// PROFILE SECTIONS COMPONENT
// ============================================================================

import React from 'react';
import { useTranslations } from 'next-intl';
import { 
  PhoneIcon, 
  CalendarIcon, 
  MapPinIcon, 
  GlobeAltIcon 
} from '@heroicons/react/24/outline';
import { 
  COUNTRIES, 
  LANGUAGES, 
  TIMEZONES, 
  getCountryLabel, 
  getLanguageLabel, 
  getTimezoneLabel 
} from '../constants/profile.constants';
import { formatDate } from '../utils/profile.utils';
import { ProfileSectionProps } from '../types/profile.types';
import OrganizationDetails from '@/components/profile/OrganizationDetails';

// ============================================================================
// BASIC INFORMATION SECTION
// ============================================================================

export const BasicInformationSection: React.FC<ProfileSectionProps> = ({
  userProfile,
  formData,
  isEditing,
  onInputChange
}) => {
  const t = useTranslations('Profile');

  return (
    <div>
      <h4 className="text-lg font-medium text-gray-900 dark:text-gray-100 mb-4 border-b border-gray-200 dark:border-gray-700 pb-2">
        {t('sections.basicInfo')}
      </h4>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* First Name */}
        <div>
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
            {t('fields.firstName')} <span className="text-red-500">*</span>
          </label>
          {isEditing ? (
            <input
              type="text"
              name="firstName"
              value={formData.firstName}
              onChange={onInputChange}
              placeholder={t('placeholders.firstName')}
              className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-blue-500 dark:focus:ring-blue-400"
              required
            />
          ) : (
            <p className="text-gray-900 dark:text-gray-100">{userProfile?.firstName || t('status.notUpdated')}</p>
          )}
        </div>

        {/* Last Name */}
        <div>
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
            {t('fields.lastName')} <span className="text-red-500">*</span>
          </label>
          {isEditing ? (
            <input
              type="text"
              name="lastName"
              value={formData.lastName}
              onChange={onInputChange}
              placeholder={t('placeholders.lastName')}
              className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-blue-500 dark:focus:ring-blue-400"
              required
            />
          ) : (
            <p className="text-gray-900 dark:text-gray-100">{userProfile?.lastName || t('status.notUpdated')}</p>
          )}
        </div>

        {/* Display Name */}
        <div className="md:col-span-2">
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
            {t('fields.displayName')}
          </label>
          {isEditing ? (
            <input
              type="text"
              name="displayName"
              value={formData.displayName}
              onChange={onInputChange}
              placeholder={t('placeholders.displayName')}
              className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-blue-500 dark:focus:ring-blue-400"
            />
          ) : (
            <p className="text-gray-900 dark:text-gray-100">{userProfile?.displayName || t('status.notUpdated')}</p>
          )}
        </div>

        {/* Bio */}
        <div className="md:col-span-2">
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
            {t('fields.bio')}
          </label>
          {isEditing ? (
            <textarea
              name="bio"
              value={formData.bio}
              onChange={onInputChange}
              placeholder={t('placeholders.bio')}
              rows={4}
              className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-blue-500 dark:focus:ring-blue-400 resize-none"
            />
          ) : (
            <p className="text-gray-900 dark:text-gray-100">{userProfile?.bio || t('status.notUpdated')}</p>
          )}
        </div>
      </div>
    </div>
  );
};

// ============================================================================
// CONTACT INFORMATION SECTION
// ============================================================================

export const ContactInformationSection: React.FC<ProfileSectionProps> = ({
  userProfile,
  formData,
  isEditing,
  onInputChange
}) => {
  const t = useTranslations('Profile');

  return (
    <div>
      <h4 className="text-lg font-medium text-gray-900 dark:text-gray-100 mb-4 border-b border-gray-200 dark:border-gray-700 pb-2">
        {t('sections.contactInfo')}
      </h4>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Phone */}
        <div>
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
            <PhoneIcon className="inline w-4 h-4 mr-1" />
            {t('fields.phone')}
          </label>
          {isEditing ? (
            <input
              type="tel"
              name="phone"
              value={formData.phone}
              onChange={onInputChange}
              placeholder={t('placeholders.phone')}
              className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-blue-500 dark:focus:ring-blue-400"
            />
          ) : (
            <p className="text-gray-900 dark:text-gray-100">{userProfile?.phone || t('status.notUpdated')}</p>
          )}
        </div>

        {/* Date of Birth */}
        <div>
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
            <CalendarIcon className="inline w-4 h-4 mr-1" />
            {t('fields.dateOfBirth')}
          </label>
          {isEditing ? (
            <input
              type="date"
              name="dateOfBirth"
              value={formData.dateOfBirth}
              onChange={onInputChange}
              className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-blue-500 dark:focus:ring-blue-400"
            />
          ) : (
            <p className="text-gray-900 dark:text-gray-100">
              {formatDate(userProfile?.dateOfBirth || '') || t('status.notUpdated')}
            </p>
          )}
        </div>
      </div>
    </div>
  );
};

// ============================================================================
// ADDRESS INFORMATION SECTION
// ============================================================================

export const AddressInformationSection: React.FC<ProfileSectionProps> = ({
  userProfile,
  formData,
  isEditing,
  onInputChange
}) => {
  const t = useTranslations('Profile');

  return (
    <div>
      <h4 className="text-lg font-medium text-gray-900 dark:text-gray-100 mb-4 border-b border-gray-200 dark:border-gray-700 pb-2">
        {t('sections.addressInfo')}
      </h4>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Address */}
        <div className="md:col-span-2">
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
            <MapPinIcon className="inline w-4 h-4 mr-1" />
            {t('fields.address')}
          </label>
          {isEditing ? (
            <input
              type="text"
              name="address"
              value={formData.address}
              onChange={onInputChange}
              placeholder={t('placeholders.address')}
              className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-blue-500 dark:focus:ring-blue-400"
            />
          ) : (
            <p className="text-gray-900 dark:text-gray-100">{userProfile?.address || t('status.notUpdated')}</p>
          )}
        </div>

        {/* City */}
        <div>
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
            {t('fields.city')}
          </label>
          {isEditing ? (
            <input
              type="text"
              name="city"
              value={formData.city}
              onChange={onInputChange}
              placeholder={t('placeholders.city')}
              className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-blue-500 dark:focus:ring-blue-400"
            />
          ) : (
            <p className="text-gray-900 dark:text-gray-100">{userProfile?.city || t('status.notUpdated')}</p>
          )}
        </div>

        {/* Country */}
        <div>
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
            <GlobeAltIcon className="inline w-4 h-4 mr-1" />
            {t('fields.country')}
          </label>
          {isEditing ? (
            <select
              name="country"
              value={formData.country}
              onChange={onInputChange}
              className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-blue-500 dark:focus:ring-blue-400"
            >
              {COUNTRIES.map(country => (
                <option key={country.value} value={country.value}>
                  {country.label}
                </option>
              ))}
            </select>
          ) : (
            <p className="text-gray-900 dark:text-gray-100">
              {getCountryLabel(userProfile?.country || '') || t('status.notUpdated')}
            </p>
          )}
        </div>
      </div>
    </div>
  );
};

// ============================================================================
// PREFERENCES SECTION
// ============================================================================

export const PreferencesSection: React.FC<ProfileSectionProps> = ({
  userProfile,
  formData,
  isEditing,
  onInputChange
}) => {
  const t = useTranslations('Profile');

  return (
    <div>
      <h4 className="text-lg font-medium text-gray-900 dark:text-gray-100 mb-4 border-b border-gray-200 dark:border-gray-700 pb-2">
        {t('sections.preferences')}
      </h4>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Language */}
        <div>
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
            {t('fields.language')}
          </label>
          {isEditing ? (
            <select
              name="language"
              value={formData.language}
              onChange={onInputChange}
              className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-blue-500 dark:focus:ring-blue-400"
            >
              {LANGUAGES.map(language => (
                <option key={language.value} value={language.value}>
                  {language.label}
                </option>
              ))}
            </select>
          ) : (
            <p className="text-gray-900 dark:text-gray-100">
              {getLanguageLabel(userProfile?.language || '') || t('status.notUpdated')}
            </p>
          )}
        </div>

        {/* Timezone */}
        <div>
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
            {t('fields.timezone')}
          </label>
          {isEditing ? (
            <select
              name="timezone"
              value={formData.timezone}
              onChange={onInputChange}
              className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-blue-500 dark:focus:ring-blue-400"
            >
              {TIMEZONES.map(timezone => (
                <option key={timezone.value} value={timezone.value}>
                  {timezone.label}
                </option>
              ))}
            </select>
          ) : (
            <p className="text-gray-900 dark:text-gray-100">
              {getTimezoneLabel(userProfile?.timezone || '') || t('status.notUpdated')}
            </p>
          )}
        </div>
      </div>
    </div>
  );
};

// ============================================================================
// ORGANIZATION INFORMATION SECTION
// ============================================================================

export const OrganizationSection: React.FC<Omit<ProfileSectionProps, 'formData' | 'isEditing' | 'onInputChange'>> = ({
  userProfile
}) => {
  const t = useTranslations('Profile');
  
  return (
    <div>
      <h4 className="text-lg font-medium text-gray-900 dark:text-gray-100 mb-4 border-b border-gray-200 dark:border-gray-700 pb-2">
        {t('business.title')}
      </h4>
      
      <OrganizationDetails 
        compact={true}
        showEditButton={true}
        className="mt-4"
      />
    </div>
  );
}; 