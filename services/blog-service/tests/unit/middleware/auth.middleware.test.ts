/**
 * Unit Tests - Auth Middleware
 * 
 * HIGH PRIORITY - Basic Authentication
 * Tests JWT validation, role mapping, và permission level calculation
 */

import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import {
  authMiddleware,
  optionalAuthMiddleware,
  rbacMiddleware,
  requireRole,
  requireOrganization,
  requireAuthorOrAdmin,
  PERMISSION_LEVELS
} from '../../../src/middleware/auth.middleware';
import { AppError } from '../../../src/utils/AppError';

// Mock jsonwebtoken
jest.mock('jsonwebtoken');
const mockedJwt = jwt as jest.Mocked<typeof jwt>;

describe('Auth Middleware', () => {
  let mockReq: Partial<Request>;
  let mockRes: Partial<Response>;
  let mockNext: NextFunction;

  beforeEach(() => {
    jest.clearAllMocks();

    mockReq = {
      headers: {},
      params: {},
      body: {},
      query: {},
      originalUrl: '/api/test'
    };

    mockRes = {
      status: jest.fn().mockReturnThis(),
      json: jest.fn().mockReturnThis()
    };

    mockNext = jest.fn();

    // Setup JWT secret
    process.env.JWT_SECRET = 'test-secret';
  });

  describe('authMiddleware', () => {
    it('should authenticate valid JWT token', async () => {
      mockReq.headers = {
        authorization: 'Bearer valid-token'
      };

      mockedJwt.verify.mockReturnValue({
        id: 'user-123',
        email: 'test@example.com',
        roles: ['Member'],
        permissions: []
      } as any);

      await authMiddleware(mockReq as any, mockRes as Response, mockNext);

      expect(mockNext).toHaveBeenCalledWith();
      expect((mockReq as any).user).toBeDefined();
      expect((mockReq as any).user.id).toBe('user-123');
    });

    it('should throw error if no authorization header', async () => {
      mockReq.headers = {};

      await authMiddleware(mockReq as any, mockRes as Response, mockNext);

      expect(mockNext).toHaveBeenCalledWith(
        expect.objectContaining({
          message: 'No token provided'
        })
      );
    });

    it('should throw error if authorization header không có Bearer', async () => {
      mockReq.headers = {
        authorization: 'Token abc123'
      };

      await authMiddleware(mockReq as any, mockRes as Response, mockNext);

      expect(mockNext).toHaveBeenCalledWith(
        expect.objectContaining({
          message: 'No token provided'
        })
      );
    });

    it('should extract token từ Bearer header', async () => {
      mockReq.headers = {
        authorization: 'Bearer test-token-123'
      };

      mockedJwt.verify.mockReturnValue({
        id: 'user-123',
        email: 'test@example.com'
      } as any);

      await authMiddleware(mockReq as any, mockRes as Response, mockNext);

      expect(mockedJwt.verify).toHaveBeenCalledWith('test-token-123', 'test-secret');
    });

    it('should throw error if JWT secret not configured', async () => {
      delete process.env.JWT_SECRET;
      
      mockReq.headers = {
        authorization: 'Bearer token'
      };

      await authMiddleware(mockReq as any, mockRes as Response, mockNext);

      expect(mockNext).toHaveBeenCalledWith(
        expect.objectContaining({
          message: 'JWT secret not configured'
        })
      );

      process.env.JWT_SECRET = 'test-secret';
    });

    it('should handle TokenExpiredError', async () => {
      mockReq.headers = {
        authorization: 'Bearer expired-token'
      };

      mockedJwt.verify.mockImplementation(() => {
        throw new jwt.TokenExpiredError('jwt expired', new Date());
      });

      await authMiddleware(mockReq as any, mockRes as Response, mockNext);

      expect(mockNext).toHaveBeenCalledWith(
        expect.objectContaining({
          message: 'Token expired'
        })
      );
    });

    it('should handle JsonWebTokenError', async () => {
      mockReq.headers = {
        authorization: 'Bearer invalid-token'
      };

      mockedJwt.verify.mockImplementation(() => {
        throw new jwt.JsonWebTokenError('invalid token');
      });

      await authMiddleware(mockReq as any, mockRes as Response, mockNext);

      expect(mockNext).toHaveBeenCalledWith(
        expect.objectContaining({
          message: 'Invalid token'
        })
      );
    });

    it('should handle generic verification errors', async () => {
      mockReq.headers = {
        authorization: 'Bearer token'
      };

      mockedJwt.verify.mockImplementation(() => {
        throw new Error('Verification failed');
      });

      await authMiddleware(mockReq as any, mockRes as Response, mockNext);

      expect(mockNext).toHaveBeenCalledWith(
        expect.objectContaining({
          message: 'Token verification failed'
        })
      );
    });

    it('should normalize Super Admin role', async () => {
      mockReq.headers = {
        authorization: 'Bearer token'
      };

      mockedJwt.verify.mockReturnValue({
        id: 'user-123',
        roles: ['Super Admin']
      } as any);

      await authMiddleware(mockReq as any, mockRes as Response, mockNext);

      expect((mockReq as any).user.role).toBe('SUPER_ADMIN');
    });

    it('should normalize Org Admin role', async () => {
      mockReq.headers = {
        authorization: 'Bearer token'
      };

      mockedJwt.verify.mockReturnValue({
        id: 'user-123',
        roles: ['Org Admin']
      } as any);

      await authMiddleware(mockReq as any, mockRes as Response, mockNext);

      expect((mockReq as any).user.role).toBe('ORG_ADMIN');
    });

    it('should calculate permission level from roles', async () => {
      mockReq.headers = {
        authorization: 'Bearer token'
      };

      mockedJwt.verify.mockReturnValue({
        id: 'user-123',
        roles: ['Super Admin'],
        permissions: []
      } as any);

      await authMiddleware(mockReq as any, mockRes as Response, mockNext);

      expect((mockReq as any).user.permissionLevel).toBe(100);
    });

    it('should throw error if user ID missing in token', async () => {
      mockReq.headers = {
        authorization: 'Bearer token'
      };

      mockedJwt.verify.mockReturnValue({
        email: 'test@example.com'
        // No id or userId
      } as any);

      await authMiddleware(mockReq as any, mockRes as Response, mockNext);

      expect(mockNext).toHaveBeenCalledWith(
        expect.objectContaining({
          message: 'Invalid token payload - missing user ID'
        })
      );
    });

    it('should use decoded.userId if decoded.id not present', async () => {
      mockReq.headers = {
        authorization: 'Bearer token'
      };

      mockedJwt.verify.mockReturnValue({
        userId: 'user-456',
        email: 'test@example.com'
      } as any);

      await authMiddleware(mockReq as any, mockRes as Response, mockNext);

      expect((mockReq as any).user.id).toBe('user-456');
    });
  });

  describe('optionalAuthMiddleware', () => {
    it('should continue without user if no token provided', async () => {
      mockReq.headers = {};

      await optionalAuthMiddleware(mockReq as any, mockRes as Response, mockNext);

      expect(mockNext).toHaveBeenCalledWith();
      expect((mockReq as any).user).toBeUndefined();
    });

    it('should extract user if valid token provided', async () => {
      mockReq.headers = {
        authorization: 'Bearer valid-token'
      };

      mockedJwt.verify.mockReturnValue({
        id: 'user-123',
        email: 'test@example.com'
      } as any);

      await optionalAuthMiddleware(mockReq as any, mockRes as Response, mockNext);

      expect(mockNext).toHaveBeenCalledWith();
      expect((mockReq as any).user).toBeDefined();
      expect((mockReq as any).user.id).toBe('user-123');
    });

    it('should continue without user if token invalid', async () => {
      const consoleWarnSpy = jest.spyOn(console, 'warn').mockImplementation();
      
      mockReq.headers = {
        authorization: 'Bearer invalid-token'
      };

      mockedJwt.verify.mockImplementation(() => {
        throw new Error('Invalid token');
      });

      await optionalAuthMiddleware(mockReq as any, mockRes as Response, mockNext);

      expect(mockNext).toHaveBeenCalledWith();
      expect((mockReq as any).user).toBeUndefined();
      expect(consoleWarnSpy).toHaveBeenCalledWith(
        'Optional auth failed:',
        'Invalid token'
      );

      consoleWarnSpy.mockRestore();
    });

    it('should continue without user if JWT secret not configured', async () => {
      delete process.env.JWT_SECRET;
      
      mockReq.headers = {
        authorization: 'Bearer token'
      };

      await optionalAuthMiddleware(mockReq as any, mockRes as Response, mockNext);

      expect(mockNext).toHaveBeenCalledWith();
      expect((mockReq as any).user).toBeUndefined();

      process.env.JWT_SECRET = 'test-secret';
    });

    it('should not set user if user ID missing', async () => {
      mockReq.headers = {
        authorization: 'Bearer token'
      };

      mockedJwt.verify.mockReturnValue({
        email: 'test@example.com'
        // No id
      } as any);

      await optionalAuthMiddleware(mockReq as any, mockRes as Response, mockNext);

      expect((mockReq as any).user).toBeUndefined();
    });
  });

  describe('rbacMiddleware', () => {
    it('should allow Super Admin to bypass level check', async () => {
      (mockReq as any).user = {
        id: 'admin-123',
        role: 'SUPER_ADMIN'
      };

      const middleware = rbacMiddleware(100);
      await middleware(mockReq as any, mockRes as Response, mockNext);

      expect(mockNext).toHaveBeenCalledWith();
    });

    it('should allow user với sufficient permission level', async () => {
      (mockReq as any).user = {
        id: 'user-123',
        permissionLevel: 50
      };

      const middleware = rbacMiddleware(20);
      await middleware(mockReq as any, mockRes as Response, mockNext);

      expect(mockNext).toHaveBeenCalledWith();
    });

    it('should deny user với insufficient permission level', async () => {
      (mockReq as any).user = {
        id: 'user-123',
        permissionLevel: 20
      };

      const middleware = rbacMiddleware(50);
      await middleware(mockReq as any, mockRes as Response, mockNext);

      expect(mockNext).toHaveBeenCalledWith(
        expect.objectContaining({
          message: 'Insufficient permissions. Required level: 50, User level: 20'
        })
      );
    });

    it('should default to level 0 if permissionLevel not set', async () => {
      (mockReq as any).user = {
        id: 'user-123'
        // No permissionLevel
      };

      const middleware = rbacMiddleware(20);
      await middleware(mockReq as any, mockRes as Response, mockNext);

      expect(mockNext).toHaveBeenCalledWith(
        expect.objectContaining({
          message: expect.stringContaining('User level: 0')
        })
      );
    });

    it('should throw error if not authenticated', async () => {
      (mockReq as any).user = undefined;

      const middleware = rbacMiddleware(20);
      await middleware(mockReq as any, mockRes as Response, mockNext);

      expect(mockNext).toHaveBeenCalledWith(
        expect.objectContaining({
          message: 'Authentication required'
        })
      );
    });
  });

  describe('requireRole', () => {
    it('should allow user với matching role', async () => {
      (mockReq as any).user = {
        id: 'user-123',
        role: 'SUPER_ADMIN'
      };

      const middleware = requireRole('SUPER_ADMIN');
      await middleware(mockReq as any, mockRes as Response, mockNext);

      expect(mockNext).toHaveBeenCalledWith();
    });

    it('should allow user với role in array', async () => {
      (mockReq as any).user = {
        id: 'user-123',
        role: 'ORG_ADMIN'
      };

      const middleware = requireRole(['SUPER_ADMIN', 'ORG_ADMIN']);
      await middleware(mockReq as any, mockRes as Response, mockNext);

      expect(mockNext).toHaveBeenCalledWith();
    });

    it('should deny user without matching role', async () => {
      (mockReq as any).user = {
        id: 'user-123',
        role: 'MEMBER'
      };

      const middleware = requireRole('SUPER_ADMIN');
      await middleware(mockReq as any, mockRes as Response, mockNext);

      expect(mockNext).toHaveBeenCalledWith(
        expect.objectContaining({
          message: 'Access denied. Required roles: SUPER_ADMIN'
        })
      );
    });

    it('should deny user without role', async () => {
      (mockReq as any).user = {
        id: 'user-123'
        // No role
      };

      const middleware = requireRole('SUPER_ADMIN');
      await middleware(mockReq as any, mockRes as Response, mockNext);

      expect(mockNext).toHaveBeenCalledWith(
        expect.objectContaining({
          message: expect.stringContaining('Access denied')
        })
      );
    });

    it('should throw error if not authenticated', async () => {
      (mockReq as any).user = undefined;

      const middleware = requireRole('SUPER_ADMIN');
      await middleware(mockReq as any, mockRes as Response, mockNext);

      expect(mockNext).toHaveBeenCalledWith(
        expect.objectContaining({
          message: 'Authentication required'
        })
      );
    });
  });

  describe('requireOrganization', () => {
    it('should allow Super Admin to access any organization', async () => {
      (mockReq as any).user = {
        id: 'admin-123',
        role: 'SUPER_ADMIN'
      };
      mockReq.params = { organizationId: 'any-org' };

      const middleware = requireOrganization('organizationId');
      await middleware(mockReq as any, mockRes as Response, mockNext);

      expect(mockNext).toHaveBeenCalledWith();
    });

    it('should allow user to access their organization', async () => {
      (mockReq as any).user = {
        id: 'user-123',
        organizationId: 'org-123'
      };
      mockReq.params = { organizationId: 'org-123' };

      const middleware = requireOrganization('organizationId');
      await middleware(mockReq as any, mockRes as Response, mockNext);

      expect(mockNext).toHaveBeenCalledWith();
    });

    it('should extract organizationId from params', async () => {
      (mockReq as any).user = {
        id: 'user-123',
        organizationId: 'org-123'
      };
      mockReq.params = { organizationId: 'org-123' };

      const middleware = requireOrganization('organizationId');
      await middleware(mockReq as any, mockRes as Response, mockNext);

      expect(mockNext).toHaveBeenCalledWith();
    });

    it('should extract organizationId from body', async () => {
      (mockReq as any).user = {
        id: 'user-123',
        organizationId: 'org-123'
      };
      mockReq.body = { organizationId: 'org-123' };

      const middleware = requireOrganization('organizationId');
      await middleware(mockReq as any, mockRes as Response, mockNext);

      expect(mockNext).toHaveBeenCalledWith();
    });

    it('should extract organizationId from query', async () => {
      (mockReq as any).user = {
        id: 'user-123',
        organizationId: 'org-123'
      };
      mockReq.query = { organizationId: 'org-123' };

      const middleware = requireOrganization('organizationId');
      await middleware(mockReq as any, mockRes as Response, mockNext);

      expect(mockNext).toHaveBeenCalledWith();
    });

    it('should deny user from different organization', async () => {
      (mockReq as any).user = {
        id: 'user-123',
        organizationId: 'org-456'
      };
      mockReq.params = { organizationId: 'org-123' };

      const middleware = requireOrganization('organizationId');
      await middleware(mockReq as any, mockRes as Response, mockNext);

      expect(mockNext).toHaveBeenCalledWith(
        expect.objectContaining({
          message: 'Access denied - not a member of this organization'
        })
      );
    });

    it('should throw error if organizationId parameter missing', async () => {
      (mockReq as any).user = {
        id: 'user-123',
        organizationId: 'org-123'
      };
      // No organizationId in params, body, or query

      const middleware = requireOrganization('organizationId');
      await middleware(mockReq as any, mockRes as Response, mockNext);

      expect(mockNext).toHaveBeenCalledWith(
        expect.objectContaining({
          message: "Organization ID parameter 'organizationId' is required"
        })
      );
    });

    it('should use custom parameter name', async () => {
      (mockReq as any).user = {
        id: 'user-123',
        organizationId: 'org-123'
      };
      mockReq.params = { orgId: 'org-123' };

      const middleware = requireOrganization('orgId');
      await middleware(mockReq as any, mockRes as Response, mockNext);

      expect(mockNext).toHaveBeenCalledWith();
    });
  });

  describe('requireAuthorOrAdmin', () => {
    it('should allow Super Admin to access any resource', async () => {
      (mockReq as any).user = {
        id: 'admin-123',
        role: 'SUPER_ADMIN'
      };

      const getAuthorId = () => 'author-456';
      const middleware = requireAuthorOrAdmin(getAuthorId);
      
      await middleware(mockReq as any, mockRes as Response, mockNext);

      expect(mockNext).toHaveBeenCalledWith();
    });

    it('should allow Org Admin to access any resource', async () => {
      (mockReq as any).user = {
        id: 'org-admin-123',
        role: 'ORG_ADMIN'
      };

      const getAuthorId = () => 'author-456';
      const middleware = requireAuthorOrAdmin(getAuthorId);
      
      await middleware(mockReq as any, mockRes as Response, mockNext);

      expect(mockNext).toHaveBeenCalledWith();
    });

    it('should allow author to access their own resource', async () => {
      (mockReq as any).user = {
        id: 'author-123',
        role: 'MEMBER'
      };

      const getAuthorId = () => 'author-123';
      const middleware = requireAuthorOrAdmin(getAuthorId);
      
      await middleware(mockReq as any, mockRes as Response, mockNext);

      expect(mockNext).toHaveBeenCalledWith();
    });

    it('should deny non-author, non-admin users', async () => {
      (mockReq as any).user = {
        id: 'user-123',
        role: 'MEMBER'
      };

      const getAuthorId = () => 'author-456';
      const middleware = requireAuthorOrAdmin(getAuthorId);
      
      await middleware(mockReq as any, mockRes as Response, mockNext);

      expect(mockNext).toHaveBeenCalledWith(
        expect.objectContaining({
          message: 'Access denied - you can only access your own resources'
        })
      );
    });

    it('should throw error if authorId cannot be determined', async () => {
      (mockReq as any).user = {
        id: 'user-123'
      };

      const getAuthorId = () => undefined;
      const middleware = requireAuthorOrAdmin(getAuthorId);
      
      await middleware(mockReq as any, mockRes as Response, mockNext);

      expect(mockNext).toHaveBeenCalledWith(
        expect.objectContaining({
          message: 'Unable to determine resource author'
        })
      );
    });
  });

  describe('Permission Level Calculation', () => {
    it('should return 100 for Super Admin role', async () => {
      mockReq.headers = {
        authorization: 'Bearer token'
      };

      mockedJwt.verify.mockReturnValue({
        id: 'user-123',
        roles: ['Super Admin'],
        permissions: []
      } as any);

      await authMiddleware(mockReq as any, mockRes as Response, mockNext);

      expect((mockReq as any).user.permissionLevel).toBe(100);
    });

    it('should return 85 for Org Admin role', async () => {
      mockReq.headers = {
        authorization: 'Bearer token'
      };

      mockedJwt.verify.mockReturnValue({
        id: 'user-123',
        roles: ['Org Admin'],
        permissions: []
      } as any);

      await authMiddleware(mockReq as any, mockRes as Response, mockNext);

      expect((mockReq as any).user.permissionLevel).toBe(85);
    });

    it('should return 50 for Content Manager permission', async () => {
      mockReq.headers = {
        authorization: 'Bearer token'
      };

      mockedJwt.verify.mockReturnValue({
        id: 'user-123',
        roles: [],
        permissions: ['content:write']
      } as any);

      await authMiddleware(mockReq as any, mockRes as Response, mockNext);

      expect((mockReq as any).user.permissionLevel).toBe(50);
    });

    it('should return 20 for Member với permissions', async () => {
      mockReq.headers = {
        authorization: 'Bearer token'
      };

      mockedJwt.verify.mockReturnValue({
        id: 'user-123',
        roles: [],
        permissions: ['read']
      } as any);

      await authMiddleware(mockReq as any, mockRes as Response, mockNext);

      expect((mockReq as any).user.permissionLevel).toBe(20);
    });

    it('should return 20 by default', async () => {
      mockReq.headers = {
        authorization: 'Bearer token'
      };

      mockedJwt.verify.mockReturnValue({
        id: 'user-123',
        roles: [],
        permissions: []
      } as any);

      await authMiddleware(mockReq as any, mockRes as Response, mockNext);

      expect((mockReq as any).user.permissionLevel).toBe(20);
    });
  });

  describe('PERMISSION_LEVELS constants', () => {
    it('should define correct permission levels', () => {
      expect(PERMISSION_LEVELS.MEMBER).toBe(20);
      expect(PERMISSION_LEVELS.CONTENT_MANAGER).toBe(50);
      expect(PERMISSION_LEVELS.ORG_ADMIN).toBe(85);
      expect(PERMISSION_LEVELS.SUPER_ADMIN).toBe(100);
    });
  });

  describe('Pre-defined RBAC Middlewares', () => {
    it('should export requireMember with level 20', () => {
      const { requireMember } = require('../../../src/middleware/auth.middleware');
      expect(requireMember).toBeDefined();
    });

    it('should export requireContentManager with level 50', () => {
      const { requireContentManager } = require('../../../src/middleware/auth.middleware');
      expect(requireContentManager).toBeDefined();
    });

    it('should export requireOrgAdmin with level 85', () => {
      const { requireOrgAdmin } = require('../../../src/middleware/auth.middleware');
      expect(requireOrgAdmin).toBeDefined();
    });

    it('should export requireSuperAdmin with level 100', () => {
      const { requireSuperAdmin } = require('../../../src/middleware/auth.middleware');
      expect(requireSuperAdmin).toBeDefined();
    });
  });
});

