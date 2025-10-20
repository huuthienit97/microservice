/**
 * Storage Service Integration
 * Connects Blog Service with Storage Service for file management
 */

import axios, { AxiosInstance } from 'axios';
import FormData from 'form-data';

export interface StorageUploadOptions {
  file: Express.Multer.File;
  folderPath: string;
  userId: string;
  metadata?: Record<string, any>;
  generateThumbnails?: boolean;
  publicShare?: boolean;
}

export interface StorageUploadResult {
  id: string;
  filename: string;
  originalName: string;
  mimeType: string;
  size: number;
  originalUrl: string;
  publicUrl?: string;
  thumbnails?: {
    thumbnail?: string;
    small?: string;
    medium?: string;
    large?: string;
  };
  metadata?: Record<string, any>;
}

export interface StorageFileInfo {
  id: string;
  filename: string;
  originalName: string;
  mimeType: string;
  size: number;
  path: string;
  isPublic: boolean;
  metadata?: Record<string, any>;
  createdAt: string;
  updatedAt: string;
}

export class StorageIntegration {
  private client: AxiosInstance;
  private baseUrl: string;
  private userToken: string | null = null;

  constructor() {
    this.baseUrl = process.env.STORAGE_SERVICE_URL || 'http://localhost:7003';
    
    this.client = axios.create({
      baseURL: this.baseUrl,
      timeout: 30000, // 30 seconds for file uploads
      headers: {
        'Content-Type': 'application/json',
      },
    });

    // Add request interceptor for authentication
    this.client.interceptors.request.use((config) => {
      // Storage service will validate JWT token from blog service
      const token = this.getAuthToken();
      if (token) {
        config.headers.Authorization = `Bearer ${token}`;
      }
      return config;
    });

    // Add response interceptor for error handling
    this.client.interceptors.response.use(
      (response) => response,
      (error) => {
        console.error('Storage service error:', error.response?.data || error.message);
        throw new Error(
          error.response?.data?.message || 
          error.message || 
          'Storage service request failed'
        );
      }
    );
  }

  /**
   * Get auth token for inter-service communication
   * Use user token from request context
   */
  private getAuthToken(): string | null {
    // Get token from request context (set by auth middleware)
    return this.userToken || null;
  }

  /**
   * Set user token for current request context
   */
  setUserToken(token: string | null): void {
    this.userToken = token;
  }

  /**
   * Upload file to storage service
   */
  async uploadFile(options: StorageUploadOptions): Promise<StorageUploadResult> {
    try {
      const formData = new FormData();
      
      // Add file buffer to form data
      formData.append('file', options.file.buffer, {
        filename: options.file.originalname,
        contentType: options.file.mimetype,
      });

      // Add metadata
      formData.append('folderPath', options.folderPath);
      formData.append('metadata', JSON.stringify({
        ...options.metadata,
        uploadedBy: options.userId,
        service: 'blog-service',
        uploadedAt: new Date().toISOString(),
      }));

      if (options.generateThumbnails !== false) {
        formData.append('generateThumbnails', 'true');
      }

      if (options.publicShare) {
        formData.append('publicShare', 'true');
      }

      const response = await this.client.post('/api/files/upload', formData, {
        headers: {
          ...formData.getHeaders(),
          'Authorization': `Bearer ${options.userId}`, // Temporary auth
        },
        maxContentLength: 100 * 1024 * 1024, // 100MB
        maxBodyLength: 100 * 1024 * 1024, // 100MB
      });

      if (response.data.success) {
        const fileData = response.data.data;
        const result: StorageUploadResult = {
          id: fileData.id,
          filename: fileData.filename,
          originalName: fileData.originalName,
          mimeType: fileData.mimeType,
          size: fileData.size,
          // Use preview URL for embedding in clients without auth
          originalUrl: this.buildPreviewUrl(fileData.id),
          metadata: fileData.metadata,
        };

        // Add optional fields only if they exist
        if (fileData.publicShare && fileData.publicShareToken) {
          result.publicUrl = this.buildPublicUrl(fileData.publicShareToken);
        }

        if (fileData.previews) {
          // Create public share links for thumbnails to avoid expiration
          result.thumbnails = {
            thumbnail: await this.createPublicThumbnailUrl(fileData.id, 'thumbnail', options.userId),
            small: await this.createPublicThumbnailUrl(fileData.id, 'small', options.userId),
            medium: await this.createPublicThumbnailUrl(fileData.id, 'medium', options.userId),
            large: await this.createPublicThumbnailUrl(fileData.id, 'large', options.userId),
          };
        }

        return result;
      } else {
        throw new Error(response.data.error?.message || 'Upload failed');
      }
    } catch (error) {
      console.error('Error uploading file to storage service:', error);
      throw new Error('Failed to upload file to storage service');
    }
  }

