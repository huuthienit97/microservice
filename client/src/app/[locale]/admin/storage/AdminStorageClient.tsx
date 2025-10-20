/**
 * Admin Storage Dashboard Page  
 * Comprehensive system-wide storage management với enterprise features
 */

'use client';

import React, { useState, useCallback } from 'react';
import { useTranslations } from 'next-intl';
import { useStorageStats, useStorage } from '../../../../hooks/useStorage';
import { ThemeSwitcher } from '@/components/ui/ThemeSwitcher';
import { LanguageSwitcher } from '@/components/ui/LanguageSwitcher';
import {
  StorageQuota,
  StorageAnalytics,
  AdvancedSearch,
  BulkActions,
  DuplicateManager,
  FileVersioning,
  FileGrid,
  FileIcon
} from '../../../../components/storage';
import {
  ChartBarIcon,
  MagnifyingGlassIcon,
  DocumentDuplicateIcon,
  ClockIcon,
  FolderIcon,
  Cog6ToothIcon
} from '@heroicons/react/24/outline';
import { StorageService } from '../../../../lib/storage.service';
import { StorageStats, FileResponse } from '../../../../types/storage';

interface StorageStatsCardProps {
  stats: StorageStats | null;
  className?: string;
  t: (key: string) => string;
}

const StorageStatsCard: React.FC<StorageStatsCardProps> = ({ stats, className = '', t }) => {
  const totalFiles = stats?.totalFiles || 0;
  const totalFolders = stats?.totalFolders || 0;
  const totalSize = stats?.totalSize || 0;

  return (
    <div className={`bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 p-6 ${className}`}>
      <h3 className="text-lg font-medium text-gray-900 dark:text-gray-100 mb-4">{t('stats.fileTypeDistribution')}</h3>

      {/* Main Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
        <div className="text-center">
          <div className="text-2xl font-bold text-blue-600 dark:text-blue-400">{totalFiles.toLocaleString()}</div>
          <div className="text-sm text-gray-500 dark:text-gray-400">{t('stats.totalFiles')}</div>
        </div>
        <div className="text-center">
          <div className="text-2xl font-bold text-green-600 dark:text-green-400">{totalFolders.toLocaleString()}</div>
          <div className="text-sm text-gray-500 dark:text-gray-400">{t('stats.totalFolders')}</div>
        </div>
        <div className="text-center">
          <div className="text-2xl font-bold text-purple-600 dark:text-purple-400">
            {StorageService.formatFileSize(totalSize)}
          </div>
          <div className="text-sm text-gray-500 dark:text-gray-400">{t('stats.totalStorage')}</div>
        </div>
        <div className="text-center">
          <div className="text-2xl font-bold text-orange-600 dark:text-orange-400">
            {(totalFiles + totalFolders).toLocaleString()}
          </div>
          <div className="text-sm text-gray-500 dark:text-gray-400">{t('stats.totalItems')}</div>
        </div>
      </div>

      {/* File Type Breakdown */}
      {stats?.fileTypeBreakdown && (
        <div className="border-t border-gray-200 dark:border-gray-600 pt-4">
          <h4 className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-3">{t('stats.fileTypeDistribution')}</h4>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            {Object.entries(stats.fileTypeBreakdown).map(([type, data]) => (
              <div key={type} className="flex items-center justify-between p-2 bg-gray-50 dark:bg-gray-700 rounded">
                <div className="flex items-center">
                  <FileIcon mimeType={type} className="mr-2" />
                  <span className="text-sm capitalize text-gray-900 dark:text-gray-100">{type}</span>
                </div>
                <div className="text-right">
                  <div className="text-sm font-medium text-gray-900 dark:text-gray-100">{data.count}</div>
                  <div className="text-xs text-gray-500 dark:text-gray-400">{StorageService.formatFileSize(data.size)}</div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

interface RecentFilesProps {
  files: FileResponse[];
  loading: boolean;
  onRefresh: () => void;
  t: (key: string) => string;
}

const RecentFiles: React.FC<RecentFilesProps> = ({ files, loading, onRefresh, t }) => {
  return (
    <div className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 p-6">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-lg font-medium text-gray-900 dark:text-gray-100">{t('tabs.files')}</h3>
        <button
          onClick={onRefresh}
          disabled={loading}
          className="text-blue-600 dark:text-blue-400 hover:text-blue-800 dark:hover:text-blue-300 text-sm font-medium disabled:opacity-50"
        >
          {loading ? t('loading.refreshing') : t('actions.refresh')}
        </button>
      </div>

      {loading ? (
        <div className="space-y-3">
          {[...Array(5)].map((_, i) => (
            <div key={i} className="animate-pulse flex items-center space-x-3">
              <div className="w-10 h-10 bg-gray-200 dark:bg-gray-700 rounded" />
              <div className="flex-1">
                <div className="h-4 bg-gray-200 dark:bg-gray-700 rounded w-3/4 mb-2" />
                <div className="h-3 bg-gray-200 dark:bg-gray-700 rounded w-1/2" />
              </div>
            </div>
          ))}
        </div>
      ) : files && files.length > 0 ? (
        <div className="space-y-3">
          {files.slice(0, 10).map((file) => (
            <div key={file.id} className="flex items-center space-x-3 p-2 hover:bg-gray-50 dark:hover:bg-gray-700 rounded">
              <FileIcon mimeType={file.mimeType} className="flex-shrink-0" />
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-gray-900 dark:text-gray-100 truncate">{file.originalName}</p>
                <p className="text-xs text-gray-500 dark:text-gray-400">
                  {StorageService.formatFileSize(file.size)} • {new Date(file.createdAt).toLocaleDateString()}
                </p>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="text-center py-8">
          <svg className="mx-auto h-12 w-12 text-gray-400 dark:text-gray-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
          </svg>
          <h3 className="mt-2 text-sm font-medium text-gray-900 dark:text-gray-100">{t('messages.noFiles')}</h3>
          <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">{t('messages.noFilesGeneral')}</p>
        </div>
      )}
    </div>
  );
};

export default function AdminStorageClient() {
  const t = useTranslations('AdminStorage');
  const { stats, loading: statsLoading, error: statsError, refreshStats } = useStorageStats();
  const { files, loading: filesLoading, refreshData } = useStorage();
  const [activeTab, setActiveTab] = useState<'analytics' | 'search' | 'duplicates' | 'versions' | 'files' | 'settings'>('analytics');
  const [selectedFiles, setSelectedFiles] = useState<string[]>([]);
  const [searchResults, setSearchResults] = useState<FileResponse[]>([]);
  const [showVersionModal, setShowVersionModal] = useState(false);
  const [selectedFileForVersioning, setSelectedFileForVersioning] = useState<FileResponse | null>(null);

  const handleRefreshAll = useCallback(async () => {
    await Promise.all([refreshStats(), refreshData()]);
  }, [refreshStats, refreshData]);

  const handleSearchResults = useCallback((results: FileResponse[], loading: boolean) => {
    if (!loading) {
      setSearchResults(results);
    }
  }, []);

  const handleFileVersioning = useCallback((file: FileResponse) => {
    setSelectedFileForVersioning(file);
    setShowVersionModal(true);
  }, []);

  const handleStorageOptimized = useCallback((savedSpace: number) => {
    // Refresh stats after optimization
    refreshStats();
    // Show success message
    alert(`${t('messages.storageOptimized')} ${StorageService.formatFileSize(savedSpace)}`);
  }, [refreshStats]);

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900">
      {/* Header */}
      <div className="bg-white dark:bg-gray-800 shadow border-b border-gray-200 dark:border-gray-700">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            <div className="flex items-center">
              <svg className="h-8 w-8 text-gray-400 dark:text-gray-500 mr-3" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 7v10c0 2.21 3.582 4 8 4s8-1.79 8-4V7M4 7c0 2.21 3.582 4 8 4s8-1.79 8-4M4 7c0-2.21 3.582-4 8-4s8 1.79 8 4m0 5c0 2.21-3.582 4-8 4s-8-1.79-8-4" />
              </svg>
              <h1 className="text-2xl font-semibold text-gray-900 dark:text-gray-100">{t('title')}</h1>
            </div>

            <div className="flex items-center space-x-4">
              <ThemeSwitcher />
              <LanguageSwitcher />
              <button
                onClick={handleRefreshAll}
                disabled={statsLoading || filesLoading}
                className="px-4 py-2 bg-blue-600 hover:bg-blue-700 dark:bg-blue-700 dark:hover:bg-blue-600 text-white rounded-lg disabled:opacity-50 flex items-center transition-colors"
              >
                <svg className={`h-4 w-4 mr-2 ${(statsLoading || filesLoading) ? 'animate-spin' : ''}`} fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                </svg>
                {t('actions.refreshAll')}
              </button>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
        {/* Enhanced Tab Navigation */}
        <div className="mb-6">
          <div className="border-b border-gray-200 dark:border-gray-700">
            <nav className="-mb-px flex space-x-8">
              {[
                { id: 'analytics', label: t('tabs.analytics'), icon: ChartBarIcon, description: t('tabsDescriptions.analytics') },
                { id: 'search', label: t('tabs.search'), icon: MagnifyingGlassIcon, description: t('tabsDescriptions.search') },
                { id: 'duplicates', label: t('tabs.duplicates'), icon: DocumentDuplicateIcon, description: t('tabsDescriptions.duplicates') },
                { id: 'versions', label: t('tabs.versions'), icon: ClockIcon, description: t('tabsDescriptions.versions') },
                { id: 'files', label: t('tabs.files'), icon: FolderIcon, description: t('tabsDescriptions.files') },
                { id: 'settings', label: t('tabs.settings'), icon: Cog6ToothIcon, description: t('tabsDescriptions.settings') }
              ].map((tab) => (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id as any)}
                  className={`group py-2 px-1 border-b-2 font-medium text-sm flex items-center transition-colors ${
                    activeTab === tab.id
                      ? 'border-blue-500 text-blue-600 dark:text-blue-400 dark:border-blue-400'
                      : 'border-transparent text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-300 hover:border-gray-300 dark:hover:border-gray-600'
                  }`}
                  title={tab.description}
                >
                  <tab.icon className="h-4 w-4 mr-2" />
                  {tab.label}
                </button>
              ))}
            </nav>
          </div>
        </div>

        {/* Content */}
        <div className="space-y-6">
          {/* Analytics Dashboard Tab */}
          {activeTab === 'analytics' && (
            <div className="space-y-6">
              {/* Error Message */}
              {statsError && (
                <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-700 rounded-lg p-4">
                  <div className="flex items-center">
                    <svg className="h-5 w-5 text-red-500 dark:text-red-400 mr-2" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.964-.833-2.732 0L4.082 16.5c-.77.833.192 2.5 1.732 2.5z" />
                    </svg>
                    <p className="text-sm text-red-800 dark:text-red-200">{statsError}</p>
                  </div>
                </div>
              )}

              {/* Loading State */}
              {statsLoading ? (
                <div className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 p-6">
                  <div className="animate-pulse space-y-4">
                    <div className="h-6 bg-gray-200 dark:bg-gray-700 rounded w-1/4" />
                    <div className="grid grid-cols-4 gap-4">
                      {[...Array(4)].map((_, i) => (
                        <div key={i} className="text-center">
                          <div className="h-8 bg-gray-200 dark:bg-gray-700 rounded mb-2" />
                          <div className="h-4 bg-gray-200 dark:bg-gray-700 rounded" />
                        </div>
                      ))}
                    </div>
                    <div className="space-y-3">
                      {[...Array(5)].map((_, i) => (
                        <div key={i} className="h-4 bg-gray-200 dark:bg-gray-700 rounded" />
                      ))}
                    </div>
                  </div>
                </div>
              ) : (
                <>
                  {/* Quick Stats */}
                  {stats && <StorageStatsCard stats={stats} t={t} />}
                  
                  {/* Comprehensive Analytics */}
                  <StorageAnalytics className="mt-6" />
                </>
              )}
            </div>
          )}

          {/* Advanced Search Tab */}
          {activeTab === 'search' && (
            <div className="space-y-6">
              <AdvancedSearch 
                onSearchResults={handleSearchResults}
                className="mb-6"
              />
              
              {/* Search Results */}
              {searchResults.length > 0 && (
                <div className="space-y-4">
                  {/* Bulk Actions for Search Results */}
                  <BulkActions
                    selectedFiles={selectedFiles}
                    files={searchResults}
                    folders={[]} // Admin doesn't need folder context
                    onSelectionClear={() => setSelectedFiles([])}
                    onOperationComplete={() => {
                      refreshData();
                      setSelectedFiles([]);
                    }}
                  />

                  {/* Search Results Grid */}
                  <div className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 p-6">
                    <h3 className="text-lg font-medium text-gray-900 dark:text-gray-100 mb-4">
                      {t('searchResults')} ({searchResults.length} {t('messages.filesFound')})
                    </h3>
                    <FileGrid
                      files={searchResults}
                      viewMode="list"
                      selectable={true}
                      selectedFiles={selectedFiles}
                      onSelectionChange={setSelectedFiles}
                      onFilePreview={handleFileVersioning}
                      className="mt-4"
                    />
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Duplicate Manager Tab */}
          {activeTab === 'duplicates' && (
            <div>
              <DuplicateManager 
                onStorageOptimized={handleStorageOptimized}
              />
            </div>
          )}

          {/* Version Control Tab */}
          {activeTab === 'versions' && (
            <div className="space-y-6">
              <div className="bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-700 rounded-lg p-4">
                <div className="flex items-center">
                  <svg className="h-5 w-5 text-blue-500 dark:text-blue-400 mr-2" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                  <p className="text-sm text-blue-700 dark:text-blue-300">
                    {t('messages.selectFileForVersioning')}
                  </p>
                </div>
              </div>

              {/* Recent Files với Version Action */}
              <div className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 p-6">
                <h3 className="text-lg font-medium text-gray-900 dark:text-gray-100 mb-4">{t('filesWithVersions')}</h3>
                {files && files.length > 0 ? (
                  <div className="space-y-3">
                    {files.slice(0, 20).map((file) => (
                      <div key={file.id} className="flex items-center justify-between p-3 hover:bg-gray-50 dark:hover:bg-gray-700 rounded-lg border border-gray-100 dark:border-gray-600">
                        <div className="flex items-center space-x-3">
                          <FileIcon mimeType={file.mimeType} />
                          <div>
                            <p className="text-sm font-medium text-gray-900 dark:text-gray-100">{file.originalName}</p>
                            <p className="text-xs text-gray-500 dark:text-gray-400">
                              {StorageService.formatFileSize(file.size)} • {new Date(file.createdAt).toLocaleDateString()}
                            </p>
                          </div>
                        </div>
                        <button
                          onClick={() => handleFileVersioning(file)}
                          className="px-3 py-1 text-sm font-medium text-blue-600 dark:text-blue-400 hover:text-blue-800 dark:hover:text-blue-300 border border-blue-200 dark:border-blue-700 rounded hover:bg-blue-50 dark:hover:bg-blue-900/20 transition-colors"
                        >
                          {t('actions.viewVersions')}
                        </button>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="text-center py-8">
                    <svg className="mx-auto h-12 w-12 text-gray-400 dark:text-gray-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                    </svg>
                    <p className="mt-2 text-sm text-gray-500 dark:text-gray-400">{t('messages.noFilesForVersionManagement')}</p>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* File Management Tab */}
          {activeTab === 'files' && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <RecentFiles
                files={files}
                loading={filesLoading}
                onRefresh={refreshData}
                t={t}
              />

              {/* Enhanced Quick Actions */}
              <div className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 p-6">
                <h3 className="text-lg font-medium text-gray-900 dark:text-gray-100 mb-4">{t('adminActions.title')}</h3>
                <div className="space-y-3">
                  <button
                    onClick={() => setActiveTab('duplicates')}
                    className="w-full text-left p-3 rounded-lg border border-gray-200 dark:border-gray-600 hover:bg-gray-50 dark:hover:bg-gray-700 flex items-center transition-colors"
                  >
                    <svg className="h-5 w-5 text-orange-500 dark:text-orange-400 mr-3" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z" />
                    </svg>
                    <div>
                      <div className="font-medium text-gray-900 dark:text-gray-100">{t('actions.findDuplicateFiles')}</div>
                      <div className="text-sm text-gray-500 dark:text-gray-400">{t('adminActions.findDuplicateDescription')}</div>
                    </div>
                  </button>
                  
                  <button
                    onClick={() => setActiveTab('analytics')}
                    className="w-full text-left p-3 rounded-lg border border-gray-200 dark:border-gray-600 hover:bg-gray-50 dark:hover:bg-gray-700 flex items-center transition-colors"
                  >
                    <svg className="h-5 w-5 text-blue-500 dark:text-blue-400 mr-3" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
                    </svg>
                    <div>
                      <div className="font-medium text-gray-900 dark:text-gray-100">{t('actions.viewAnalyticsDashboard')}</div>
                      <div className="text-sm text-gray-500 dark:text-gray-400">{t('adminActions.viewAnalyticsDescription')}</div>
                    </div>
                  </button>
                  
                  <button
                    onClick={() => setActiveTab('search')}
                    className="w-full text-left p-3 rounded-lg border border-gray-200 dark:border-gray-600 hover:bg-gray-50 dark:hover:bg-gray-700 flex items-center transition-colors"
                  >
                    <svg className="h-5 w-5 text-green-500 dark:text-green-400 mr-3" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                    </svg>
                    <div>
                      <div className="font-medium text-gray-900 dark:text-gray-100">{t('actions.advancedFileSearch')}</div>
                      <div className="text-sm text-gray-500 dark:text-gray-400">{t('adminActions.advancedSearchDescription')}</div>
                    </div>
                  </button>

                  <button className="w-full text-left p-3 rounded-lg border border-gray-200 dark:border-gray-600 hover:bg-gray-50 dark:hover:bg-gray-700 flex items-center transition-colors">
                    <svg className="h-5 w-5 text-red-500 dark:text-red-400 mr-3" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                    </svg>
                    <div>
                      <div className="font-medium text-gray-900 dark:text-gray-100">{t('actions.cleanupDeletedFiles')}</div>
                      <div className="text-sm text-gray-500 dark:text-gray-400">{t('adminActions.cleanupDescription')}</div>
                    </div>
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Settings Tab */}
          {activeTab === 'settings' && (
            <div className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 p-6">
              <h3 className="text-lg font-medium text-gray-900 dark:text-gray-100 mb-4">{t('tabs.settings')}</h3>
              
              <div className="space-y-6">
                {/* Global Settings */}
                <div>
                  <h4 className="font-medium text-gray-900 dark:text-gray-100 mb-3">{t('settings.globalSettings')}</h4>
                  <div className="space-y-3">
                    <div className="flex items-center justify-between p-3 border border-gray-200 dark:border-gray-600 rounded-lg">
                      <div>
                        <div className="font-medium text-gray-900 dark:text-gray-100">{t('settings.defaultUserQuota')}</div>
                        <div className="text-sm text-gray-500 dark:text-gray-400">{t('settings.defaultUserQuotaValue')}</div>
                      </div>
                      <button className="text-blue-600 dark:text-blue-400 hover:text-blue-800 dark:hover:text-blue-300 text-sm font-medium">
                        {t('actions.edit')}
                      </button>
                    </div>
                    <div className="flex items-center justify-between p-3 border border-gray-200 dark:border-gray-600 rounded-lg">
                      <div>
                        <div className="font-medium text-gray-900 dark:text-gray-100">{t('settings.maximumFileSize')}</div>
                        <div className="text-sm text-gray-500 dark:text-gray-400">{t('settings.maximumFileSizeValue')}</div>
                      </div>
                      <button className="text-blue-600 dark:text-blue-400 hover:text-blue-800 dark:hover:text-blue-300 text-sm font-medium">
                        {t('actions.edit')}
                      </button>
                    </div>
                    <div className="flex items-center justify-between p-3 border border-gray-200 dark:border-gray-600 rounded-lg">
                      <div>
                        <div className="font-medium text-gray-900 dark:text-gray-100">{t('settings.retentionPolicy')}</div>
                        <div className="text-sm text-gray-500 dark:text-gray-400">{t('settings.retentionPolicyValue')}</div>
                      </div>
                      <button className="text-blue-600 dark:text-blue-400 hover:text-blue-800 dark:hover:text-blue-300 text-sm font-medium">
                        {t('actions.edit')}
                      </button>
                    </div>
                    <div className="flex items-center justify-between p-3 border border-gray-200 dark:border-gray-600 rounded-lg">
                      <div>
                        <div className="font-medium text-gray-900 dark:text-gray-100">{t('settings.versionRetention')}</div>
                        <div className="text-sm text-gray-500 dark:text-gray-400">{t('settings.versionRetentionValue')}</div>
                      </div>
                      <button className="text-blue-600 dark:text-blue-400 hover:text-blue-800 dark:hover:text-blue-300 text-sm font-medium">
                        {t('actions.edit')}
                      </button>
                    </div>
                  </div>
                </div>

                {/* Storage Provider */}
                <div>
                  <h4 className="font-medium text-gray-900 dark:text-gray-100 mb-3">{t('settings.storageProvider')}</h4>
                  <div className="p-3 border border-gray-200 dark:border-gray-600 rounded-lg">
                    <div className="flex items-center justify-between">
                      <div>
                        <div className="font-medium text-gray-900 dark:text-gray-100">{t('settings.localStorage')}</div>
                        <div className="text-sm text-gray-500 dark:text-gray-400">{t('settings.localStorageDescription')}</div>
                      </div>
                      <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-300">
                        {t('settings.active')}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Analytics Settings */}
                <div>
                  <h4 className="font-medium text-gray-900 dark:text-gray-100 mb-3">{t('settings.analyticsMonitoring')}</h4>
                  <div className="space-y-3">
                    <div className="flex items-center justify-between p-3 border border-gray-200 dark:border-gray-600 rounded-lg">
                      <div>
                        <div className="font-medium text-gray-900 dark:text-gray-100">{t('settings.analyticsCollection')}</div>
                        <div className="text-sm text-gray-500 dark:text-gray-400">{t('settings.analyticsCollectionDescription')}</div>
                      </div>
                      <label className="relative inline-flex items-center cursor-pointer">
                        <input type="checkbox" className="sr-only peer" defaultChecked />
                        <div className="w-11 h-6 bg-gray-200 dark:bg-gray-700 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-blue-300 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-blue-600"></div>
                      </label>
                    </div>
                    <div className="flex items-center justify-between p-3 border border-gray-200 dark:border-gray-600 rounded-lg">
                      <div>
                        <div className="font-medium text-gray-900 dark:text-gray-100">{t('settings.duplicateDetection')}</div>
                        <div className="text-sm text-gray-500 dark:text-gray-400">{t('settings.duplicateDetectionDescription')}</div>
                      </div>
                      <label className="relative inline-flex items-center cursor-pointer">
                        <input type="checkbox" className="sr-only peer" defaultChecked />
                        <div className="w-11 h-6 bg-gray-200 dark:bg-gray-700 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-blue-300 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-blue-600"></div>
                      </label>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* File Versioning Modal */}
      {showVersionModal && selectedFileForVersioning && (
        <FileVersioning
          file={selectedFileForVersioning}
          isOpen={showVersionModal}
          onClose={() => {
            setShowVersionModal(false);
            setSelectedFileForVersioning(null);
          }}
          onVersionRestored={() => {
            refreshData();
          }}
          onVersionCreated={() => {
            refreshData();
          }}
        />
      )}
    </div>
  );
}