/**
 * Storage Service Client - Integration với Storage Service API
 * Cung cấp methods để tương tác với Files, Folders, Sharing APIs
 */

import { FileResponse, FolderResponse, ShareResponse, ServiceResponse, PaginatedResponse } from '../types/storage';

interface StorageConfig {
  baseUrl: string;
  timeout: number;
}

interface UploadProgress {
  loaded: number;
  total: number;
  percentage: number;
}

interface UploadOptions {
  folderId?: string;
  folderPath?: string;
  metadata?: Record<string, any>;
  publicShare?: boolean;
  onProgress?: (progress: UploadProgress) => void;
}

interface ListFilesOptions {
  page?: number;
  limit?: number;
  search?: string;
  fileType?: 'image' | 'document' | 'video' | 'audio';
  folderId?: string;
  sortBy?: 'filename' | 'fileSize' | 'uploadedAt' | 'fileType';
  sortOrder?: 'asc' | 'desc';
}

interface CreateFolderRequest {
  name: string;
  parentId?: string;
  description?: string;
  color?: string;
}

interface CreateShareRequest {
  fileId?: string;
  folderId?: string;
  shareType: 'public' | 'private' | 'password';
  permissionType: 'view' | 'download' | 'edit';
  password?: string;
  expiresAt?: string;
  shareTitle?: string;
  shareDescription?: string;
  maxDownloads?: number;
  canReshare?: boolean;
  allowedIps?: string[];
}

interface QuotaInfo {
  userId: string;
  totalQuota: number;
  usedQuota: number;
  availableQuota: number;
  usagePercent: number;
  warningThreshold: number;
  isWarningTriggered: boolean;
}

interface StorageStats {
  totalFiles: number;
  totalFolders: number;
  totalSize: number;
  fileTypeBreakdown: {
    [key: string]: {
      count: number;
      size: number;
    };
  };
}

export class StorageService {
  private config: StorageConfig;

  constructor(config?: Partial<StorageConfig>) {
    this.config = {
      baseUrl: process.env.NEXT_PUBLIC_STORAGE_SERVICE_URL || 'https://storage.app.nextvisions.ai' || 'http://localhost:7003',
      timeout: 30000,
      ...config
    };
  }

  /**
   * Get authentication headers với JWT token
   */
  private getAuthHeaders(): Record<string, string> {
    let token = null;
    
    // Try to get token from localStorage first, then sessionStorage
    if (typeof window !== 'undefined') {
      token = localStorage.getItem('auth_token') || 
              localStorage.getItem(process.env.NEXT_PUBLIC_JWT_STORAGE_KEY || 'auth_token') ||
              sessionStorage.getItem('auth_token') ||
              sessionStorage.getItem(process.env.NEXT_PUBLIC_JWT_STORAGE_KEY || 'auth_token');
    }
    
    // console.log('🔑 StorageService: Getting auth token:', token ? 'Found' : 'Not found');
    
    return {
      'Content-Type': 'application/json',
      'Authorization': token ? `Bearer ${token}` : '',
    };
  }

  /**
   * Generic HTTP request method với error handling
   */
  private async request<T>(
    endpoint: string, 
    options: RequestInit = {}
  ): Promise<ServiceResponse<T>> {
    try {
      const url = `${this.config.baseUrl}${endpoint}`;
      const response = await fetch(url, {
        ...options,
        headers: {
          ...this.getAuthHeaders(),
          ...options.headers,
        },
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.error?.message || `HTTP ${response.status}: ${response.statusText}`);
      }

      return await response.json();
    } catch (error) {
      console.error(`Storage Service Error [${endpoint}]:`, error);
      throw error;
    }
  }

  // ==================== FILES API ====================

