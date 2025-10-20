/**
 * Custom Hooks cho Storage Service Integration
 * Provide state management và actions cho file/folder operations
 */

import { useState, useEffect, useCallback } from 'react';
import { storageService } from '../lib/storage.service';
import {
  FileResponse,
  FolderResponse,
  QuotaInfo,
  StorageStats,
  CreateFolderRequest,
  CreateShareRequest,
  ShareResponse,
  UploadProgress,
  UseStorageReturn,
  UseFileUploadReturn,
  UseShareReturn
} from '../types/storage';

// ==================== MAIN STORAGE HOOK ====================

export const useStorage = (initialFolderId?: string | null): UseStorageReturn => {
  const [files, setFiles] = useState<FileResponse[]>([]);
  const [folders, setFolders] = useState<FolderResponse[]>([]);
  const [currentFolder, setCurrentFolder] = useState<FolderResponse | null>(null);
  const [quota, setQuota] = useState<QuotaInfo | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Load files and folders
  const loadData = useCallback(async (folderId?: string | null) => {
    try {
      setLoading(true);
      setError(null);

      // Load files
      const filesResponse = await storageService.getFiles({
        folderId: folderId || undefined,
        limit: 50
      });

      if (filesResponse.success && filesResponse.data) {
        setFiles(filesResponse.data);
      }

      // Load folders
      const foldersResponse = await storageService.getFolders({ limit: 100 });
      if (foldersResponse.success && foldersResponse.data) {
        setFolders(foldersResponse.data);
      }

      // Load current folder info
      if (folderId) {
        const folderResponse = await storageService.getFolder(folderId);
        if (folderResponse.success && folderResponse.data) {
          setCurrentFolder(folderResponse.data);
        }
      } else {
        setCurrentFolder(null);
      }

      // Load quota information
      const quotaResponse = await storageService.getQuota();
      if (quotaResponse.success && quotaResponse.data) {
        setQuota(quotaResponse.data);
      }

    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load storage data');
      console.error('Storage load error:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  // Upload files (using single file upload for each file)
  const uploadFiles = useCallback(async (files: File[], folderId?: string) => {
    try {
      setError(null);

      // Upload files one by one
      const results = [];
      for (const file of files) {
        const response = await storageService.uploadFile(file, {
          folderId,
          onProgress: (progress) => {
            // Progress tracking handled by useFileUpload hook
            console.log(`Upload progress for ${file.name}:`, progress);
          }
        });

        if (response.success) {
          results.push(response.data);
        } else {
          throw new Error(response.error?.message || `Failed to upload ${file.name}`);
        }
      }

      // Refresh data after all uploads complete
      await loadData(folderId || currentFolder?.id);
      
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Upload failed');
      throw err;
    }
  }, [currentFolder?.id, loadData]);

  // Delete file
  const deleteFile = useCallback(async (fileId: string) => {
    try {
      setError(null);

      const response = await storageService.deleteFile(fileId);
      if (response.success) {
        // Remove file from local state
        setFiles(prev => prev.filter(file => file.id !== fileId));
        // Refresh quota
        const quotaResponse = await storageService.getQuota();
        if (quotaResponse.success && quotaResponse.data) {
          setQuota(quotaResponse.data);
        }
      } else {
        throw new Error(response.error?.message || 'Delete failed');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Delete failed');
      throw err;
    }
  }, []);

  // Create folder
  const createFolder = useCallback(async (name: string, parentId?: string) => {
    try {
      setError(null);

      const response = await storageService.createFolder({
        name,
        parentId: parentId || currentFolder?.id
      });

      if (response.success && response.data) {
        // Add to local state
        setFolders(prev => [...prev, response.data!]);
      } else {
        throw new Error(response.error?.message || 'Folder creation failed');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Folder creation failed');
      throw err;
    }
  }, [currentFolder?.id]);

  // Refresh all data
  const refreshData = useCallback(() => {
    return loadData(currentFolder?.id);
  }, [currentFolder?.id, loadData]);

  // Delete folder
  const deleteFolder = useCallback(async (folderId: string) => {
    try {
      setError(null);

      const response = await storageService.deleteFolder(folderId);
      if (response.success) {
        // Remove folder from local state
        setFolders(prev => prev.filter(folder => folder.id !== folderId));
        
        // If we're currently in the deleted folder, navigate to parent/root
        if (currentFolder?.id === folderId) {
          setCurrentFolder(null);
        }
        
        // Refresh data to ensure consistency
        await refreshData();
      } else {
        throw new Error(response.error?.message || 'Folder deletion failed');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Folder deletion failed');
      throw err;
    }
  }, [currentFolder?.id, refreshData]);

  // Navigate to folder
  const navigateToFolder = useCallback((folderId: string | null) => {
    loadData(folderId);
  }, [loadData]);

  // Load initial data
  useEffect(() => {
    loadData(initialFolderId);
  }, [initialFolderId, loadData]);

  return {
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
  };
};

// ==================== FILE UPLOAD HOOK ====================

export const useFileUpload = (): UseFileUploadReturn => {
  const [uploadProgress, setUploadProgress] = useState<UploadProgress[]>([]);
  const [isUploading, setIsUploading] = useState(false);

  const uploadFiles = useCallback(async (files: File[], options?: { folderId?: string }) => {
    try {
      setIsUploading(true);
      
      // Initialize progress tracking
      const initialProgress: UploadProgress[] = files.map(file => ({
        fileName: file.name,
        loaded: 0,
        total: file.size,
        percentage: 0,
        status: 'uploading'
      }));
      setUploadProgress(initialProgress);

      // Upload files one by one using single file upload
      const results = [];
      for (let i = 0; i < files.length; i++) {
        const file = files[i];
        
        try {
          const response = await storageService.uploadFile(file, {
            folderId: options?.folderId,
            onProgress: (progress) => {
              // Update progress for specific file
              setUploadProgress(prev => prev.map((item, index) => 
                index === i ? {
                  ...item,
                  loaded: progress.loaded,
                  percentage: progress.percentage,
                  status: progress.percentage === 100 ? 'completed' : 'uploading'
                } : item
              ));
            }
          });

          if (response.success) {
            // Mark this file as completed
            setUploadProgress(prev => prev.map((item, index) => 
              index === i ? {
                ...item,
                percentage: 100,
                status: 'completed'
              } : item
            ));
            results.push(response.data);
          } else {
            throw new Error(response.error?.message || 'Upload failed');
          }
        } catch (fileErr) {
          // Mark this file as error
          setUploadProgress(prev => prev.map((item, index) => 
            index === i ? {
              ...item,
              status: 'error',
              error: fileErr instanceof Error ? fileErr.message : 'Upload failed'
            } : item
          ));
          
          // Continue with other files but track the error
          console.error(`Failed to upload ${file.name}:`, fileErr);
        }
      }

      // If no files were uploaded successfully, throw error
      if (results.length === 0) {
        throw new Error('All file uploads failed');
      }
      
    } catch (err) {
      // Mark remaining files as error if not already handled
      setUploadProgress(prev => prev.map(item => 
        item.status === 'uploading' ? {
          ...item,
          status: 'error',
          error: err instanceof Error ? err.message : 'Upload failed'
        } : item
      ));
      throw err;
    } finally {
      setIsUploading(false);
    }
  }, []);

  const clearProgress = useCallback(() => {
    setUploadProgress([]);
  }, []);

  return {
    uploadFiles,
    uploadProgress,
    isUploading,
    clearProgress
  };
};

// ==================== SHARE MANAGEMENT HOOK ====================

export const useShare = (): UseShareReturn => {
  const [shares, setShares] = useState<ShareResponse[]>([]);
  const [loading, setLoading] = useState(false);

  const loadShares = useCallback(async () => {
    try {
      setLoading(true);
      const response = await storageService.getShares({ limit: 50 });
      
      if (response.success && response.data) {
        setShares(response.data);
      }
    } catch (err) {
      console.error('Failed to load shares:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  const createShare = useCallback(async (data: CreateShareRequest): Promise<ShareResponse> => {
    try {
      const response = await storageService.createShare(data);
      
      if (response.success && response.data) {
        const shareData = response.data;
        setShares(prev => [...prev, shareData]);
        return shareData;
      } else {
        throw new Error(response.error?.message || 'Share creation failed');
      }
    } catch (err) {
      console.error('Failed to create share:', err);
      throw err;
    }
  }, []);

  const revokeShare = useCallback(async (shareId: string) => {
    try {
      const response = await storageService.revokeShare(shareId);
      
      if (response.success) {
        setShares(prev => prev.filter(share => share.id !== shareId));
      } else {
        throw new Error(response.error?.message || 'Failed to revoke share');
      }
    } catch (err) {
      console.error('Failed to revoke share:', err);
      throw err;
    }
  }, []);

  const refreshShares = useCallback(() => {
    return loadShares();
  }, [loadShares]);

  useEffect(() => {
    loadShares();
  }, [loadShares]);

  return {
    shares,
    loading,
    createShare,
    revokeShare,
    refreshShares
  };
};

// ==================== ADMIN STATISTICS HOOK ====================

export const useStorageStats = () => {
  const [stats, setStats] = useState<StorageStats | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadStats = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);

      const response = await storageService.getStorageStats();
      
      if (response.success && response.data) {
        setStats(response.data as StorageStats);
      } else {
        throw new Error(response.error?.message || 'Failed to load statistics');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load statistics');
      console.error('Failed to load storage stats:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  const refreshStats = useCallback(() => {
    return loadStats();
  }, [loadStats]);

  useEffect(() => {
    loadStats();
  }, [loadStats]);

  return {
    stats,
    loading,
    error,
    refreshStats
  };
};

// ==================== QUOTA MONITORING HOOK ====================

export const useQuota = () => {
  const [quota, setQuota] = useState<QuotaInfo | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadQuota = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);

      const response = await storageService.getQuota();
      
      if (response.success && response.data) {
        setQuota(response.data);
      } else {
        throw new Error(response.error?.message || 'Failed to load quota');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load quota');
      console.error('Failed to load quota:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  const refreshQuota = useCallback(() => {
    return loadQuota();
  }, [loadQuota]);

  // Auto-refresh quota every 5 minutes
  useEffect(() => {
    loadQuota();
    const interval = setInterval(loadQuota, 5 * 60 * 1000);
    return () => clearInterval(interval);
  }, [loadQuota]);

  return {
    quota,
    loading,
    error,
    refreshQuota,
    isWarningTriggered: quota ? quota.usagePercent > 80 : false,
    isNearLimit: quota ? quota.usagePercent > 90 : false
  };
};