/**
 * Share Modal Component
 * Create và manage file/folder shares với access control
 */

'use client';

import React, { useState, useCallback, useEffect } from 'react';
import { CreateShareRequest, ShareResponse, FileResponse, FolderResponse } from '../../types/storage';
import { useShare } from '../../hooks/useStorage';
import { storageService } from '../../lib/storage.service';

interface ShareModalProps {
  isOpen: boolean;
  onClose: () => void;
  file?: FileResponse;
  folder?: FolderResponse;
  onShareCreated?: (share: ShareResponse) => void;
}

export const ShareModal: React.FC<ShareModalProps> = ({
  isOpen,
  onClose,
  file,
  folder,
  onShareCreated
}) => {
  const { createShare } = useShare();
  
  // Generate default expiration date (30 days from now)
  const getDefaultExpirationDate = () => {
    const date = new Date();
    date.setDate(date.getDate() + 30);
    return date.toISOString().slice(0, 16); // Format for datetime-local input
  };

  // Use file/folder name directly as share title
  const getAutoShareTitle = () => {
    return file?.originalName || folder?.name || '';
  };

  const [shareData, setShareData] = useState<CreateShareRequest>({
    fileId: file?.id,
    folderId: folder?.id,
    shareType: 'public',
    permissionType: 'view',
    shareTitle: getAutoShareTitle(),
    shareDescription: '',
    expiresAt: getDefaultExpirationDate()
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [createdShare, setCreatedShare] = useState<ShareResponse | null>(null);
  const [existingShares, setExistingShares] = useState<ShareResponse[]>([]);
  const [checkingExisting, setCheckingExisting] = useState(false);

  // Check for existing shares when modal opens
  const checkExistingShares = useCallback(async () => {
    if (!isOpen || (!file && !folder)) return;

    try {
      setCheckingExisting(true);
      setError(null);
      
      let response;
      if (file) {
        response = await storageService.getFileShares(file.id);
      } else if (folder) {
        response = await storageService.getFolderShares(folder.id);
      }

      if (response?.success && response.data) {
        setExistingShares(response.data);
        
        // If there's an existing active share, show it instead of create form
        const activeShare = response.data.find(share => 
          !share.expiresAt || new Date(share.expiresAt) > new Date()
        );
        
        if (activeShare) {
          setCreatedShare(activeShare);
        }
      }
    } catch (err) {
      console.error('Failed to check existing shares:', err);
      // Don't show error for this, just proceed with create new share
    } finally {
      setCheckingExisting(false);
    }
  }, [file, folder, isOpen]);

  // Update shareData when file/folder changes
  useEffect(() => {
    if (isOpen) {
      setShareData({
        fileId: file?.id,
        folderId: folder?.id,
        shareType: 'public',
        permissionType: 'view',
        shareTitle: getAutoShareTitle(),
        shareDescription: '',
        expiresAt: getDefaultExpirationDate()
      });
      
      // Check for existing shares
      checkExistingShares();
    }
  }, [file, folder, isOpen, checkExistingShares]);

  const handleInputChange = useCallback((field: string, value: any) => {
    setShareData(prev => ({
      ...prev,
      [field]: value
    }));
  }, []);

  const handleCreateShare = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);

      const share = await createShare(shareData);
      setCreatedShare(share);
      onShareCreated?.(share);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to create share');
    } finally {
      setLoading(false);
    }
  }, [shareData, createShare, onShareCreated]);

  const handleCopyLink = useCallback(async (url: string) => {
    try {
      await navigator.clipboard.writeText(url);
      // Could show a toast notification here
    } catch (err) {
      console.error('Failed to copy link:', err);
    }
  }, []);

  const handleClose = useCallback(() => {
    setShareData({
      fileId: file?.id,
      folderId: folder?.id,
      shareType: 'public',
      permissionType: 'view',
      shareTitle: getAutoShareTitle(),
      shareDescription: '',
      expiresAt: getDefaultExpirationDate()
    });
    setCreatedShare(null);
    setExistingShares([]);
    setError(null);
    onClose();
  }, [file, folder, onClose]);

  if (!isOpen) return null;

  const itemName = file?.originalName || folder?.name || 'Item';
  const itemType = file ? 'file' : 'folder';

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 dark:bg-black dark:bg-opacity-70 flex items-center justify-center z-50">
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow-xl max-w-md w-full mx-4 max-h-[90vh] overflow-y-auto border border-gray-200 dark:border-gray-700">
        {checkingExisting ? (
          <>
            {/* Loading Header */}
            <div className="flex items-center justify-between p-6 border-b border-gray-200 dark:border-gray-700">
              <h3 className="text-lg font-medium text-gray-900 dark:text-gray-100">
                Checking existing shares...
              </h3>
              <button
                onClick={handleClose}
                className="text-gray-400 dark:text-gray-500 hover:text-gray-600 dark:hover:text-gray-300"
              >
                <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>

            {/* Loading Content */}
            <div className="p-6 text-center">
              <div className="flex items-center justify-center mb-4">
                <svg className="h-8 w-8 animate-spin text-blue-600 dark:text-blue-400" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                </svg>
              </div>
              <p className="text-gray-600 dark:text-gray-400">Looking for existing shares...</p>
            </div>
          </>
        ) : !createdShare ? (
          <>
            {/* Header */}
            <div className="flex items-center justify-between p-6 border-b border-gray-200 dark:border-gray-700">
              <h3 className="text-lg font-medium text-gray-900 dark:text-gray-100">
                Share {itemType}
              </h3>
              <button
                onClick={handleClose}
                className="text-gray-400 dark:text-gray-500 hover:text-gray-600 dark:hover:text-gray-300"
              >
                <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>

            {/* Content */}
            <div className="p-6 space-y-4">
              {/* Item Info */}
              <div className="flex items-center p-3 bg-gray-50 dark:bg-gray-700 rounded-lg">
                {itemType === 'file' ? (
          <svg className="h-6 w-6 text-blue-500 mr-3" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
          </svg>
        ) : (
          <svg className="h-6 w-6 text-blue-500 mr-3" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 7v10a2 2 0 002 2h14a2 2 0 002-2V9a1 1 0 00-1-1H6a1 1 0 01-1-1V7a1 1 0 011-1h7a1 1 0 011 1v1" />
          </svg>
        )}
                <div className="flex-1 min-w-0">
                  <p className="font-medium text-gray-900 dark:text-gray-100 truncate">{itemName}</p>
                  <p className="text-sm text-gray-500 dark:text-gray-400 capitalize">{itemType}</p>
                </div>
              </div>

              {/* Share Type */}
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Share Type
                </label>
                <div className="bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-lg p-4 flex items-center">
                  <svg className="h-6 w-6 text-blue-500 mr-3" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 12a9 9 0 01-9 9m9-9a9 9 0 00-9-9m9 9H3m9 9a9 9 0 01-9-9m9 9c1.657 0 3-4.03 3-9s-1.343-9-3-9m-9 9a9 9 0 919-9" />
                  </svg>
                  <div>
                    <div className="font-medium text-blue-800 dark:text-blue-200">Public Link</div>
                    <div className="text-sm text-blue-600 dark:text-blue-400">Anyone with the link can access this {file ? 'file' : 'folder'}</div>
                  </div>
                </div>
              </div>

              {/* Permissions */}
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Permissions
                </label>
                <div className="grid grid-cols-2 gap-2">
                  {(['view', 'download'] as const).map(permission => (
                    <button
                      key={permission}
                      onClick={() => handleInputChange('permissionType', permission)}
                      className={`p-2 text-sm rounded-lg border ${
                        shareData.permissionType === permission
                          ? 'border-green-500 dark:border-green-400 bg-green-50 dark:bg-green-900/20 text-green-700 dark:text-green-300'
                          : 'border-gray-300 dark:border-gray-600 hover:border-gray-400 dark:hover:border-gray-500 text-gray-700 dark:text-gray-300'
                      }`}
                    >
                      {permission === 'view' ? (
                        <svg className="h-5 w-5 mb-1 mx-auto" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                        </svg>
                      ) : (
                        <svg className="h-5 w-5 mb-1 mx-auto" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                        </svg>
                      )}
                      <div className="capitalize">{permission}</div>
                    </button>
                  ))}
                </div>
              </div>



              {/* Share Title - Auto-filled */}
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Share Title
                </label>
                <input
                  type="text"
                  value={shareData.shareTitle || ''}
                  onChange={(e) => handleInputChange('shareTitle', e.target.value)}
                  placeholder="e.g., 1234.png"
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100 focus:outline-none focus:border-blue-500 dark:focus:border-blue-400"
                />
                <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">Uses the original file/folder name</p>
              </div>

              {/* Share Description */}
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Description (Optional)
                </label>
                <textarea
                  value={shareData.shareDescription || ''}
                  onChange={(e) => handleInputChange('shareDescription', e.target.value)}
                  placeholder="Enter description"
                  rows={3}
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100 focus:outline-none focus:border-blue-500 dark:focus:border-blue-400"
                />
              </div>

              {/* Expiration Date - Default 30 days */}
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Expiration Date
                </label>
                <input
                  type="datetime-local"
                  value={shareData.expiresAt || ''}
                  onChange={(e) => handleInputChange('expiresAt', e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100 focus:outline-none focus:border-blue-500 dark:focus:border-blue-400"
                />
                <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">Default: 30 days from today. Leave empty for no expiration.</p>
              </div>



              {/* Error Message */}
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
            </div>

            {/* Footer */}
            <div className="flex items-center justify-end space-x-3 p-6 border-t border-gray-200 dark:border-gray-700">
              <button
                onClick={handleClose}
                className="px-4 py-2 text-gray-700 dark:text-gray-300 border border-gray-300 dark:border-gray-600 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700 bg-white dark:bg-gray-800"
                disabled={loading}
              >
                Cancel
              </button>
              <button
                onClick={handleCreateShare}
                disabled={loading || !shareData.shareTitle}
                className="px-4 py-2 bg-blue-600 dark:bg-blue-500 text-white rounded-lg hover:bg-blue-700 dark:hover:bg-blue-600 disabled:opacity-50 disabled:cursor-not-allowed flex items-center"
              >
                {loading && (
          <svg className="h-4 w-4 animate-spin mr-2" fill="none" viewBox="0 0 24 24">
            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
          </svg>
        )}
                Create Share
              </button>
            </div>
          </>
        ) : (
          <>
            {/* Success Header */}
            <div className="flex items-center justify-between p-6 border-b border-gray-200 dark:border-gray-700">
              <div className="flex items-center">
                <svg className="h-5 w-5 text-green-500 dark:text-green-400 mr-2" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
        </svg>
                <h3 className="text-lg font-medium text-gray-900 dark:text-gray-100">
                  {existingShares.some(share => share.id === createdShare?.id)
                    ? 'Existing Share Found'
                    : 'Share Created Successfully'
                  }
                </h3>
              </div>
              <button
                onClick={handleClose}
                className="text-gray-400 dark:text-gray-500 hover:text-gray-600 dark:hover:text-gray-300"
              >
                <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>

            {/* Share Info */}
            <div className="p-6 space-y-4">
              <div className="bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800 rounded-lg p-4">
                <div className="flex items-start">
                  <svg className="h-5 w-5 text-green-500 dark:text-green-400 mr-3 mt-1 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8.684 13.342C8.886 12.938 9 12.482 9 12c0-.482-.114-.938-.316-1.342m0 2.684a3 3 0 110-2.684m0 2.684l6.632 3.316m-6.632-6l6.632-3.316m0 0a3 3 0 105.367-2.684 3 3 0 00-5.367 2.684zm0 9.316a3 3 0 105.367 2.684 3 3 0 00-5.367-2.684z" />
        </svg>
                  <div className="flex-1">
                    <h4 className="font-medium text-green-800 dark:text-green-200 mb-2">
                      {createdShare.shareTitle || itemName}
                    </h4>
                    <div className="text-sm text-green-700 dark:text-green-300">
                      <p>Share type: <span className="capitalize">{createdShare.shareType}</span></p>
                      <p>Permission: <span className="capitalize">{createdShare.permissionType}</span></p>
                      {createdShare.expiresAt && (
                        <p>Expires: {new Date(createdShare.expiresAt).toLocaleDateString()}</p>
                      )}
                    </div>
                  </div>
                </div>
              </div>

              {/* Share Link */}
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Share Link
                </label>
                <div className="flex items-center space-x-2">
                  <input
                    type="text"
                    value={`${window.location.origin}/shared/${createdShare.shareToken}`}
                    readOnly
                    className="flex-1 px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-gray-50 dark:bg-gray-700 text-gray-900 dark:text-gray-100"
                  />
                  <button
                    onClick={() => handleCopyLink(`${window.location.origin}/shared/${createdShare.shareToken}`)}
                    className="px-3 py-2 bg-blue-600 dark:bg-blue-500 text-white rounded-lg hover:bg-blue-700 dark:hover:bg-blue-600"
                    title="Copy link"
                  >
                    <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z" />
                    </svg>
                  </button>
                </div>
              </div>

              {/* Share Token */}
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Share Token
                </label>
                <div className="flex items-center space-x-2">
                  <input
                    type="text"
                    value={createdShare.shareToken}
                    readOnly
                    className="flex-1 px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-gray-50 dark:bg-gray-700 text-gray-900 dark:text-gray-100 font-mono text-sm"
                  />
                  <button
                    onClick={() => handleCopyLink(createdShare.shareToken)}
                    className="px-3 py-2 bg-gray-600 dark:bg-gray-500 text-white rounded-lg hover:bg-gray-700 dark:hover:bg-gray-600"
                    title="Copy token"
                  >
                    <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z" />
                    </svg>
                  </button>
                </div>
              </div>
            </div>

            {/* Footer */}
            <div className="flex items-center justify-between p-6 border-t border-gray-200 dark:border-gray-700">
              <button
                onClick={() => {
                  setCreatedShare(null);
                  // Reset to create new share mode
                }}
                className="px-4 py-2 text-blue-600 dark:text-blue-400 border border-blue-600 dark:border-blue-400 rounded-lg hover:bg-blue-50 dark:hover:bg-blue-900/20 bg-white dark:bg-gray-800"
              >
                Create New Share
              </button>
              <button
                onClick={handleClose}
                className="px-4 py-2 bg-blue-600 dark:bg-blue-500 text-white rounded-lg hover:bg-blue-700 dark:hover:bg-blue-600"
              >
                Done
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
};

export default ShareModal;