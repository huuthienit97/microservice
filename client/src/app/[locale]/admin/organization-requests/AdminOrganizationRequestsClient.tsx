// ============================================================================
// ADMIN ORGANIZATION REQUESTS COMPONENT
// ============================================================================

'use client';

import React, { useState, useEffect } from 'react';
import { useTranslations } from 'next-intl';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { ThemeSwitcher } from '@/components/ui/ThemeSwitcher';
import { LanguageSwitcher } from '@/components/ui/LanguageSwitcher';
import { 
  ClockIcon,
  CheckCircleIcon,
  XCircleIcon,
  InformationCircleIcon,
  EyeIcon,
  UserIcon,
  BuildingOfficeIcon,
  CalendarIcon,
  CurrencyDollarIcon,
  UserGroupIcon
} from '@heroicons/react/24/outline';
import { organizationService, OrganizationRequest, getStatusColor, getStatusLabel, formatCurrency, formatEmployeeCount } from '@/lib/organization.service';
import OrganizationRequestReviewModal from '@/components/admin/OrganizationRequestReviewModal';

// ============================================================================
// TYPES
// ============================================================================

interface AdminOrganizationRequestsProps {
  className?: string;
}

// ============================================================================
// MAIN COMPONENT
// ============================================================================

const AdminOrganizationRequestsClient: React.FC<AdminOrganizationRequestsProps> = ({ className = '' }) => {
  const t = useTranslations('AdminOrganizationRequests');
  const [requests, setRequests] = useState<OrganizationRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedRequest, setSelectedRequest] = useState<OrganizationRequest | null>(null);
  const [showReviewModal, setShowReviewModal] = useState(false);
  
  // Filters
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [typeFilter, setTypeFilter] = useState<string>('all');
  const [searchTerm, setSearchTerm] = useState('');

  // ============================================================================
  // DATA FETCHING
  // ============================================================================

  const fetchRequests = async () => {
    try {
      setLoading(true);
      setError(null);
      const response = await organizationService.getAdminRequests();
      
      if (response.success && Array.isArray(response.data)) {
        setRequests(response.data);
      } else {
        console.warn('Admin requests API response is not valid:', response);
        setRequests([]);
        setError(t('messages.invalidData'));
      }
    } catch (error) {
      console.error('Error fetching admin organization requests:', error);
      setRequests([]);
      
      const errorMessage = error instanceof Error ? error.message : 'Có lỗi xảy ra khi tải dữ liệu';
      
      if (errorMessage.includes('Invalid or expired token') || errorMessage.includes('401')) {
        setError(t('messages.expiredSession'));
      } else if (errorMessage.includes('403') || errorMessage.includes('Forbidden')) {
        setError(t('messages.noPermission'));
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
  // FILTERING
  // ============================================================================

  const filteredRequests = requests.filter(request => {
    const matchesStatus = statusFilter === 'all' || request.status === statusFilter;
    const matchesType = typeFilter === 'all' || request.requestType === typeFilter;
    const matchesSearch = !searchTerm || 
      request.organizationData.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      request.organizationData.industry?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      request.businessType.toLowerCase().includes(searchTerm.toLowerCase());
    
    return matchesStatus && matchesType && matchesSearch;
  });

  // ============================================================================
  // EVENT HANDLERS
  // ============================================================================

  const handleViewRequest = (request: OrganizationRequest) => {
    setSelectedRequest(request);
    setShowReviewModal(true);
  };

  const handleRequestUpdate = () => {
    setShowReviewModal(false);
    setSelectedRequest(null);
    fetchRequests(); // Refresh list
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'pending':
        return <ClockIcon className="w-5 h-5 text-yellow-600 dark:text-yellow-400" />;
      case 'approved':
        return <CheckCircleIcon className="w-5 h-5 text-green-600 dark:text-green-400" />;
      case 'rejected':
        return <XCircleIcon className="w-5 h-5 text-red-600 dark:text-red-400" />;
      case 'more_info_required':
        return <InformationCircleIcon className="w-5 h-5 text-blue-600 dark:text-blue-400" />;
      default:
        return <ClockIcon className="w-5 h-5 text-gray-600 dark:text-gray-400" />;
    }
  };

  const getPriorityColor = (request: OrganizationRequest) => {
    const daysOld = Math.floor(
      (new Date().getTime() - new Date(request.createdAt).getTime()) / (1000 * 60 * 60 * 24)
    );

    if (daysOld >= 7) return 'border-l-red-500 dark:border-l-red-400 bg-red-50 dark:bg-red-900/20';
    if (daysOld >= 3) return 'border-l-yellow-500 dark:border-l-yellow-400 bg-yellow-50 dark:bg-yellow-900/20';
    return 'border-l-green-500 dark:border-l-green-400 bg-green-50 dark:bg-green-900/20';
  };

  // ============================================================================
  // RENDER FUNCTIONS
  // ============================================================================

  const renderStats = () => {
    const stats = {
      total: requests.length,
      newRequests: requests.filter(r => r.requestType === 'new').length,
      modifyRequests: requests.filter(r => r.requestType === 'modify').length,
      pending: requests.filter(r => r.status === 'pending').length,
      approved: requests.filter(r => r.status === 'approved').length,
      rejected: requests.filter(r => r.status === 'rejected').length,
      needsInfo: requests.filter(r => r.status === 'more_info_required').length,
    };

    return (
      <div className="space-y-6 mb-6">
        {/* Request Type Stats */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <Card className="p-4 text-center">
            <div className="text-2xl font-bold text-gray-900 dark:text-gray-100">{stats.total}</div>
            <div className="text-sm text-gray-600 dark:text-gray-400">{t('stats.totalRequests')}</div>
          </Card>
          <Card className="p-4 text-center border-blue-200 dark:border-blue-700 bg-blue-50 dark:bg-blue-900/20">
            <div className="text-2xl font-bold text-blue-600 dark:text-blue-400">{stats.newRequests}</div>
            <div className="text-sm text-gray-600 dark:text-gray-400">{t('stats.newRequests')}</div>
          </Card>
          <Card className="p-4 text-center border-purple-200 dark:border-purple-700 bg-purple-50 dark:bg-purple-900/20">
            <div className="text-2xl font-bold text-purple-600 dark:text-purple-400">{stats.modifyRequests}</div>
            <div className="text-sm text-gray-600 dark:text-gray-400">{t('stats.modifyRequests')}</div>
          </Card>
        </div>

        {/* Status Stats */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <Card className="p-4 text-center">
            <div className="text-2xl font-bold text-yellow-600 dark:text-yellow-400">{stats.pending}</div>
            <div className="text-sm text-gray-600 dark:text-gray-400">{t('stats.pending')}</div>
          </Card>
          <Card className="p-4 text-center">
            <div className="text-2xl font-bold text-green-600 dark:text-green-400">{stats.approved}</div>
            <div className="text-sm text-gray-600 dark:text-gray-400">{t('stats.approved')}</div>
          </Card>
          <Card className="p-4 text-center">
            <div className="text-2xl font-bold text-red-600 dark:text-red-400">{stats.rejected}</div>
            <div className="text-sm text-gray-600 dark:text-gray-400">{t('stats.rejected')}</div>
          </Card>
          <Card className="p-4 text-center">
            <div className="text-2xl font-bold text-blue-600 dark:text-blue-400">{stats.needsInfo}</div>
            <div className="text-sm text-gray-600 dark:text-gray-400">{t('stats.needsInfo')}</div>
          </Card>
        </div>
      </div>
    );
  };

  const renderFilters = () => (
    <Card className="p-4 mb-6">
      <div className="flex flex-col md:flex-row gap-4">
        <div className="flex-1">
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
            {t('filters.search')}
          </label>
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder={t('filters.searchPlaceholder')}
            className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>

        <div className="w-full md:w-48">
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
            {t('filters.requestType')}
          </label>
          <select
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value)}
            className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            <option value="all">{t('filters.all')}</option>
            <option value="new">{t('filters.new')}</option>
            <option value="modify">{t('filters.modify')}</option>
          </select>
        </div>

        <div className="w-full md:w-48">
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
            {t('filters.status')}
          </label>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            <option value="all">{t('filters.all')}</option>
            <option value="pending">{t('filters.pending')}</option>
            <option value="approved">{t('filters.approved')}</option>
            <option value="rejected">{t('filters.rejected')}</option>
            <option value="more_info_required">{t('filters.moreInfoRequired')}</option>
          </select>
        </div>
      </div>
    </Card>
  );

  const renderRequestCard = (request: OrganizationRequest) => (
    <Card key={request.id} className={`p-6 border-l-4 ${getPriorityColor(request)} hover:shadow-md transition-shadow`}>
      <div className="flex items-start justify-between">
        <div className="flex-1">
          {/* Header */}
          <div className="flex items-center space-x-3 mb-3">
            {getStatusIcon(request.status)}
            <div className="flex-1">
              <div className="flex items-center space-x-2 mb-1">
                <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100">
                  {request.organizationData.name}
                </h3>
                <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                  request.requestType === 'modify'
                    ? 'bg-purple-100 text-purple-800 dark:bg-purple-900/30 dark:text-purple-300'
                    : 'bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-300'
                }`}>
                  {t(`requestTypes.${request.requestType}`)}
                </span>
              </div>
              <p className="text-sm text-gray-600 dark:text-gray-400">
                {t('labels.requestId')}: {request.id}
              </p>
            </div>
          </div>

          {/* Basic Info */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4">
            <div className="flex items-center space-x-2">
              <BuildingOfficeIcon className="h-4 w-4 text-gray-400 dark:text-gray-500" />
              <span className="text-sm text-gray-600 dark:text-gray-400">
                {request.businessType} • {request.organizationData.industry}
              </span>
            </div>

            <div className="flex items-center space-x-2">
              <UserGroupIcon className="h-4 w-4 text-gray-400 dark:text-gray-500" />
              <span className="text-sm text-gray-600 dark:text-gray-400">
                {formatEmployeeCount(request.organizationData.employeeCount || 0)} {t('labels.employeeCount')} •
                {request.expectedUsers} {t('labels.expectedUsers')}
              </span>
            </div>

            <div className="flex items-center space-x-2">
              <CalendarIcon className="h-4 w-4 text-gray-400 dark:text-gray-500" />
              <span className="text-sm text-gray-600 dark:text-gray-400">
                {t('labels.createdAt')}: {new Date(request.createdAt).toLocaleDateString('vi-VN')}
              </span>
            </div>
          </div>

          {/* Business Info */}
          <div className="text-sm text-gray-700 dark:text-gray-300 mb-3">
            <p className="line-clamp-2">{request.organizationData.description}</p>
          </div>

          {/* Requester Info */}
          <div className="flex items-center space-x-2 text-sm text-gray-600 dark:text-gray-400">
            <UserIcon className="h-4 w-4 text-gray-400 dark:text-gray-500" />
            <span>
              {t('labels.requester')}: {request.requester?.displayName ||
                `${request.requester?.firstName} ${request.requester?.lastName}`.trim() ||
                'N/A'}
            </span>
          </div>

          {/* Review Info */}
          {request.reviewNotes && (
            <div className="mt-3 p-3 bg-gray-100 dark:bg-gray-800 rounded-md">
              <p className="text-sm text-gray-700 dark:text-gray-300">
                <strong>{t('labels.reviewNotes')}:</strong> {request.reviewNotes}
              </p>
              {request.reviewedAt && (
                <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                  {t('labels.reviewedAt')}: {new Date(request.reviewedAt).toLocaleString('vi-VN')}
                </p>
              )}
            </div>
          )}
        </div>

        {/* Actions */}
        <div className="flex flex-col space-y-2 ml-4">
          <span className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-medium ${getStatusColor(request.status)}`}>
            {t(`status.${request.status}`)}
          </span>

          <Button
            variant="outline"
            size="sm"
            onClick={() => handleViewRequest(request)}
            className="w-full"
          >
            <EyeIcon className="h-4 w-4 mr-1" />
            {t('actions.viewDetails')}
          </Button>
        </div>
      </div>
    </Card>
  );

  const renderEmptyState = () => (
    <Card className="p-12 text-center">
      <BuildingOfficeIcon className="mx-auto h-12 w-12 text-gray-400 dark:text-gray-500" />
      <h3 className="mt-2 text-sm font-medium text-gray-900 dark:text-gray-100">
        {t('messages.noRequests')}
      </h3>
      <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
        {statusFilter === 'all'
          ? t('messages.noRequestsGeneral')
          : `${t('messages.noRequestsFiltered')} "${t(`status.${statusFilter}`)}".`
        }
      </p>
    </Card>
  );

  const renderErrorState = () => {
    const isAuthError = error?.includes(t('messages.expiredSession')) || error?.includes(t('messages.noPermission'));

    return (
      <Card className="p-12 text-center">
        <XCircleIcon className="mx-auto h-12 w-12 text-red-400 dark:text-red-500" />
        <h3 className="mt-2 text-sm font-medium text-gray-900 dark:text-gray-100">
          {isAuthError ? t('messages.expiredSession') : t('messages.loadError')}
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
      </Card>
    );
  };

  // ============================================================================
  // MAIN RENDER
  // ============================================================================

  if (loading) {
    return (
      <div className={className}>
        <Card className="p-12 text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 dark:border-blue-400 mx-auto"></div>
          <p className="mt-2 text-sm text-gray-600 dark:text-gray-400">{t('loading.loadingRequests')}</p>
        </Card>
      </div>
    );
  }

  if (error) {
    return (
      <div className={className}>
        {renderErrorState()}
      </div>
    );
  }

  return (
    <div className={className}>
      {/* Header */}
      <div className="bg-white dark:bg-gray-800 shadow border-b border-gray-200 dark:border-gray-700">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center py-6">
            <div className="flex items-center">
              <BuildingOfficeIcon className="h-6 w-6 text-blue-600 dark:text-blue-400 mr-2" />
              <h1 className="text-2xl font-bold text-gray-900 dark:text-gray-100">{t('title')}</h1>
            </div>
            <div className="flex items-center space-x-4">
              {/* Theme and Language Switchers */}
              <ThemeSwitcher />
              <LanguageSwitcher />
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
        <div className="mb-6">
          <p className="text-gray-600 dark:text-gray-400">
            {t('description')}
          </p>
        </div>

      {/* Stats */}
      {renderStats()}

      {/* Filters */}
      {renderFilters()}

        {/* Requests List */}
        <div className="space-y-4">
          {filteredRequests.length === 0 ? (
            renderEmptyState()
          ) : (
            filteredRequests.map(renderRequestCard)
          )}
        </div>

        {/* Review Modal */}
        {showReviewModal && selectedRequest && (
          <OrganizationRequestReviewModal
            request={selectedRequest}
            onClose={() => {
              setShowReviewModal(false);
              setSelectedRequest(null);
            }}
            onUpdate={handleRequestUpdate}
          />
        )}
      </div>
    </div>
  );
};

export { AdminOrganizationRequestsClient };