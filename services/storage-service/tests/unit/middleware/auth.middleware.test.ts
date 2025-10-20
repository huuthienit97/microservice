/**
 * Unit Tests for Auth Middleware
 * 
 * Tests authentication and authorization:
 * - Optional authentication
 * - Required authentication
 * - JWT token validation
 * - Permission checking
 * - Role checking
 * - Error handling
 */

import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import axios from 'axios';
import {
  optionalAuthenticateToken,
  authenticateToken,
  requirePermission,
  requireRole
} from '../../../src/middleware/auth.middleware';
import config from '../../../src/config';

// Mock axios
jest.mock('axios');
const mockedAxios = axios as jest.Mocked<typeof axios>;

// Mock config
jest.mock('../../../src/config', () => ({
  jwtSecret: 'test-secret-key',
  authServiceUrl: 'http://localhost:7001',
  userServiceUrl: 'http://localhost:7002'
}));

describe('Auth Middleware', () => {
  let mockRequest: Partial<Request>;
  let mockResponse: Partial<Response>;
  let nextFunction: NextFunction;
  let jsonMock: jest.Mock;
  let statusMock: jest.Mock;

  beforeEach(() => {
    // Reset mocks
    jsonMock = jest.fn();
    statusMock = jest.fn().mockReturnValue({ json: jsonMock });

    mockRequest = {
      headers: {},
      query: {}
    };

    mockResponse = {
      status: statusMock,
      json: jsonMock
    };

    nextFunction = jest.fn();

    jest.clearAllMocks();
  });

  describe('optionalAuthenticateToken', () => {
    it('should continue without user when no token provided', async () => {
      await optionalAuthenticateToken(
        mockRequest as Request,
        mockResponse as Response,
        nextFunction
      );

      expect(nextFunction).toHaveBeenCalled();
      expect(mockRequest.user).toBeUndefined();
      expect(statusMock).not.toHaveBeenCalled();
    });

    it('should set user from valid Bearer token', async () => {
      const token = jwt.sign(
        {
          userId: 'user-123',
          email: 'test@example.com',
          roles: ['user']
        },
        'test-secret-key'
      );

      mockRequest.headers = {
        authorization: `Bearer ${token}`
      };

      await optionalAuthenticateToken(
        mockRequest as Request,
        mockResponse as Response,
        nextFunction
      );

      expect(nextFunction).toHaveBeenCalled();
      expect(mockRequest.user).toBeDefined();
      expect(mockRequest.user?.userId).toBe('user-123');
      expect(mockRequest.user?.email).toBe('test@example.com');
    });

    it('should set user from valid query token', async () => {
      const token = jwt.sign(
        {
          userId: 'user-456',
          email: 'query@example.com'
        },
        'test-secret-key'
      );

      mockRequest.query = { token };

      await optionalAuthenticateToken(
        mockRequest as Request,
        mockResponse as Response,
        nextFunction
      );

      expect(nextFunction).toHaveBeenCalled();
      expect(mockRequest.user).toBeDefined();
      expect(mockRequest.user?.userId).toBe('user-456');
    });

    it('should continue without user on invalid token', async () => {
      mockRequest.headers = {
        authorization: 'Bearer invalid-token'
      };

      await optionalAuthenticateToken(
        mockRequest as Request,
        mockResponse as Response,
        nextFunction
      );

      expect(nextFunction).toHaveBeenCalled();
      expect(mockRequest.user).toBeUndefined();
      expect(statusMock).not.toHaveBeenCalled();
    });

    it('should handle expired token gracefully', async () => {
      const expiredToken = jwt.sign(
        {
          userId: 'user-789',
          email: 'expired@example.com',
          exp: Math.floor(Date.now() / 1000) - 3600 // 1 hour ago
        },
        'test-secret-key'
      );

      mockRequest.headers = {
        authorization: `Bearer ${expiredToken}`
      };

      await optionalAuthenticateToken(
        mockRequest as Request,
        mockResponse as Response,
        nextFunction
      );

      expect(nextFunction).toHaveBeenCalled();
      expect(mockRequest.user).toBeUndefined();
    });

    it('should prefer header token over query token', async () => {
      const headerToken = jwt.sign(
        { userId: 'header-user', email: 'header@example.com' },
        'test-secret-key'
      );
      const queryToken = jwt.sign(
        { userId: 'query-user', email: 'query@example.com' },
        'test-secret-key'
      );

      mockRequest.headers = {
        authorization: `Bearer ${headerToken}`
      };
      mockRequest.query = { token: queryToken };

      await optionalAuthenticateToken(
        mockRequest as Request,
        mockResponse as Response,
        nextFunction
      );

      expect(mockRequest.user?.userId).toBe('header-user');
    });

    it('should handle missing JWT secret', async () => {
      const originalSecret = config.jwtSecret;
      (config as any).jwtSecret = '';

      const token = jwt.sign({ userId: 'test' }, 'test-secret-key');
      mockRequest.headers = { authorization: `Bearer ${token}` };

      await optionalAuthenticateToken(
        mockRequest as Request,
        mockResponse as Response,
        nextFunction
      );

      expect(nextFunction).toHaveBeenCalled();
      expect(mockRequest.user).toBeUndefined();

      (config as any).jwtSecret = originalSecret;
    });
  });

  describe('authenticateToken', () => {
    const validToken = jwt.sign(
      {
        userId: 'user-123',
        email: 'test@example.com',
        roles: ['user']
      },
      'test-secret-key'
    );

    it('should return 401 when no token provided', async () => {
      await authenticateToken(
        mockRequest as Request,
        mockResponse as Response,
        nextFunction
      );

      expect(statusMock).toHaveBeenCalledWith(401);
      expect(jsonMock).toHaveBeenCalledWith({
        success: false,
        error: {
          code: 'AUTHENTICATION_REQUIRED',
          message: 'Access token is required'
        },
        timestamp: expect.any(String)
      });
      expect(nextFunction).not.toHaveBeenCalled();
    });

    it('should authenticate with valid token', async () => {
      mockRequest.headers = {
        authorization: `Bearer ${validToken}`
      };

      // Mock auth service response
      mockedAxios.get.mockResolvedValueOnce({
        data: { success: true, data: { email: 'test@example.com' } }
      });

      // Mock user service responses
      mockedAxios.get
        .mockResolvedValueOnce({
          data: { success: true, data: [{ name: 'user' }] }
        })
        .mockResolvedValueOnce({
          data: { success: true, data: ['read', 'write'] }
        });

      await authenticateToken(
        mockRequest as Request,
        mockResponse as Response,
        nextFunction
      );

      expect(nextFunction).toHaveBeenCalled();
      expect(mockRequest.user).toBeDefined();
      expect(mockRequest.user?.userId).toBe('user-123');
    });

    it('should return 401 for invalid token', async () => {
      mockRequest.headers = {
        authorization: 'Bearer invalid-token'
      };

      await authenticateToken(
        mockRequest as Request,
        mockResponse as Response,
        nextFunction
      );

      expect(statusMock).toHaveBeenCalledWith(401);
      expect(jsonMock).toHaveBeenCalledWith(
        expect.objectContaining({
          success: false,
          error: expect.objectContaining({
            code: 'INVALID_TOKEN'
          })
        })
      );
    });

    it('should return 401 for expired token', async () => {
      const expiredToken = jwt.sign(
        {
          userId: 'user-123',
          email: 'test@example.com',
          exp: Math.floor(Date.now() / 1000) - 3600
        },
        'test-secret-key'
      );

      mockRequest.headers = {
        authorization: `Bearer ${expiredToken}`
      };

      await authenticateToken(
        mockRequest as Request,
        mockResponse as Response,
        nextFunction
      );

      expect(statusMock).toHaveBeenCalledWith(401);
      expect(jsonMock).toHaveBeenCalledWith(
        expect.objectContaining({
          error: expect.objectContaining({
            code: 'TOKEN_EXPIRED'
          })
        })
      );
    });

    it('should handle auth service failure', async () => {
      mockRequest.headers = {
        authorization: `Bearer ${validToken}`
      };

      mockedAxios.get.mockResolvedValueOnce({
        data: { success: false }
      });

      await authenticateToken(
        mockRequest as Request,
        mockResponse as Response,
        nextFunction
      );

      expect(statusMock).toHaveBeenCalledWith(401);
      expect(jsonMock).toHaveBeenCalledWith(
        expect.objectContaining({
          error: expect.objectContaining({
            code: 'INVALID_TOKEN'
          })
        })
      );
    });

    it('should handle user service unavailable', async () => {
      mockRequest.headers = {
        authorization: `Bearer ${validToken}`
      };

      // Auth service succeeds
      mockedAxios.get.mockResolvedValueOnce({
        data: { success: true }
      });

      // User service fails
      mockedAxios.get.mockRejectedValueOnce(new Error('Service unavailable'));

      await authenticateToken(
        mockRequest as Request,
        mockResponse as Response,
        nextFunction
      );

      // Should continue with basic user info
      expect(nextFunction).toHaveBeenCalled();
      expect(mockRequest.user).toBeDefined();
    });

    it('should accept token from query string', async () => {
      mockRequest.query = { token: validToken };

      mockedAxios.get
        .mockResolvedValueOnce({ data: { success: true } })
        .mockResolvedValueOnce({ data: { success: true, data: [] } })
        .mockResolvedValueOnce({ data: { success: true, data: [] } });

      await authenticateToken(
        mockRequest as Request,
        mockResponse as Response,
        nextFunction
      );

      expect(nextFunction).toHaveBeenCalled();
      expect(mockRequest.user).toBeDefined();
    });

    it('should return 503 when auth service is down', async () => {
      mockRequest.headers = {
        authorization: `Bearer ${validToken}`
      };

      const error: any = new Error('Connection refused');
      error.code = 'ECONNREFUSED';
      mockedAxios.get.mockRejectedValueOnce(error);

      await authenticateToken(
        mockRequest as Request,
        mockResponse as Response,
        nextFunction
      );

      expect(statusMock).toHaveBeenCalledWith(503);
      expect(jsonMock).toHaveBeenCalledWith(
        expect.objectContaining({
          error: expect.objectContaining({
            code: 'AUTH_SERVICE_UNAVAILABLE'
          })
        })
      );
    });
  });

  describe('requirePermission', () => {
    it('should return 401 when user not authenticated', () => {
      const middleware = requirePermission('read:files');

      middleware(
        mockRequest as Request,
        mockResponse as Response,
        nextFunction
      );

      expect(statusMock).toHaveBeenCalledWith(401);
      expect(jsonMock).toHaveBeenCalledWith(
        expect.objectContaining({
          error: expect.objectContaining({
            code: 'AUTHENTICATION_REQUIRED'
          })
        })
      );
      expect(nextFunction).not.toHaveBeenCalled();
    });

    it('should allow user with required permission', () => {
      mockRequest.user = {
        userId: 'user-123',
        email: 'test@example.com',
        permissions: ['read:files', 'write:files']
      };

      const middleware = requirePermission('read:files');

      middleware(
        mockRequest as Request,
        mockResponse as Response,
        nextFunction
      );

      expect(nextFunction).toHaveBeenCalled();
      expect(statusMock).not.toHaveBeenCalled();
    });

    it('should allow user with wildcard permission', () => {
      mockRequest.user = {
        userId: 'admin-123',
        email: 'admin@example.com',
        permissions: ['*']
      };

      const middleware = requirePermission('delete:files');

      middleware(
        mockRequest as Request,
        mockResponse as Response,
        nextFunction
      );

      expect(nextFunction).toHaveBeenCalled();
    });

    it('should return 403 when user lacks permission', () => {
      mockRequest.user = {
        userId: 'user-123',
        email: 'test@example.com',
        permissions: ['read:files']
      };

      const middleware = requirePermission('delete:files');

      middleware(
        mockRequest as Request,
        mockResponse as Response,
        nextFunction
      );

      expect(statusMock).toHaveBeenCalledWith(403);
      expect(jsonMock).toHaveBeenCalledWith(
        expect.objectContaining({
          error: expect.objectContaining({
            code: 'INSUFFICIENT_PERMISSIONS',
            message: 'Required permission: delete:files'
          })
        })
      );
    });

    it('should handle user with no permissions array', () => {
      mockRequest.user = {
        userId: 'user-123',
        email: 'test@example.com'
        // No permissions array
      };

      const middleware = requirePermission('read:files');

      middleware(
        mockRequest as Request,
        mockResponse as Response,
        nextFunction
      );

      expect(statusMock).toHaveBeenCalledWith(403);
    });
  });

  describe('requireRole', () => {
    it('should return 401 when user not authenticated', () => {
      const middleware = requireRole('admin');

      middleware(
        mockRequest as Request,
        mockResponse as Response,
        nextFunction
      );

      expect(statusMock).toHaveBeenCalledWith(401);
      expect(nextFunction).not.toHaveBeenCalled();
    });

    it('should allow user with required role', () => {
      mockRequest.user = {
        userId: 'user-123',
        email: 'test@example.com',
        roles: ['admin', 'user']
      };

      const middleware = requireRole('admin');

      middleware(
        mockRequest as Request,
        mockResponse as Response,
        nextFunction
      );

      expect(nextFunction).toHaveBeenCalled();
      expect(statusMock).not.toHaveBeenCalled();
    });

    it('should allow user with any of multiple required roles', () => {
      mockRequest.user = {
        userId: 'user-123',
        email: 'test@example.com',
        roles: ['editor']
      };

      const middleware = requireRole(['admin', 'editor', 'viewer']);

      middleware(
        mockRequest as Request,
        mockResponse as Response,
        nextFunction
      );

      expect(nextFunction).toHaveBeenCalled();
    });

    it('should handle Super Admin role variations', () => {
      mockRequest.user = {
        userId: 'admin-123',
        email: 'admin@example.com',
        roles: ['Super Admin']
      };

      const middleware = requireRole('super_admin');

      middleware(
        mockRequest as Request,
        mockResponse as Response,
        nextFunction
      );

      expect(nextFunction).toHaveBeenCalled();
    });

    it('should handle super_admin always having access', () => {
      mockRequest.user = {
        userId: 'admin-123',
        email: 'admin@example.com',
        roles: ['super_admin']
      };

      const middleware = requireRole('any_role');

      middleware(
        mockRequest as Request,
        mockResponse as Response,
        nextFunction
      );

      expect(nextFunction).toHaveBeenCalled();
    });

    it('should return 403 when user lacks required role', () => {
      mockRequest.user = {
        userId: 'user-123',
        email: 'test@example.com',
        roles: ['user']
      };

      const middleware = requireRole('admin');

      middleware(
        mockRequest as Request,
        mockResponse as Response,
        nextFunction
      );

      expect(statusMock).toHaveBeenCalledWith(403);
      expect(jsonMock).toHaveBeenCalledWith(
        expect.objectContaining({
          error: expect.objectContaining({
            code: 'INSUFFICIENT_ROLE'
          })
        })
      );
    });

    it('should handle user with single role string', () => {
      mockRequest.user = {
        userId: 'user-123',
        email: 'test@example.com',
        role: 'admin' // Single role as string
      };

      const middleware = requireRole('admin');

      middleware(
        mockRequest as Request,
        mockResponse as Response,
        nextFunction
      );

      expect(nextFunction).toHaveBeenCalled();
    });

    it('should default to member role when no roles provided', () => {
      mockRequest.user = {
        userId: 'user-123',
        email: 'test@example.com'
        // No roles
      };

      const middleware = requireRole('member');

      middleware(
        mockRequest as Request,
        mockResponse as Response,
        nextFunction
      );

      expect(nextFunction).toHaveBeenCalled();
    });

    it('should handle Org Admin variations', () => {
      mockRequest.user = {
        userId: 'org-admin-123',
        email: 'orgadmin@example.com',
        roles: ['Org Admin']
      };

      const middleware = requireRole('org_admin');

      middleware(
        mockRequest as Request,
        mockResponse as Response,
        nextFunction
      );

      expect(nextFunction).toHaveBeenCalled();
    });
  });

  describe('Integration scenarios', () => {
    it('should handle full authentication flow', async () => {
      const token = jwt.sign(
        {
          userId: 'user-123',
          email: 'full@example.com',
          roles: ['user'],
          permissions: ['read:files']
        },
        'test-secret-key'
      );

      mockRequest.headers = {
        authorization: `Bearer ${token}`
      };

      mockedAxios.get
        .mockResolvedValueOnce({ data: { success: true } })
        .mockResolvedValueOnce({ data: { success: true, data: [{ name: 'user' }] } })
        .mockResolvedValueOnce({ data: { success: true, data: ['read:files'] } });

      await authenticateToken(
        mockRequest as Request,
        mockResponse as Response,
        nextFunction
      );

      expect(mockRequest.user).toBeDefined();
      expect(mockRequest.user?.permissions).toContain('read:files');

      // Now test permission check
      const permissionMiddleware = requirePermission('read:files');
      permissionMiddleware(
        mockRequest as Request,
        mockResponse as Response,
        jest.fn()
      );

      expect(nextFunction).toHaveBeenCalled();
    });
  });
});

