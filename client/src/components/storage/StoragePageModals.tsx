/**
 * Storage Page Modals Component
 * Tất cả modals cho Storage Dashboard
 */

'use client';

import React from 'react';
import { ShareModal, MediaViewer, AdvancedSearch, FileVersioning, DuplicateManager } from '@/components/storage';
import { FileResponse, FolderResponse } from '@/types/storage';

interface StoragePageModalsProps {
  // Share Modal
  shareModalOpen: boolean;
  shareTarget: { file?: FileResponse; folder?: FolderResponse } | null;
  onShareModalClose: () => void;
  onShareCreated: (share: any) => void;
  
  // Media Viewer
  mediaViewerOpen: boolean;
  previewFile: FileResponse | null;
  onMediaViewerClose: () => void;
  
  // Advanced Search
  showAdvancedSearch: boolean;
  onAdvancedSearchClose: () => void;
  onAdvancedSearchResults: (results: FileResponse[], loading: boolean) => void;
  
  // File Versioning
  showVersioning: boolean;
  versioningFile: FileResponse | null;
  onVersioningClose: () => void;
  onVersionCreated: () => void;
  
  // Duplicate Manager
  showDuplicateManager: boolean;
  onDuplicateManagerClose: () => void;
  onStorageOptimized: (savedSpace: number) => void;
  
  // User Analytics
  showUserAnalytics: boolean;
  storageInsights: any;
  onUserAnalyticsClose: () => void;
  onRefreshInsights: () => void;
  onRefreshData: () => void;
  
  t: (key: string) => string;
}

