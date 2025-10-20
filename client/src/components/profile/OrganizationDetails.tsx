// ============================================================================
// ORGANIZATION DETAILS COMPONENT - FOR PROFILE PAGE
// ============================================================================

'use client';

import React, { useState, useEffect } from 'react';
import { useTranslations } from 'next-intl';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { 
  BuildingOfficeIcon,
  GlobeAltIcon,
  EnvelopeIcon,
  PhoneIcon,
  MapPinIcon,
  CurrencyDollarIcon,
  UserGroupIcon,
  PencilIcon,
  ExclamationTriangleIcon,
  CheckCircleIcon,
  ClockIcon,
  EyeIcon
} from '@heroicons/react/24/outline';
import { useAuth } from '@/contexts/AuthContext';
import { organizationService } from '@/lib/organization.service';

// ============================================================================
// TYPES
// ============================================================================

interface Organization {
  id: string;
  name: string;
  slug: string;
  description?: string;
  logo?: string;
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
  subscription: string;
  isActive: boolean;
  maxUsers?: number;
  maxTeams?: number;
  maxProjects?: number;
  createdAt: string;
  updatedAt: string;
}

interface OrganizationDetailsProps {
  className?: string;
  showEditButton?: boolean;
  compact?: boolean;
}

// ============================================================================
// MAIN COMPONENT
// ============================================================================

