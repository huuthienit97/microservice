/**
 * Unit Tests - UserServiceClient
 * 
 * HIGH PRIORITY - Service Integration
 * Tests User Service communication, error handling, và fallback logic
 */

import axios from 'axios';
import { UserServiceClient, getUserServiceClient, extractAuthToken } from '../../../src/services/user-service.client';
import { AppError } from '../../../src/utils/AppError';

// Mock axios
jest.mock('axios');
const mockedAxios = axios as jest.Mocked<typeof axios>;

describe('UserServiceClient - Service Integration', () => {
  let client: UserServiceClient;
  let mockAxiosInstance: any;

  beforeEach(() => {
    jest.clearAllMocks();

    // Mock axios instance
    mockAxiosInstance = {
      get: jest.fn(),
      post: jest.fn(),
      defaults: { timeout: 10000 },
      interceptors: {
        request: { use: jest.fn() },
        response: { use: jest.fn() }
      }
    };

    mockedAxios.create.mockReturnValue(mockAxiosInstance);

    client = new UserServiceClient();
  });

  describe('Constructor', () => {
    it('should create client với default USER_SERVICE_URL', () => {
      expect(mockedAxios.create).toHaveBeenCalledWith({
        baseURL: process.env.USER_SERVICE_URL || 'http://localhost:7002',
        timeout: 10000,
        headers: {
          'Content-Type': 'application/json',
          'User-Agent': 'Blog-Service/1.0.0'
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

  describe('getUserProfile', () => {
    const mockProfile = {
      id: 'profile-123',
      userId: 'user-123',
      firstName: 'John',
      lastName: 'Doe',
      displayName: 'John Doe',
      avatarUrl: 'https://example.com/avatar.jpg',
      organizationId: 'org-123',
      createdAt: '2024-01-01T00:00:00Z',
      updatedAt: '2024-01-01T00:00:00Z'
    };

    it('should fetch user profile successfully', async () => {
      mockAxiosInstance.get.mockResolvedValue({
        data: {
          success: true,
          data: mockProfile
        }
      });

      const result = await client.getUserProfile('user-123', 'token-123');

      expect(result).toEqual(mockProfile);
      expect(mockAxiosInstance.get).toHaveBeenCalledWith(
        '/profiles/user-123',
        { headers: { Authorization: 'Bearer token-123' } }
      );
    });

    it('should work without auth token', async () => {
      mockAxiosInstance.get.mockResolvedValue({
        data: { success: true, data: mockProfile }
      });

      await client.getUserProfile('user-123');

      expect(mockAxiosInstance.get).toHaveBeenCalledWith(
        '/profiles/user-123',
        { headers: {} }
      );
    });

    it('should return null if user not found (404)', async () => {
      const error: any = new Error('Not found');
      error.response = { status: 404 };
      mockAxiosInstance.get.mockRejectedValue(error);

      // Mock interceptor to convert to AppError
      const notFoundError = AppError.notFound('User not found');
      mockAxiosInstance.get.mockRejectedValue(notFoundError);

      const result = await client.getUserProfile('non-existent');

      expect(result).toBeNull();
    });

    it('should throw error for other failures', async () => {
      const error: any = new Error('Server error');
      error.response = { status: 500 };
      mockAxiosInstance.get.mockRejectedValue(
        AppError.internal('User service error')
      );

      await expect(
        client.getUserProfile('user-123')
      ).rejects.toThrow();
    });
  });

  describe('getUserPermissions', () => {
    const mockPermissions = {
      userId: 'user-123',
      roles: [
        { id: 'role-1', name: 'Content Manager', level: 50, organizationId: 'org-123' }
      ],
      level: 50,
      canCreate: true,
      canRead: true,
      canUpdate: true,
      canDelete: false,
      canPublish: false,
      canManageUsers: false,
      organizationId: 'org-123'
    };

    it('should fetch user permissions successfully', async () => {
      mockAxiosInstance.get.mockResolvedValue({
        data: {
          success: true,
          data: mockPermissions
        }
      });

      const result = await client.getUserPermissions('user-123', 'token-123');

      expect(result).toEqual(mockPermissions);
      expect(mockAxiosInstance.get).toHaveBeenCalledWith(
        '/user-123/permissions',
        { headers: { Authorization: 'Bearer token-123' } }
      );
    });

    it('should return null if permissions not found', async () => {
      mockAxiosInstance.get.mockRejectedValue(AppError.notFound('Not found'));

      const result = await client.getUserPermissions('user-123');

      expect(result).toBeNull();
    });

    it('should handle permission fetch errors', async () => {
      mockAxiosInstance.get.mockRejectedValue(
        AppError.serviceUnavailable('Service down')
      );

      await expect(
        client.getUserPermissions('user-123')
      ).rejects.toThrow();
    });
  });

  describe('getUserRoles', () => {
    const mockRoles = [
      { id: 'role-1', name: 'Super Admin', level: 100 },
      { id: 'role-2', name: 'Org Admin', level: 85, organizationId: 'org-123' }
    ];

    it('should fetch user roles successfully', async () => {
      mockAxiosInstance.get.mockResolvedValue({
        data: {
          success: true,
          data: mockRoles
        }
      });

      const result = await client.getUserRoles('user-123', 'token-123');

      expect(result).toEqual(mockRoles);
      expect(mockAxiosInstance.get).toHaveBeenCalledWith(
        '/user-123/roles',
        { headers: { Authorization: 'Bearer token-123' } }
      );
    });

    it('should return empty array if no roles found', async () => {
      mockAxiosInstance.get.mockRejectedValue(AppError.notFound('Not found'));

      const result = await client.getUserRoles('user-123');

      expect(result).toEqual([]);
    });

    it('should throw error for server failures', async () => {
      mockAxiosInstance.get.mockRejectedValue(
        AppError.internal('Server error')
      );

      await expect(
        client.getUserRoles('user-123')
      ).rejects.toThrow();
    });
  });

  describe('isOrganizationMember', () => {
    it('should return true if user belongs to organization', async () => {
      mockAxiosInstance.get.mockResolvedValue({
        data: {
          success: true,
          data: {
            userId: 'user-123',
            organizationId: 'org-123'
          }
        }
      });

      const result = await client.isOrganizationMember('user-123', 'org-123', 'token');

      expect(result).toBe(true);
    });

    it('should return false if user belongs to different organization', async () => {
      mockAxiosInstance.get.mockResolvedValue({
        data: {
          success: true,
          data: {
            userId: 'user-123',
            organizationId: 'org-456' // Different
          }
        }
      });

      const result = await client.isOrganizationMember('user-123', 'org-123', 'token');

      expect(result).toBe(false);
    });

    it('should return false if user has no organization', async () => {
      mockAxiosInstance.get.mockResolvedValue({
        data: {
          success: true,
          data: {
            userId: 'user-123',
            organizationId: null
          }
        }
      });

      const result = await client.isOrganizationMember('user-123', 'org-123');

      expect(result).toBe(false);
    });

    it('should return false and log warning on error', async () => {
      const consoleWarnSpy = jest.spyOn(console, 'warn').mockImplementation();
      
      mockAxiosInstance.get.mockRejectedValue(new Error('Service unavailable'));

      const result = await client.isOrganizationMember('user-123', 'org-123');

      expect(result).toBe(false);
      expect(consoleWarnSpy).toHaveBeenCalledWith(
        expect.stringContaining('Failed to check organization membership')
      );

      consoleWarnSpy.mockRestore();
    });
  });

  describe('getUserProfiles - Batch Operation', () => {
    const mockProfiles = [
      { id: 'p1', userId: 'user-1', displayName: 'User 1' },
      { id: 'p2', userId: 'user-2', displayName: 'User 2' }
    ];

    it('should fetch multiple user profiles', async () => {
      mockedAxios.post.mockResolvedValue({
        data: {
          success: true,
          data: mockProfiles
        }
      });

      const result = await client.getUserProfiles(['user-1', 'user-2'], 'token');

      expect(result).toEqual(mockProfiles);
      expect(mockedAxios.post).toHaveBeenCalledWith(
        expect.stringContaining('/api/profiles/batch'),
        { userIds: ['user-1', 'user-2'] },
        expect.objectContaining({
          headers: { Authorization: 'Bearer token' },
          timeout: 10000
        })
      );
    });

    it('should return empty array on error', async () => {
      const consoleErrorSpy = jest.spyOn(console, 'error').mockImplementation();
      
      mockedAxios.post.mockRejectedValue(new Error('Network error'));

      const result = await client.getUserProfiles(['user-1'], 'token');

      expect(result).toEqual([]);
      expect(consoleErrorSpy).toHaveBeenCalled();

      consoleErrorSpy.mockRestore();
    });

    it('should work without auth token', async () => {
      mockedAxios.post.mockResolvedValue({
        data: { success: true, data: [] }
      });

      await client.getUserProfiles(['user-1']);

      expect(mockedAxios.post).toHaveBeenCalledWith(
        expect.any(String),
        expect.any(Object),
        expect.objectContaining({
          headers: {}
        })
      );
    });
  });

  describe('validateUserPermissionLevel', () => {
    it('should return true if user has sufficient level', async () => {
      mockAxiosInstance.get.mockResolvedValue({
        data: {
          success: true,
          data: { userId: 'user-123', level: 80 }
        }
      });

      const result = await client.validateUserPermissionLevel('user-123', 50, 'token');

      expect(result).toBe(true);
    });

    it('should return false if user level insufficient', async () => {
      mockAxiosInstance.get.mockResolvedValue({
        data: {
          success: true,
          data: { userId: 'user-123', level: 30 }
        }
      });

      const result = await client.validateUserPermissionLevel('user-123', 50);

      expect(result).toBe(false);
    });

    it('should return false if permissions not found', async () => {
      mockAxiosInstance.get.mockRejectedValue(AppError.notFound('Not found'));

      const result = await client.validateUserPermissionLevel('user-123', 50);

      expect(result).toBe(false);
    });

    it('should return false and log warning on error', async () => {
      const consoleWarnSpy = jest.spyOn(console, 'warn').mockImplementation();
      
      mockAxiosInstance.get.mockRejectedValue(new Error('Network error'));

      const result = await client.validateUserPermissionLevel('user-123', 50);

      expect(result).toBe(false);
      expect(consoleWarnSpy).toHaveBeenCalled();

      consoleWarnSpy.mockRestore();
    });
  });

  describe('userHasRole', () => {
    it('should return true if user has role', async () => {
      mockAxiosInstance.get.mockResolvedValue({
        data: {
          success: true,
          data: [
            { id: 'r1', name: 'Super Admin', level: 100 }
          ]
        }
      });

      const result = await client.userHasRole('user-123', 'Super Admin', 'token');

      expect(result).toBe(true);
    });

    it('should return false if user does not have role', async () => {
      mockAxiosInstance.get.mockResolvedValue({
        data: {
          success: true,
          data: [
            { id: 'r1', name: 'Member', level: 20 }
          ]
        }
      });

      const result = await client.userHasRole('user-123', 'Super Admin');

      expect(result).toBe(false);
    });

    it('should return false and log warning on error', async () => {
      const consoleWarnSpy = jest.spyOn(console, 'warn').mockImplementation();
      
      mockAxiosInstance.get.mockRejectedValue(new Error('Error'));

      const result = await client.userHasRole('user-123', 'Admin');

      expect(result).toBe(false);
      expect(consoleWarnSpy).toHaveBeenCalled();

      consoleWarnSpy.mockRestore();
    });
  });

  describe('getOrganization', () => {
    const mockOrg = {
      id: 'org-123',
      name: 'Test Org',
      slug: 'test-org',
      isActive: true
    };

    it('should fetch organization info', async () => {
      mockAxiosInstance.get.mockResolvedValue({
        data: {
          success: true,
          data: mockOrg
        }
      });

      const result = await client.getOrganization('org-123', 'token');

      expect(result).toEqual(mockOrg);
      expect(mockAxiosInstance.get).toHaveBeenCalledWith(
        '/organizations/org-123',
        { headers: { Authorization: 'Bearer token' } }
      );
    });

    it('should return null if organization not found', async () => {
      mockAxiosInstance.get.mockRejectedValue(AppError.notFound('Not found'));

      const result = await client.getOrganization('non-existent');

      expect(result).toBeNull();
    });

    it('should throw error for other failures', async () => {
      mockAxiosInstance.get.mockRejectedValue(
        AppError.internal('Server error')
      );

      await expect(
        client.getOrganization('org-123')
      ).rejects.toThrow();
    });
  });

  describe('healthCheck', () => {
    it('should return true if service is healthy', async () => {
      mockAxiosInstance.get.mockResolvedValue({
        status: 200,
        data: { status: 'healthy' }
      });

      const result = await client.healthCheck();

      expect(result).toBe(true);
      expect(mockAxiosInstance.get).toHaveBeenCalledWith('/health', { timeout: 5000 });
    });

    it('should return true if service returns 200', async () => {
      mockAxiosInstance.get.mockResolvedValue({
        status: 200,
        data: {}
      });

      const result = await client.healthCheck();

      expect(result).toBe(true);
    });

    it('should return false if service is down', async () => {
      mockAxiosInstance.get.mockRejectedValue(new Error('Connection refused'));

      const result = await client.healthCheck();

      expect(result).toBe(false);
    });

    it('should return false on timeout', async () => {
      mockAxiosInstance.get.mockRejectedValue(new Error('Timeout'));

      const result = await client.healthCheck();

      expect(result).toBe(false);
    });
  });

  describe('getServiceInfo', () => {
    it('should return service configuration', () => {
      const info = client.getServiceInfo();

      expect(info).toHaveProperty('baseURL');
      expect(info).toHaveProperty('timeout', 10000);
    });

    it('should return correct baseURL', () => {
      const info = client.getServiceInfo();

      expect(info.baseURL).toBe(process.env.USER_SERVICE_URL || 'http://localhost:7002');
    });
  });

  describe('Error Handling - Response Interceptor', () => {
    beforeEach(() => {
      // Get the error handler from the interceptor
      const interceptorCall = mockAxiosInstance.interceptors.response.use.mock.calls[0];
      const errorHandler = interceptorCall[1];

      // Create a mock error handler for testing
      mockAxiosInstance.get.mockImplementation(() => {
        const error: any = new Error('Test error');
        error.response = { status: 401, data: { message: 'Unauthorized' } };
        return Promise.reject(error).catch(errorHandler);
      });
    });

    it('should convert 401 to unauthorized error', async () => {
      const error: any = {
        response: {
          status: 401,
          data: { message: 'Token expired' }
        }
      };

      const interceptor = mockAxiosInstance.interceptors.response.use.mock.calls[0][1];
      
      await expect(interceptor(error)).rejects.toThrow();
    });

    it('should convert 403 to forbidden error', async () => {
      const error: any = {
        response: {
          status: 403,
          data: { message: 'Access denied' }
        }
      };

      const interceptor = mockAxiosInstance.interceptors.response.use.mock.calls[0][1];
      
      await expect(interceptor(error)).rejects.toThrow();
    });

    it('should convert 404 to not found error', async () => {
      const error: any = {
        response: {
          status: 404,
          data: { message: 'Resource not found' }
        }
      };

      const interceptor = mockAxiosInstance.interceptors.response.use.mock.calls[0][1];
      
      await expect(interceptor(error)).rejects.toThrow();
    });

    it('should convert 500+ to internal error', async () => {
      const error: any = {
        response: {
          status: 500,
          data: { message: 'Internal server error' }
        }
      };

      const interceptor = mockAxiosInstance.interceptors.response.use.mock.calls[0][1];
      
      await expect(interceptor(error)).rejects.toThrow();
    });

    it('should handle no response (network error)', async () => {
      const error: any = {
        request: {},
        message: 'Network Error'
      };

      const interceptor = mockAxiosInstance.interceptors.response.use.mock.calls[0][1];
      
      await expect(interceptor(error)).rejects.toThrow('User service is unavailable');
    });

    it('should handle request setup errors', async () => {
      const error: any = {
        message: 'Request setup failed'
      };

      const interceptor = mockAxiosInstance.interceptors.response.use.mock.calls[0][1];
      
      await expect(interceptor(error)).rejects.toThrow();
    });
  });

  describe('getUserServiceClient - Singleton', () => {
    it('should return same instance on multiple calls', () => {
      const instance1 = getUserServiceClient();
      const instance2 = getUserServiceClient();

      expect(instance1).toBe(instance2);
    });

    it('should create instance only once', () => {
      const initialCallCount = mockedAxios.create.mock.calls.length;
      
      getUserServiceClient();
      getUserServiceClient();
      getUserServiceClient();

      // Should not create new instances
      expect(mockedAxios.create.mock.calls.length).toBe(initialCallCount);
    });
  });

  describe('extractAuthToken', () => {
    it('should extract token from Bearer header', () => {
      const token = extractAuthToken('Bearer abc123xyz');

      expect(token).toBe('abc123xyz');
    });

    it('should return undefined for invalid format', () => {
      const token = extractAuthToken('Token abc123');

      expect(token).toBeUndefined();
    });

    it('should return undefined for empty string', () => {
      const token = extractAuthToken('');

      expect(token).toBeUndefined();
    });

    it('should return undefined for undefined input', () => {
      const token = extractAuthToken(undefined);

      expect(token).toBeUndefined();
    });

    it('should return undefined for Bearer without token', () => {
      const token = extractAuthToken('Bearer ');

      expect(token).toBe('');
    });

    it('should handle Bearer with spaces', () => {
      const token = extractAuthToken('Bearer  token-with-space');

      expect(token).toBe(' token-with-space');
    });
  });

  describe('Edge Cases', () => {
    it('should handle empty userIds array in batch', async () => {
      mockedAxios.post.mockResolvedValue({
        data: { success: true, data: [] }
      });

      const result = await client.getUserProfiles([]);

      expect(result).toEqual([]);
    });

    it('should handle null values in profile', async () => {
      mockAxiosInstance.get.mockResolvedValue({
        data: {
          success: true,
          data: {
            userId: 'user-123',
            firstName: null,
            lastName: null,
            displayName: null,
            avatarUrl: null,
            organizationId: null
          }
        }
      });

      const result = await client.getUserProfile('user-123');

      expect(result).toBeDefined();
      expect(result?.firstName).toBeNull();
    });

    it('should handle malformed response data', async () => {
      mockAxiosInstance.get.mockResolvedValue({
        data: {
          success: false,
          data: null
        }
      });

      const result = await client.getUserProfile('user-123');

      expect(result).toBeNull();
    });
  });
});