export function StoragePageModals({
  shareModalOpen,
  shareTarget,
  onShareModalClose,
  onShareCreated,
  mediaViewerOpen,
  previewFile,
  onMediaViewerClose,
  showAdvancedSearch,
  onAdvancedSearchClose,
  onAdvancedSearchResults,
  showVersioning,
  versioningFile,
  onVersioningClose,
  onVersionCreated,
  showDuplicateManager,
  onDuplicateManagerClose,
  onStorageOptimized,
  showUserAnalytics,
  storageInsights,
  onUserAnalyticsClose,
  onRefreshInsights,
  onRefreshData,
  t
}: StoragePageModalsProps) {
  return (
    <>
      {/* Share Modal */}
      <ShareModal
        isOpen={shareModalOpen}
        onClose={onShareModalClose}
        file={shareTarget?.file}
        folder={shareTarget?.folder}
        onShareCreated={onShareCreated}
      />

      {/* Media Viewer */}
      <MediaViewer
        isOpen={mediaViewerOpen}
        onClose={onMediaViewerClose}
        file={previewFile}
      />

      {/* Advanced Search Modal */}
      {showAdvancedSearch && (
        <div className="fixed inset-0 bg-black bg-opacity-50 dark:bg-black dark:bg-opacity-70 flex items-center justify-center z-50">
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow-xl max-w-4xl w-full mx-4 max-h-[90vh] overflow-y-auto border border-gray-200 dark:border-gray-700">
            <div className="flex items-center justify-between p-6 border-b border-gray-200 dark:border-gray-700">
              <h3 className="text-lg font-medium text-gray-900 dark:text-gray-100">{t('advancedSearchTitle')}</h3>
              <button
                onClick={onAdvancedSearchClose}
                className="text-gray-400 dark:text-gray-500 hover:text-gray-600 dark:hover:text-gray-300 transition-colors"
              >
                <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>
            <div className="p-6">
              <AdvancedSearch
                onSearchResults={onAdvancedSearchResults}
              />
            </div>
          </div>
        </div>
      )}

      {/* File Versioning Modal */}
      {versioningFile && (
        <FileVersioning
          isOpen={showVersioning}
          onClose={onVersioningClose}
          file={versioningFile}
          onVersionCreated={onVersionCreated}
        />
      )}

      {/* Duplicate Manager Modal */}
      {showDuplicateManager && (
        <div className="fixed inset-0 bg-black bg-opacity-50 dark:bg-black dark:bg-opacity-70 flex items-center justify-center z-50">
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow-xl max-w-4xl w-full mx-4 max-h-[90vh] overflow-y-auto border border-gray-200 dark:border-gray-700">
            <div className="flex items-center justify-between p-6 border-b border-gray-200 dark:border-gray-700">
              <h3 className="text-lg font-medium text-gray-900 dark:text-gray-100">{t('duplicateFilesManager')}</h3>
              <button
                onClick={onDuplicateManagerClose}
                className="text-gray-400 dark:text-gray-500 hover:text-gray-600 dark:hover:text-gray-300 transition-colors"
              >
                <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>
            <div className="p-6">
              <DuplicateManager
                onStorageOptimized={onStorageOptimized}
              />
            </div>
          </div>
        </div>
      )}

      {/* User Analytics Modal */}
      {showUserAnalytics && (
        <div className="fixed inset-0 bg-black bg-opacity-50 dark:bg-black dark:bg-opacity-70 flex items-center justify-center z-50">
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow-xl max-w-5xl w-full mx-4 max-h-[90vh] overflow-y-auto border border-gray-200 dark:border-gray-700">
            <div className="flex items-center justify-between p-6 border-b border-gray-200 dark:border-gray-700">
              <h3 className="text-lg font-medium text-gray-900 dark:text-gray-100">{t('myStorageAnalytics')}</h3>
              <button
                onClick={onUserAnalyticsClose}
                className="text-gray-400 dark:text-gray-500 hover:text-gray-600 dark:hover:text-gray-300 transition-colors"
              >
                <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>
            
            {storageInsights && (
              <div className="p-6">
                {/* Storage Overview Cards */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
                  <div className="bg-blue-50 dark:bg-blue-900/20 rounded-lg p-4">
                    <div className="flex items-center">
                      <div className="flex-shrink-0">
                        <svg className="h-8 w-8 text-blue-600 dark:text-blue-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                        </svg>
                      </div>
                      <div className="ml-3">
                        <p className="text-sm font-medium text-blue-900 dark:text-blue-100">{t('totalFiles')}</p>
                        <p className="text-2xl font-bold text-blue-600 dark:text-blue-400">{storageInsights.totalFiles || 0}</p>
                      </div>
                    </div>
                  </div>

                  <div className="bg-green-50 dark:bg-green-900/20 rounded-lg p-4">
                    <div className="flex items-center">
                      <div className="flex-shrink-0">
                        <svg className="h-8 w-8 text-green-600 dark:text-green-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 7v10a2 2 0 002 2h14a2 2 0 002-2V9a2 2 0 00-2-2H5a2 2 0 00-2-2z" />
                        </svg>
                      </div>
                      <div className="ml-3">
                        <p className="text-sm font-medium text-green-900 dark:text-green-100">{t('totalFolders')}</p>
                        <p className="text-2xl font-bold text-green-600 dark:text-green-400">{storageInsights.totalFolders || 0}</p>
                      </div>
                    </div>
                  </div>

                  <div className="bg-purple-50 dark:bg-purple-900/20 rounded-lg p-4">
                    <div className="flex items-center">
                      <div className="flex-shrink-0">
                        <svg className="h-8 w-8 text-purple-600 dark:text-purple-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z" />
                        </svg>
                      </div>
                      <div className="ml-3">
                        <p className="text-sm font-medium text-purple-900 dark:text-purple-100">{t('storageUsed')}</p>
                        <p className="text-2xl font-bold text-purple-600 dark:text-purple-400">
                          {storageInsights.totalSize ? `${(storageInsights.totalSize / 1024 / 1024).toFixed(1)} MB` : '0 MB'}
                        </p>
                      </div>
                    </div>
                  </div>

                  <div className="bg-orange-50 dark:bg-orange-900/20 rounded-lg p-4">
                    <div className="flex items-center">
                      <div className="flex-shrink-0">
                        <svg className="h-8 w-8 text-orange-600 dark:text-orange-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                        </svg>
                      </div>
                      <div className="ml-3">
                        <p className="text-sm font-medium text-orange-900 dark:text-orange-100">{t('thisMonth')}</p>
                        <p className="text-2xl font-bold text-orange-600 dark:text-orange-400">{storageInsights.recentActivity?.uploadsThisMonth || 0}</p>
                      </div>
                    </div>
                  </div>
                </div>

                {/* File Types Chart */}
                {storageInsights.fileTypeDistribution && storageInsights.fileTypeDistribution.length > 0 && (
                  <div className="mb-6">
                    <h4 className="text-lg font-medium text-gray-900 dark:text-gray-100 mb-4">{t('fileTypesDistribution')}</h4>
                    <div className="bg-gray-50 dark:bg-gray-700 rounded-lg p-4">
                      <div className="space-y-3">
                        {storageInsights.fileTypeDistribution.slice(0, 8).map((type: any, index: number) => (
                          <div key={type.type} className="flex items-center justify-between">
                            <div className="flex items-center">
                              <div className={`w-4 h-4 rounded mr-3 ${
                                ['bg-blue-500', 'bg-green-500', 'bg-purple-500', 'bg-orange-500', 
                                 'bg-red-500', 'bg-yellow-500', 'bg-indigo-500', 'bg-pink-500'][index % 8]
                              }`}></div>
                              <span className="text-sm font-medium text-gray-900 dark:text-gray-100">{type.type}</span>
                            </div>
                            <div className="text-right">
                              <p className="text-sm font-medium text-gray-900 dark:text-gray-100">{type.count} files</p>
                              <p className="text-xs text-gray-500 dark:text-gray-400">
                                {type.totalSize ? `${(type.totalSize / 1024 / 1024).toFixed(1)} MB` : '0 MB'}
                              </p>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                )}

                {/* Recent Activity Timeline */}
                {storageInsights.recentActivity && (
                  <div>
                    <h4 className="text-lg font-medium text-gray-900 dark:text-gray-100 mb-4">{t('activitySummary')}</h4>
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                      <div className="bg-blue-50 dark:bg-blue-900/20 rounded-lg p-4">
                        <h5 className="font-medium text-blue-900 dark:text-blue-100 mb-2">{t('today')}</h5>
                        <p className="text-2xl font-bold text-blue-600 dark:text-blue-400 mb-1">{storageInsights.recentActivity.uploadsToday || 0}</p>
                        <p className="text-sm text-blue-700 dark:text-blue-300">Files uploaded</p>
                      </div>
                      
                      <div className="bg-green-50 dark:bg-green-900/20 rounded-lg p-4">
                        <h5 className="font-medium text-green-900 dark:text-green-100 mb-2">{t('thisWeek')}</h5>
                        <p className="text-2xl font-bold text-green-600 dark:text-green-400 mb-1">{storageInsights.recentActivity.uploadsThisWeek || 0}</p>
                        <p className="text-sm text-green-700 dark:text-green-300">Files uploaded</p>
                      </div>
                      
                      <div className="bg-purple-50 dark:bg-purple-900/20 rounded-lg p-4">
                        <h5 className="font-medium text-purple-900 dark:text-purple-100 mb-2">{t('thisMonthActivity')}</h5>
                        <p className="text-2xl font-bold text-purple-600 dark:text-purple-400 mb-1">{storageInsights.recentActivity.uploadsThisMonth || 0}</p>
                        <p className="text-sm text-purple-700 dark:text-purple-300">Files uploaded</p>
                      </div>
                    </div>
                  </div>
                )}

                <div className="mt-6 pt-6 border-t border-gray-200 dark:border-gray-600">
                  <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                    <p className="text-sm text-gray-500 dark:text-gray-400">
                      {t('lastUpdated')} {new Date().toLocaleString()}
                    </p>
                    <button
                      onClick={() => {
                        onRefreshInsights();
                        onRefreshData();
                      }}
                      className="text-sm text-blue-600 dark:text-blue-400 hover:text-blue-700 dark:hover:text-blue-300 font-medium transition-colors"
                    >
                      {t('refreshData')}
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </>
  );
}

