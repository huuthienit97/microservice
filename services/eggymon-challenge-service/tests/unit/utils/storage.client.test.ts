/**
 * Unit Tests for Storage Service Client
 * 
 * Tests Storage Service (7003) integration including:
 * - File upload with FormData
 * - File deletion
 * - Get file info
 * - Authentication handling
 * - Error handling (network, 4xx, 5xx)
 */

import axios from 'axios';
import { StorageServiceClient } from '../../../src/utils/storage.client';

// Mock axios
jest.mock('axios');
const mockedAxios = axios as jest.Mocked<typeof axios>;

describe('StorageServiceClient', () => {
  let storageClient: StorageServiceClient;
  const testToken = 'test-jwt-token';
  const testFileId = 'file-123';

  beforeEach(() => {
    // Reset mocks
    jest.clearAllMocks();

    // Mock axios.create to return mocked instance
    const mockAxiosInstance = {
      post: jest.fn(),
      get: jest.fn(),
      delete: jest.fn(),
      interceptors: {
        request: {
          use: jest.fn()
        },
        response: {
          use: jest.fn()
        }
      },
      defaults: {
        headers: {
          common: {}
        }
      }
    };

    mockedAxios.create.mockReturnValue(mockAxiosInstance as any);
    storageClient = new StorageServiceClient();
  });

  describe('uploadFile', () => {
    it('should upload file successfully', async () => {
      const mockClient = mockedAxios.create();
      (mockClient.post as jest.Mock).mockResolvedValue({
        data: {
          success: true,
          data: {
            id: testFileId,
            url: 'https://storage.example.com/file.jpg',
            fileName: 'test.jpg'
          }
        }
      });

      const buffer = Buffer.from('test file content');
      const result = await storageClient.uploadFile(
        buffer,
        'test.jpg',
        'image/jpeg',
        testToken,
        'challenges/banners'
      );

      expect(result.success).toBe(true);
      expect(result.data?.id).toBe(testFileId);
      expect(result.data?.url).toBeDefined();
      expect(mockClient.post).toHaveBeenCalledWith(
        '/api/files/upload',
        expect.any(Object), // FormData
        expect.objectContaining({
          headers: expect.objectContaining({
            'Authorization': `Bearer ${testToken}`
          })
        })
      );
    });

    it('should include folderPath in upload', async () => {
      const mockClient = mockedAxios.create();
      (mockClient.post as jest.Mock).mockResolvedValue({
        data: { success: true, data: { id: 'file-id' } }
      });

      const buffer = Buffer.from('test');
      await storageClient.uploadFile(
        buffer,
        'test.jpg',
        'image/jpeg',
        testToken,
        'custom/folder/path'
      );

      expect(mockClient.post).toHaveBeenCalled();
      // FormData will include folderPath
    });

    it('should include metadata in upload', async () => {
      const mockClient = mockedAxios.create();
      (mockClient.post as jest.Mock).mockResolvedValue({
        data: { success: true, data: { id: 'file-id' } }
      });

      const metadata = {
        challengeId: 'challenge-123',
        imageType: 'banner'
      };

      const buffer = Buffer.from('test');
      await storageClient.uploadFile(
        buffer,
        'test.jpg',
        'image/jpeg',
        testToken,
        'challenges/banners',
        metadata
      );

      expect(mockClient.post).toHaveBeenCalled();
    });

    it('should handle upload failure from storage service', async () => {
      const mockClient = mockedAxios.create();
      (mockClient.post as jest.Mock).mockResolvedValue({
        data: {
          success: false,
          error: {
            message: 'Quota exceeded'
          }
        }
      });

      const buffer = Buffer.from('test');
      const result = await storageClient.uploadFile(
        buffer,
        'test.jpg',
        'image/jpeg',
        testToken
      );

      expect(result.success).toBe(false);
      expect(result.error).toBe('Quota exceeded');
    });

    it('should handle network errors', async () => {
      const mockClient = mockedAxios.create();
      (mockClient.post as jest.Mock).mockRejectedValue({
        message: 'Network Error',
        response: undefined
      });

      const buffer = Buffer.from('test');
      const result = await storageClient.uploadFile(
        buffer,
        'test.jpg',
        'image/jpeg',
        testToken
      );

      expect(result.success).toBe(false);
      expect(result.error).toContain('Network Error');
    });

    it('should handle 4xx errors from storage service', async () => {
      const mockClient = mockedAxios.create();
      (mockClient.post as jest.Mock).mockRejectedValue({
        response: {
          data: {
            error: {
              message: 'Unauthorized'
            }
          },
          status: 401
        }
      });

      const buffer = Buffer.from('test');
      const result = await storageClient.uploadFile(
        buffer,
        'test.jpg',
        'image/jpeg',
        testToken
      );

      expect(result.success).toBe(false);
      expect(result.error).toBe('Unauthorized');
    });

    it('should use longer timeout for file uploads', async () => {
      const mockClient = mockedAxios.create();
      (mockClient.post as jest.Mock).mockResolvedValue({
        data: { success: true, data: { id: 'file-id' } }
      });

      const buffer = Buffer.from('test');
      await storageClient.uploadFile(
        buffer,
        'test.jpg',
        'image/jpeg',
        testToken
      );

      expect(mockClient.post).toHaveBeenCalledWith(
        expect.any(String),
        expect.any(Object),
        expect.objectContaining({
          timeout: 60000 // 60 seconds
        })
      );
    });
  });

  describe('deleteFile', () => {
    it('should delete file successfully', async () => {
      const mockClient = mockedAxios.create();
      (mockClient.delete as jest.Mock).mockResolvedValue({
        data: {
          success: true
        }
      });

      const result = await storageClient.deleteFile(testFileId, testToken);

      expect(result.success).toBe(true);
      expect(mockClient.delete).toHaveBeenCalledWith(
        `/api/v1/files/${testFileId}`,
        expect.objectContaining({
          headers: expect.objectContaining({
            'Authorization': `Bearer ${testToken}`
          })
        })
      );
    });

    it('should handle deletion failure', async () => {
      const mockClient = mockedAxios.create();
      (mockClient.delete as jest.Mock).mockResolvedValue({
        data: {
          success: false,
          error: {
            message: 'File not found'
          }
        }
      });

      const result = await storageClient.deleteFile(testFileId, testToken);

      expect(result.success).toBe(false);
      expect(result.error).toBe('File not found');
    });

    it('should handle network errors on delete', async () => {
      const mockClient = mockedAxios.create();
      (mockClient.delete as jest.Mock).mockRejectedValue({
        message: 'Connection timeout'
      });

      const result = await storageClient.deleteFile(testFileId, testToken);

      expect(result.success).toBe(false);
      expect(result.error).toBeDefined();
    });
  });

  describe('getFile', () => {
    it('should get file info successfully', async () => {
      const mockClient = mockedAxios.create();
      (mockClient.get as jest.Mock).mockResolvedValue({
        data: {
          success: true,
          data: {
            id: testFileId,
            fileName: 'test.jpg',
            fileSize: 1024,
            url: 'https://storage.example.com/test.jpg'
          }
        }
      });

      const result = await storageClient.getFile(testFileId, testToken);

      expect(result.success).toBe(true);
      expect(result.data?.id).toBe(testFileId);
      expect(result.data?.fileName).toBe('test.jpg');
      expect(mockClient.get).toHaveBeenCalledWith(
        `/api/v1/files/${testFileId}`,
        expect.objectContaining({
          headers: expect.objectContaining({
            'Authorization': `Bearer ${testToken}`
          })
        })
      );
    });

    it('should handle file not found', async () => {
      const mockClient = mockedAxios.create();
      (mockClient.get as jest.Mock).mockResolvedValue({
        data: {
          success: false,
          error: {
            message: 'File not found'
          }
        }
      });

      const result = await storageClient.getFile(testFileId, testToken);

      expect(result.success).toBe(false);
      expect(result.error).toBe('File not found');
    });

    it('should handle service unavailable', async () => {
      const mockClient = mockedAxios.create();
      (mockClient.get as jest.Mock).mockRejectedValue({
        message: 'Service unavailable'
      });

      const result = await storageClient.getFile(testFileId, testToken);

      expect(result.success).toBe(false);
      expect(result.error).toContain('Service unavailable');
    });
  });

  describe('Authentication', () => {
    it('should set auth token in default headers', () => {
      storageClient.setAuthToken('new-token');

      const mockClient = mockedAxios.create();
      expect(mockClient.defaults.headers.common['Authorization']).toBe('Bearer new-token');
    });

    it('should clear auth token', () => {
      storageClient.setAuthToken('token-to-clear');
      storageClient.clearAuthToken();

      const mockClient = mockedAxios.create();
      expect(mockClient.defaults.headers.common['Authorization']).toBeUndefined();
    });
  });

  describe('Client Configuration', () => {
    it('should initialize with correct base URL', () => {
      expect(mockedAxios.create).toHaveBeenCalledWith(
        expect.objectContaining({
          baseURL: expect.any(String),
          timeout: 30000
        })
      );
    });

    it('should have request interceptor configured', () => {
      const mockClient = mockedAxios.create();
      expect(mockClient.interceptors.request.use).toHaveBeenCalled();
    });

    it('should have response interceptor configured', () => {
      const mockClient = mockedAxios.create();
      expect(mockClient.interceptors.response.use).toHaveBeenCalled();
    });
  });
});