const OrganizationDetails: React.FC<OrganizationDetailsProps> = ({ 
  className = '',
  showEditButton = false,
  compact = false
}) => {
  const { user } = useAuth();
  const t = useTranslations('Profile.business');
  const [organization, setOrganization] = useState<Organization | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // ============================================================================
  // DATA FETCHING
  // ============================================================================

  const fetchOrganizationData = async () => {
    try {
      setLoading(true);
      setError(null);

      const result = await organizationService.getCurrentUserOrganization();
      
      if (result.success) {
        setOrganization(result.data || null);
      } else if (result.error) {
        setError(result.error);
      }
    } catch (error) {
      console.error('Error fetching organization data:', error);
      setError(t('loadingError'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (user) {
      fetchOrganizationData();
    } else {
      setLoading(false);
    }
  }, [user]);

  // ============================================================================
  // RENDER FUNCTIONS
  // ============================================================================

  const renderLoadingState = () => (
    <Card className="p-4">
      <div className="animate-pulse">
        <div className="flex items-center space-x-3 mb-3">
          <div className="h-5 w-5 bg-gray-300 dark:bg-gray-600 rounded"></div>
          <div className="h-4 w-32 bg-gray-300 dark:bg-gray-600 rounded"></div>
        </div>
        <div className="space-y-2">
          <div className="h-3 w-full bg-gray-300 dark:bg-gray-600 rounded"></div>
          <div className="h-3 w-3/4 bg-gray-300 dark:bg-gray-600 rounded"></div>
        </div>
      </div>
    </Card>
  );

  const renderCompactView = () => {
    if (!organization) return null;

    return (
      <Card className="p-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <BuildingOfficeIcon className="h-5 w-5 text-blue-600" />
            <div>
              <h4 className="font-medium text-gray-900 dark:text-gray-100">{organization.name}</h4>
              <p className="text-sm text-gray-600 dark:text-gray-400">@{organization.slug}</p>
            </div>
          </div>
          
          <div className="flex items-center space-x-2">
            <span className={`px-2 py-1 rounded-full text-xs font-medium ${
              organization.isActive 
                ? 'bg-green-100 dark:bg-green-900 text-green-800 dark:text-green-200' 
                : 'bg-gray-100 dark:bg-gray-700 text-gray-800 dark:text-gray-200'
            }`}>
              {organization.isActive ? t('status.active') : t('status.inactive')}
            </span>
            
            {showEditButton && (
              <Button
                size="sm"
                variant="outline"
                onClick={() => {
                  // Navigate to organization tab
                  const url = new URL(window.location.href);
                  url.searchParams.set('tab', 'organization');
                  window.history.pushState({}, '', url.toString());
                  window.location.reload();
                }}
              >
                <EyeIcon className="h-4 w-4 mr-1" />
                {t('viewDetails')}
              </Button>
            )}
          </div>
        </div>

        {organization.description && (
          <p className="mt-2 text-sm text-gray-600 dark:text-gray-400 line-clamp-2">
            {organization.description}
          </p>
        )}

        <div className="mt-3 flex items-center space-x-3 text-xs text-gray-500 dark:text-gray-400">
          {organization.businessType && (
            <span className="bg-blue-50 dark:bg-blue-900 text-blue-700 dark:text-blue-300 px-2 py-1 rounded">
              {organization.businessType}
            </span>
          )}
          {organization.industry && (
            <span>{organization.industry}</span>
          )}
          {organization.employeeCount && (
            <span>{organization.employeeCount.toLocaleString()} nhân viên</span>
          )}
        </div>
      </Card>
    );
  };

  const renderDetailedView = () => {
    if (!organization) return null;

    return (
      <Card className="p-6">
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center space-x-3">
            <BuildingOfficeIcon className="h-6 w-6 text-blue-600" />
            <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100">
              {t('title')}
            </h3>
          </div>
          
          <div className={`px-3 py-1 rounded-full text-xs font-medium ${
            organization.isActive 
              ? 'bg-green-100 dark:bg-green-900 text-green-800 dark:text-green-200' 
              : 'bg-gray-100 dark:bg-gray-700 text-gray-800 dark:text-gray-200'
          }`}>
            {organization.isActive ? 'Hoạt động' : 'Tạm dừng'}
          </div>
        </div>

        <div className="space-y-6">
          {/* Basic Info */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <h4 className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-3">{t('basicInfo')}</h4>
              <div className="space-y-3">
                <div className="flex items-center space-x-3">
                  <BuildingOfficeIcon className="h-5 w-5 text-gray-400 dark:text-gray-500" />
                  <div>
                    <p className="font-medium text-gray-900 dark:text-gray-100">{organization.name}</p>
                    <p className="text-sm text-gray-600 dark:text-gray-400">@{organization.slug}</p>
                  </div>
                </div>

                {organization.description && (
                  <p className="text-gray-700 dark:text-gray-300 text-sm leading-relaxed">
                    {organization.description}
                  </p>
                )}

                <div className="flex items-center flex-wrap gap-2 text-sm">
                  {organization.businessType && (
                    <span className="bg-blue-100 dark:bg-blue-900 text-blue-800 dark:text-blue-200 px-2 py-1 rounded">
                      {organization.businessType}
                    </span>
                  )}
                  {organization.sizeCategory && (
                    <span className="bg-green-100 dark:bg-green-900 text-green-800 dark:text-green-200 px-2 py-1 rounded">
                      {organization.sizeCategory}
                    </span>
                  )}
                  {organization.subscription && (
                    <span className="bg-purple-100 dark:bg-purple-900 text-purple-800 dark:text-purple-200 px-2 py-1 rounded capitalize">
                      {organization.subscription}
                    </span>
                  )}
                </div>
              </div>
            </div>

            <div>
              <h4 className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-3">{t('contactInfo')}</h4>
              <div className="space-y-3">
                {organization.website && (
                  <div className="flex items-center space-x-3">
                    <GlobeAltIcon className="h-5 w-5 text-gray-400 dark:text-gray-500" />
                    <a 
                      href={organization.website} 
                      target="_blank" 
                      rel="noopener noreferrer"
                      className="text-blue-600 dark:text-blue-400 hover:underline"
                    >
                      {organization.website}
                    </a>
                  </div>
                )}

                {organization.email && (
                  <div className="flex items-center space-x-3">
                    <EnvelopeIcon className="h-5 w-5 text-gray-400 dark:text-gray-500" />
                    <a href={`mailto:${organization.email}`} className="text-blue-600 dark:text-blue-400 hover:underline">
                      {organization.email}
                    </a>
                  </div>
                )}

                {organization.phoneNumber && (
                  <div className="flex items-center space-x-3">
                    <PhoneIcon className="h-5 w-5 text-gray-400 dark:text-gray-500" />
                    <a href={`tel:${organization.phoneNumber}`} className="text-blue-600 dark:text-blue-400 hover:underline">
                      {organization.phoneNumber}
                    </a>
                  </div>
                )}

                {(organization.address || organization.city || organization.country) && (
                  <div className="flex items-center space-x-3">
                    <MapPinIcon className="h-5 w-5 text-gray-400 dark:text-gray-500" />
                    <span className="text-gray-700 dark:text-gray-300">
                      {[organization.address, organization.city, organization.country].filter(Boolean).join(', ')}
                    </span>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Business Metrics */}
          {(organization.employeeCount || organization.annualRevenue || organization.industry) && (
            <div>
              <h4 className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-3">{t('businessInfo')}</h4>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {organization.industry && (
                  <div className="text-center p-4 bg-gray-50 dark:bg-gray-800 rounded-lg">
                    <p className="text-sm text-gray-600 dark:text-gray-400">{t('fields.industry')}</p>
                    <p className="font-medium text-gray-900 dark:text-gray-100">{organization.industry}</p>
                  </div>
                )}

                {organization.employeeCount && (
                  <div className="text-center p-4 bg-gray-50 dark:bg-gray-800 rounded-lg">
                    <UserGroupIcon className="h-6 w-6 mx-auto text-blue-600 mb-1" />
                    <p className="text-sm text-gray-600 dark:text-gray-400">{t('fields.employees')}</p>
                    <p className="font-medium text-gray-900 dark:text-gray-100">{organization.employeeCount.toLocaleString()}</p>
                  </div>
                )}

                {organization.annualRevenue && (
                  <div className="text-center p-4 bg-gray-50 dark:bg-gray-800 rounded-lg">
                    <CurrencyDollarIcon className="h-6 w-6 mx-auto text-green-600 mb-1" />
                    <p className="text-sm text-gray-600 dark:text-gray-400">{t('fields.annualRevenue')}</p>
                    <p className="font-medium text-gray-900 dark:text-gray-100">
                      ${organization.annualRevenue.toLocaleString()}
                    </p>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* System Limits */}
          {(organization.maxUsers || organization.maxTeams || organization.maxProjects) && (
            <div>
              <h4 className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-3">{t('systemLimits')}</h4>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {organization.maxUsers && (
                  <div className="text-center p-3 bg-blue-50 dark:bg-blue-900 rounded-lg">
                    <p className="text-sm text-blue-600 dark:text-blue-300">{t('fields.maxUsers')}</p>
                    <p className="font-semibold text-blue-900 dark:text-blue-100">{organization.maxUsers.toLocaleString()}</p>
                  </div>
                )}

                {organization.maxTeams && (
                  <div className="text-center p-3 bg-green-50 dark:bg-green-900 rounded-lg">
                    <p className="text-sm text-green-600 dark:text-green-300">{t('fields.maxTeams')}</p>
                    <p className="font-semibold text-green-900 dark:text-green-100">{organization.maxTeams.toLocaleString()}</p>
                  </div>
                )}

                {organization.maxProjects && (
                  <div className="text-center p-3 bg-purple-50 dark:bg-purple-900 rounded-lg">
                    <p className="text-sm text-purple-600 dark:text-purple-300">{t('fields.maxProjects')}</p>
                    <p className="font-semibold text-purple-900 dark:text-purple-100">{organization.maxProjects.toLocaleString()}</p>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Footer */}
          <div className="flex items-center justify-between pt-4 border-t">
            <div className="text-sm text-gray-500 dark:text-gray-400">
              {t('lastUpdated')}: {new Date(organization.updatedAt).toLocaleDateString('vi-VN')}
            </div>

            {showEditButton && (
              <Button
                variant="outline"
                onClick={() => {
                  // Navigate to organization tab
                  const url = new URL(window.location.href);
                  url.searchParams.set('tab', 'organization');
                  window.history.pushState({}, '', url.toString());
                  window.location.reload();
                }}
              >
                <PencilIcon className="h-4 w-4 mr-2" />
                {t('manageOrganization')}
              </Button>
            )}
          </div>
        </div>
      </Card>
    );
  };

  // ============================================================================
  // MAIN RENDER
  // ============================================================================

  if (loading) {
    return (
      <div className={className}>
        {renderLoadingState()}
      </div>
    );
  }

  if (error) {
    return (
      <div className={className}>
        <Card className="p-4 border-red-200 dark:border-red-800 bg-red-50 dark:bg-red-900">
          <div className="flex items-center space-x-2 text-red-800 dark:text-red-200">
            <ExclamationTriangleIcon className="h-5 w-5" />
            <span className="text-sm">{error}</span>
          </div>
        </Card>
      </div>
    );
  }

  if (!organization) {
    return null; // Don't show anything if user doesn't have organization
  }

  return (
    <div className={className}>
      {compact ? renderCompactView() : renderDetailedView()}
    </div>
  );
};

export default OrganizationDetails;