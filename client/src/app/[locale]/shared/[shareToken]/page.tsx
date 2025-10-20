/**
 * Shared File/Folder Access Page
 * Public access cho shared content với token validation
 */

'use client';

import React, { useState, useEffect } from 'react';
import { storageService } from '../../../../lib/storage.service';
import { FileIcon } from '../../../../components/storage/FileIcon';
import { SharedMediaViewer } from '../../../../components/storage/SharedMediaViewer';
import { FileGrid } from '../../../../components/storage/FileGrid';
import { ThemeSwitcher } from '../../../../components/ui/ThemeSwitcher';
import { LanguageSwitcher } from '../../../../components/ui/LanguageSwitcher';
import { FileResponse } from '../../../../types/storage';

interface SharedContentData {
  share: {
    id: string;
    shareToken: string;
    shareType: 'public' | 'private' | 'password';
    permissionType: 'view' | 'download' | 'edit';
    shareTitle?: string;
    shareDescription?: string;
    expiresAt?: string;
    isActive: boolean;
    createdAt: string;
  };
  content: {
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
  };
  accessUrl: string;
}

interface SharedPageProps {
  params: {
    shareToken: string;
  };
}

export default function SharedPage({ params }: SharedPageProps) {
  const { shareToken } = params;
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [sharedContent, setSharedContent] = useState<SharedContentData | null>(null);
  const [password, setPassword] = useState('');
  const [showPasswordForm, setShowPasswordForm] = useState(false);
  const [downloading, setDownloading] = useState(false);
  const [showMediaViewer, setShowMediaViewer] = useState(false);

  // Load shared content
  useEffect(() => {
    loadSharedContent();
  }, [shareToken]);

  const loadSharedContent = async () => {
    try {
      setLoading(true);
      setError(null);

      const response = await fetch(`${process.env.NEXT_PUBLIC_STORAGE_SERVICE_URL}/api/shares/${shareToken}/access`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({}),
      });

      const data = await response.json();

      if (!response.ok) {
        if (response.status === 401 && data.error?.code === 'PASSWORD_REQUIRED') {
          setShowPasswordForm(true);
          setLoading(false);
          return;
        }
        throw new Error(data.error?.message || 'Failed to load shared content');
      }

      if (data.success && data.data) {
        setSharedContent(data.data);
        setShowPasswordForm(false);
      } else {
        throw new Error('Invalid response format');
      }
    } catch (err: any) {
      console.error('Load shared content error:', err);
      setError(err.message || 'Failed to load shared content');
    } finally {
      setLoading(false);
    }
  };

  const handlePasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!password.trim()) return;

    try {
      setLoading(true);
      setError(null);

      const response = await fetch(`${process.env.NEXT_PUBLIC_STORAGE_SERVICE_URL}/api/shares/${shareToken}/verify`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ password }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error?.message || 'Invalid password');
      }

      // Reload content after successful password verification
      await loadSharedContent();
    } catch (err: any) {
      console.error('Password verification error:', err);
      setError(err.message || 'Password verification failed');
      setLoading(false);
    }
  };

  const handleDownload = async () => {
    if (!sharedContent?.content) return;

    try {
      setDownloading(true);
      
      const response = await fetch(`${process.env.NEXT_PUBLIC_STORAGE_SERVICE_URL}${sharedContent.accessUrl}`, {
        method: 'GET',
      });

      if (!response.ok) {
        throw new Error('Download failed');
      }

      // Create download link
      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = sharedContent.content.originalName;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);
    } catch (err: any) {
      console.error('Download error:', err);
      setError('Download failed. Please try again.');
    } finally {
      setDownloading(false);
    }
  };

  // Format file size
  const formatFileSize = (bytes: number): string => {
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    if (bytes === 0) return '0 Bytes';
    const i = Math.floor(Math.log(bytes) / Math.log(1024));
    const size = (bytes / Math.pow(1024, i)).toFixed(2);
    return `${size} ${sizes[i]}`;
  };

  // Convert shared content to FileResponse format for FileGrid
  const convertToFileResponse = (sharedContent: SharedContentData): FileResponse[] => {
    if (!sharedContent) return [];

    const { share, content } = sharedContent;

    // For folder content, we might need to handle differently
    // For now, return empty array for folders
    if (content.fileType === 'folder') {
      return [];
    }

    // Convert single file to FileResponse format
    const fileResponse: FileResponse = {
      id: content.id,
      name: content.name || content.originalName,
      originalName: content.originalName,
      size: content.fileSize,
      type: content.fileType,
      mimeType: content.mimeType,
      url: `${process.env.NEXT_PUBLIC_STORAGE_SERVICE_URL}${sharedContent.accessUrl}`,
      thumbnailUrl: content.thumbnailPath ? `${process.env.NEXT_PUBLIC_STORAGE_SERVICE_URL}${content.thumbnailPath}` : undefined,
      previewUrl: content.previewPath ? `${process.env.NEXT_PUBLIC_STORAGE_SERVICE_URL}${content.previewPath}` : undefined,
      metadata: {
        hasThumbnail: content.hasThumbnail,
        hasPreview: content.hasPreview,
        fileSize: content.fileSize,
        mimeType: content.mimeType,
        originalName: content.originalName
      },
      createdAt: new Date(share.createdAt),
      updatedAt: new Date(share.createdAt)
    };

    return [fileResponse];
  };

  // Loading state
  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 dark:bg-gray-900 flex items-center justify-center">
        <div className="text-center">
          <svg className="h-12 w-12 animate-spin text-blue-500 dark:text-blue-400 mb-4 mx-auto" fill="none" viewBox="0 0 24 24">
            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
          </svg>
          <p className="text-gray-600 dark:text-gray-400">Loading shared content...</p>
        </div>
      </div>
    );
  }

  // Password form
  if (showPasswordForm) {
    return (
      <div className="min-h-screen bg-gray-50 dark:bg-gray-900 flex items-center justify-center">
        <div className="max-w-md w-full mx-4">
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow-lg p-6 border border-gray-200 dark:border-gray-700">
            <div className="text-center mb-6">
              <svg className="h-12 w-12 text-yellow-500 dark:text-yellow-400 mb-4 mx-auto" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 7a2 2 0 012 2m4 0a6 6 0 01-7.743 5.743L11 17H9v2H7v2H4a1 1 0 01-1-1v-2.586a1 1 0 01.293-.707l5.964-5.964A6 6 0 1121 9z" />
              </svg>
              <h1 className="text-2xl font-bold text-gray-900 dark:text-gray-100 mb-2">Password Required</h1>
              <p className="text-gray-600 dark:text-gray-400">This shared content is password protected</p>
            </div>

            <form onSubmit={handlePasswordSubmit} className="space-y-4">
              <div>
                <label htmlFor="password" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Enter Password
                </label>
                <input
                  type="password"
                  id="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100 focus:ring-2 focus:ring-blue-500 dark:focus:ring-blue-400 focus:border-blue-500 dark:focus:border-blue-400"
                  placeholder="Enter password to access"
                  required
                />
              </div>

              {error && (
                <div className="p-3 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg">
                  <div className="flex items-center">
                    <svg className="h-5 w-5 text-red-500 dark:text-red-400 mr-2" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.964-.833-2.732 0L4.082 16.5c-.77.833.192 2.5 1.732 2.5z" />
                    </svg>
                    <p className="text-sm text-red-800 dark:text-red-200">{error}</p>
                  </div>
                </div>
              )}

              <button
                type="submit"
                disabled={!password.trim() || loading}
                className="w-full px-4 py-2 bg-blue-600 dark:bg-blue-500 text-white rounded-lg hover:bg-blue-700 dark:hover:bg-blue-600 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {loading ? 'Verifying...' : 'Access Content'}
              </button>
            </form>
          </div>
        </div>
      </div>
    );
  }

  // Error state
  if (error && !sharedContent) {
    return (
      <div className="min-h-screen bg-gray-50 dark:bg-gray-900 flex items-center justify-center">
        <div className="max-w-md w-full mx-4">
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow-lg p-6 text-center border border-gray-200 dark:border-gray-700">
            <svg className="h-12 w-12 text-red-500 dark:text-red-400 mb-4 mx-auto" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.964-.833-2.732 0L4.082 16.5c-.77.833.192 2.5 1.732 2.5z" />
            </svg>
            <h1 className="text-2xl font-bold text-gray-900 dark:text-gray-100 mb-2">Access Denied</h1>
            <p className="text-gray-600 dark:text-gray-400 mb-4">{error}</p>
            <button
              onClick={() => window.location.reload()}
              className="px-4 py-2 bg-blue-600 dark:bg-blue-500 text-white rounded-lg hover:bg-blue-700 dark:hover:bg-blue-600"
            >
              Try Again
            </button>
          </div>
        </div>
      </div>
    );
  }

  // Main content display
  if (!sharedContent) {
    return (
      <div className="min-h-screen bg-gray-50 dark:bg-gray-900 flex items-center justify-center">
        <div className="text-center">
          <p className="text-gray-500 dark:text-gray-400">No content found</p>
        </div>
      </div>
    );
  }

  const { share, content } = sharedContent;
  const isFile = content.fileType !== 'folder';
  const canDownload = share.permissionType === 'download' || share.permissionType === 'edit';

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900">
      {/* Header */}
      <div className="bg-white dark:bg-gray-800 shadow-sm border-b border-gray-200 dark:border-gray-700">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            <div className="flex items-center">
              <svg className="h-8 w-8 text-blue-500 dark:text-blue-400 mr-3" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8.684 13.342C8.886 12.938 9 12.482 9 12c0-.482-.114-.938-.316-1.342m0 2.684a3 3 0 110-2.684m0 2.684l6.632 3.316m-6.632-6l6.632-3.316m0 0a3 3 0 105.367-2.684 3 3 0 00-5.367 2.684zm0 9.316a3 3 0 105.367 2.684 3 3 0 00-5.367-2.684z" />
              </svg>
              <h1 className="text-xl font-semibold text-gray-900 dark:text-gray-100">Shared Content</h1>
            </div>
            <div className="flex items-center space-x-4">
              <LanguageSwitcher />
              <ThemeSwitcher />
            </div>
          </div>
        </div>
      </div>

      {/* Content */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Share Info Header */}
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700 p-6 mb-6">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-xl font-semibold text-gray-900 dark:text-gray-100">
                {share.shareTitle || content.originalName}
              </h2>
              {share.shareDescription && (
                <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">{share.shareDescription}</p>
              )}
            </div>
            <div className="flex items-center space-x-2">
              <span className={`px-3 py-1 text-sm font-medium rounded-full ${
                share.shareType === 'public' ? 'bg-green-100 dark:bg-green-900/20 text-green-800 dark:text-green-200' :
                share.shareType === 'private' ? 'bg-gray-100 dark:bg-gray-700 text-gray-800 dark:text-gray-200' :
                'bg-yellow-100 dark:bg-yellow-900/20 text-yellow-800 dark:text-yellow-200'
              }`}>
                {share.shareType}
              </span>
              <span className={`px-3 py-1 text-sm font-medium rounded-full ${
                share.permissionType === 'view' ? 'bg-blue-100 dark:bg-blue-900/20 text-blue-800 dark:text-blue-200' :
                share.permissionType === 'download' ? 'bg-green-100 dark:bg-green-900/20 text-green-800 dark:text-green-200' :
                'bg-purple-100 dark:bg-purple-900/20 text-purple-800 dark:text-purple-200'
              }`}>
                {share.permissionType}
              </span>
            </div>
          </div>

          <div className="flex items-center text-sm text-gray-500 dark:text-gray-400 space-x-4">
            <span>Shared content</span>
            <span>•</span>
            <span>{new Date(share.createdAt).toLocaleDateString()}</span>
            {share.expiresAt && (
              <>
                <span>•</span>
                <span>Expires: {new Date(share.expiresAt).toLocaleDateString()}</span>
              </>
            )}
          </div>
        </div>

        {/* File Table/List */}
        {isFile && sharedContent ? (
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700 overflow-hidden">
            <div className="p-6 border-b border-gray-200 dark:border-gray-700">
              <h3 className="text-lg font-medium text-gray-900 dark:text-gray-100">Files</h3>
              <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">
                {convertToFileResponse(sharedContent).length} file{convertToFileResponse(sharedContent).length !== 1 ? 's' : ''} shared
              </p>
            </div>

            <FileGrid
              files={convertToFileResponse(sharedContent)}
              viewMode="list"
              onFilePreview={(file) => setShowMediaViewer(true)}
              onFileDelete={() => {}} // No delete for shared files
              onFileShare={() => {}} // No share for shared files
              showShareAction={false}
              showDeleteAction={false}
              className="border-0"
            />
          </div>
        ) : (
          /* Folder Content */
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700 p-6">
            <div className="flex items-center space-x-4 mb-6">
              <div className="flex-shrink-0">
                <svg className="h-12 w-12 text-blue-500 dark:text-blue-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 7v10a2 2 0 002 2h14a2 2 0 002-2V9a1 1 0 00-1-1H6a1 1 0 01-1-1V7a1 1 0 011-1h7a1 1 0 011 1v1" />
                </svg>
              </div>
              <div className="flex-1 min-w-0">
                <h3 className="text-lg font-medium text-gray-900 dark:text-gray-100">{content.name || content.originalName}</h3>
                <p className="text-sm text-gray-500 dark:text-gray-400">Folder • {formatFileSize(content.fileSize)}</p>
              </div>
            </div>

            <div className="bg-yellow-50 dark:bg-yellow-900/20 border border-yellow-200 dark:border-yellow-800 rounded-lg p-4">
              <div className="flex items-center">
                <svg className="h-5 w-5 text-yellow-500 dark:text-yellow-400 mr-2" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
                <p className="text-sm text-yellow-800 dark:text-yellow-200">
                  Folder sharing is available. Individual file access may require additional permissions.
                </p>
              </div>
            </div>
          </div>
        )}

        {/* Error Display */}
        {error && (
          <div className="mt-4 p-4 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg">
            <div className="flex items-center">
              <svg className="h-5 w-5 text-red-500 dark:text-red-400 mr-2" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.964-.833-2.732 0L4.082 16.5c-.77.833.192 2.5 1.732 2.5z" />
              </svg>
              <p className="text-sm text-red-800 dark:text-red-200">{error}</p>
            </div>
          </div>
        )}

        {/* Shared Media Viewer */}
        {sharedContent && isFile && (
          <SharedMediaViewer
            isOpen={showMediaViewer}
            onClose={() => setShowMediaViewer(false)}
            file={sharedContent.content}
            shareToken={shareToken}
            canDownload={canDownload}
          />
        )}
      </div>
    </div>
  );
}