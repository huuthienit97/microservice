/**
 * File Grid Component
 * Display files in grid/list view với actions
 */

'use client';

import React, { useState, useCallback } from 'react';
import { FileResponse } from '../../types/storage';
import { storageService, StorageService } from '../../lib/storage.service';
import { FileIcon } from './FileIcon';
import { FileGridNavigation } from './FileGridNavigation';
import {
  ArrowDownTrayIcon,
  EyeIcon,
  ShareIcon,
  TrashIcon,
  ClockIcon,
  DocumentIcon,
  FolderIcon
} from '@heroicons/react/24/outline';

interface FileGridProps {
  files: FileResponse[];
  onFileSelect?: (file: FileResponse) => void;
  onFileDelete?: (fileId: string) => void;
  onFileShare?: (file: FileResponse) => void;
  onFilePreview?: (file: FileResponse) => void;
  onFileVersioning?: (file: FileResponse) => void;
  viewMode?: 'grid' | 'list';
  selectable?: boolean;
  selectedFiles?: string[];
  onSelectionChange?: (selectedIds: string[]) => void;
  showShareAction?: boolean;
  showDeleteAction?: boolean;
  className?: string;
  // Pagination props
  showPagination?: boolean;
  currentPage?: number;
  totalPages?: number;
  totalItems?: number;
  itemsPerPage?: number;
  onPageChange?: (page: number) => void;
  loading?: boolean;
}

interface FileItemProps {
  file: FileResponse;
  isSelected: boolean;
  onSelect: (file: FileResponse) => void;
  onDelete: (fileId: string) => void;
  onShare: (file: FileResponse) => void;
  onPreview: (file: FileResponse) => void;
  onDownload: (fileId: string) => void;
  onVersioning?: (file: FileResponse) => void;
  viewMode: 'grid' | 'list';
  selectable: boolean;
  showShareAction?: boolean;
  showDeleteAction?: boolean;
}

