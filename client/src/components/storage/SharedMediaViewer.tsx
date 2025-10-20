'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { FileIcon } from './FileIcon';

interface SharedFileData {
  id: string;
  name?: string;
  originalName: string;
  mimeType: string;
  fileSize: number;
  fileType: string;
  thumbnailPath?: string;
  previewPath?: string;
  hasThumbnail?: boolean;
  hasPreview?: boolean;
}

interface PreviewInfo {
  success: boolean;
  data?: {
    id: string;
    fileId: string;
    previewType: string;
    previewPath: string;
    thumbnailUrls?: Record<string, string>;
    previewMetadata?: {
      width?: number;
      height?: number;
      duration?: number;
      pages?: number;
    };
  };
}

interface SharedMediaViewerProps {
  isOpen: boolean;
  onClose: () => void;
  file: SharedFileData | null;
  shareToken: string;
  baseUrl?: string;
  canDownload?: boolean;
}

export const SharedMediaViewer: React.FC<SharedMediaViewerProps> = ({
  isOpen,
  onClose,
  file,
  shareToken,
  baseUrl = process.env.NEXT_PUBLIC_STORAGE_SERVICE_URL || 'http://localhost:7003',
  canDownload = true
}) => {
  const [previewInfo, setPreviewInfo] = useState<PreviewInfo | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [previewContent, setPreviewContent] = useState<string | null>(null);
  const [mediaUrl, setMediaUrl] = useState<string | null>(null);

  // Load preview information for shared file
  const loadPreviewInfo = useCallback(async (fileId: string) => {
    try {
      setLoading(true);
      setError(null);

      console.log('SharedMediaViewer debug:', {
        fileId,
        shareToken,
        baseUrl,
        file: file ? { id: file.id, name: file.originalName } : null
      });

      // For shared files, skip preview info loading for now
      // Just set basic preview info to enable media playback
      console.log('SharedMediaViewer: Skipping preview info for shared file');
      setPreviewInfo({
        success: true,
        data: {
          id: `shared-${fileId}`,
          fileId: fileId,
          previewType: 'shared',
          previewPath: `/api/shares/${shareToken}/preview`,
          thumbnailUrls: {},
          previewMetadata: {}
        }
      });
    } catch (err) {
      console.error('Load preview info error:', err);
      setError(err instanceof Error ? err.message : 'Failed to load preview');
    } finally {
      setLoading(false);
    }
  }, [baseUrl, shareToken]);

  // Load preview content for text-based files using share endpoint
  const loadPreviewContent = useCallback(async (fileId: string) => {
    try {
      const response = await fetch(`${baseUrl}/api/shares/${shareToken}/preview`);
      
      if (!response.ok) {
        throw new Error('Failed to load preview content');
      }

      const contentType = response.headers.get('content-type') || '';
      
      if (contentType.includes('text/')) {
        const textContent = await response.text();
        setPreviewContent(textContent);
      }
    } catch (err) {
      console.error('Load preview content error:', err);
    }
  }, [baseUrl, shareToken]);

  // Load media URL for shared file - using share endpoint
  const loadMediaUrl = useCallback(async (fileId: string) => {
    try {
      // For shared files, use the share preview URL
      // This endpoint now serves full file content for media files
      const sharePreviewUrl = `${baseUrl}/api/shares/${shareToken}/preview`;
      setMediaUrl(sharePreviewUrl);
      
      console.log('SharedMediaViewer: Using direct share preview URL:', sharePreviewUrl);
    } catch (err) {
      console.error('Load media URL error:', err);
    }
  }, [baseUrl, shareToken]);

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
    
    // Cleanup blob URL when component unmounts or file changes
    return () => {
      if (mediaUrl) {
        URL.revokeObjectURL(mediaUrl);
      }
    };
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
      document.body.style.overflow = 'auto';
    };
  }, [isOpen, onClose]);

  if (!isOpen || !file) return null;

  const formatFileSize = (bytes: number): string => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  const getPreviewUrl = (fileId: string): string => {
    return `${baseUrl}/api/previews/${fileId}/content`;
  };

  const renderPreview = () => {
    // Loading state
    if (loading) {
      return (
        <div className="flex items-center justify-center h-96">
          <div className="text-center">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-500 dark:border-blue-400 mx-auto mb-4"></div>
            <p className="text-gray-600 dark:text-gray-400">Loading preview...</p>
          </div>
        </div>
      );
    }

    // Error state with retry
    if (error) {
      return (
        <div className="flex items-center justify-center h-96">
          <div className="text-center">
            <div className="w-16 h-16 bg-red-100 dark:bg-red-900/20 rounded-full flex items-center justify-center mx-auto mb-4">
              <svg className="h-8 w-8 text-red-500 dark:text-red-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
            </div>
            <p className="text-gray-600 dark:text-gray-400 mb-2">{error}</p>
            <p className="text-sm text-gray-500 dark:text-gray-500 mb-4">Preview might not be available for this file type</p>
            <button
              onClick={() => file && loadPreviewInfo(file.id)}
              className="px-4 py-2 bg-blue-500 dark:bg-blue-600 text-white rounded hover:bg-blue-600 dark:hover:bg-blue-700 text-sm transition-colors"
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
        <div className="flex items-center justify-center h-96">
          <img
            src={mediaUrl || `${baseUrl}/api/shares/${shareToken}/preview`}
            alt={file.originalName}
            className="max-w-full max-h-full object-contain rounded-lg shadow-lg"
            onError={(e) => {
              console.error('Image load failed for shared file');
              setError('Image not available for this shared file');
            }}
          />
        </div>
      );
    }

    // Video preview
    if (file.mimeType.startsWith('video/')) {
      return (
        <div className="flex flex-col items-center justify-center h-96">
          <div className="w-full max-w-3xl">
            <video
              controls
              className="w-full rounded-lg shadow-lg"
              poster={previewInfo?.data?.thumbnailUrls && Object.keys(previewInfo.data.thumbnailUrls).length > 0
                ? `${baseUrl}${previewInfo.data.thumbnailUrls['300'] || Object.values(previewInfo.data.thumbnailUrls)[0]}`
                : undefined
              }
            >
              <source 
                src={mediaUrl || `${baseUrl}/api/shares/${shareToken}/preview`} 
                type={file.mimeType} 
              />
              Your browser does not support the video tag.
            </video>
            <div className="mt-4 text-center">
              <p className="text-gray-600 mb-2">{file.originalName}</p>
              <p className="text-sm text-gray-500">Video size: {formatFileSize(file.fileSize)}</p>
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
            <audio
              controls
              className="w-full"
              src={mediaUrl || `${baseUrl}/api/shares/${shareToken}/preview`}
            >
              Your browser does not support the audio element.
            </audio>
            <div className="mt-4 text-center">
              <p className="text-gray-600 mb-2">{file.originalName}</p>
              <p className="text-sm text-gray-500">Audio size: {formatFileSize(file.fileSize)}</p>
              {previewInfo?.data?.previewMetadata && previewInfo.data.previewMetadata.duration && (
                <p className="text-sm text-gray-500">Duration: {Math.round(previewInfo.data.previewMetadata.duration)}s</p>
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
          <div className="bg-white dark:bg-gray-800 p-6 rounded-lg">
            {previewContent ? (
              <pre className="whitespace-pre-wrap text-sm text-gray-800 dark:text-gray-200 font-mono">
                {previewContent}
              </pre>
            ) : (
              <div className="text-center py-12">
                <svg className="h-16 w-16 text-gray-400 dark:text-gray-500 mx-auto mb-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                </svg>
                <p className="text-gray-600 dark:text-gray-400 mb-2">Document Preview</p>
                <p className="text-sm text-gray-500 dark:text-gray-500">Preview content loading...</p>
              </div>
            )}
          </div>
        </div>
      );
    }

    // Default/Unknown file type
    return (
      <div className="flex items-center justify-center h-96">
        <div className="text-center">
          <div className="w-16 h-16 bg-gray-100 dark:bg-gray-700 rounded-lg flex items-center justify-center mx-auto mb-4">
            <svg className="h-8 w-8 text-gray-400 dark:text-gray-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
            </svg>
          </div>
          <p className="text-gray-600 dark:text-gray-400 mb-2">File Preview</p>
          <p className="text-sm text-gray-500 dark:text-gray-400 mb-1">{file.originalName}</p>
          <p className="text-xs text-gray-400 dark:text-gray-500">
            <span>{formatFileSize(file.fileSize)}</span>
          </p>
        </div>
      </div>
    );
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-75 dark:bg-black dark:bg-opacity-90">
      <div className="bg-white dark:bg-gray-800 rounded-lg max-w-7xl max-h-[95vh] w-full mx-4 overflow-hidden border border-gray-200 dark:border-gray-700">
        {/* Header */}
        <div className="flex items-center justify-between p-4 border-b border-gray-200 dark:border-gray-700">
          <div className="flex items-center space-x-3">
            <div className="w-8 h-8 bg-blue-100 dark:bg-blue-900/20 rounded-lg flex items-center justify-center">
              <svg className="h-5 w-5 text-blue-600 dark:text-blue-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
              </svg>
            </div>
            <div>
              <h3 className="text-lg font-medium text-gray-900 dark:text-gray-100">{file.originalName}</h3>
              <p className="text-sm text-gray-500 dark:text-gray-400">Shared file preview</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 text-gray-400 dark:text-gray-500 hover:text-gray-600 dark:hover:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg transition-colors"
          >
            <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        {/* Content */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 p-6">
          {/* Left Column - Preview */}
          <div className="space-y-4">
            <h4 className="text-lg font-medium text-gray-900 dark:text-gray-100 flex items-center">
              <svg className="h-5 w-5 mr-2 text-blue-500 dark:text-blue-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
              </svg>
              File Preview
            </h4>
            <div className="bg-gray-50 dark:bg-gray-700 rounded-lg p-4">
              {renderPreview()}
            </div>
          </div>

          {/* Right Column - File Information */}
          <div className="space-y-6">
            <h4 className="text-lg font-medium text-gray-900 dark:text-gray-100 flex items-center">
              <svg className="h-5 w-5 mr-2 text-green-500 dark:text-green-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
              </svg>
              File Information
            </h4>

            {/* File Details */}
            <div className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-600 p-4 space-y-4">
              <div className="flex items-center space-x-3">
                <FileIcon mimeType={file.mimeType} className="h-10 w-10" />
                <div className="flex-1 min-w-0">
                  <h5 className="font-medium text-gray-900 dark:text-gray-100 truncate">{file.originalName}</h5>
                  <p className="text-sm text-gray-500 dark:text-gray-400">{file.fileType.toUpperCase()} • {file.mimeType}</p>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4 text-sm">
                <div>
                  <span className="text-gray-500 dark:text-gray-400">File Size</span>
                  <p className="font-medium text-gray-900 dark:text-gray-100">{formatFileSize(file.fileSize)}</p>
                </div>
                <div>
                  <span className="text-gray-500 dark:text-gray-400">File Type</span>
                  <p className="font-medium text-gray-900 dark:text-gray-100">{file.mimeType}</p>
                </div>
              </div>

              {/* Quick Actions */}
              <div className="border-t border-gray-200 dark:border-gray-600 pt-4">
                <h6 className="text-sm font-medium text-gray-900 dark:text-gray-100 mb-3">Quick Actions</h6>
                <div className="space-y-2">
                  {canDownload && (
                    <button
                      onClick={() => {
                        // Trigger download from parent component
                        if (window.opener) {
                          // If opened in new window, try to trigger download in parent
                          window.opener.postMessage({ type: 'DOWNLOAD_FILE', fileId: file.id }, '*');
                        }
                      }}
                      className="w-full flex items-center justify-center px-3 py-2 bg-blue-600 dark:bg-blue-500 text-white rounded-lg hover:bg-blue-700 dark:hover:bg-blue-600 transition-colors text-sm"
                    >
                      <svg className="h-4 w-4 mr-2" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                      </svg>
                      Download File
                    </button>
                  )}

                  <button
                    onClick={() => {
                      const url = window.location.href;
                      navigator.clipboard.writeText(url).then(() => {
                        // Could show a toast notification
                      });
                    }}
                    className="w-full flex items-center justify-center px-3 py-2 bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300 rounded-lg hover:bg-gray-200 dark:hover:bg-gray-600 transition-colors text-sm"
                  >
                    <svg className="h-4 w-4 mr-2" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z" />
                    </svg>
                    Copy Share Link
                  </button>
                </div>
              </div>
            </div>

            {/* File Metadata */}
            <div className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-600 p-4">
              <h6 className="text-sm font-medium text-gray-900 dark:text-gray-100 mb-3 flex items-center">
                <svg className="h-4 w-4 mr-2 text-purple-500 dark:text-purple-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
                </svg>
                File Metadata
              </h6>
              <div className="space-y-2 text-sm">
                <div className="flex justify-between">
                  <span className="text-gray-500 dark:text-gray-400">File ID</span>
                  <span className="font-mono text-gray-900 dark:text-gray-100 text-xs">{file.id.slice(0, 8)}...</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-500 dark:text-gray-400">Original Name</span>
                  <span className="text-gray-900 dark:text-gray-100 truncate max-w-32" title={file.originalName}>
                    {file.originalName}
                  </span>
                </div>
                {file.hasThumbnail && (
                  <div className="flex justify-between">
                    <span className="text-gray-500 dark:text-gray-400">Thumbnail</span>
                    <span className="text-green-600 dark:text-green-400">Available</span>
                  </div>
                )}
                {file.hasPreview && (
                  <div className="flex justify-between">
                    <span className="text-gray-500 dark:text-gray-400">Preview</span>
                    <span className="text-green-600 dark:text-green-400">Available</span>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};