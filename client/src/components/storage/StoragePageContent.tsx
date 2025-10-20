/**
 * Storage Page Content Component
 * Main content area với breadcrumbs, search bar, file upload, và file grid
 */

'use client';

import React from 'react';
import { FileUploadZone, FileGrid, BulkActions } from '@/components/storage';
import { FileResponse, FolderResponse } from '@/types/storage';

interface StoragePageContentProps {
  // Breadcrumbs
  breadcrumbs: Array<{ id: string | null; name: string }>;
  onBreadcrumbClick: (folderId: string | null) => void;
  
  // Search and Filter
  searchQuery: string;
  onSearchQueryChange: (query: string) => void;
  sortBy: 'name' | 'date' | 'size';
  onSortByChange: (sortBy: 'name' | 'date' | 'size') => void;
  sortOrder: 'asc' | 'desc';
  onSortOrderToggle: () => void;
  onShowAdvancedSearch: () => void;
  onShowDuplicateManager: () => void;
  
  // Results summary
  isAdvancedSearchActive: boolean;
  advancedSearchResults: FileResponse[];
  files: FileResponse[];
  folders: FolderResponse[];
  currentFolder: FolderResponse | null;
  filteredFiles: FileResponse[];
  filteredFolders: FolderResponse[];
  onClearAdvancedSearch: () => void;
  onClearSearch: () => void;
  
  // File operations
  onUploadComplete: () => void;
  selectedFiles: string[];
  onSelectionChange: (selectedIds: string[]) => void;
  onSelectionClear: () => void;
  onOperationComplete: () => void;
  
  // File actions
  viewMode: 'grid' | 'list';
  onFileDelete: (fileId: string) => void;
  onFileShare: (file: FileResponse) => void;
  onFilePreview: (file: FileResponse) => void;
  onFileVersioning: (file: FileResponse) => void;
  
  // Loading and error
  loading: boolean;
  error: string | null;
  
  // Pagination (optional)
  showPagination?: boolean;
  currentPage?: number;
  totalPages?: number;
  totalItems?: number;
  itemsPerPage?: number;
  onPageChange?: (page: number) => void;
  
  t: (key: string, params?: any) => string;
}