const FileItem: React.FC<FileItemProps> = ({
  file,
  isSelected,
  onSelect,
  onDelete,
  onShare,
  onPreview,
  onDownload,
  onVersioning,
  viewMode,
  selectable,
  showShareAction = true,
  showDeleteAction = true
}) => {
  const [showActions, setShowActions] = useState(false);
  const [isDownloading, setIsDownloading] = useState(false);

  const handleDownload = useCallback(async () => {
    try {
      setIsDownloading(true);
      await storageService.downloadFile(file.id);
      onDownload(file.id);
    } catch (error) {
      console.error('Download failed:', error);
    } finally {
      setIsDownloading(false);
    }
  }, [file.id, onDownload]);

  const getFileIcon = () => {
    return <FileIcon mimeType={file.mimeType} />;
  };

  const isImage = file.mimeType.startsWith('image/');
  
  // Check if file supports preview
  const isPreviewable = () => {
    return file.mimeType.startsWith('image/') ||
           file.mimeType.startsWith('video/') ||
           file.mimeType.startsWith('audio/') ||
           file.mimeType.includes('pdf') ||
           file.mimeType.includes('text/');
  };

  if (viewMode === 'list') {
    return (
      <div 
        className={`flex items-center p-3 hover:bg-gray-50 dark:hover:bg-gray-700 border-b border-gray-200 dark:border-gray-700 transition-colors ${
          isSelected ? 'bg-blue-50 dark:bg-blue-900/30 border-blue-200 dark:border-blue-800' : ''
        }`}
        onMouseEnter={() => setShowActions(true)}
        onMouseLeave={() => setShowActions(false)}
      >
        {/* Selection checkbox */}
        {selectable && (
          <input
            type="checkbox"
            className="mr-3"
            checked={isSelected}
            onChange={() => onSelect(file)}
          />
        )}

        {/* File icon/thumbnail */}
        <div className="flex-shrink-0 mr-3">
          {isImage && file.thumbnailUrl ? (
            <img
              src={file.thumbnailUrl}
              alt={file.name}
              className="w-8 h-8 object-cover rounded"
            />
          ) : (
            <div className="w-8 h-8 flex items-center justify-center">
              <div className="h-6 w-6">
                {getFileIcon()}
              </div>
            </div>
          )}
        </div>

        {/* File info */}
        <div className="flex-1 min-w-0">
          <p className="text-sm font-medium text-gray-900 dark:text-gray-100 truncate">
            {file.originalName}
          </p>
          <p className="text-xs text-gray-500 dark:text-gray-400">
            {StorageService.formatFileSize(file.size)} • {new Date(file.createdAt).toLocaleDateString()}
          </p>
        </div>

        {/* File type */}
        <div className="flex-shrink-0 mx-4">
          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-gray-100 dark:bg-gray-700 text-gray-800 dark:text-gray-200">
            {file.type}
          </span>
        </div>

        {/* Actions */}
        <div className={`flex-shrink-0 flex items-center space-x-1 ${showActions ? 'opacity-100' : 'opacity-0'} transition-opacity`}>
          <button
            onClick={handleDownload}
            disabled={isDownloading}
            className="p-1.5 text-gray-400 dark:text-gray-500 hover:text-blue-500 dark:hover:text-blue-400 hover:bg-gray-100 dark:hover:bg-gray-600 rounded transition-colors"
            title="Download"
          >
            {isDownloading ? (
              <div className="h-4 w-4 animate-spin border-2 border-gray-700 dark:border-gray-300 border-t-transparent rounded-full"></div>
            ) : (
              <ArrowDownTrayIcon className="h-4 w-4" />
            )}
          </button>
          {isPreviewable() && (
            <button
              onClick={() => onPreview(file)}
              className="p-1.5 text-gray-400 dark:text-gray-500 hover:text-purple-500 dark:hover:text-purple-400 hover:bg-gray-100 dark:hover:bg-gray-600 rounded transition-colors"
              title="Preview"
            >
              <EyeIcon className="h-4 w-4" />
            </button>
          )}
          {showShareAction && (
            <button
              onClick={() => onShare(file)}
              className="p-1.5 text-gray-400 dark:text-gray-500 hover:text-green-500 dark:hover:text-green-400 hover:bg-gray-100 dark:hover:bg-gray-600 rounded transition-colors"
              title="Share"
            >
              <ShareIcon className="h-4 w-4" />
            </button>
          )}
          {showDeleteAction && (
            <button
              onClick={() => onDelete(file.id)}
              className="p-1.5 text-gray-400 dark:text-gray-500 hover:text-red-500 dark:hover:text-red-400 hover:bg-gray-100 dark:hover:bg-gray-600 rounded transition-colors"
              title="Delete"
            >
              <TrashIcon className="h-4 w-4" />
            </button>
          )}
        </div>
      </div>
    );
  }

  // Grid view
  return (
    <div 
      className={`group relative bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 p-4 hover:shadow-md dark:hover:shadow-lg dark:hover:shadow-black/20 transition-shadow ${
        isSelected ? 'ring-2 ring-blue-500 dark:ring-blue-400 border-blue-500 dark:border-blue-400' : ''
      }`}
      onMouseEnter={() => setShowActions(true)}
      onMouseLeave={() => setShowActions(false)}
    >
      {/* Selection checkbox */}
      {selectable && (
        <input
          type="checkbox"
          className="absolute top-2 left-2 z-10"
          checked={isSelected}
          onChange={() => onSelect(file)}
        />
      )}

      {/* File preview/icon */}
      <div className="aspect-square mb-3 flex items-center justify-center bg-gray-50 dark:bg-gray-700 rounded-lg overflow-hidden">
        {isImage && file.thumbnailUrl ? (
          <img
            src={file.thumbnailUrl}
            alt={file.name}
            className="w-full h-full object-cover"
          />
        ) : (
          getFileIcon()
        )}
      </div>

      {/* File info */}
      <div className="mb-2">
        <h3 className="text-sm font-medium text-gray-900 dark:text-gray-100 truncate" title={file.originalName}>
          {file.originalName}
        </h3>
        <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
          {StorageService.formatFileSize(file.size)}
        </p>
      </div>

      {/* File type badge */}
      <div className="mb-2">
        <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-gray-100 dark:bg-gray-700 text-gray-800 dark:text-gray-200">
          {file.type}
        </span>
      </div>

            {/* Actions overlay */}
      <div className={`absolute inset-0 bg-black bg-opacity-50 rounded-lg flex items-center justify-center ${
        showActions ? 'opacity-100' : 'opacity-0 pointer-events-none'
      } transition-opacity`}>
        <div className="flex items-center space-x-1">
          <button
            onClick={handleDownload}
            disabled={isDownloading}
            className="p-1.5 bg-white dark:bg-gray-800 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors shadow-lg"
            title="Download"
          >
            {isDownloading ? (
              <div className="h-4 w-4 animate-spin border-2 border-gray-700 dark:border-gray-300 border-t-transparent rounded-full"></div>
            ) : (
              <ArrowDownTrayIcon className="h-4 w-4 text-gray-700 dark:text-gray-300" />
            )}
          </button>
          {isPreviewable() && (
            <button
              onClick={() => onPreview(file)}
              className="p-1.5 bg-white dark:bg-gray-800 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors shadow-lg"
              title="Preview"
            >
              <EyeIcon className="h-4 w-4 text-gray-700 dark:text-gray-300" />
            </button>
          )}
          <button
            onClick={() => onShare(file)}
            className="p-1.5 bg-white dark:bg-gray-800 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors shadow-lg"
            title="Share"
          >
            <ShareIcon className="h-4 w-4 text-gray-700 dark:text-gray-300" />
          </button>
          <button
            onClick={() => onDelete(file.id)}
            className="p-1.5 bg-white dark:bg-gray-800 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors shadow-lg"
            title="Delete"
          >
            <TrashIcon className="h-4 w-4 text-gray-700 dark:text-gray-300" />
          </button>
        </div>
      </div>
    </div>
  );
};