  /**
   * Get file information
   */
  async getFileInfo(fileId: string): Promise<StorageFileInfo> {
    try {
      const response = await this.client.get(`/api/files/${fileId}`);
      
      if (response.data.success) {
        return response.data.data;
      } else {
        throw new Error(response.data.error?.message || 'File not found');
      }
    } catch (error) {
      console.error('Error getting file info:', error);
      throw new Error('Failed to get file information');
    }
  }

  /**
   * Get file URL
   */
  async getFileUrl(fileId: string, size?: string): Promise<string> {
    return this.buildFileUrl(fileId, size);
  }

  /**
   * Get preview URL (public-friendly) for displaying images without auth headers
   * Now uses public share URLs instead of signed URLs for thumbnails
   */
  async getPreviewUrl(fileId: string, size?: 'thumbnail' | 'small' | 'medium' | 'large' | 'original'): Promise<string> {
    try {
      // For thumbnails, try to create/get public share URL
      if (size && size !== 'original') {
        // First try to find existing public share
        const existingUrl = await this.getPublicThumbnailUrl(fileId, size);
        if (existingUrl) {
          return existingUrl;
        }

        // If no existing share, create a new one (requires user token)
        if (this.userToken) {
          try {
            const newUrl = await this.createPublicThumbnailUrl(fileId, size, this.userToken);
            if (newUrl && !newUrl.includes('/api/files/')) { // Make sure it's not fallback URL
              return newUrl;
            }
          } catch (createError) {
            console.warn(`Failed to create public share for ${fileId} size ${size}:`, (createError as Error).message);
          }
        }
      }

      // Fallback to preview URL if public share not available
      return this.buildPreviewUrl(fileId, size);
    } catch (error) {
      console.warn(`Error getting preview URL for ${fileId}, falling back to preview URL:`, (error as Error).message);
      return this.buildPreviewUrl(fileId, size);
    }
  }

  /**
   * Delete file from storage
   */
  async deleteFile(fileId: string, userId: string): Promise<boolean> {
    try {
      const response = await this.client.delete(`/api/files/${fileId}`, {
        headers: {
          'Authorization': `Bearer ${userId}`, // Temporary auth
        }
      });

      return response.data.success;
    } catch (error) {
      console.error('Error deleting file:', error);
      throw new Error('Failed to delete file from storage service');
    }
  }

  /**
   * Create public share link
   */
  async createPublicShare(fileId: string, userId: string): Promise<string> {
    try {
      const response = await this.client.post(`/api/shares/create`, {
        fileId,
        type: 'public',
        expiresIn: null, // Never expires
      }, {
        headers: {
          'Authorization': `Bearer ${userId}`,
        }
      });

      if (response.data.success) {
        return this.buildPublicUrl(response.data.data.shareToken);
      } else {
        throw new Error(response.data.error?.message || 'Failed to create public share');
      }
    } catch (error) {
      console.error('Error creating public share:', error);
      throw new Error('Failed to create public share link');
    }
  }

  /**
   * Build file URL
   */
  private buildFileUrl(fileId: string, size?: string): string {
    const baseUrl = `${this.baseUrl}/api/files/${fileId}/download`;
    return size ? `${baseUrl}?size=${size}` : baseUrl;
  }

  /**
   * Build preview URL - does not require Authorization, suitable for embedding
   */
  private buildPreviewUrl(fileId: string, size?: 'thumbnail' | 'small' | 'medium' | 'large' | 'original'): string {
    const baseUrl = `${this.baseUrl}/api/files/${fileId}/preview`;
    return size && size !== 'original' ? `${baseUrl}?size=${size}` : baseUrl;
  }

  /**
   * Build public share URL
   */
  private buildPublicUrl(shareToken: string): string {
    return `${this.baseUrl}/api/shares/${shareToken}`;
  }

  /**
   * Check if storage service is available
   */
  async healthCheck(): Promise<boolean> {
    try {
      const response = await this.client.get('/health');
      return response.data.status === 'healthy';
    } catch (error) {
      console.error('Storage service health check failed:', error);
      return false;
    }
  }

  /**
   * Upload multiple files
   */
  async uploadFiles(uploads: StorageUploadOptions[]): Promise<StorageUploadResult[]> {
    const results: StorageUploadResult[] = [];
    
    // Process uploads sequentially to avoid overwhelming storage service
    for (const upload of uploads) {
      try {
        const result = await this.uploadFile(upload);
        results.push(result);
      } catch (error) {
        console.error(`Failed to upload file ${upload.file.originalname}:`, error);
        // Continue with other uploads
      }
    }

    return results;
  }