export function StoragePageContent({
  breadcrumbs,
  onBreadcrumbClick,
  searchQuery,
  onSearchQueryChange,
  sortBy,
  onSortByChange,
  sortOrder,
  onSortOrderToggle,
  onShowAdvancedSearch,
  onShowDuplicateManager,
  isAdvancedSearchActive,
  advancedSearchResults,
  files,
  folders,
  currentFolder,
  filteredFiles,
  filteredFolders,
  onClearAdvancedSearch,
  onClearSearch,
  onUploadComplete,
  selectedFiles,
  onSelectionChange,
  onSelectionClear,
  onOperationComplete,
  viewMode,
  onFileDelete,
  onFileShare,
  onFilePreview,
  onFileVersioning,
  loading,
  error,
  showPagination = false,
  currentPage = 1,
  totalPages = 1,
  totalItems = 0,
  itemsPerPage = 20,
  onPageChange,
  t
}: StoragePageContentProps) {
  return (
    <div className="space-y-6">
      {/* Breadcrumb Navigation */}
      <nav className="flex" aria-label="Breadcrumb">
        <ol className="flex items-center space-x-2">
          {breadcrumbs.map((crumb, index) => (
            <li key={crumb.id || 'root'} className="flex items-center">
              {index > 0 && (
                <svg className="h-4 w-4 text-gray-400 mx-2" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                </svg>
              )}
              <button
                onClick={() => onBreadcrumbClick(crumb.id)}
                className={`text-sm hover:text-blue-600 dark:hover:text-blue-400 transition-colors ${
                  index === breadcrumbs.length - 1
                    ? 'text-blue-600 dark:text-blue-400 font-medium'
                    : 'text-gray-500 dark:text-gray-400'
                }`}
              >
                {crumb.name}
              </button>
            </li>
          ))}
        </ol>
      </nav>

      {/* Search and Filter Bar */}
      <div className="bg-white dark:bg-gray-800 p-4 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700">
        <div className="flex flex-col sm:flex-row gap-4 items-start sm:items-center">
          {/* Search */}
          <div className="flex-1">
            <div className="relative">
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => onSearchQueryChange(e.target.value)}
                placeholder={t('search')}
                className="w-full px-4 py-2 pl-10 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100 placeholder-gray-500 dark:placeholder-gray-400 focus:ring-2 focus:ring-blue-500 dark:focus:ring-blue-400 focus:border-transparent transition-colors"
              />
              <svg className="absolute left-3 top-2.5 h-5 w-5 text-gray-400 dark:text-gray-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
              </svg>
            </div>
          </div>

          {/* Sort Options */}
          <div className="flex items-center space-x-2 flex-wrap sm:flex-nowrap">
            <label className="text-sm text-gray-600 dark:text-gray-400">{t('sortBy')}</label>
            <select
              value={sortBy}
              onChange={(e) => onSortByChange(e.target.value as 'name' | 'date' | 'size')}
              className="px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100 focus:ring-2 focus:ring-blue-500 dark:focus:ring-blue-400 focus:border-transparent text-sm transition-colors"
            >
              <option value="name">{t('name')}</option>
              <option value="date">{t('date')}</option>
              <option value="size">{t('size')}</option>
            </select>
            <button
              onClick={onSortOrderToggle}
              className="p-2 border border-gray-300 dark:border-gray-600 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700 focus:ring-2 focus:ring-blue-500 dark:focus:ring-blue-400 focus:border-transparent text-gray-700 dark:text-gray-300 transition-colors"
              title={`${t('sortBy')} ${sortOrder === 'asc' ? t('descending') : t('ascending')}`}
            >
              {sortOrder === 'asc' ? (
                <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 4h13M3 8h9m-9 4h6m4 0l4-4m0 0l4 4m-4-4v12" />
                </svg>
              ) : (
                <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 4h13M3 8h9m-9 4h9m5-4v12m0 0l-4-4m4 4l4-4" />
                </svg>
              )}
            </button>
            
            {/* Advanced Search Button */}
            <button
              onClick={onShowAdvancedSearch}
              className="p-2 border border-gray-300 dark:border-gray-600 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700 focus:ring-2 focus:ring-blue-500 dark:focus:ring-blue-400 focus:border-transparent text-gray-700 dark:text-gray-300 transition-colors"
              title={t('advancedSearch')}
            >
              <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6V4m0 2a2 2 0 100 4m0-4a2 2 0 110 4m-6 8a2 2 0 100-4m0 4a2 2 0 100 4m0-4v2m0-6V4m6 6v10m6-2a2 2 0 100-4m0 4a2 2 0 100 4m0-4v2m0-6V4" />
              </svg>
            </button>
            
            {/* Duplicate Manager Button */}
            <button
              onClick={onShowDuplicateManager}
              className="p-2 border border-gray-300 dark:border-gray-600 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700 focus:ring-2 focus:ring-blue-500 dark:focus:ring-blue-400 focus:border-transparent text-gray-700 dark:text-gray-300 transition-colors"
              title={t('findDuplicates')}
            >
              <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z" />
              </svg>
            </button>
          </div>
        </div>

        {/* Results Summary */}
        {(searchQuery || isAdvancedSearchActive || files.length > 0 || folders.length > 0) && (
          <div className="mt-3 pt-3 border-t border-gray-200 dark:border-gray-600 flex items-center justify-between">
            <p className="text-sm text-gray-600 dark:text-gray-400">
              {isAdvancedSearchActive ? (
                <>
                  <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-blue-100 dark:bg-blue-900/40 text-blue-800 dark:text-blue-200 mr-2">
                    {t('advancedSearchTitle')}
                  </span>
                  {t('found')} <span className="font-medium text-gray-900 dark:text-gray-100">{advancedSearchResults.length}</span> {t('files')}
                </>
              ) : searchQuery ? (
                <>
                  {t('found')} <span className="font-medium text-gray-900 dark:text-gray-100">{filteredFiles.length}</span> {t('files')}
                  {' ' + t('and') + ' '}
                  <span className="font-medium text-gray-900 dark:text-gray-100">{filteredFolders.length}</span> {t('folders')}
                  {searchQuery && ` ${t('matching')} "${searchQuery}"`}
                </>
              ) : (
                <>
                  <span className="font-medium text-gray-900 dark:text-gray-100">{files.length}</span> {t('files')}
                  {' ' + t('and') + ' '}
                  <span className="font-medium text-gray-900 dark:text-gray-100">{folders.length}</span> {t('folders')}
                  {currentFolder && ` ${t('in')} ${currentFolder.name}`}
                </>
              )}
            </p>
            <div className="flex items-center space-x-2">
              {isAdvancedSearchActive && (
                <button
                  onClick={onClearAdvancedSearch}
                  className="text-sm text-blue-600 dark:text-blue-400 hover:text-blue-700 dark:hover:text-blue-300 transition-colors"
                >
                  {t('clearAdvancedSearch')}
                </button>
              )}
              {searchQuery && !isAdvancedSearchActive && (
                <button
                  onClick={onClearSearch}
                  className="text-sm text-blue-600 dark:text-blue-400 hover:text-blue-700 dark:hover:text-blue-300 transition-colors"
                >
                  {t('clearSearch')}
                </button>
              )}
            </div>
          </div>
        )}
      </div>

      {/* File Upload Zone */}
      <FileUploadZone
        folderId={currentFolder?.id}
        onUploadComplete={onUploadComplete}
        className="mb-6"
      />

      {/* Bulk Actions Bar */}
      {selectedFiles.length > 0 && (
        <BulkActions
          selectedFiles={selectedFiles}
          files={files}
          folders={folders}
          onSelectionClear={onSelectionClear}
          onOperationComplete={onOperationComplete}
        />
      )}

      {/* Error Message */}
      {error && (
        <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800/50 rounded-lg p-4">
          <div className="flex items-center">
            <svg className="h-5 w-5 text-red-500 dark:text-red-400 mr-2" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.964-.833-2.732 0L4.082 16.5c-.77.833.192 2.5 1.732 2.5z" />
            </svg>
            <p className="text-sm text-red-800 dark:text-red-200">{error}</p>
          </div>
        </div>
      )}

      {/* Files Grid */}
      {loading ? (
        <div className="flex items-center justify-center py-12 bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700">
          <div className="text-center">
            <svg className="h-12 w-12 animate-spin text-gray-400 dark:text-gray-500 mb-4 mx-auto" fill="none" viewBox="0 0 24 24">
              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
            </svg>
            <p className="text-gray-500 dark:text-gray-400">{t('uploading')}</p>
          </div>
        </div>
      ) : (
        <>
          {filteredFiles.length === 0 && filteredFolders.length === 0 ? (
            <div className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 p-12 text-center">
              {searchQuery ? (
                <>
                  <svg className="h-16 w-16 text-gray-300 dark:text-gray-600 mx-auto mb-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                  </svg>
                  <p className="text-gray-600 dark:text-gray-300 text-lg mb-2">{t('noFilesFound')}</p>
                  <p className="text-gray-500 dark:text-gray-400 text-sm mb-4">{t('tryAdjusting')}</p>
                  <button
                    onClick={onClearSearch}
                    className="px-4 py-2 bg-blue-600 dark:bg-blue-500 text-white rounded-lg hover:bg-blue-700 dark:hover:bg-blue-600 transition-colors"
                  >
                    {t('clear')}
                  </button>
                </>
              ) : (
                <>
                  <svg className="h-16 w-16 text-gray-300 dark:text-gray-600 mx-auto mb-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 13h6m-3-3v6m5 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                  </svg>
                  <p className="text-gray-600 dark:text-gray-300 text-lg mb-2">{t('noFiles')}</p>
                  <p className="text-gray-500 dark:text-gray-400 text-sm mb-4">
                    {currentFolder
                      ? t('noFilesDesc')
                      : t('noFilesDesc')
                    }
                  </p>
                  <p className="text-gray-400 dark:text-gray-500 text-xs">
                    {t('dragDropDesc')}
                  </p>
                </>
              )}
            </div>
          ) : (
            <FileGrid
              files={filteredFiles}
              viewMode={viewMode}
              selectable={true}
              selectedFiles={selectedFiles}
              onSelectionChange={onSelectionChange}
              onFileDelete={onFileDelete}
              onFileShare={onFileShare}
              onFilePreview={onFilePreview}
              onFileVersioning={onFileVersioning}
              showPagination={showPagination}
              currentPage={currentPage}
              totalPages={totalPages}
              totalItems={totalItems}
              itemsPerPage={itemsPerPage}
              onPageChange={onPageChange}
              loading={loading}
            />
          )}
        </>
      )}
    </div>
  );
}