export const FileGrid: React.FC<FileGridProps> = ({
  files,
  onFileSelect,
  onFileDelete,
  onFileShare,
  onFilePreview,
  onFileVersioning,
  viewMode = 'grid',
  selectable = false,
  selectedFiles = [],
  onSelectionChange,
  showShareAction = true,
  showDeleteAction = true,
  className = '',
  // Pagination props
  showPagination = false,
  currentPage = 1,
  totalPages = 1,
  totalItems = 0,
  itemsPerPage = 20,
  onPageChange,
  loading = false
}) => {
  const handleFileSelect = useCallback((file: FileResponse) => {
    if (!selectable) return;
    
    const isSelected = selectedFiles.includes(file.id);
    const newSelection = isSelected
      ? selectedFiles.filter(id => id !== file.id)
      : [...selectedFiles, file.id];
    
    onSelectionChange?.(newSelection);
    onFileSelect?.(file);
  }, [selectable, selectedFiles, onSelectionChange, onFileSelect]);

  const handleDelete = useCallback((fileId: string) => {
    onFileDelete?.(fileId);
  }, [onFileDelete]);

  const handleShare = useCallback((file: FileResponse) => {
    onFileShare?.(file);
  }, [onFileShare]);

  const handlePreview = useCallback((file: FileResponse) => {
    onFilePreview?.(file);
  }, [onFilePreview]);

  const handleDownload = useCallback((fileId: string) => {
    // Optional callback for download tracking
  }, []);

  const handleVersioning = useCallback((file: FileResponse) => {
    onFileVersioning?.(file);
  }, [onFileVersioning]);

  if (files.length === 0) {
    return (
      <div className={`text-center py-12 ${className}`}>
        <div className="text-gray-400 dark:text-gray-500 mb-4">
          <DocumentIcon className="h-24 w-24 text-gray-400 dark:text-gray-500 mb-4 mx-auto" />
        </div>
        <h3 className="text-lg font-medium text-gray-900 dark:text-gray-100 mb-2">No files found</h3>
        <p className="text-gray-500 dark:text-gray-400">Upload some files to get started.</p>
      </div>
    );
  }

  return (
    <div className={`space-y-4 ${className}`}>
      {/* File Grid/List */}
      <div>
        {viewMode === 'grid' ? (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-4">
            {files.map(file => (
              <FileItem
                key={file.id}
                file={file}
                isSelected={selectedFiles.includes(file.id)}
                onSelect={handleFileSelect}
                onDelete={handleDelete}
                onShare={handleShare}
                onPreview={handlePreview}
                onDownload={handleDownload}
                onVersioning={handleVersioning}
                viewMode={viewMode}
                selectable={selectable}
                showShareAction={showShareAction}
                showDeleteAction={showDeleteAction}
              />
            ))}
          </div>
        ) : (
          <div className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700">
            {files.map(file => (
              <FileItem
                key={file.id}
                file={file}
                isSelected={selectedFiles.includes(file.id)}
                onSelect={handleFileSelect}
                onDelete={handleDelete}
                onShare={handleShare}
                onPreview={handlePreview}
                onDownload={handleDownload}
                onVersioning={handleVersioning}
                viewMode={viewMode}
                selectable={selectable}
                showShareAction={showShareAction}
                showDeleteAction={showDeleteAction}
              />
            ))}
          </div>
        )}
      </div>

      {/* Navigation/Pagination */}
      {showPagination && onPageChange && (
        <FileGridNavigation
          currentPage={currentPage}
          totalPages={totalPages}
          totalItems={totalItems}
          itemsPerPage={itemsPerPage}
          onPageChange={onPageChange}
          loading={loading}
        />
      )}
    </div>
  );
};