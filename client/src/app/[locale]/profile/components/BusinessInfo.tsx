// ============================================================================
// BUSINESS INFO COMPONENT - ORGANIZATION DETAILS IN PROFILE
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
  ClockIcon
} from '@heroicons/react/24/outline';
import { useAuth } from '@/contexts/AuthContext';
import OrganizationEditForm from '@/components/organization/OrganizationEditForm';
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
  createdAt: string;
  updatedAt: string;
}

interface ModificationRequest {
  id: string;
  status: string;
  requestType: string;
  businessJustification: string;
  reviewNotes?: string;
  createdAt: string;
  reviewedAt?: string;
}

interface BusinessInfoProps {
  className?: string;
}

// ============================================================================
// MAIN COMPONENT
// ============================================================================

const BusinessInfo: React.FC<BusinessInfoProps> = ({ className = '' }) => {
  const { user } = useAuth();
  const t = useTranslations('Profile.business');
  const [organization, setOrganization] = useState<Organization | null>(null);
  const [modificationRequest, setModificationRequest] = useState<ModificationRequest | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showEditForm, setShowEditForm] = useState(false);

  // ============================================================================
  // DATA FETCHING
  // ============================================================================

  const fetchOrganizationData = async () => {
    try {
      setLoading(true);
      setError(null);

      // Fetch user's organization info using service
      const orgResult = await organizationService.getCurrentUserOrganization();
      
      if (orgResult.success && orgResult.data) {
        setOrganization(orgResult.data);

        // Check for pending modification requests
        const requestResult = await organizationService.getUserRequests();
        if (requestResult.success && Array.isArray(requestResult.data)) {
          const pendingModify = requestResult.data.find(
            (req: ModificationRequest) => 
              req.requestType === 'modify' && req.status === 'pending'
          );
          setModificationRequest(pendingModify || null);
        }
      } else if (orgResult.error) {
        setError(orgResult.error);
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
    }
  }, [user]);

  // ============================================================================
  // RENDER FUNCTIONS
  // ============================================================================

  const renderLoadingState = () => (
    <Card className="p-6">
      <div className="animate-pulse">
        <div className="flex items-center space-x-3 mb-4">
          <div className="h-6 w-6 bg-gray-300 dark:bg-gray-600 rounded"></div>
          <div className="h-4 w-32 bg-gray-300 dark:bg-gray-600 rounded"></div>
        </div>
        <div className="space-y-3">
          <div className="h-3 w-full bg-gray-300 dark:bg-gray-600 rounded"></div>
          <div className="h-3 w-3/4 bg-gray-300 dark:bg-gray-600 rounded"></div>
          <div className="h-3 w-1/2 bg-gray-300 dark:bg-gray-600 rounded"></div>
        </div>
      </div>
    </Card>
  );

  const renderNoOrganization = () => (
    <Card className="p-8 text-center">
      <BuildingOfficeIcon className="mx-auto h-12 w-12 text-gray-400 dark:text-gray-500 mb-4" />
      <h3 className="text-lg font-medium text-gray-900 dark:text-gray-100 mb-2">
        {t('noOrganization.title')}
      </h3>
      <p className="text-gray-600 dark:text-gray-400 mb-6">
        {t('noOrganization.description')}
      </p>
      <Button
        onClick={() => {/* Navigate to organization request */}}
        className="bg-blue-600 hover:bg-blue-700 dark:bg-blue-500 dark:hover:bg-blue-600"
      >
        {t('noOrganization.createRequest')}
      </Button>
    </Card>
  );

  const renderModificationStatus = () => {
    if (!modificationRequest) return null;

    const statusConfig = {
      pending: {
        icon: ClockIcon,
        color: 'text-yellow-600 dark:text-yellow-300 bg-yellow-50 dark:bg-yellow-900 border-yellow-200 dark:border-yellow-800',
        text: t('status.pending')
      },
      approved: {
        icon: CheckCircleIcon,
        color: 'text-green-600 dark:text-green-300 bg-green-50 dark:bg-green-900 border-green-200 dark:border-green-800',
        text: t('status.approved')
      },
      rejected: {
        icon: ExclamationTriangleIcon,
        color: 'text-red-600 dark:text-red-300 bg-red-50 dark:bg-red-900 border-red-200 dark:border-red-800',
        text: t('status.rejected')
      }
    };

    const config = statusConfig[modificationRequest.status as keyof typeof statusConfig];
    if (!config) return null;

    const Icon = config.icon;

    return (
      <div className={`p-4 rounded-lg border ${config.color} mb-6`}>
        <div className="flex items-center space-x-3">
          <Icon className="h-5 w-5" />
          <div>
            <p className="font-medium">{t('modificationRequest')}</p>
            <p className="text-sm opacity-90">
              {config.text} • {new Date(modificationRequest.createdAt).toLocaleDateString('vi-VN')}
            </p>
            {modificationRequest.reviewNotes && (
              <p className="text-sm mt-1 opacity-75">
                {t('fields.adminNote')}: {modificationRequest.reviewNotes}
              </p>
            )}
          </div>
        </div>
      </div>
    );
  };

  const renderOrganizationInfo = () => {
    if (!organization) return null;

    return (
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

              <div className="flex items-center space-x-4 text-sm text-gray-600 dark:text-gray-400">
                <span className="bg-blue-100 dark:bg-blue-900 text-blue-800 dark:text-blue-200 px-2 py-1 rounded">
                  {organization.businessType}
                </span>
                <span className="bg-green-100 dark:bg-green-900 text-green-800 dark:text-green-200 px-2 py-1 rounded">
                  {organization.sizeCategory}
                </span>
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

        {/* Actions */}
        <div className="flex items-center justify-between pt-4 border-t border-gray-200 dark:border-gray-700">
          <div className="text-sm text-gray-500 dark:text-gray-400">
            {t('lastUpdated')}: {new Date(organization.updatedAt).toLocaleDateString('vi-VN')}
          </div>

          {!modificationRequest && (
            <Button
              onClick={() => setShowEditForm(true)}
              variant="outline"
              className="flex items-center space-x-2"
            >
              <PencilIcon className="h-4 w-4" />
              <span>{t('editInfo')}</span>
            </Button>
          )}
        </div>
      </div>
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
        <Card className="p-6 border-red-200 dark:border-red-800 bg-red-50 dark:bg-red-900">
          <div className="flex items-center space-x-2 text-red-800 dark:text-red-200">
            <ExclamationTriangleIcon className="h-5 w-5" />
            <span>{error}</span>
          </div>
        </Card>
      </div>
    );
  }

  if (!organization) {
    return (
      <div className={className}>
        {renderNoOrganization()}
      </div>
    );
  }

  return (
    <div className={className}>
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
            {organization.isActive ? t('status.active') : t('status.inactive')}
          </div>
        </div>

        {renderModificationStatus()}
        {renderOrganizationInfo()}
      </Card>

      {/* Edit Form Modal */}
      {showEditForm && organization && (
        <OrganizationEditForm
          organization={organization}
          onClose={() => setShowEditForm(false)}
          onSuccess={() => {
            setShowEditForm(false);
            fetchOrganizationData(); // Refresh data
          }}
        />
      )}
    </div>
  );
};

export default BusinessInfo;