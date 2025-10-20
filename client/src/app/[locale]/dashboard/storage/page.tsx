/**
 * User Storage Dashboard Page (Refactored)
 * File management interface cho regular users
 */

'use client';

import React, { useState, useCallback, useEffect, useMemo } from 'react';
import { useTranslations } from 'next-intl';
import { useStorage } from '@/hooks/useStorage';
import { FileResponse, FolderResponse } from '@/types/storage';
import { 
  buildBreadcrumbs, 
  filterAndSortFiles, 
  filterFolders,
  StoragePageHeader,
  StoragePageSidebar,
  StoragePageContent,
  StoragePageModals
} from '@/components/storage';

export default function StoragePage() {
  const t = useTranslations('Storage');
  
  const {
    files,
    folders,
    currentFolder,
    quota,
    loading,
    error,
    uploadFiles,
    deleteFile,
    createFolder,
    deleteFolder,
    navigateToFolder,
    refreshData
  } = useStorage();

  // UI State
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  const [selectedFiles, setSelectedFiles] = useState<string[]>([]);
  const [shareModalOpen, setShareModalOpen] = useState(false);
  const [shareTarget, setShareTarget] = useState<{ file?: FileResponse; folder?: FolderResponse } | null>(null);
  const [mediaViewerOpen, setMediaViewerOpen] = useState(false);
  const [previewFile, setPreviewFile] = useState<FileResponse | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState<'name' | 'date' | 'size'>('date');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc');
  const [advancedSearchResults, setAdvancedSearchResults] = useState<FileResponse[]>([]);
  const [isAdvancedSearchActive, setIsAdvancedSearchActive] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [showAdvancedSearch, setShowAdvancedSearch] = useState(false);
  const [showBulkActions, setShowBulkActions] = useState(false);
  const [showVersioning, setShowVersioning] = useState(false);
  const [versioningFile, setVersioningFile] = useState<FileResponse | null>(null);
  const [recentFiles, setRecentFiles] = useState<FileResponse[]>([]);
  const [showRecentFiles, setShowRecentFiles] = useState(true);
  const [showDuplicateManager, setShowDuplicateManager] = useState(false);
  const [showUserAnalytics, setShowUserAnalytics] = useState(false);
  const [storageInsights, setStorageInsights] = useState<any>(null);
  const [contextMenu, setContextMenu] = useState<{
    x: number;
    y: number;
    type: 'file' | 'folder';
    target: FileResponse | FolderResponse | null;
  } | null>(null);

  // Pagination state
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage] = useState(24); // 6 columns × 4 rows = 24 files per page

  // File operations
  const handleUploadComplete = useCallback(() => {
    refreshData();
  }, [refreshData]);

  const handleFileDelete = useCallback(async (fileId: string) => {
    if (window.confirm(t('deleteFileConfirm'))) {
      try {
        await deleteFile(fileId);
        setSelectedFiles(prev => prev.filter(id => id !== fileId));
      } catch (error) {
        console.error('Delete failed:', error);
      }
    }
  }, [deleteFile, t]);

  const handleFileShare = useCallback((file: FileResponse) => {
    setShareTarget({ file });
    setShareModalOpen(true);
  }, []);

  const handleFolderShare = useCallback((folder: FolderResponse) => {
    setShareTarget({ folder });
    setShareModalOpen(true);
  }, []);

  const handleFilePreview = useCallback((file: FileResponse) => {
    setPreviewFile(file);
    setMediaViewerOpen(true);
  }, []);

  const handleMediaViewerClose = useCallback(() => {
    setMediaViewerOpen(false);
    setPreviewFile(null);
  }, []);

  const handleFileVersioning = useCallback((file: FileResponse) => {
    setVersioningFile(file);
    setShowVersioning(true);
  }, []);

  const handleVersioningClose = useCallback(() => {
    setShowVersioning(false);
    setVersioningFile(null);
  }, []);

  const handleAdvancedSearch = useCallback(async (searchParams: any) => {
    try {
      const { StorageService } = await import('@/lib/storage.service');
      const storageService = new StorageService();
      const results = await storageService.searchFiles(searchParams);
      
      if (results.success && results.data) {
        setAdvancedSearchResults(results.data);
        setIsAdvancedSearchActive(true);
        setSearchQuery(''); // Clear simple search when using advanced search
        setShowAdvancedSearch(false);
      } else {
        console.error('Advanced search failed:', results.error);
      }
    } catch (error) {
      console.error('Advanced search error:', error);
    }
  }, []);

  const handleBulkDelete = useCallback(async () => {
    if (selectedFiles.length === 0) return;

    if (window.confirm(t('deleteFilesConfirm', { count: selectedFiles.length }))) {
      try {
        await Promise.all(selectedFiles.map(fileId => deleteFile(fileId)));
        setSelectedFiles([]);
      } catch (error) {
        console.error('Bulk delete failed:', error);
      }
    }
  }, [selectedFiles, deleteFile, t]);

  // Fetch recent files
  const fetchRecentFiles = useCallback(async () => {
    try {
      const { StorageService } = await import('@/lib/storage.service');
      const storageService = new StorageService();
      const result = await storageService.getRecentFiles(5); // Get 5 recent files
      
      if (result.success && result.data) {
        setRecentFiles(result.data);
      }
    } catch (error) {
      console.error('Failed to fetch recent files:', error);
    }
  }, []);

  // Load recent files on mount
  useEffect(() => {
    fetchRecentFiles();
  }, [fetchRecentFiles]);

  // Fetch storage insights
  const fetchStorageInsights = useCallback(async () => {
    try {
      const { StorageService } = await import('@/lib/storage.service');
      const storageService = new StorageService();
      const result = await storageService.getStorageOverview();
      
      if (result.success && result.data) {
        setStorageInsights(result.data);
      }
    } catch (error) {
      console.error('Failed to fetch storage insights:', error);
    }
  }, []);

  // Load insights on mount
  useEffect(() => {
    fetchStorageInsights();
  }, [fetchStorageInsights]);

  // Keyboard shortcuts
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Ctrl/Cmd + F: Focus search
      if ((e.ctrlKey || e.metaKey) && e.key === 'f') {
        e.preventDefault();
        const searchInput = document.querySelector('input[placeholder*="Search"]') as HTMLInputElement;
        searchInput?.focus();
      }
      
      // Ctrl/Cmd + A: Select all
      if ((e.ctrlKey || e.metaKey) && e.key === 'a' && !(e.target instanceof HTMLElement && e.target.matches('input, textarea'))) {
        e.preventDefault();
        setSelectedFiles(files.map(f => f.id));
      }
      
      // Escape: Clear selection or close modals
      if (e.key === 'Escape') {
        if (mediaViewerOpen) {
          setMediaViewerOpen(false);
          setPreviewFile(null);
        } else if (shareModalOpen) {
          setShareModalOpen(false);
          setShareTarget(null);
        } else if (selectedFiles.length > 0) {
          setSelectedFiles([]);
        }
      }
      
      // Delete: Delete selected files
      if (e.key === 'Delete' && selectedFiles.length > 0 && !(e.target instanceof HTMLElement && e.target.matches('input, textarea'))) {
        handleBulkDelete();
      }
    };
    
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [files, selectedFiles, mediaViewerOpen, shareModalOpen, handleBulkDelete]);

  // Compute filtered data using utils
  const filteredFiles = filterAndSortFiles(
    files,
    searchQuery,
    sortBy,
    sortOrder,
    isAdvancedSearchActive,
    advancedSearchResults
  );

  const filteredFolders = filterFolders(folders, searchQuery);
  const breadcrumbs = buildBreadcrumbs(currentFolder, folders, t('root'));

  // Pagination calculations
  const totalPages = Math.ceil(filteredFiles.length / itemsPerPage);
  const paginatedFiles = useMemo(() => {
    const startIndex = (currentPage - 1) * itemsPerPage;
    const endIndex = startIndex + itemsPerPage;
    return filteredFiles.slice(startIndex, endIndex);
  }, [filteredFiles, currentPage, itemsPerPage]);

  // Reset to page 1 when filters change
  useEffect(() => {
    setCurrentPage(1);
  }, [searchQuery, sortBy, sortOrder, currentFolder, isAdvancedSearchActive]);

  // Handle page change with scroll to top
  const handlePageChange = useCallback((newPage: number) => {
    setCurrentPage(newPage);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  return (
    <>
      {/* Header */}
      <StoragePageHeader
        title={t('myFiles')}
        sidebarOpen={sidebarOpen}
        onSidebarToggle={() => setSidebarOpen(!sidebarOpen)}
        viewMode={viewMode}
        onViewModeChange={setViewMode}
        loading={loading}
        onRefresh={refreshData}
        t={t}
      />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 bg-gray-50 dark:bg-gray-900 min-h-screen">
        <div className="flex gap-6">
          {/* Sidebar */}
          <StoragePageSidebar
            sidebarOpen={sidebarOpen}
            quota={quota}
            loading={loading}
            folders={filteredFolders}
            currentFolder={currentFolder}
            recentFiles={recentFiles}
            showRecentFiles={showRecentFiles}
            storageInsights={storageInsights}
            onRefresh={refreshData}
            onFolderSelect={navigateToFolder}
            onFolderCreate={createFolder}
            onFolderDelete={deleteFolder}
            onFilePreview={handleFilePreview}
            onShowAllRecent={() => {
              setAdvancedSearchResults(recentFiles);
              setIsAdvancedSearchActive(true);
              setSearchQuery('');
            }}
            onToggleRecentFiles={() => setShowRecentFiles(!showRecentFiles)}
            onShowAnalytics={() => setShowUserAnalytics(true)}
            t={t}
          />

          {/* Main Content */}
          <div className="flex-1 min-w-0">
            <StoragePageContent
              breadcrumbs={breadcrumbs}
              onBreadcrumbClick={navigateToFolder}
              searchQuery={searchQuery}
              onSearchQueryChange={setSearchQuery}
              sortBy={sortBy}
              onSortByChange={setSortBy}
              sortOrder={sortOrder}
              onSortOrderToggle={() => setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc')}
              onShowAdvancedSearch={() => setShowAdvancedSearch(true)}
              onShowDuplicateManager={() => setShowDuplicateManager(true)}
              isAdvancedSearchActive={isAdvancedSearchActive}
              advancedSearchResults={advancedSearchResults}
              files={files}
              folders={folders}
              currentFolder={currentFolder}
              filteredFiles={paginatedFiles}
              filteredFolders={filteredFolders}
              onClearAdvancedSearch={() => {
                setIsAdvancedSearchActive(false);
                setAdvancedSearchResults([]);
              }}
              onClearSearch={() => setSearchQuery('')}
              onUploadComplete={handleUploadComplete}
              selectedFiles={selectedFiles}
              onSelectionChange={setSelectedFiles}
              onSelectionClear={() => setSelectedFiles([])}
              onOperationComplete={refreshData}
              viewMode={viewMode}
              onFileDelete={handleFileDelete}
              onFileShare={handleFileShare}
              onFilePreview={handleFilePreview}
              onFileVersioning={handleFileVersioning}
              loading={loading}
              error={error}
              showPagination={filteredFiles.length > itemsPerPage}
              currentPage={currentPage}
              totalPages={totalPages}
              totalItems={filteredFiles.length}
              itemsPerPage={itemsPerPage}
              onPageChange={handlePageChange}
              t={t}
            />
          </div>
        </div>
      </div>

      {/* All Modals */}
      <StoragePageModals
        shareModalOpen={shareModalOpen}
        shareTarget={shareTarget}
        onShareModalClose={() => {
          setShareModalOpen(false);
          setShareTarget(null);
        }}
        onShareCreated={(share) => {
          // Share created successfully
        }}
        mediaViewerOpen={mediaViewerOpen}
        previewFile={previewFile}
        onMediaViewerClose={handleMediaViewerClose}
        showAdvancedSearch={showAdvancedSearch}
        onAdvancedSearchClose={() => setShowAdvancedSearch(false)}
        onAdvancedSearchResults={(results, loading) => {
          if (!loading && results) {
            setAdvancedSearchResults(results);
            setIsAdvancedSearchActive(true);
            setSearchQuery('');
            setShowAdvancedSearch(false);
          }
        }}
        showVersioning={showVersioning}
        versioningFile={versioningFile}
        onVersioningClose={handleVersioningClose}
        onVersionCreated={() => {
          refreshData();
          handleVersioningClose();
        }}
        showDuplicateManager={showDuplicateManager}
        onDuplicateManagerClose={() => setShowDuplicateManager(false)}
        onStorageOptimized={(savedSpace) => {
          refreshData();
          fetchRecentFiles();
          fetchStorageInsights();
        }}
        showUserAnalytics={showUserAnalytics}
        storageInsights={storageInsights}
        onUserAnalyticsClose={() => setShowUserAnalytics(false)}
        onRefreshInsights={fetchStorageInsights}
        onRefreshData={refreshData}
        t={t}
      />
    </>
  );
}

