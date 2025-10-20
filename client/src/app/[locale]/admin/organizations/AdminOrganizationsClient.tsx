'use client';

import { useState, useEffect } from 'react';
import { userService } from '@/lib/user.service';
import { CreateOrganizationModal } from '@/components/admin/CreateOrganizationModal';
import { EditOrganizationModal } from '@/components/admin/EditOrganizationModal';
import { ViewOrganizationModal } from '@/components/admin/ViewOrganizationModal';
import { PlusIcon, PencilIcon, EyeIcon, TrashIcon, UsersIcon } from '@heroicons/react/24/outline';
import { ThemeSwitcher } from '@/components/ui/ThemeSwitcher';
import { LanguageSwitcher } from '@/components/ui/LanguageSwitcher';
import { useTranslations } from 'next-intl';

interface Organization {
  id: string;
  name: string;
  slug: string;
  description?: string;
  subscription: string;
  memberCount: number;
  roleAssignmentCount: number;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

interface OrganizationsResponse {
  organizations: Organization[];
  pagination: {
    total: number;
    limit: number;
    offset: number;
    hasMore: boolean;
  };
}

export function AdminOrganizationsClient({ params }: { params: Promise<{ locale: string }> }) {
  const t = useTranslations('AdminOrganizations');
  const [organizations, setOrganizations] = useState<Organization[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [pagination, setPagination] = useState({
    total: 0,
    limit: 20,
    offset: 0,
    hasMore: false
  });

  // Modal states
  const [createModalOpen, setCreateModalOpen] = useState(false);
  const [editModalOpen, setEditModalOpen] = useState(false);
  const [viewModalOpen, setViewModalOpen] = useState(false);
  const [selectedOrganization, setSelectedOrganization] = useState<Organization | null>(null);

  // Search and filters
  const [search, setSearch] = useState('');
  const [subscriptionFilter, setSubscriptionFilter] = useState<string>('');

  const fetchOrganizations = async (offset = 0, limit = 20) => {
    try {
      setLoading(true);
      setError(null);

      const params = new URLSearchParams({
        limit: limit.toString(),
        offset: offset.toString(),
        ...(search && { search }),
        ...(subscriptionFilter && { subscription: subscriptionFilter })
      });

      const response = await userService.adminGetOrganizations(params.toString());
      
      setOrganizations(response.organizations);
      setPagination(response.pagination);
    } catch (err: any) {
      console.error('Failed to fetch organizations:', err);
      setError(err.message || t('messages.loadError'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchOrganizations();
  }, [search, subscriptionFilter]);

  const handleCreateSuccess = (organization: Organization) => {
    setOrganizations(prev => [organization, ...prev]);
    setCreateModalOpen(false);
  };

  const handleEditSuccess = (updatedOrganization: Organization) => {
    setOrganizations(prev => 
      prev.map(org => 
        org.id === updatedOrganization.id ? updatedOrganization : org
      )
    );
    setEditModalOpen(false);
    setSelectedOrganization(null);
  };

  const handleDeleteOrganization = async (organizationId: string) => {
    if (!confirm(t('messages.deleteConfirm'))) {
      return;
    }

    try {
      await userService.adminDeleteOrganization(organizationId);
      setOrganizations(prev => prev.filter(org => org.id !== organizationId));
    } catch (err: any) {
      console.error('Failed to delete organization:', err);
      alert(err.message || t('messages.deleteError'));
    }
  };

  const getSubscriptionBadge = (subscription: string) => {
    const colors = {
      free: 'bg-gray-100 text-gray-800 dark:bg-gray-900/30 dark:text-gray-300',
      basic: 'bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-300',
      premium: 'bg-purple-100 text-purple-800 dark:bg-purple-900/30 dark:text-purple-300',
      enterprise: 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-300'
    };

    return (
      <span className={`px-2 py-1 text-xs font-medium rounded-full ${colors[subscription as keyof typeof colors] || colors.free}`}>
        {subscription.charAt(0).toUpperCase() + subscription.slice(1)}
      </span>
    );
  };

  if (loading && organizations.length === 0) {
    return (
      <div className="flex items-center justify-center h-64 bg-gray-50 dark:bg-gray-900">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 dark:border-blue-400"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-white dark:bg-gray-800 shadow border-b border-gray-200 dark:border-gray-700">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center py-6">
            <div className="flex items-center">
              <UsersIcon className="h-6 w-6 text-blue-600 dark:text-blue-400 mr-2" />
              <h1 className="text-2xl font-bold text-gray-900 dark:text-gray-100">{t('title')}</h1>
            </div>
            <div className="flex items-center space-x-4">
              {/* Theme and Language Switchers */}
              <ThemeSwitcher />
              <LanguageSwitcher />

              <button
                onClick={() => setCreateModalOpen(true)}
                className="flex items-center px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg transition-colors"
              >
                <PlusIcon className="w-5 h-5 mr-2" />
                {t('actions.createOrganization')}
              </button>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="py-6">

          {/* Filters */}
          <div className="bg-white dark:bg-gray-800 p-4 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700">
            <div className="flex flex-col sm:flex-row gap-4">
              <div className="flex-1">
                <input
                  type="text"
                  placeholder={t('filters.search')}
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100 focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />
              </div>
              <select
                value={subscriptionFilter}
                onChange={(e) => setSubscriptionFilter(e.target.value)}
                className="px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100 focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              >
                <option value="">{t('filters.all')}</option>
                <option value="free">{t('status.free')}</option>
                <option value="basic">{t('status.basic')}</option>
                <option value="premium">{t('status.premium')}</option>
                <option value="enterprise">{t('status.enterprise')}</option>
              </select>
            </div>
          </div>

              {/* Organizations List */}
          {error ? (
            <div className="bg-red-50 dark:bg-red-900/30 border border-red-200 dark:border-red-700 rounded-lg p-4">
              <p className="text-red-800 dark:text-red-200">{error}</p>
              <button
                onClick={() => fetchOrganizations()}
                className="mt-2 text-red-600 dark:text-red-400 hover:text-red-800 dark:hover:text-red-300 font-medium"
              >
                {t('messages.tryAgain')}
              </button>
            </div>
          ) : (
            <div className="bg-white dark:bg-gray-800 shadow-sm rounded-lg overflow-hidden">
              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700">
                  <thead className="bg-gray-50 dark:bg-gray-700">
                    <tr>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                        {t('table.organization')}
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                        {t('table.subscription')}
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                        {t('table.members')}
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                        {t('table.status')}
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                        {t('table.createdAt')}
                      </th>
                      <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                        {t('table.actions')}
                      </th>
                    </tr>
                  </thead>
                  <tbody className="bg-white dark:bg-gray-800 divide-y divide-gray-200 dark:divide-gray-700">
                    {organizations.map((org) => (
                      <tr key={org.id} className="hover:bg-gray-50 dark:hover:bg-gray-700">
                        <td className="px-6 py-4 whitespace-nowrap">
                          <div>
                            <div className="text-sm font-medium text-gray-900 dark:text-gray-100">
                              {org.name}
                            </div>
                            <div className="text-sm text-gray-500 dark:text-gray-400">
                              {org.slug}
                            </div>
                            {org.description && (
                              <div className="text-xs text-gray-400 dark:text-gray-500 mt-1 max-w-xs truncate">
                                {org.description}
                              </div>
                            )}
                          </div>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          {getSubscriptionBadge(org.subscription)}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <div className="flex items-center text-sm text-gray-900 dark:text-gray-100">
                            <UsersIcon className="w-4 h-4 mr-1 text-gray-400 dark:text-gray-500" />
                            {org.memberCount}
                          </div>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <span className={`px-2 py-1 text-xs font-medium rounded-full ${
                            org.isActive
                              ? 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-300'
                              : 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-300'
                          }`}>
                            {org.isActive ? t('status.active') : t('status.inactive')}
                          </span>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 dark:text-gray-400">
                          {new Date(org.createdAt).toLocaleDateString('vi-VN')}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                          <div className="flex items-center justify-end space-x-2">
                            <button
                              onClick={() => {
                                setSelectedOrganization(org);
                                setViewModalOpen(true);
                              }}
                              className="text-blue-600 dark:text-blue-400 hover:text-blue-900 dark:hover:text-blue-300 p-1"
                              title={t('actions.viewDetails')}
                            >
                              <EyeIcon className="w-4 h-4" />
                            </button>
                            <button
                              onClick={() => {
                                setSelectedOrganization(org);
                                setEditModalOpen(true);
                              }}
                              className="text-indigo-600 dark:text-indigo-400 hover:text-indigo-900 dark:hover:text-indigo-300 p-1"
                              title={t('actions.editOrganization')}
                            >
                              <PencilIcon className="w-4 h-4" />
                            </button>
                            <button
                              onClick={() => handleDeleteOrganization(org.id)}
                              className="text-red-600 dark:text-red-400 hover:text-red-900 dark:hover:text-red-300 p-1"
                              title={t('actions.deleteOrganization')}
                              disabled={org.memberCount > 0}
                            >
                              <TrashIcon className="w-4 h-4" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Pagination */}
              {pagination.total > pagination.limit && (
                <div className="px-6 py-3 bg-gray-50 dark:bg-gray-700 border-t border-gray-200 dark:border-gray-600 flex items-center justify-between">
                  <p className="text-sm text-gray-700 dark:text-gray-300">
                    {t('messages.showing')} {pagination.offset + 1} {t('messages.to')} {Math.min(pagination.offset + pagination.limit, pagination.total)} {t('messages.of')} {pagination.total} {t('messages.results')}
                  </p>
                  <div className="flex space-x-2">
                    <button
                      onClick={() => fetchOrganizations(Math.max(0, pagination.offset - pagination.limit))}
                      disabled={pagination.offset === 0}
                      className="px-3 py-1 text-sm border border-gray-300 dark:border-gray-600 rounded bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 disabled:opacity-50 disabled:cursor-not-allowed hover:bg-gray-50 dark:hover:bg-gray-600"
                    >
                      {t('pagination.previous')}
                    </button>
                    <button
                      onClick={() => fetchOrganizations(pagination.offset + pagination.limit)}
                      disabled={!pagination.hasMore}
                      className="px-3 py-1 text-sm border border-gray-300 dark:border-gray-600 rounded bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 disabled:opacity-50 disabled:cursor-not-allowed hover:bg-gray-50 dark:hover:bg-gray-600"
                    >
                      {t('pagination.next')}
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Modals */}
      {createModalOpen && (
        <CreateOrganizationModal
          isOpen={createModalOpen}
          onClose={() => setCreateModalOpen(false)}
          onSuccess={handleCreateSuccess}
        />
      )}

      {editModalOpen && selectedOrganization && (
        <EditOrganizationModal
          isOpen={editModalOpen}
          onClose={() => {
            setEditModalOpen(false);
            setSelectedOrganization(null);
          }}
          organization={selectedOrganization}
          onSuccess={handleEditSuccess}
        />
      )}

      {viewModalOpen && selectedOrganization && (
        <ViewOrganizationModal
          isOpen={viewModalOpen}
          onClose={() => {
            setViewModalOpen(false);
            setSelectedOrganization(null);
          }}
          organization={selectedOrganization}
        />
      )}
    </div>
  );
} 