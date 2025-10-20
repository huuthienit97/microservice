// ============================================================================
// ORGANIZATION MANAGEMENT COMPONENT
// ============================================================================

'use client';

import React, { useState, useEffect } from 'react';
import { useTranslations } from 'next-intl';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { 
  PlusIcon,
  BuildingOfficeIcon,
  ClockIcon,
  CheckCircleIcon,
  XCircleIcon,
  InformationCircleIcon
} from '@heroicons/react/24/outline';
import { organizationService, OrganizationRequest, getStatusColor, getStatusLabel } from '@/lib/organization.service';
import OrganizationRequestForm from './OrganizationRequestForm';
import OrganizationRequestDetail from './OrganizationRequestDetail';
import BusinessInfo from '../../app/[locale]/profile/components/BusinessInfo';

// ============================================================================
// MAIN ORGANIZATION MANAGEMENT COMPONENT
// ============================================================================

const OrganizationManagement: React.FC = () => {
  const t = useTranslations('Organization');
  const [requests, setRequests] = useState<OrganizationRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [selectedRequest, setSelectedRequest] = useState<OrganizationRequest | null>(null);
  const [showDetail, setShowDetail] = useState(false);

  // ============================================================================
  // DATA FETCHING
  // ============================================================================

  const fetchRequests = async () => {
    try {
      setLoading(true);
      setError(null);
      const response = await organizationService.getUserRequests();
      if (response.success && Array.isArray(response.data)) {
        setRequests(response.data);
      } else {
        console.warn('API response data is not an array:', response);
        setRequests([]);
        setError(t('messages.invalidData'));
      }
    } catch (error) {
      console.error('Error fetching organization requests:', error);
      setRequests([]); // Ensure requests is always an array
      
      const errorMessage = error instanceof Error ? error.message : t('messages.loadError');
      
      // Handle authentication errors specifically
      if (errorMessage.includes('Invalid or expired token') || errorMessage.includes('401')) {
        setError(t('messages.sessionExpired'));
      } else {
        setError(errorMessage);
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchRequests();
  }, []);

  // ============================================================================
  // EVENT HANDLERS
  // ============================================================================

  const handleCreateSuccess = () => {
    setShowCreateForm(false);
    fetchRequests(); // Refresh list
  };

  const handleViewDetail = (request: OrganizationRequest) => {
    setSelectedRequest(request);
    setShowDetail(true);
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'pending':
        return <ClockIcon className="w-5 h-5 text-yellow-600" />;
      case 'approved':
        return <CheckCircleIcon className="w-5 h-5 text-green-600" />;
      case 'rejected':
        return <XCircleIcon className="w-5 h-5 text-red-600" />;
      case 'more_info_required':
        return <InformationCircleIcon className="w-5 h-5 text-blue-600" />;
      default:
        return <ClockIcon className="w-5 h-5 text-gray-600 dark:text-gray-400" />;
    }
  };

  // ============================================================================
  // RENDER FUNCTIONS
  // ============================================================================

  const renderEmptyState = () => (
    <div className="text-center py-12">
      <BuildingOfficeIcon className="mx-auto h-12 w-12 text-gray-400 dark:text-gray-500" />
      <h3 className="mt-2 text-sm font-medium text-gray-900 dark:text-gray-100">
        {t('empty.title')}
      </h3>
      <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
        {t('empty.description')}
      </p>
      <div className="mt-6">
        <Button
          onClick={() => setShowCreateForm(true)}
          className="inline-flex items-center"
        >
          <PlusIcon className="w-5 h-5 mr-2" />
          {t('actions.createRequest')}
        </Button>
      </div>
    </div>
  );

  const renderRequestsList = () => (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex justify-between items-center">
        <h3 className="text-lg font-medium text-gray-900 dark:text-gray-100">
          {t('list.title')} ({Array.isArray(requests) ? requests.length : 0})
        </h3>
        <Button
          onClick={() => setShowCreateForm(true)}
          className="inline-flex items-center"
        >
          <PlusIcon className="w-5 h-5 mr-2" />
          {t('actions.createRequest')}
        </Button>
      </div>

      {/* Requests List */}
      <div className="space-y-3">
        {Array.isArray(requests) && requests.map((request) => (
          <Card key={request.id} className="p-4 hover:shadow-md transition-shadow">
            <div className="flex items-center justify-between">
              <div className="flex-1">
                <div className="flex items-center space-x-3">
                  {getStatusIcon(request.status)}
                  <div>
                    <h4 className="text-sm font-medium text-gray-900 dark:text-gray-100">
                      {request.organizationData.name}
                    </h4>
                    <p className="text-xs text-gray-500 dark:text-gray-400">
                      {t('list.businessType')}: {request.businessType} • 
                      {t('list.createdAt')}: {new Date(request.createdAt).toLocaleDateString('vi-VN')}
                    </p>
                  </div>
                </div>

                {request.reviewNotes && (
                  <div className="mt-2 text-xs text-gray-600 dark:text-gray-400 bg-gray-50 dark:bg-gray-800 p-2 rounded">
                    <strong>{t('list.adminNote')}:</strong> {request.reviewNotes}
                  </div>
                )}
              </div>

              <div className="flex items-center space-x-3">
                <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${getStatusColor(request.status)}`}>
                  {getStatusLabel(request.status)}
                </span>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => handleViewDetail(request)}
                >
                  {t('actions.viewDetail')}
                </Button>
              </div>
            </div>
          </Card>
        ))}
      </div>
    </div>
  );

  // ============================================================================
  // LOADING & ERROR STATES
  // ============================================================================

  if (loading) {
    return (
      <Card className="p-6">
        <div className="flex items-center justify-center py-12">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
          <span className="ml-2 text-gray-600 dark:text-gray-400">{t('messages.loading')}</span>
        </div>
      </Card>
    );
  }

  if (error && (!Array.isArray(requests) || requests.length === 0)) {
    const isAuthError = error.includes(t('messages.sessionExpired'));
    
    return (
      <Card className="p-6">
        <div className="text-center py-12">
          <XCircleIcon className="mx-auto h-12 w-12 text-red-400" />
          <h3 className="mt-2 text-sm font-medium text-gray-900 dark:text-gray-100">
            {isAuthError ? t('messages.loginRequired') : t('messages.loadDataError')}
          </h3>
          <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">{error}</p>
          <div className="mt-6">
            {isAuthError ? (
              <Button 
                onClick={() => window.location.href = '/en/auth/login'}
                className="bg-blue-600 hover:bg-blue-700"
              >
                {t('actions.loginAgain')}
              </Button>
            ) : (
              <Button onClick={fetchRequests} variant="outline">
                {t('actions.tryAgain')}
              </Button>
            )}
          </div>
        </div>
      </Card>
    );
  }

  // ============================================================================
  // MAIN RENDER
  // ============================================================================

  return (
    <Card className="p-6">
      <div className="mb-6">
        <h2 className="text-xl font-semibold text-gray-900 dark:text-gray-100 mb-2">
          {t('title')}
        </h2>
        <p className="text-gray-600 dark:text-gray-400">
          {t('description')}
        </p>
      </div>

      {/* Business Information */}
      <div className="mb-8">
        <BusinessInfo />
      </div>

      {/* Organization Requests */}
      <div className="border-t pt-6">
        <h3 className="text-lg font-medium text-gray-900 dark:text-gray-100 mb-4">
          {t('title')}
        </h3>
        {!Array.isArray(requests) || requests.length === 0 ? renderEmptyState() : renderRequestsList()}
      </div>

      {/* Create Form Modal */}
      {showCreateForm && (
        <OrganizationRequestForm
          onClose={() => setShowCreateForm(false)}
          onSuccess={handleCreateSuccess}
        />
      )}

      {/* Detail Modal */}
      {showDetail && selectedRequest && (
        <OrganizationRequestDetail
          request={selectedRequest}
          onClose={() => {
            setShowDetail(false);
            setSelectedRequest(null);
          }}
          onUpdate={fetchRequests}
        />
      )}
    </Card>
  );
};

export default OrganizationManagement;