  /**
   * Generate thumbnails for existing file
   */
  async generateThumbnails(fileId: string, userId: string): Promise<boolean> {
    try {
      const response = await this.client.post(`/api/files/${fileId}/thumbnails`, {}, {
        headers: {
          'Authorization': `Bearer ${userId}`,
        }
      });

      return response.data.success;
    } catch (error) {
      console.error('Error generating thumbnails:', error);
      return false;
    }
  }

  /**
   * Get file metadata
   */
  async getFileMetadata(fileId: string): Promise<Record<string, any> | null> {
    try {
      const fileInfo = await this.getFileInfo(fileId);
      return fileInfo.metadata || null;
    } catch (error) {
      console.error('Error getting file metadata:', error);
      return null;
    }
  }

  /**
   * Update file metadata
   */
  async updateFileMetadata(
    fileId: string, 
    metadata: Record<string, any>, 
    userId: string
  ): Promise<boolean> {
    try {
      const response = await this.client.patch(`/api/files/${fileId}/metadata`, {
        metadata,
      }, {
        headers: {
          'Authorization': `Bearer ${userId}`,
        }
      });

      return response.data.success;
    } catch (error) {
      console.error('Error updating file metadata:', error);
      return false;
    }
  }

  /**
   * Update file public status in storage service
   */
  async updateFilePublicStatus(fileIds: string[], isPublic: boolean, userId: string): Promise<void> {
    try {
      const response = await this.client.put('/files/update-public-status', {
        fileIds,
        isPublic,
        userId
      });

      console.log('File public status updated:', response.data);
    } catch (error) {
      console.error('Error updating file public status:', error);
      throw new Error('Failed to update file public status');
    }
  }

  /**
   * Create public thumbnail URL that doesn't expire
   * This creates a public share link for the thumbnail
   */
  private async createPublicThumbnailUrl(fileId: string, size: string, userId: string): Promise<string> {
    try {
      // Create a public share for the thumbnail with no expiration
      const shareResponse = await this.client.post(`/api/shares/create`, {
        fileId,
        shareType: 'public',
        permissionType: 'view',
        expiresAt: null, // Never expires
        shareTitle: `Blog Media - ${size}`,
        shareDescription: `Public media for blog service, size: ${size}`,
        metadata: {
          mediaSize: size,
          purpose: 'blog-media',
          createdBy: 'blog-service',
          createdVia: 'getPreviewUrl'
        }
      }, {
        headers: {
          'Authorization': `Bearer ${userId}`,
        }
      });

      if (shareResponse.data.success) {
        return this.buildPublicUrl(shareResponse.data.data.shareToken);
      } else {
        console.warn(`Failed to create public share for thumbnail ${size}, falling back to preview URL`);
        return this.buildPreviewUrl(fileId, size as 'thumbnail' | 'small' | 'medium' | 'large');
      }
    } catch (error) {
      console.warn(`Error creating public thumbnail URL for size ${size}, falling back to preview URL:`, (error as Error).message);
      // Fallback to preview URL if public share creation fails
      return this.buildPreviewUrl(fileId, size as 'thumbnail' | 'small' | 'medium' | 'large');
    }
  }

  /**
   * Get public thumbnail URL if it exists
   * Used by getPreviewUrl to prefer public shares over signed URLs
   */
  private async getPublicThumbnailUrl(fileId: string, size: string): Promise<string | null> {
    try {
      // Query storage service for existing shares for this file with thumbnail metadata
      const sharesResponse = await this.client.get(`/api/shares/file/${fileId}`, {
        headers: {
          'Authorization': `Bearer ${this.userToken || ''}`,
        }
      });

      if (sharesResponse.data.success && sharesResponse.data.data) {
        // Find share with matching thumbnail size (for blog thumbnails, media, or featured images)
        const matchingShare = sharesResponse.data.data.find((share: any) =>
          share.isActive &&
          (!share.expiresAt || new Date(share.expiresAt) > new Date()) &&
          (
            // Blog thumbnails (legacy)
            (share.metadata &&
             share.metadata.thumbnailSize === size &&
             share.metadata.purpose === 'blog-thumbnail') ||
            // Blog media (new)
            (share.metadata &&
             share.metadata.mediaSize === size &&
             share.metadata.purpose === 'blog-media') ||
            // Blog featured images (created during edit)
            (share.shareTitle &&
             share.shareTitle.includes('Blog Featured Image') &&
             share.shareType === 'public' &&
             share.permissionType === 'view')
          )
        );

        if (matchingShare) {
          return this.buildPublicUrl(matchingShare.shareToken);
        }
      }

      return null;
    } catch (error) {
      console.warn(`Error getting public thumbnail URL for ${fileId} size ${size}:`, (error as Error).message);
      return null;
    }
  }
}

export default StorageIntegration;