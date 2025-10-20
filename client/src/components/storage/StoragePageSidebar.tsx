/**
 * Storage Page Sidebar Component
 * Sidebar với quota, folder tree, recent files, và storage insights
 */

'use client';

import React from 'react';
import { StorageQuota, FolderTree } from '@/components/storage';
import { FileResponse, FolderResponse, QuotaInfo } from '@/types/storage';

interface StoragePageSidebarProps {
  sidebarOpen: boolean;
  quota: QuotaInfo | null;
  loading: boolean;
  folders: FolderResponse[];
  currentFolder: FolderResponse | null;
  recentFiles: FileResponse[];
  showRecentFiles: boolean;
  storageInsights: any;
  onRefresh: () => void;
  onFolderSelect: (folderId: string | null) => void;
  onFolderCreate: (name: string, parentId?: string) => Promise<void>;
  onFolderDelete: (folderId: string) => Promise<void>;
  onFilePreview: (file: FileResponse) => void;
  onShowAllRecent: () => void;
  onToggleRecentFiles: () => void;
  onShowAnalytics: () => void;
  t: (key: string) => string;
}

export function StoragePageSidebar({
  sidebarOpen,
  quota,
  loading,
  folders,
  currentFolder,
  recentFiles,
  showRecentFiles,
  storageInsights,
  onRefresh,
  onFolderSelect,
  onFolderCreate,
  onFolderDelete,
  onFilePreview,
  onShowAllRecent,
  onToggleRecentFiles,
  onShowAnalytics,
  t
}: StoragePageSidebarProps) {
  return (
    <div className={`${sidebarOpen ? 'block' : 'hidden'} md:block flex-shrink-0 w-80`}>
      <div className="space-y-6">
        {/* Storage Quota */}
        <StorageQuota
          quota={quota}
          loading={loading}
          onRefresh={onRefresh}
        />

        {/* Folder Tree */}
        <FolderTree
          folders={folders}
          currentFolderId={currentFolder?.id}
          onFolderSelect={onFolderSelect}
          onFolderCreate={onFolderCreate}
          onFolderDelete={onFolderDelete}
        />

        {/* Recent Files */}
        {showRecentFiles && recentFiles.length > 0 && (
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700 p-4">
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-sm font-medium text-gray-900 dark:text-gray-100">{t('recentFiles')}</h3>
              <button
                onClick={onToggleRecentFiles}
                className="text-xs text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-200 transition-colors"
              >
                {t('clear')}
              </button>
            </div>
            <div className="space-y-2">
              {recentFiles.slice(0, 5).map((file) => (
                <div
                  key={file.id}
                  className="flex items-center space-x-3 p-2 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700 cursor-pointer transition-colors"
                  onClick={() => onFilePreview(file)}
                >
                  <div className="flex-shrink-0 w-8 h-8 bg-gray-100 dark:bg-gray-700 rounded-lg flex items-center justify-center">
                    <svg className="w-4 h-4 text-gray-600 dark:text-gray-300" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                    </svg>
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-xs font-medium text-gray-900 dark:text-gray-100 truncate">
                      {file.originalName}
                    </p>
                    <p className="text-xs text-gray-500 dark:text-gray-400">
                      {new Date(file.createdAt).toLocaleDateString()}
                    </p>
                  </div>
                </div>
              ))}
            </div>
            <div className="mt-3 pt-3 border-t border-gray-200 dark:border-gray-600">
              <button
                onClick={onShowAllRecent}
                className="w-full text-xs text-blue-600 dark:text-blue-400 hover:text-blue-700 dark:hover:text-blue-300 font-medium transition-colors"
              >
                {t('viewAllRecentFiles')}
              </button>
            </div>
          </div>
        )}

        {/* Storage Insights */}
        {storageInsights && (
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700 p-4">
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-sm font-medium text-gray-900 dark:text-gray-100">{t('storageInsights')}</h3>
              <button
                onClick={onShowAnalytics}
                className="text-xs text-blue-600 dark:text-blue-400 hover:text-blue-700 dark:hover:text-blue-300 font-medium transition-colors"
              >
                {t('myStorageAnalytics')}
              </button>
            </div>
            
            <div className="space-y-3">
              {/* File Type Distribution */}
              <div>
                <p className="text-xs text-gray-600 dark:text-gray-400 mb-1">{t('popularFileTypes')}</p>
                <div className="space-y-1">
                  {storageInsights.fileTypeDistribution?.slice(0, 3).map((type: any) => (
                    <div key={type.type} className="flex items-center justify-between text-xs">
                      <span className="text-gray-700 dark:text-gray-300">{type.type}</span>
                      <span className="text-gray-500 dark:text-gray-400">{type.count} files</span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Recent Activity */}
              {storageInsights.recentActivity && (
                <div>
                  <p className="text-xs text-gray-600 dark:text-gray-400 mb-1">{t('thisWeek')}</p>
                  <div className="grid grid-cols-2 gap-2">
                    <div className="bg-blue-50 dark:bg-blue-900/20 rounded p-2">
                      <p className="text-xs font-medium text-blue-900 dark:text-blue-100">{storageInsights.recentActivity.uploadsThisWeek || 0}</p>
                      <p className="text-xs text-blue-700 dark:text-blue-300">{t('uploads')}</p>
                    </div>
                    <div className="bg-green-50 dark:bg-green-900/20 rounded p-2">
                      <p className="text-xs font-medium text-green-900 dark:text-green-100">{storageInsights.recentActivity.foldersCreated || 0}</p>
                      <p className="text-xs text-green-700 dark:text-green-300">{t('foldersCreated')}</p>
                    </div>
                  </div>
                </div>
              )}

              {/* Storage Tips */}
              <div className="pt-2 border-t border-gray-200 dark:border-gray-600">
                <div className="bg-yellow-50 dark:bg-yellow-900/20 rounded-lg p-2">
                  <div className="flex items-center">
                    <svg className="h-3 w-3 text-yellow-600 dark:text-yellow-400 mr-1" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z" />
                    </svg>
                    <p className="text-xs text-yellow-800 dark:text-yellow-200">{t('findDuplicatesTip')}</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

