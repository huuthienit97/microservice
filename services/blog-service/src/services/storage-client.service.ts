import axios, { AxiosInstance } from 'axios';
import FormData from 'form-data';
import { AppError } from '../utils/AppError';

/**
 * Upload context for blog media files
 */
export interface UploadContext {
  blogId?: string;
  userId: string;
  organizationId?: string;
  context: 'blog' | 'blog-draft' | 'blog-featured' | 'blog-thumbnail';
}

/**
 * Media file metadata from storage service
 */
export interface StorageFileInfo {
  id: string;
  filename: string;
  originalName: string;
  mimeType: string;
  size: number;
  url: string;
  thumbnailUrl?: string;
  userId: string;
  organizationId?: string;
  context: string;
  metadata?: {
    width?: number;
    height?: number;
    duration?: number;
  };
  createdAt: string;
  updatedAt: string;
}

/**
 * Media library filters
 */
export interface MediaLibraryFilters {
  userId: string;
  organizationId?: string;
  context?: string;
  mimeType?: string;
  limit?: number;
  offset?: number;
  search?: string;
}

/**
 * Storage Service Client for Blog Service
 * Handles all interactions with Storage Service (Port 7003)
 */
export class StorageServiceClient {
  private client: AxiosInstance;
  private baseURL: string;

  constructor() {
    this.baseURL = process.env.STORAGE_SERVICE_URL || 'http://localhost:7003';
    
    this.client = axios.create({
      baseURL: this.baseURL,
      timeout: 30000, // 30 seconds for file operations
      headers: {
        'Content-Type': 'application/json',
      },
    });

    // Request interceptor to add auth headers
    this.client.interceptors.request.use((config) => {
      // Storage service will handle its own auth validation
      return config;
    });

    // Response interceptor for error handling
    this.client.interceptors.response.use(
      (response) => response,
      (error) => {
        if (error.response?.status === 404) {
          throw AppError.notFound('File not found in storage service');
        }
        if (error.response?.status === 413) {
          throw AppError.badRequest('File too large');
        }
        if (error.response?.status === 500) {
          throw AppError.internal('Storage service error');
        }
        throw AppError.internal(`Storage service error: ${error.message}`);
      }
    );
  }

  /**
   * Upload file to storage service
   */
  async uploadFile(
    file: Express.Multer.File,
    context: UploadContext,
    authToken: string
  ): Promise<StorageFileInfo> {
    try {
      const formData = new FormData();
      formData.append('file', file.buffer, {
        filename: file.originalname,
        contentType: file.mimetype,
      });
      formData.append('context', context.context);
      formData.append('userId', context.userId);
      
      if (context.blogId) {
        formData.append('blogId', context.blogId);
      }
      if (context.organizationId) {
        formData.append('organizationId', context.organizationId);
      }

      const response = await this.client.post('/api/files/upload', formData, {
        headers: {
          ...formData.getHeaders(),
          'Authorization': `Bearer ${authToken}`,
        },
      });

      return response.data.data;
    } catch (error) {
      console.error('Storage upload error:', error);
      throw AppError.internal('Failed to upload file to storage service');
    }
  }

  /**
   * Get file information from storage service
   */
  async getFileInfo(fileId: string, authToken: string): Promise<StorageFileInfo> {
    try {
      const response = await this.client.get(`/api/files/${fileId}`, {
        headers: {
          'Authorization': `Bearer ${authToken}`,
        },
      });

      return response.data.data;
    } catch (error) {
      console.error(`Storage getFileInfo error for ${fileId}:`, error);
      throw AppError.notFound(`File ${fileId} not found in storage service`);
    }
  }

  /**
   * Delete file from storage service
   */
  async deleteFile(fileId: string, userId: string, authToken: string): Promise<void> {
    try {
      await this.client.delete(`/api/files/${fileId}`, {
        headers: {
          'Authorization': `Bearer ${authToken}`,
          'X-User-ID': userId,
        },
      });
    } catch (error) {
      console.error(`Storage deleteFile error for ${fileId}:`, error);
      throw AppError.internal('Failed to delete file from storage service');
    }
  }