  /**
   * Upload single file với progress tracking
   */
  async uploadFile(file: File, options: UploadOptions = {}): Promise<ServiceResponse<FileResponse>> {
    try {
      const formData = new FormData();
      
      // Add single file to form data
      formData.append('file', file);

      // Add optional metadata
      if (options.folderId) {
        formData.append('folderId', options.folderId);
      }
      if (options.folderPath) {
        formData.append('folderPath', options.folderPath);
      }
      if (options.metadata) {
        formData.append('metadata', JSON.stringify(options.metadata));
      }
      if (options.publicShare !== undefined) {
        formData.append('publicShare', options.publicShare.toString());
      }

      const xhr = new XMLHttpRequest();
      
      return new Promise((resolve, reject) => {
        // Progress tracking
        xhr.upload.addEventListener('progress', (event) => {
          if (event.lengthComputable && options.onProgress) {
            const progress: UploadProgress = {
              loaded: event.loaded,
              total: event.total,
              percentage: Math.round((event.loaded / event.total) * 100)
            };
            options.onProgress(progress);
          }
        });

        // Handle response
        xhr.addEventListener('load', () => {
          if (xhr.status >= 200 && xhr.status < 300) {
            try {
              const response = JSON.parse(xhr.responseText);
              resolve(response);
            } catch (error) {
              reject(new Error('Invalid JSON response'));
            }
          } else {
            try {
              const errorResponse = JSON.parse(xhr.responseText);
              reject(new Error(errorResponse.error?.message || `Upload failed with status ${xhr.status}`));
            } catch (error) {
              reject(new Error(`Upload failed with status ${xhr.status}`));
            }
          }
        });

        xhr.addEventListener('error', () => {
          reject(new Error('Network error during upload'));
        });

        // Setup request
        xhr.open('POST', `${this.config.baseUrl}/api/files/upload`);
        
        // Add auth header
        const authHeaders = this.getAuthHeaders();
        const token = authHeaders.Authorization ? authHeaders.Authorization.replace('Bearer ', '') : '';
        if (authHeaders.Authorization) {
          xhr.setRequestHeader('Authorization', authHeaders.Authorization);
        }

        xhr.send(formData);
      });
    } catch (error) {
      console.error('Upload file error:', error);
      throw error;
    }
  }

  /**
   * Upload multiple files với progress tracking (sử dụng multiple single uploads)
   */
  async uploadFiles(files: File[], options: UploadOptions = {}): Promise<ServiceResponse<FileResponse[]>> {
    try {
      const formData = new FormData();
      
      // Add files to form data
      files.forEach(file => {
        formData.append('files', file);
      });

      // Add optional metadata
      if (options.folderId) {
        formData.append('folderId', options.folderId);
      }
      if (options.metadata) {
        formData.append('metadata', JSON.stringify(options.metadata));
      }

      const xhr = new XMLHttpRequest();
      
      return new Promise((resolve, reject) => {
        // Progress tracking
        xhr.upload.addEventListener('progress', (event) => {
          if (event.lengthComputable && options.onProgress) {
            const progress: UploadProgress = {
              loaded: event.loaded,
              total: event.total,
              percentage: Math.round((event.loaded / event.total) * 100)
            };
            options.onProgress(progress);
          }
        });

        // Handle response
        xhr.addEventListener('load', () => {
          if (xhr.status >= 200 && xhr.status < 300) {
            try {
              const response = JSON.parse(xhr.responseText);
              resolve(response);
            } catch (error) {
              reject(new Error('Invalid JSON response'));
            }
          } else {
            try {
              const errorResponse = JSON.parse(xhr.responseText);
              reject(new Error(errorResponse.error?.message || `Upload failed with status ${xhr.status}`));
            } catch (error) {
              reject(new Error(`Upload failed with status ${xhr.status}`));
            }
          }
        });

        xhr.addEventListener('error', () => {
          reject(new Error('Network error during upload'));
        });

        // Setup request - Use upload-multiple endpoint
        xhr.open('POST', `${this.config.baseUrl}/api/files/upload-multiple`);
        
        // Add auth header
        const authHeaders = this.getAuthHeaders();
        const token = authHeaders.Authorization ? authHeaders.Authorization.replace('Bearer ', '') : '';
        if (authHeaders.Authorization) {
          xhr.setRequestHeader('Authorization', authHeaders.Authorization);
        }

        xhr.send(formData);
      });
    } catch (error) {
      console.error('Upload files error:', error);
      throw error;
    }
  }

  /**
   * Get paginated list of user files
   */
  async getFiles(options: ListFilesOptions = {}): Promise<PaginatedResponse<FileResponse>> {
    const params = new URLSearchParams();
    
    if (options.page) params.set('page', options.page.toString());
    if (options.limit) params.set('limit', options.limit.toString());
    if (options.search) params.set('search', options.search);
    if (options.fileType) params.set('fileType', options.fileType);
    if (options.folderId) params.set('folderId', options.folderId);
    if (options.sortBy) params.set('sortBy', options.sortBy);
    if (options.sortOrder) params.set('sortOrder', options.sortOrder);

    const queryString = params.toString();
    const endpoint = `/api/files${queryString ? `?${queryString}` : ''}`;
    
    return this.request<FileResponse[]>(endpoint) as Promise<PaginatedResponse<FileResponse>>;
  }

