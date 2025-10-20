/**
 * MediaViewer Component
 * Modal để hiển thị media content (images, videos, documents, audio)
 */

'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { FileResponse } from '../../types/storage';

interface MediaViewerProps {
  isOpen: boolean;
  onClose: () => void;
  file: FileResponse | null;
  baseUrl?: string;
}

interface PreviewInfo {
  id: string;
  filename: string;
  fileType: string;
  previewGenerated: boolean;
  thumbnailSizes: string[];
  thumbnailUrls: Record<string, string>;
  previewUrl: string | null;
  previewMetadata: any;
}

export const MediaViewer: React.FC<MediaViewerProps> = ({
  isOpen,
  onClose,
  file,
  baseUrl = process.env.NEXT_PUBLIC_STORAGE_SERVICE_URL || 'http://localhost:7003'
}) => {
  const [previewInfo, setPreviewInfo] = useState<PreviewInfo | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [previewContent, setPreviewContent] = useState<string | null>(null);
  const [mediaUrl, setMediaUrl] = useState<string | null>(null);

  // Load preview information - using new direct preview API
  const loadPreviewInfo = useCallback(async (fileId: string) => {
    try {
      setLoading(true);
      setError(null);

      if (!fileId) {
        throw new Error('File ID is required');
      }

      // Try multiple token sources like storage service does
      let token = null;
      if (typeof window !== 'undefined') {
        token = localStorage.getItem('auth_token') || 
                localStorage.getItem(process.env.NEXT_PUBLIC_JWT_STORAGE_KEY || 'auth_token') ||
                sessionStorage.getItem('auth_token') ||
                sessionStorage.getItem(process.env.NEXT_PUBLIC_JWT_STORAGE_KEY || 'auth_token');
      }
      
      console.log('MediaViewer debug:', {
        fileId,
        baseUrl,
        hasToken: !!token,
        tokenLength: token?.length,
        envKey: process.env.NEXT_PUBLIC_JWT_STORAGE_KEY,
        localStorageAuth: localStorage.getItem('auth_token') ? 'found' : 'not found',
        localStorageEnv: localStorage.getItem(process.env.NEXT_PUBLIC_JWT_STORAGE_KEY || 'auth_token') ? 'found' : 'not found',
        file: file ? { id: file.id, name: file.name, mimeType: file.mimeType } : null
      });
      
      // For images, we can directly use the preview URL
      if (file?.mimeType?.startsWith('image/')) {
        // Add token to preview URL for authenticated access
        const previewUrl = `${baseUrl}/api/files/${fileId}/preview${token ? `?token=${encodeURIComponent(token)}` : ''}`;
        const downloadUrl = `${baseUrl}/api/files/download/${fileId}`;
        
        console.log('Image file detected, using direct preview:', previewUrl);
        
        // Create synthetic preview info for images
        const syntheticPreviewInfo: PreviewInfo = {
          id: fileId,
          filename: file.name || 'Unknown',
          fileType: file.type || 'image',
          previewGenerated: true,
          thumbnailSizes: ['original'],
          thumbnailUrls: {
            original: previewUrl
          },
          previewUrl: previewUrl,
          previewMetadata: {
            mimeType: file.mimeType,
            size: file.size
          }
        };
        
        setPreviewInfo(syntheticPreviewInfo);
        setMediaUrl(previewUrl);
        return;
      }
      
      // For non-image files, try to get file info and provide download
      const downloadUrl = `${baseUrl}/api/files/download/${fileId}`;
      const syntheticPreviewInfo: PreviewInfo = {
        id: fileId,
        filename: file?.name || 'Unknown',
        fileType: file?.type || 'unknown', 
        previewGenerated: false,
        thumbnailSizes: [],
        thumbnailUrls: {},
        previewUrl: null,
        previewMetadata: {
          mimeType: file?.mimeType,
          size: file?.size,
          downloadUrl: downloadUrl
        }
      };
      
      setPreviewInfo(syntheticPreviewInfo);
      setMediaUrl(downloadUrl);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load preview');
      console.error('Load preview info error:', err);
    } finally {
      setLoading(false);
    }
  }, [baseUrl]);

  // Load preview content for text-based files - using download API
  const loadPreviewContent = useCallback(async (fileId: string) => {
    try {
      // Use same token retrieval method
      let token = null;
      if (typeof window !== 'undefined') {
        token = localStorage.getItem('auth_token') || 
                localStorage.getItem(process.env.NEXT_PUBLIC_JWT_STORAGE_KEY || 'auth_token') ||
                sessionStorage.getItem('auth_token') ||
                sessionStorage.getItem(process.env.NEXT_PUBLIC_JWT_STORAGE_KEY || 'auth_token');
      }
      
      const response = await fetch(`${baseUrl}/api/files/download/${fileId}`, {
        headers: {
          'Authorization': token ? `Bearer ${token}` : '',
        },
      });
      
      if (!response.ok) {
        throw new Error('Failed to load file content');
      }

      const contentType = response.headers.get('content-type') || '';
      
      if (contentType.includes('text/')) {
        const textContent = await response.text();
        setPreviewContent(textContent);
      }
    } catch (err) {
      console.error('Load preview content error:', err);
    }
  }, [baseUrl]);

  // Load media URL with authentication - simplified
  const loadMediaUrl = useCallback(async (fileId: string) => {
    try {
      // For images, we already set direct preview URL
      if (file?.mimeType?.startsWith('image/')) {
        return; // Already handled in loadPreviewInfo
      }
      
      // For other files, set download URL
      const downloadUrl = `${baseUrl}/api/files/download/${fileId}`;
      setMediaUrl(downloadUrl);
    } catch (err) {
      console.error('Load media URL error:', err);
    }
  }, [baseUrl, file]);

  // Reset state when file changes
  useEffect(() => {
    if (file && isOpen) {
      setPreviewInfo(null);
      setPreviewContent(null);
      setError(null);
      setMediaUrl(null);
      loadPreviewInfo(file.id);
      
      // Load text content for documents
      if (file.mimeType.includes('text/') || file.mimeType.includes('pdf')) {
        loadPreviewContent(file.id);
      }
      
      // Load media URL for video/audio
      if (file.mimeType.startsWith('video/') || file.mimeType.startsWith('audio/')) {
        loadMediaUrl(file.id);
      }
    }
    
    // No cleanup needed for direct URLs
  }, [file, isOpen, loadPreviewInfo, loadPreviewContent, loadMediaUrl]);

  // Handle keyboard events
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };

    if (isOpen) {
      document.addEventListener('keydown', handleKeyDown);
      document.body.style.overflow = 'hidden';
    }

    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      document.body.style.overflow = 'unset';
    };
  }, [isOpen, onClose]);

  if (!isOpen || !file) {
    return null;
  }

  const getToken = () => {
    if (typeof window === 'undefined') return null;
    return (
      localStorage.getItem('auth_token') ||
      localStorage.getItem(process.env.NEXT_PUBLIC_JWT_STORAGE_KEY || 'auth_token') ||
      sessionStorage.getItem('auth_token') ||
      sessionStorage.getItem(process.env.NEXT_PUBLIC_JWT_STORAGE_KEY || 'auth_token')
    );
  };

  const getPreviewUrl = (fileId: string) => {
    const token = getToken();
    return `${baseUrl}/api/files/${fileId}/preview${token ? `?token=${encodeURIComponent(token)}` : ''}`;
  };
  const getThumbnailUrl = (fileId: string, size: string = '600') =>
    `${baseUrl}/api/files/${fileId}/preview`;

  const renderMediaContent = () => {
    if (loading) {
      return (
        <div className="flex items-center justify-center h-96">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-500"></div>
        </div>
      );
    }

    if (error) {
      return (
        <div className="flex items-center justify-center h-96">
          <div className="text-center">
            <div className="text-red-500 dark:text-red-400 mb-2">
              <svg className="h-12 w-12 mx-auto" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
            </div>
            <p className="text-gray-600 dark:text-gray-300 mb-2">{error}</p>
            <p className="text-sm text-gray-500 dark:text-gray-400 mb-4">Preview might not be available for this file type</p>
            <button 
              onClick={() => file && loadPreviewInfo(file.id)}
              className="px-4 py-2 bg-blue-500 dark:bg-blue-600 text-white rounded hover:bg-blue-600 dark:hover:bg-blue-500 text-sm transition-colors"
            >
              Retry
            </button>
          </div>
        </div>
      );
    }

    // Image preview
    if (file.mimeType.startsWith('image/')) {
      return (
        <div className="flex items-center justify-center max-h-[80vh]">
          <img
            src={getPreviewUrl(file.id)}
            alt={file.name}
            className="max-w-full max-h-full object-contain rounded-lg shadow-lg"
            onError={(e) => {
              // Fallback to thumbnail if preview fails
              const img = e.target as HTMLImageElement;
              if (previewInfo?.thumbnailUrls && Object.keys(previewInfo.thumbnailUrls).length > 0) {
                const largestThumbnail = Object.keys(previewInfo.thumbnailUrls).sort((a, b) => parseInt(b) - parseInt(a))[0];
                img.src = `${baseUrl}${previewInfo.thumbnailUrls[largestThumbnail]}`;
              }
            }}
          />
        </div>
      );
    }

    // Video preview
    if (file.mimeType.startsWith('video/')) {
      return (
        <div className="flex flex-col items-center justify-center max-h-[80vh]">
          <div className="w-full max-w-3xl">
            {mediaUrl ? (
              <video
                controls
                className="w-full rounded-lg shadow-lg"
                poster={previewInfo?.thumbnailUrls && Object.keys(previewInfo.thumbnailUrls).length > 0 
                  ? `${baseUrl}${previewInfo.thumbnailUrls['300'] || Object.values(previewInfo.thumbnailUrls)[0]}`
                  : undefined
                }
              >
                <source 
                  src={mediaUrl} 
                  type={file.mimeType} 
                />
                Your browser does not support the video tag.
              </video>
            ) : (
              <div className="flex items-center justify-center h-64 bg-gray-100 rounded-lg">
                <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-500"></div>
              </div>
            )}
            <div className="mt-4 text-center">
              <p className="text-gray-600 dark:text-gray-300 mb-2">{file.name}</p>
              <p className="text-sm text-gray-500 dark:text-gray-400">Video size: {formatFileSize(file.size)}</p>
            </div>
          </div>
        </div>
      );
    }

    // Audio preview
    if (file.mimeType.startsWith('audio/')) {
      return (
        <div className="flex flex-col items-center justify-center h-96">
          <div className="w-full max-w-lg">
            <div className="mb-6">
              <div className="w-32 h-32 bg-gradient-to-br from-purple-400 to-blue-500 rounded-full flex items-center justify-center mx-auto mb-4">
                <svg className="h-16 w-16 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19V6l12-3v13M9 19c0 1.105-1.343 2-3 2s-3-.895-3-2 1.343-2 3-2 3 .895 3 2zm12-3c0 1.105-1.343 2-3 2s-3-.895-3-2 1.343-2 3-2 3 .895 3 2zM9 10l12-3" />
                </svg>
              </div>
            </div>
            {mediaUrl ? (
              <audio
                controls
                className="w-full"
                src={mediaUrl}
              >
                Your browser does not support the audio element.
              </audio>
            ) : (
              <div className="flex items-center justify-center h-12 bg-gray-100 rounded-lg">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-500"></div>
              </div>
            )}
            <div className="mt-4 text-center">
              <p className="text-gray-600 dark:text-gray-300 mb-2">{file.name}</p>
              <p className="text-sm text-gray-500 dark:text-gray-400">Audio size: {formatFileSize(file.size)}</p>
              {previewInfo?.previewMetadata && previewInfo.previewMetadata.duration && (
                <p className="text-sm text-gray-500 dark:text-gray-400">Duration: {Math.round(previewInfo.previewMetadata.duration)}s</p>
              )}
            </div>
          </div>
        </div>
      );
    }

    // Document/Text preview
    if (file.mimeType.includes('text/') || file.mimeType.includes('pdf') || file.mimeType.includes('document')) {
      return (
        <div className="max-h-[80vh] overflow-y-auto">
          {previewContent ? (
            <div className="bg-gray-50 dark:bg-gray-700 p-6 rounded-lg">
              <pre className="whitespace-pre-wrap text-sm text-gray-800 dark:text-gray-200 font-mono">
                {previewContent.length > 5000 
                  ? `${previewContent.substring(0, 5000)}...\n\n[Content truncated - Download full file to view all content]`
                  : previewContent
                }
              </pre>
            </div>
          ) : (
            <div className="text-center py-12">
              <div className="mb-4">
                <svg className="h-16 w-16 text-gray-400 dark:text-gray-500 mx-auto" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                </svg>
              </div>
              <p className="text-gray-600 dark:text-gray-300 mb-2">Document Preview</p>
              <p className="text-sm text-gray-500 dark:text-gray-400">Click download to view full document</p>
            </div>
          )}
        </div>
      );
    }

    // Fallback for other file types
    return (
      <div className="flex items-center justify-center h-96">
        <div className="text-center">
          <div className="mb-4">
            <svg className="h-16 w-16 text-gray-400 dark:text-gray-500 mx-auto" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
            </svg>
          </div>
          <p className="text-gray-600 dark:text-gray-300 mb-2">Preview Not Available</p>
          <p className="text-sm text-gray-500 dark:text-gray-400">This file type doesn&apos;t support preview</p>
        </div>
      </div>
    );
  };

  const handleDownload = async () => {
    try {
      // Use same token retrieval method  
      let token = null;
      if (typeof window !== 'undefined') {
        token = localStorage.getItem('auth_token') || 
                localStorage.getItem(process.env.NEXT_PUBLIC_JWT_STORAGE_KEY || 'auth_token') ||
                sessionStorage.getItem('auth_token') ||
                sessionStorage.getItem(process.env.NEXT_PUBLIC_JWT_STORAGE_KEY || 'auth_token');
      }
      
      const url = `${baseUrl}/api/files/download/${file.id}`;
      
      const response = await fetch(url, {
        headers: {
          'Authorization': token ? `Bearer ${token}` : '',
        },
      });

      if (!response.ok) {
        throw new Error(`Download failed: ${response.statusText}`);
      }

      // Get filename from Content-Disposition header
      const contentDisposition = response.headers.get('Content-Disposition');
      let filename = file.name;
      
      if (contentDisposition) {
        const matches = contentDisposition.match(/filename="(.+)"/);
        if (matches) {
          filename = matches[1];
        }
      }

      // Download file
      const blob = await response.blob();
      const downloadUrl = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = downloadUrl;
      link.download = filename;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.URL.revokeObjectURL(downloadUrl);
    } catch (error) {
      console.error('Download failed:', error);
    }
  };

  const formatFileSize = (bytes: number): string => {
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    if (bytes === 0) return '0 Bytes';
    const i = Math.floor(Math.log(bytes) / Math.log(1024));
    return `${(bytes / Math.pow(1024, i)).toFixed(2)} ${sizes[i]}`;
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-75 flex items-center justify-center z-50 p-4">
      <div className="bg-white dark:bg-gray-800 rounded-lg max-w-6xl max-h-[95vh] w-full flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between p-4 border-b border-gray-200 dark:border-gray-700">
          <div className="flex-1 min-w-0">
            <h3 className="text-lg font-medium text-gray-900 dark:text-gray-100 truncate">
              {file.name}
            </h3>
            <div className="flex items-center space-x-4 mt-1 text-sm text-gray-500 dark:text-gray-400">
              <span>{formatFileSize(file.size)}</span>
              <span>{file.type}</span>
              {previewInfo?.previewMetadata && (
                <>
                  {previewInfo.previewMetadata.width && previewInfo.previewMetadata.height && (
                    <span>{previewInfo.previewMetadata.width} × {previewInfo.previewMetadata.height}</span>
                  )}
                  {previewInfo.previewMetadata.pages && (
                    <span>{previewInfo.previewMetadata.pages} pages</span>
                  )}
                </>
              )}
            </div>
          </div>
          
          {/* Actions */}
          <div className="flex items-center space-x-2 ml-4">
            <button
              onClick={handleDownload}
              className="px-3 py-2 text-sm bg-blue-600 dark:bg-blue-500 text-white rounded-md hover:bg-blue-700 dark:hover:bg-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-500 dark:focus:ring-blue-400 focus:ring-offset-2 dark:focus:ring-offset-gray-800 transition-colors"
            >
              Download
            </button>
            <button
              onClick={onClose}
              className="p-2 text-gray-400 dark:text-gray-500 hover:text-gray-600 dark:hover:text-gray-300 focus:outline-none focus:ring-2 focus:ring-gray-500 dark:focus:ring-gray-400 focus:ring-offset-2 dark:focus:ring-offset-gray-800 rounded-md transition-colors"
            >
              <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>
        </div>

        {/* Content */}
        <div className="flex-1 p-4 overflow-hidden">
          {renderMediaContent()}
        </div>
      </div>
    </div>
  );
};

export default MediaViewer;