  /**
   * Get media library (list of files for blog context)
   */
  async getMediaLibrary(
    filters: MediaLibraryFilters,
    authToken: string
  ): Promise<{ files: StorageFileInfo[]; total: number }> {
    try {
      const params = new URLSearchParams();
      params.append('userId', filters.userId);
      
      if (filters.organizationId) {
        params.append('organizationId', filters.organizationId);
      }
      if (filters.context) {
        params.append('context', filters.context);
      }
      if (filters.mimeType) {
        params.append('mimeType', filters.mimeType);
      }
      if (filters.search) {
        params.append('search', filters.search);
      }
      if (filters.limit) {
        params.append('limit', filters.limit.toString());
      }
      if (filters.offset) {
        params.append('offset', filters.offset.toString());
      }

      const response = await this.client.get(`/api/files?${params.toString()}`, {
        headers: {
          'Authorization': `Bearer ${authToken}`,
        },
      });

      return {
        files: response.data.data,
        total: response.data.meta?.total || response.data.data.length,
      };
    } catch (error) {
      console.error('Storage getMediaLibrary error:', error);
      throw AppError.internal('Failed to get media library from storage service');
    }
  }

  /**
   * Get file download URL
   */
  async getDownloadUrl(fileId: string, authToken: string): Promise<string> {
    try {
      const response = await this.client.get(`/api/files/${fileId}/download`, {
        headers: {
          'Authorization': `Bearer ${authToken}`,
        },
      });

      return response.data.data.downloadUrl || `${this.baseURL}/api/files/${fileId}/download`;
    } catch (error) {
      console.error(`Storage getDownloadUrl error for ${fileId}:`, error);
      throw AppError.internal('Failed to get download URL from storage service');
    }
  }

  /**
   * Get file sharing URL (public access)
   */
  async getPublicShareUrl(fileId: string, authToken: string): Promise<string> {
    try {
      const response = await this.client.post(`/api/shares/files/${fileId}`, {
        isPublic: true,
        expiresIn: '30d', // 30 days for blog media
      }, {
        headers: {
          'Authorization': `Bearer ${authToken}`,
        },
      });

      return response.data.data.shareUrl;
    } catch (error) {
      console.error(`Storage getPublicShareUrl error for ${fileId}:`, error);
      throw AppError.internal('Failed to create public share URL');
    }
  }

  /**
   * Health check for storage service
   */
  async healthCheck(): Promise<boolean> {
    try {
      const response = await this.client.get('/health');
      return response.data?.status === 'healthy' || response.status === 200;
    } catch (error) {
      console.error('Storage service health check failed:', error);
      return false;
    }
  }

  /**
   * Get supported media types from storage service
   */
  getSupportedMediaTypes(): { [key: string]: string[] } {
    return {
      image: ['image/jpeg', 'image/png', 'image/gif', 'image/webp', 'image/svg+xml'],
      video: ['video/mp4', 'video/webm', 'video/ogg', 'video/avi', 'video/mov'],
      audio: ['audio/mp3', 'audio/wav', 'audio/ogg', 'audio/m4a', 'audio/aac'],
      document: ['application/pdf', 'application/msword', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'],
    };
  }

  /**
   * Detect media type from MIME type
   */
  detectMediaType(mimeType: string): 'image' | 'video' | 'audio' | 'document' | 'other' {
    const supportedTypes = this.getSupportedMediaTypes();
    
    for (const [type, mimeTypes] of Object.entries(supportedTypes)) {
      if (mimeTypes.includes(mimeType)) {
        return type as 'image' | 'video' | 'audio' | 'document';
      }
    }
    
    return 'other';
  }

  /**
   * Validate file for blog upload
   */
  validateFileForBlog(file: Express.Multer.File): { valid: boolean; error?: string } {
    const maxSize = 50 * 1024 * 1024; // 50MB max for blog media
    const supportedTypes = this.getSupportedMediaTypes();
    const allSupportedMimes = Object.values(supportedTypes).flat();

    if (file.size > maxSize) {
      return { valid: false, error: 'File too large (max 50MB)' };
    }

    if (!allSupportedMimes.includes(file.mimetype)) {
      return { valid: false, error: 'Unsupported file type' };
    }

    return { valid: true };
  }
}