  /**
   * Download file by ID
   */
  async downloadFile(fileId: string): Promise<void> {
    try {
      const authHeaders = this.getAuthHeaders();
      const url = `${this.config.baseUrl}/api/files/download/${fileId}`;
      
      const response = await fetch(url, {
        headers: {
          'Authorization': authHeaders.Authorization,
        },
      });

      if (!response.ok) {
        throw new Error(`Download failed: ${response.statusText}`);
      }

      // Get filename from Content-Disposition header
      const contentDisposition = response.headers.get('Content-Disposition');
      let filename = `file_${fileId}`;
      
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
      console.error('Download file error:', error);
      throw error;
    }
  }

  /**
   * Delete file by ID
   */
  async deleteFile(fileId: string): Promise<ServiceResponse<void>> {
    return this.request<void>(`/api/files/${fileId}`, {
      method: 'DELETE'
    });
  }

  /**
   * Get user storage quota information
   */
  async getQuota(): Promise<ServiceResponse<QuotaInfo>> {
    return this.request<QuotaInfo>('/api/files/quota');
  }

  /**
   * Get system-wide storage statistics (Admin only)
   */
  async getStorageStats(): Promise<ServiceResponse<StorageStats>> {
    return this.request<StorageStats>('/api/files/admin/stats');
  }

  // ==================== FOLDERS API ====================

  /**
   * Create new folder
   */
  async createFolder(folderData: CreateFolderRequest): Promise<ServiceResponse<FolderResponse>> {
    return this.request<FolderResponse>('/api/folders', {
      method: 'POST',
      body: JSON.stringify(folderData)
    });
  }

  /**
   * Get user folders với hierarchy
   */
  async getFolders(options: { page?: number; limit?: number; search?: string } = {}): Promise<PaginatedResponse<FolderResponse>> {
    const params = new URLSearchParams();
    
    if (options.page) params.set('page', options.page.toString());
    if (options.limit) params.set('limit', options.limit.toString());
    if (options.search) params.set('search', options.search);

    const queryString = params.toString();
    const endpoint = `/api/folders${queryString ? `?${queryString}` : ''}`;
    
    return this.request<FolderResponse[]>(endpoint) as Promise<PaginatedResponse<FolderResponse>>;
  }

  /**
   * Get folder by ID với contents
   */
  async getFolder(folderId: string): Promise<ServiceResponse<FolderResponse>> {
    return this.request<FolderResponse>(`/api/folders/${folderId}`);
  }

  /**
   * Update folder information
   */
  async updateFolder(folderId: string, updates: Partial<CreateFolderRequest>): Promise<ServiceResponse<FolderResponse>> {
    return this.request<FolderResponse>(`/api/folders/${folderId}`, {
      method: 'PUT',
      body: JSON.stringify(updates)
    });
  }

  /**
   * Delete folder (soft delete)
   */
  async deleteFolder(folderId: string): Promise<ServiceResponse<void>> {
    return this.request<void>(`/api/folders/${folderId}`, {
      method: 'DELETE'
    });
  }

  // ==================== SHARING API ====================

  /**
   * Create file/folder share
   */
  async createShare(shareData: CreateShareRequest): Promise<ServiceResponse<ShareResponse>> {
    return this.request<ShareResponse>('/api/shares', {
      method: 'POST',
      body: JSON.stringify(shareData)
    });
  }

  /**
   * Get user's shares
   */
  async getShares(options: { page?: number; limit?: number } = {}): Promise<PaginatedResponse<ShareResponse>> {
    const params = new URLSearchParams();
    
    if (options.page) params.set('page', options.page.toString());
    if (options.limit) params.set('limit', options.limit.toString());

    const queryString = params.toString();
    const endpoint = `/api/shares${queryString ? `?${queryString}` : ''}`;
    
    return this.request<ShareResponse[]>(endpoint) as Promise<PaginatedResponse<ShareResponse>>;
  }

  /**
   * Get shares for a specific file
   */
  async getFileShares(fileId: string): Promise<ServiceResponse<ShareResponse[]>> {
    return this.request<ShareResponse[]>(`/api/files/${fileId}/shares`);
  }

  /**
   * Get shares for a specific folder
   */
  async getFolderShares(folderId: string): Promise<ServiceResponse<ShareResponse[]>> {
    return this.request<ShareResponse[]>(`/api/folders/${folderId}/shares`);
  }

  /**
   * Get share by token (public access)
   */
  async getShareByToken(token: string): Promise<ServiceResponse<ShareResponse>> {
    return this.request<ShareResponse>(`/api/shares/${token}`);
  }

