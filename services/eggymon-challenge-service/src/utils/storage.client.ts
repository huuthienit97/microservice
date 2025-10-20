import axios, { AxiosInstance, AxiosResponse } from 'axios';
import FormData from 'form-data';
import { SERVER_CONFIG } from '../config/server.config';

/**
 * Storage Service Client
 * Handles communication with the storage service for file uploads
 */
export class StorageServiceClient {
  private client: AxiosInstance;
  private readonly baseURL: string;

  constructor() {
    this.baseURL = SERVER_CONFIG.STORAGE_SERVICE_URL;
    this.client = axios.create({
      baseURL: this.baseURL,
      timeout: 30000, // 30 seconds
      headers: {
        'Content-Type': 'application/json',
        'User-Agent': 'eggymon-challenge-service/1.0.0'
      }
    });

    // Add request interceptor for authentication
    this.client.interceptors.request.use(
      (config) => {
        // Add JWT token if available (will be set per request)
        return config;
      },
      (error) => {
        return Promise.reject(error);
      }
    );

    // Add response interceptor for error handling
    this.client.interceptors.response.use(
      (response) => response,
      (error) => {
        console.error('Storage service error:', error.response?.data || error.message);
        return Promise.reject(error);
      }
    );
  }

  /**
   * Upload a file to storage service
   */
  async uploadFile(
    fileBuffer: Buffer,
    fileName: string,
    mimeType: string,
    userToken: string,
    folderPath?: string,
    metadata?: Record<string, any>
  ): Promise<{ success: boolean; data?: any; error?: string }> {
    try {
      const formData = new FormData();

      // Append buffer directly to form data
      formData.append('file', fileBuffer, {
        filename: fileName,
        contentType: mimeType
      });

      if (folderPath) {
        formData.append('folderPath', folderPath);
      }

      if (metadata) {
        formData.append('metadata', JSON.stringify(metadata));
      }

      // Set authorization header with user's JWT token
      const response: AxiosResponse = await this.client.post('/api/files/upload', formData, {
        headers: {
          'Authorization': `Bearer ${userToken}`,
          ...formData.getHeaders() // This sets the proper multipart boundary
        },
        timeout: 60000 // 60 seconds for file uploads
      });

      if (response.data.success) {
        return {
          success: true,
          data: response.data.data
        };
      } else {
        return {
          success: false,
          error: response.data.error?.message || 'Upload failed'
        };
      }
    } catch (error: any) {
      console.error('File upload error:', error);
      return {
        success: false,
        error: error.response?.data?.error?.message || error.message || 'Upload service unavailable'
      };
    }
  }

  /**
   * Delete a file from storage service
   */
  async deleteFile(fileId: string, userToken: string): Promise<{ success: boolean; error?: string }> {
    try {
      const response: AxiosResponse = await this.client.delete(`/api/v1/files/${fileId}`, {
        headers: {
          'Authorization': `Bearer ${userToken}`
        }
      });

      return {
        success: response.data.success,
        error: response.data.success ? undefined : response.data.error?.message
      };
    } catch (error: any) {
      console.error('File delete error:', error);
      return {
        success: false,
        error: error.response?.data?.error?.message || error.message || 'Delete service unavailable'
      };
    }
  }

  /**
   * Get file information
   */
  async getFile(fileId: string, userToken: string): Promise<{ success: boolean; data?: any; error?: string }> {
    try {
      const response: AxiosResponse = await this.client.get(`/api/v1/files/${fileId}`, {
        headers: {
          'Authorization': `Bearer ${userToken}`
        }
      });

      if (response.data.success) {
        return {
          success: true,
          data: response.data.data
        };
      } else {
        return {
          success: false,
          error: response.data.error?.message || 'File not found'
        };
      }
    } catch (error: any) {
      console.error('Get file error:', error);
      return {
        success: false,
        error: error.response?.data?.error?.message || error.message || 'File service unavailable'
      };
    }
  }

  /**
   * Set JWT token for authentication
   */
  setAuthToken(token: string): void {
    this.client.defaults.headers.common['Authorization'] = `Bearer ${token}`;
  }

  /**
   * Clear authentication token
   */
  clearAuthToken(): void {
    delete this.client.defaults.headers.common['Authorization'];
  }
}

// Export singleton instance
export const storageClient = new StorageServiceClient();
export default storageClient;
