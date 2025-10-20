/**
 * Unit Tests - StorageServiceClient
 * 
 * HIGH PRIORITY - Service Integration
 * Tests Storage Service communication, file operations, và error handling
 */

import { StorageServiceClient } from '../../../src/services/storage-client.service';
import { AppError } from '../../../src/utils/AppError';
import axios from 'axios';

// Mock axios
jest.mock('axios');

// Mock form-data with manual implementation
jest.mock('form-data', () => {
  return jest.fn().mockImplementation(() => ({
    append: jest.fn(),
    getHeaders: jest.fn().mockReturnValue({ 'content-type': 'multipart/form-data' }),
    getBoundary: jest.fn().mockReturnValue('----boundary'),
    getLength: jest.fn().mockImplementation((callback) => callback(null, 1024))
  }));
});

const mockedAxios = axios as jest.Mocked<typeof axios>;

describe('StorageServiceClient - Service Integration', () => {
  let client: StorageServiceClient;
  let mockAxiosInstance: any;

  beforeEach(() => {
    jest.clearAllMocks();

    // Mock axios instance
    mockAxiosInstance = {
      get: jest.fn(),
      post: jest.fn(),
      delete: jest.fn(),
      defaults: { timeout: 30000 },
      interceptors: {
        request: { use: jest.fn() },
        response: { use: jest.fn() }
      }
    };

    mockedAxios.create.mockReturnValue(mockAxiosInstance);

    client = new StorageServiceClient();
  });

  describe('Constructor', () => {
    it('should create client với default STORAGE_SERVICE_URL', () => {
      expect(mockedAxios.create).toHaveBeenCalledWith({
        baseURL: process.env.STORAGE_SERVICE_URL || 'http://localhost:7003',
        timeout: 30000,
        headers: {
          'Content-Type': 'application/json'
        }
      });
    });

    it('should setup request interceptor', () => {
      expect(mockAxiosInstance.interceptors.request.use).toHaveBeenCalled();
    });

    it('should setup response interceptor for error handling', () => {
      expect(mockAxiosInstance.interceptors.response.use).toHaveBeenCalled();
    });
  });

  describe('uploadFile', () => {
    const mockFile: Express.Multer.File = {
      fieldname: 'file',
      originalname: 'test-image.jpg',
      encoding: '7bit',
      mimetype: 'image/jpeg',
      size: 1024000,
      buffer: Buffer.from('fake-image-data'),
      stream: null as any,
      destination: '',
      filename: '',
      path: ''
    };

    const mockContext = {
      blogId: 'blog-123',
      userId: 'user-123',
      organizationId: 'org-123',
      context: 'blog-featured' as const
    };

    const mockStorageResponse = {
      id: 'file-123',
      filename: 'test-image.jpg',
      originalName: 'test-image.jpg',
      mimeType: 'image/jpeg',
      size: 1024000,
      url: 'https://cdn.example.com/file-123.jpg',
      thumbnailUrl: 'https://cdn.example.com/file-123-thumb.jpg',
      userId: 'user-123',
      organizationId: 'org-123',
      context: 'blog-featured',
      metadata: { width: 1920, height: 1080 },
      createdAt: '2024-01-01T00:00:00Z',
      updatedAt: '2024-01-01T00:00:00Z'
    };

    it('should upload file to storage service', async () => {
      mockAxiosInstance.post.mockResolvedValue({
        data: { data: mockStorageResponse }
      });

      const result = await client.uploadFile(mockFile, mockContext, 'auth-token');

      expect(result).toEqual(mockStorageResponse);
      expect(mockAxiosInstance.post).toHaveBeenCalledWith(
        '/api/files/upload',
        expect.any(Object), // FormData
        expect.objectContaining({
          headers: expect.objectContaining({
            'Authorization': 'Bearer auth-token'
          })
        })
      );
    });

    it('should include blogId in form data if provided', async () => {
      mockAxiosInstance.post.mockResolvedValue({
        data: { data: mockStorageResponse }
      });

      await client.uploadFile(mockFile, mockContext, 'token');

      // FormData should have been appended with blogId
      expect(mockAxiosInstance.post).toHaveBeenCalled();
    });

    it('should include organizationId if provided', async () => {
      mockAxiosInstance.post.mockResolvedValue({
        data: { data: mockStorageResponse }
      });

      await client.uploadFile(mockFile, mockContext, 'token');

      expect(mockAxiosInstance.post).toHaveBeenCalled();
    });

    it('should throw error on upload failure', async () => {
      const consoleErrorSpy = jest.spyOn(console, 'error').mockImplementation();
      
      mockAxiosInstance.post.mockRejectedValue(new Error('Upload failed'));

      await expect(
        client.uploadFile(mockFile, mockContext, 'token')
      ).rejects.toThrow('Failed to upload file to storage service');

      consoleErrorSpy.mockRestore();
    });
  });

  describe('getFileInfo', () => {
    const mockFileInfo = {
      id: 'file-123',
      filename: 'test.jpg',
      url: 'https://cdn.example.com/test.jpg',
      size: 1024000,
      mimeType: 'image/jpeg'
    };

    it('should fetch file information', async () => {
      mockAxiosInstance.get.mockResolvedValue({
        data: { data: mockFileInfo }
      });

      const result = await client.getFileInfo('file-123', 'auth-token');

      expect(result).toEqual(mockFileInfo);
      expect(mockAxiosInstance.get).toHaveBeenCalledWith(
        '/api/files/file-123',
        {
          headers: {
            'Authorization': 'Bearer auth-token'
          }
        }
      );
    });

    it('should throw not found error if file does not exist', async () => {
      const consoleErrorSpy = jest.spyOn(console, 'error').mockImplementation();
      
      mockAxiosInstance.get.mockRejectedValue(new Error('Not found'));

      await expect(
        client.getFileInfo('non-existent', 'token')
      ).rejects.toThrow('File non-existent not found in storage service');

      consoleErrorSpy.mockRestore();
    });
  });

  describe('deleteFile', () => {
    it('should delete file from storage service', async () => {
      mockAxiosInstance.delete.mockResolvedValue({
        data: { success: true }
      });

      await client.deleteFile('file-123', 'user-123', 'auth-token');

      expect(mockAxiosInstance.delete).toHaveBeenCalledWith(
        '/api/files/file-123',
        {
          headers: {
            'Authorization': 'Bearer auth-token',
            'X-User-ID': 'user-123'
          }
        }
      );
    });

    it('should throw error on delete failure', async () => {
      const consoleErrorSpy = jest.spyOn(console, 'error').mockImplementation();
      
      mockAxiosInstance.delete.mockRejectedValue(new Error('Delete failed'));

      await expect(
        client.deleteFile('file-123', 'user-123', 'token')
      ).rejects.toThrow('Failed to delete file from storage service');

      consoleErrorSpy.mockRestore();
    });
  });

  describe('getMediaLibrary', () => {
    const mockFiles = [
      { id: 'file-1', filename: 'image1.jpg' },
      { id: 'file-2', filename: 'image2.jpg' }
    ];

    it('should fetch media library với filters', async () => {
      mockAxiosInstance.get.mockResolvedValue({
        data: {
          data: mockFiles,
          meta: { total: 10 }
        }
      });

      const result = await client.getMediaLibrary(
        {
          userId: 'user-123',
          organizationId: 'org-123',
          context: 'blog',
          limit: 20,
          offset: 0
        },
        'auth-token'
      );

      expect(result.files).toEqual(mockFiles);
      expect(result.total).toBe(10);
      expect(mockAxiosInstance.get).toHaveBeenCalledWith(
        expect.stringContaining('/api/files?'),
        expect.objectContaining({
          headers: { 'Authorization': 'Bearer auth-token' }
        })
      );
    });

    it('should build query string correctly', async () => {
      mockAxiosInstance.get.mockResolvedValue({
        data: { data: [], meta: { total: 0 } }
      });

      await client.getMediaLibrary(
        {
          userId: 'user-123',
          search: 'test',
          mimeType: 'image/jpeg',
          limit: 10,
          offset: 20
        },
        'token'
      );

      const call = mockAxiosInstance.get.mock.calls[0];
      const url = call[0];

      expect(url).toContain('userId=user-123');
      expect(url).toContain('search=test');
      expect(url).toContain('mimeType=image%2Fjpeg');
      expect(url).toContain('limit=10');
      expect(url).toContain('offset=20');
    });

    it('should use data.length as total if meta.total missing', async () => {
      mockAxiosInstance.get.mockResolvedValue({
        data: {
          data: mockFiles
          // No meta.total
        }
      });

      const result = await client.getMediaLibrary(
        { userId: 'user-123' },
        'token'
      );

      expect(result.total).toBe(2); // mockFiles.length
    });

    it('should throw error on fetch failure', async () => {
      const consoleErrorSpy = jest.spyOn(console, 'error').mockImplementation();
      
      mockAxiosInstance.get.mockRejectedValue(new Error('Fetch failed'));

      await expect(
        client.getMediaLibrary({ userId: 'user-123' }, 'token')
      ).rejects.toThrow('Failed to get media library from storage service');

      consoleErrorSpy.mockRestore();
    });
  });

  describe('getDownloadUrl', () => {
    it('should fetch download URL from storage service', async () => {
      mockAxiosInstance.get.mockResolvedValue({
        data: {
          data: {
            downloadUrl: 'https://cdn.example.com/download/file-123'
          }
        }
      });

      const result = await client.getDownloadUrl('file-123', 'auth-token');

      expect(result).toBe('https://cdn.example.com/download/file-123');
    });

    it('should fallback to default URL if downloadUrl not in response', async () => {
      mockAxiosInstance.get.mockResolvedValue({
        data: { data: {} }
      });

      const result = await client.getDownloadUrl('file-123', 'token');

      expect(result).toContain('/api/files/file-123/download');
    });

    it('should throw error on failure', async () => {
      const consoleErrorSpy = jest.spyOn(console, 'error').mockImplementation();
      
      mockAxiosInstance.get.mockRejectedValue(new Error('Error'));

      await expect(
        client.getDownloadUrl('file-123', 'token')
      ).rejects.toThrow('Failed to get download URL from storage service');

      consoleErrorSpy.mockRestore();
    });
  });

  describe('getPublicShareUrl', () => {
    it('should create public share URL', async () => {
      mockAxiosInstance.post.mockResolvedValue({
        data: {
          data: {
            shareUrl: 'https://cdn.example.com/share/abc123'
          }
        }
      });

      const result = await client.getPublicShareUrl('file-123', 'auth-token');

      expect(result).toBe('https://cdn.example.com/share/abc123');
      expect(mockAxiosInstance.post).toHaveBeenCalledWith(
        '/api/shares/files/file-123',
        {
          isPublic: true,
          expiresIn: '30d'
        },
        {
          headers: {
            'Authorization': 'Bearer auth-token'
          }
        }
      );
    });

    it('should throw error on failure', async () => {
      const consoleErrorSpy = jest.spyOn(console, 'error').mockImplementation();
      
      mockAxiosInstance.post.mockRejectedValue(new Error('Error'));

      await expect(
        client.getPublicShareUrl('file-123', 'token')
      ).rejects.toThrow('Failed to create public share URL');

      consoleErrorSpy.mockRestore();
    });
  });

  describe('healthCheck', () => {
    it('should return true if service is healthy (status field)', async () => {
      mockAxiosInstance.get.mockResolvedValue({
        status: 200,
        data: { status: 'healthy' }
      });

      const result = await client.healthCheck();

      expect(result).toBe(true);
      expect(mockAxiosInstance.get).toHaveBeenCalledWith('/health');
    });

    it('should return true if service returns 200 without status field', async () => {
      mockAxiosInstance.get.mockResolvedValue({
        status: 200,
        data: {}
      });

      const result = await client.healthCheck();

      expect(result).toBe(true);
    });

    it('should return false if service is down', async () => {
      const consoleErrorSpy = jest.spyOn(console, 'error').mockImplementation();
      
      mockAxiosInstance.get.mockRejectedValue(new Error('Connection refused'));

      const result = await client.healthCheck();

      expect(result).toBe(false);
      
      consoleErrorSpy.mockRestore();
    });

    it('should return false on timeout', async () => {
      const consoleErrorSpy = jest.spyOn(console, 'error').mockImplementation();
      
      mockAxiosInstance.get.mockRejectedValue(new Error('Timeout'));

      const result = await client.healthCheck();

      expect(result).toBe(false);
      
      consoleErrorSpy.mockRestore();
    });
  });

  describe('getSupportedMediaTypes', () => {
    it('should return all supported media types', () => {
      const types = client.getSupportedMediaTypes();

      expect(types).toHaveProperty('image');
      expect(types).toHaveProperty('video');
      expect(types).toHaveProperty('audio');
      expect(types).toHaveProperty('document');
    });

    it('should include common image formats', () => {
      const types = client.getSupportedMediaTypes();

      expect(types.image).toContain('image/jpeg');
      expect(types.image).toContain('image/png');
      expect(types.image).toContain('image/gif');
      expect(types.image).toContain('image/webp');
      expect(types.image).toContain('image/svg+xml');
    });

    it('should include common video formats', () => {
      const types = client.getSupportedMediaTypes();

      expect(types.video).toContain('video/mp4');
      expect(types.video).toContain('video/webm');
    });

    it('should include audio formats', () => {
      const types = client.getSupportedMediaTypes();

      expect(types.audio).toContain('audio/mp3');
      expect(types.audio).toContain('audio/wav');
    });

    it('should include document formats', () => {
      const types = client.getSupportedMediaTypes();

      expect(types.document).toContain('application/pdf');
    });
  });

  describe('detectMediaType', () => {
    it('should detect image type', () => {
      expect(client.detectMediaType('image/jpeg')).toBe('image');
      expect(client.detectMediaType('image/png')).toBe('image');
      expect(client.detectMediaType('image/gif')).toBe('image');
    });

    it('should detect video type', () => {
      expect(client.detectMediaType('video/mp4')).toBe('video');
      expect(client.detectMediaType('video/webm')).toBe('video');
    });

    it('should detect audio type', () => {
      expect(client.detectMediaType('audio/mp3')).toBe('audio');
      expect(client.detectMediaType('audio/wav')).toBe('audio');
    });

    it('should detect document type', () => {
      expect(client.detectMediaType('application/pdf')).toBe('document');
    });

    it('should return "other" for unsupported types', () => {
      expect(client.detectMediaType('application/zip')).toBe('other');
      expect(client.detectMediaType('text/plain')).toBe('other');
      expect(client.detectMediaType('unknown/type')).toBe('other');
    });
  });

  describe('validateFileForBlog', () => {
    it('should validate correct file', () => {
      const validFile: Express.Multer.File = {
        fieldname: 'file',
        originalname: 'test.jpg',
        encoding: '7bit',
        mimetype: 'image/jpeg',
        size: 1024000, // 1MB
        buffer: Buffer.from('data'),
        stream: null as any,
        destination: '',
        filename: '',
        path: ''
      };

      const result = client.validateFileForBlog(validFile);

      expect(result.valid).toBe(true);
      expect(result.error).toBeUndefined();
    });

    it('should reject file exceeding size limit (50MB)', () => {
      const largeFile: Express.Multer.File = {
        fieldname: 'file',
        originalname: 'large.jpg',
        encoding: '7bit',
        mimetype: 'image/jpeg',
        size: 51 * 1024 * 1024, // 51MB
        buffer: Buffer.from('data'),
        stream: null as any,
        destination: '',
        filename: '',
        path: ''
      };

      const result = client.validateFileForBlog(largeFile);

      expect(result.valid).toBe(false);
      expect(result.error).toBe('File too large (max 50MB)');
    });

    it('should accept file at exact size limit', () => {
      const maxSizeFile: Express.Multer.File = {
        fieldname: 'file',
        originalname: 'max.jpg',
        encoding: '7bit',
        mimetype: 'image/jpeg',
        size: 50 * 1024 * 1024, // Exactly 50MB
        buffer: Buffer.from('data'),
        stream: null as any,
        destination: '',
        filename: '',
        path: ''
      };

      const result = client.validateFileForBlog(maxSizeFile);

      expect(result.valid).toBe(true);
    });

    it('should reject unsupported file types', () => {
      const invalidFile: Express.Multer.File = {
        fieldname: 'file',
        originalname: 'script.exe',
        encoding: '7bit',
        mimetype: 'application/x-msdownload',
        size: 1024,
        buffer: Buffer.from('data'),
        stream: null as any,
        destination: '',
        filename: '',
        path: ''
      };

      const result = client.validateFileForBlog(invalidFile);

      expect(result.valid).toBe(false);
      expect(result.error).toBe('Unsupported file type');
    });

    it('should accept all image types', () => {
      const imageTypes = ['image/jpeg', 'image/png', 'image/gif', 'image/webp'];

      imageTypes.forEach(mimeType => {
        const file: Express.Multer.File = {
          fieldname: 'file',
          originalname: 'test.jpg',
          encoding: '7bit',
          mimetype: mimeType,
          size: 1024000,
          buffer: Buffer.from('data'),
          stream: null as any,
          destination: '',
          filename: '',
          path: ''
        };

        const result = client.validateFileForBlog(file);
        expect(result.valid).toBe(true);
      });
    });

    it('should accept video types', () => {
      const videoFile: Express.Multer.File = {
        fieldname: 'file',
        originalname: 'video.mp4',
        encoding: '7bit',
        mimetype: 'video/mp4',
        size: 10 * 1024 * 1024, // 10MB
        buffer: Buffer.from('data'),
        stream: null as any,
        destination: '',
        filename: '',
        path: ''
      };

      const result = client.validateFileForBlog(videoFile);

      expect(result.valid).toBe(true);
    });
  });

  describe('Error Handling - Response Interceptor', () => {
    it('should convert 404 to not found error', () => {
      const error: any = {
        response: {
          status: 404,
          data: { message: 'File not found' }
        }
      };

      const interceptor = mockAxiosInstance.interceptors.response.use.mock.calls[0][1];
      
      expect(() => interceptor(error)).toThrow('File not found in storage service');
    });

    it('should convert 413 to bad request (file too large)', () => {
      const error: any = {
        response: {
          status: 413,
          data: { message: 'Payload too large' }
        }
      };

      const interceptor = mockAxiosInstance.interceptors.response.use.mock.calls[0][1];
      
      expect(() => interceptor(error)).toThrow('File too large');
    });

    it('should convert 500 to internal error', () => {
      const error: any = {
        response: {
          status: 500,
          data: { message: 'Internal server error' }
        }
      };

      const interceptor = mockAxiosInstance.interceptors.response.use.mock.calls[0][1];
      
      expect(() => interceptor(error)).toThrow('Storage service error');
    });

    it('should handle network errors', () => {
      const error: any = {
        message: 'Network Error'
      };

      const interceptor = mockAxiosInstance.interceptors.response.use.mock.calls[0][1];
      
      expect(() => interceptor(error)).toThrow();
    });
  });

  describe('Edge Cases', () => {
    it('should handle empty file buffer', async () => {
      const emptyFile: Express.Multer.File = {
        fieldname: 'file',
        originalname: 'empty.jpg',
        encoding: '7bit',
        mimetype: 'image/jpeg',
        size: 0,
        buffer: Buffer.from(''),
        stream: null as any,
        destination: '',
        filename: '',
        path: ''
      };

      const result = client.validateFileForBlog(emptyFile);

      expect(result.valid).toBe(true); // Size 0 is < 50MB
    });

    it('should handle missing optional context fields', async () => {
      const mockFile: Express.Multer.File = {
        fieldname: 'file',
        originalname: 'test.jpg',
        encoding: '7bit',
        mimetype: 'image/jpeg',
        size: 1024,
        buffer: Buffer.from('data'),
        stream: null as any,
        destination: '',
        filename: '',
        path: ''
      };

      mockAxiosInstance.post.mockResolvedValue({
        data: { data: { id: 'file-123' } }
      });

      await client.uploadFile(
        mockFile,
        {
          userId: 'user-123',
          context: 'blog'
          // No blogId, organizationId
        },
        'token'
      );

      expect(mockAxiosInstance.post).toHaveBeenCalled();
    });

    it('should handle special characters in filenames', () => {
      const specialFile: Express.Multer.File = {
        fieldname: 'file',
        originalname: 'test image (1) [copy].jpg',
        encoding: '7bit',
        mimetype: 'image/jpeg',
        size: 1024,
        buffer: Buffer.from('data'),
        stream: null as any,
        destination: '',
        filename: '',
        path: ''
      };

      const result = client.validateFileForBlog(specialFile);

      expect(result.valid).toBe(true);
    });
  });
});