  /**
   * Access shared content (download/view)
   */
  async accessShare(token: string, password?: string): Promise<void> {
    try {
      const body = password ? JSON.stringify({ password }) : undefined;
      const headers: Record<string, string> = {};
      
      if (password) {
        headers['Content-Type'] = 'application/json';
      }

      const response = await fetch(`${this.config.baseUrl}/api/shares/${token}/access`, {
        method: 'POST',
        headers,
        body
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.error?.message || 'Access denied');
      }

      // Handle file download
      const contentType = response.headers.get('content-type');
      if (contentType && !contentType.includes('application/json')) {
        const blob = await response.blob();
        const downloadUrl = window.URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = downloadUrl;
        link.download = 'shared-file';
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        window.URL.revokeObjectURL(downloadUrl);
      }
    } catch (error) {
      console.error('Access share error:', error);
      throw error;
    }
  }

  /**
   * Revoke/delete share
   */
  async revokeShare(shareId: string): Promise<ServiceResponse<void>> {
    return this.request<void>(`/api/shares/${shareId}`, {
      method: 'DELETE'
    });
  }

  // ==================== UTILITY METHODS ====================

  /**
   * Format file size in human-readable format
   */
  static formatFileSize(bytes: number): string {
    const sizes = ['Bytes', 'KB', 'MB', 'GB', 'TB'];
    if (bytes === 0) return '0 Bytes';
    
    const i = Math.floor(Math.log(bytes) / Math.log(1024));
    const size = (bytes / Math.pow(1024, i)).toFixed(2);
    
    return `${size} ${sizes[i]}`;
  }

  /**
   * Get file type for icon selection
   */
  static getFileType(mimeType: string | null | undefined): string {
    if (!mimeType || typeof mimeType !== 'string') return 'file';
    
    const mime = mimeType.toLowerCase();
    if (mime.startsWith('image/')) return 'image';
    if (mime.startsWith('video/')) return 'video';
    if (mime.startsWith('audio/')) return 'audio';  
    if (mime.includes('pdf')) return 'pdf';
    if (mime.includes('word') || mime.includes('document')) return 'document';
    if (mime.includes('excel') || mime.includes('spreadsheet')) return 'spreadsheet';
    if (mime.includes('powerpoint') || mime.includes('presentation')) return 'presentation';
    if (mime.includes('zip') || mime.includes('rar')) return 'archive';
    return 'file';
  }

  /**
   * Advanced file search với comprehensive filters
   */
  async searchFiles(searchParams: {
    q?: string;
    type?: string;
    mimeType?: string;
    folderId?: string;
    tags?: string[];
    dateFrom?: string;
    dateTo?: string;
    sizeMin?: number;
    sizeMax?: number;
    sortBy?: string;
    sortOrder?: string;
    page?: number;
    limit?: number;
  }): Promise<ServiceResponse<FileResponse[]>> {
    const params = new URLSearchParams();
    
    Object.entries(searchParams).forEach(([key, value]) => {
      if (value !== undefined && value !== null) {
        if (Array.isArray(value)) {
          value.forEach(item => params.append(key, item.toString()));
        } else {
          params.append(key, value.toString());
        }
      }
    });

    return this.request<FileResponse[]>(`/api/files/search?${params.toString()}`);
  }

  /**
   * Get recent files for user
   */
  async getRecentFiles(limit: number = 10): Promise<ServiceResponse<FileResponse[]>> {
    return this.request<FileResponse[]>(`/api/files/recent?limit=${limit}`);
  }

  /**
   * Find duplicate files
   */
  async findDuplicateFiles(options: {
    minFileSize?: number;
    includeHidden?: boolean;
    fileTypes?: string[];
    folderIds?: string[];
    sortBy?: string;
    sortOrder?: string;
  } = {}): Promise<ServiceResponse<any>> {
    const params = new URLSearchParams();
    
    Object.entries(options).forEach(([key, value]) => {
      if (value !== undefined && value !== null) {
        if (Array.isArray(value)) {
          value.forEach(item => params.append(key, item.toString()));
        } else {
          params.append(key, value.toString());
        }
      }
    });

    return this.request<any>(`/api/files/duplicates?${params.toString()}`);
  }

  /**
   * Bulk delete files
   */
  async bulkDeleteFiles(request: {
    fileIds: string[];
    permanent?: boolean;
  }): Promise<ServiceResponse<any>> {
    return this.request<any>('/api/files/bulk/delete', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...this.getAuthHeaders()
      },
      body: JSON.stringify(request)
    });
  }

  /**
   * Bulk move files
   */
  async bulkMoveFiles(request: {
    fileIds: string[];
    targetFolderId?: string;
  }): Promise<ServiceResponse<any>> {
    return this.request<any>('/api/files/bulk/move', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...this.getAuthHeaders()
      },
      body: JSON.stringify(request)
    });
  }

  /**
   * Bulk copy files
   */
  async bulkCopyFiles(request: {
    files: Array<{
      fileId: string;
      name?: string;
      targetFolderId?: string;
    }>;
  }): Promise<ServiceResponse<any>> {
    return this.request<any>('/api/files/bulk/copy', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...this.getAuthHeaders()
      },
      body: JSON.stringify(request)
    });
  }

  // ==================== FILE VERSIONING API ====================

  /**
   * Create new file version
   */
  async createFileVersion(
    fileId: string, 
    file: File, 
    options: { changeDescription?: string } = {}
  ): Promise<ServiceResponse<any>> {
    try {
      const formData = new FormData();
      formData.append('file', file);
      
      if (options.changeDescription) {
        formData.append('changeDescription', options.changeDescription);
      }

      return this.request<any>(`/api/files/${fileId}/versions`, {
        method: 'POST',
        headers: this.getAuthHeaders(),
        body: formData
      });
    } catch (error) {
      throw error;
    }
  }

  /**
   * Get file version history
   */
  async getFileVersionHistory(fileId: string): Promise<ServiceResponse<any>> {
    return this.request<any>(`/api/files/${fileId}/versions`);
  }

  /**
   * Restore file to specific version
   */
  async restoreFileVersion(fileId: string, versionId: string): Promise<ServiceResponse<any>> {
    return this.request<any>(`/api/files/${fileId}/versions/${versionId}/restore`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...this.getAuthHeaders()
      }
    });
  }

  /**
   * Cleanup old file versions
   */
  async cleanupFileVersions(
    fileId: string, 
    options: { keepCount?: number; olderThanDays?: number } = {}
  ): Promise<ServiceResponse<any>> {
    return this.request<any>(`/api/files/${fileId}/versions/cleanup`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...this.getAuthHeaders()
      },
      body: JSON.stringify(options)
    });
  }

  // ==================== STORAGE ANALYTICS API ====================

  /**
   * Get comprehensive storage analytics
   */
  async getStorageAnalytics(options: {
    timeRange?: string;
    includeFileTypes?: boolean;
    includeUsageTrends?: boolean;
    includePerformanceMetrics?: boolean;
  } = {}): Promise<ServiceResponse<any>> {
    const params = new URLSearchParams();
    
    Object.entries(options).forEach(([key, value]) => {
      if (value !== undefined && value !== null) {
        params.append(key, value.toString());
      }
    });

    return this.request<any>(`/api/admin/storage/analytics?${params.toString()}`);
  }

  /**
   * Get storage overview statistics
   */
  async getStorageOverview(): Promise<ServiceResponse<any>> {
    return this.request<any>('/api/admin/storage/overview');
  }

  /**
   * Get storage usage statistics
   */
  async getStorageUsage(): Promise<ServiceResponse<any>> {
    return this.request<any>('/api/admin/storage/usage');
  }

  /**
   * Get file type analytics
   */
  async getFileTypeAnalytics(): Promise<ServiceResponse<any>> {
    return this.request<any>('/api/admin/storage/file-types');
  }

  /**
   * Get storage trends
   */
  async getStorageTrends(options: {
    period?: string;
    groupBy?: string;
  } = {}): Promise<ServiceResponse<any>> {
    const params = new URLSearchParams();
    
    Object.entries(options).forEach(([key, value]) => {
      if (value !== undefined && value !== null) {
        params.append(key, value.toString());
      }
    });

    return this.request<any>(`/api/admin/storage/trends?${params.toString()}`);
  }

  /**
   * Get system health metrics
   */
  async getSystemHealth(): Promise<ServiceResponse<any>> {
    return this.request<any>('/api/admin/storage/health');
  }

  /**
   * Get performance metrics
   */
  async getPerformanceMetrics(): Promise<ServiceResponse<any>> {
    return this.request<any>('/api/admin/storage/performance');
  }

  /**
   * Check if file type is supported for preview
   */
  static isPreviewSupported(mimeType: string): boolean {
    const supportedTypes = [
      'image/jpeg', 'image/png', 'image/gif', 'image/webp',
      'application/pdf',
      'text/plain', 'text/csv',
      'video/mp4', 'video/webm',
      'audio/mp3', 'audio/wav', 'audio/ogg'
    ];
    
    return supportedTypes.includes(mimeType);
  }
}

// Export singleton instance
export const storageService = new StorageService();
export default storageService;