/**
 * Unit Tests - Enhanced Auth Middleware
 * 
 * CRITICAL SECURITY TESTS
 * Tests enhanced authentication với User Service integration, fallback logic, và RBAC
 */

import { Request, Response, NextFunction } from 'express';
import {
  enhancedAuthMiddleware,
  enhancedRbacMiddleware,
  requireOrganizationAccess,
  requirePermission
} from '../../../src/middleware/enhanced-auth.middleware';
import { AppError } from '../../../src/utils/AppError';

// Mock User Service Client
jest.mock('../../../src/services/user-service.client', () => ({
  getUserServiceClient: jest.fn(() => ({
    getUserPermissions: jest.fn(),
    getUserProfile: jest.fn(),
    isOrganizationMember: jest.fn()
  })),
  extractAuthToken: jest.fn((authHeader) => {
    if (!authHeader) return null;
    const parts = authHeader.split(' ');
    return parts[1] || null;
  })
}));

const { getUserServiceClient, extractAuthToken } = require('../../../src/services/user-service.client');

describe('Enhanced Auth Middleware - SECURITY CRITICAL', () => {
  let mockReq: Partial<Request>;
  let mockRes: Partial<Response>;
  let mockNext: NextFunction;
  let mockUserServiceClient: any;

  beforeEach(() => {
    jest.clearAllMocks();

    mockReq = {
      headers: {},
      params: {},
      body: {},
      query: {},
      user: undefined
    };

    mockRes = {
      status: jest.fn().mockReturnThis(),
      json: jest.fn().mockReturnThis()
    };

    mockNext = jest.fn();

    // Setup default User Service client mock
    mockUserServiceClient = {
      getUserPermissions: jest.fn().mockResolvedValue({
        level: 50,
        roles: ['Content Manager'],
        canCreate: true,
        canRead: true,
        canUpdate: true,
        canDelete: false,
        canPublish: false
      }),
      getUserProfile: jest.fn().mockResolvedValue({
        userId: 'user-123',
        firstName: 'Test',
        lastName: 'User',
        displayName: 'Test User',
        email: 'test@example.com',
        avatarUrl: null,
        organizationId: 'org-123'
      }),
      isOrganizationMember: jest.fn().mockResolvedValue(true)
    };

    getUserServiceClient.mockReturnValue(mockUserServiceClient);
    extractAuthToken.mockImplementation((authHeader) => {
      if (!authHeader) return null;
      const parts = authHeader.split(' ');
      return parts[1] || null;
    });
  });

  describe('enhancedAuthMiddleware', () => {
    it('should throw error if no user in request', async () => {
      mockReq.user = undefined;

      await enhancedAuthMiddleware(mockReq as any, mockRes as Response, mockNext);

      expect(mockNext).toHaveBeenCalledWith(
        expect.objectContaining({
          message: 'Authentication required'
        })
      );
    });

    it('should fetch permissions from User Service', async () => {
      mockReq.user = {
        id: 'user-123',
        email: 'test@example.com'
      };
      mockReq.headers = {
        authorization: 'Bearer test-token'
      };

      await enhancedAuthMiddleware(mockReq as any, mockRes as Response, mockNext);

      expect(mockUserServiceClient.getUserPermissions).toHaveBeenCalledWith(
        'user-123',
        'test-token'
      );
    });

    it('should fetch profile from User Service', async () => {
      mockReq.user = {
        id: 'user-123',
        email: 'test@example.com'
      };
      mockReq.headers = {
        authorization: 'Bearer test-token'
      };

      await enhancedAuthMiddleware(mockReq as any, mockRes as Response, mockNext);

      expect(mockUserServiceClient.getUserProfile).toHaveBeenCalledWith(
        'user-123',
        'test-token'
      );
    });

    it('should enrich user object với permissions', async () => {
      mockReq.user = {
        id: 'user-123',
        email: 'test@example.com'
      };
      mockReq.headers = {
        authorization: 'Bearer test-token'
      };

      await enhancedAuthMiddleware(mockReq as any, mockRes as Response, mockNext);

      expect(mockReq.user).toMatchObject({
        id: 'user-123',
        permissions: {
          level: 50
        },
        canCreate: true,
        canRead: true,
        canUpdate: true,
        canDelete: false,
        canPublish: false
      });
    });

    it('should enrich user object với profile data', async () => {
      mockReq.user = {
        id: 'user-123',
        email: 'test@example.com'
      };
      mockReq.headers = {
        authorization: 'Bearer test-token'
      };

      await enhancedAuthMiddleware(mockReq as any, mockRes as Response, mockNext);

      expect(mockReq.user).toMatchObject({
        firstName: 'Test',
        lastName: 'User',
        displayName: 'Test User',
        organizationId: 'org-123'
      });
    });

    it('should cache User Service data in request', async () => {
      mockReq.user = {
        id: 'user-123',
        email: 'test@example.com'
      };
      mockReq.headers = {
        authorization: 'Bearer test-token'
      };

      await enhancedAuthMiddleware(mockReq as any, mockRes as Response, mockNext);

      expect((mockReq as any).userServiceData).toBeDefined();
      expect((mockReq as any).userServiceData.permissions).toBeDefined();
      expect((mockReq as any).userServiceData.profile).toBeDefined();
      expect((mockReq as any).userServiceData.fetchedAt).toBeInstanceOf(Date);
    });

    describe('Fallback Logic - User Service Failures', () => {
      it('should continue với basic JWT if User Service fails', async () => {
        mockReq.user = {
          id: 'user-123',
          email: 'test@example.com',
          role: 'member'
        };
        mockReq.headers = {
          authorization: 'Bearer test-token'
        };

        // Mock User Service to fail
        mockUserServiceClient.getUserPermissions.mockRejectedValue(
          new Error('User Service unavailable')
        );

        await enhancedAuthMiddleware(mockReq as any, mockRes as Response, mockNext);

        // Should still call next (not fail the request)
        expect(mockNext).toHaveBeenCalledWith();
        expect(mockNext).not.toHaveBeenCalledWith(expect.any(Error));

        // Basic JWT user should still be in request
        expect(mockReq.user).toBeDefined();
        expect(mockReq.user?.id).toBe('user-123');
        expect(mockReq.user?.email).toBe('test@example.com');
      });

      it('should log warning when User Service fails', async () => {
        const consoleWarnSpy = jest.spyOn(console, 'warn').mockImplementation();

        mockReq.user = {
          id: 'user-123',
          email: 'test@example.com'
        };
        mockReq.headers = {
          authorization: 'Bearer test-token'
        };

        mockUserServiceClient.getUserPermissions.mockRejectedValue(
          new Error('Connection timeout')
        );

        await enhancedAuthMiddleware(mockReq as any, mockRes as Response, mockNext);

        expect(consoleWarnSpy).toHaveBeenCalledWith(
          expect.stringContaining('User Service integration failed'),
          expect.stringContaining('Connection timeout')
        );

        consoleWarnSpy.mockRestore();
      });

      it('should continue even if both User Service calls fail', async () => {
        mockReq.user = {
          id: 'user-123',
          email: 'test@example.com'
        };
        mockReq.headers = {
          authorization: 'Bearer test-token'
        };

        mockUserServiceClient.getUserPermissions.mockRejectedValue(new Error('Fail'));
        mockUserServiceClient.getUserProfile.mockRejectedValue(new Error('Fail'));

        await enhancedAuthMiddleware(mockReq as any, mockRes as Response, mockNext);

        expect(mockNext).toHaveBeenCalledWith();
        expect(mockReq.user).toBeDefined();
      });
    });

    it('should throw error if no auth token in header', async () => {
      mockReq.user = {
        id: 'user-123',
        email: 'test@example.com'
      };
      mockReq.headers = {}; // No authorization header

      extractAuthToken.mockReturnValue(null);

      await enhancedAuthMiddleware(mockReq as any, mockRes as Response, mockNext);

      expect(mockNext).toHaveBeenCalledWith(
        expect.objectContaining({
          message: 'Auth token required for enhanced authentication'
        })
      );
    });
  });

  describe('enhancedRbacMiddleware', () => {
    it('should bypass check for Super Admin', async () => {
      mockReq.user = {
        id: 'admin-123',
        role: 'SUPER_ADMIN'
      };

      const middleware = enhancedRbacMiddleware(100);
      await middleware(mockReq as any, mockRes as Response, mockNext);

      expect(mockNext).toHaveBeenCalledWith();
    });

    it('should check permission level from permissions.level', async () => {
      mockReq.user = {
        id: 'user-123',
        permissions: {
          level: 60
        }
      };

      const middleware = enhancedRbacMiddleware(50);
      await middleware(mockReq as any, mockRes as Response, mockNext);

      expect(mockNext).toHaveBeenCalledWith();
    });

    it('should fallback to userServiceData.permissions.level', async () => {
      mockReq.user = {
        id: 'user-123'
      };
      (mockReq as any).userServiceData = {
        permissions: {
          level: 70
        }
      };

      const middleware = enhancedRbacMiddleware(60);
      await middleware(mockReq as any, mockRes as Response, mockNext);

      expect(mockNext).toHaveBeenCalledWith();
    });

    it('should fallback to JWT level', async () => {
      mockReq.user = {
        id: 'user-123',
        level: 80
      } as any;

      const middleware = enhancedRbacMiddleware(70);
      await middleware(mockReq as any, mockRes as Response, mockNext);

      expect(mockNext).toHaveBeenCalledWith();
    });

    it('should default to 0 if no level found', async () => {
      mockReq.user = {
        id: 'user-123'
        // No level anywhere
      };

      const middleware = enhancedRbacMiddleware(20);
      await middleware(mockReq as any, mockRes as Response, mockNext);

      expect(mockNext).toHaveBeenCalledWith(
        expect.objectContaining({
          message: expect.stringContaining('Insufficient permissions')
        })
      );
    });

    it('should throw error if level insufficient', async () => {
      mockReq.user = {
        id: 'user-123',
        permissions: {
          level: 20
        }
      };

      const middleware = enhancedRbacMiddleware(50);
      await middleware(mockReq as any, mockRes as Response, mockNext);

      expect(mockNext).toHaveBeenCalledWith(
        expect.objectContaining({
          message: 'Insufficient permissions. Required level: 50, User level: 20'
        })
      );
    });

    it('should throw error if not authenticated', async () => {
      mockReq.user = undefined;

      const middleware = enhancedRbacMiddleware(20);
      await middleware(mockReq as any, mockRes as Response, mockNext);

      expect(mockNext).toHaveBeenCalledWith(
        expect.objectContaining({
          message: 'Authentication required'
        })
      );
    });
  });

  describe('requireOrganizationAccess', () => {
    beforeEach(() => {
      mockReq.headers = {
        authorization: 'Bearer test-token'
      };
    });

    it('should bypass check for Super Admin', async () => {
      mockReq.user = {
        id: 'admin-123',
        role: 'SUPER_ADMIN'
      };
      mockReq.params = { organizationId: 'any-org' };

      const middleware = requireOrganizationAccess('organizationId');
      await middleware(mockReq as any, mockRes as Response, mockNext);

      expect(mockNext).toHaveBeenCalledWith();
      expect(mockUserServiceClient.isOrganizationMember).not.toHaveBeenCalled();
    });

    it('should extract orgId from params', async () => {
      mockReq.user = {
        id: 'user-123',
        organizationId: 'org-123'
      };
      mockReq.params = { organizationId: 'org-123' };

      const middleware = requireOrganizationAccess('organizationId');
      await middleware(mockReq as any, mockRes as Response, mockNext);

      expect(mockNext).toHaveBeenCalledWith();
    });

    it('should extract orgId from body', async () => {
      mockReq.user = {
        id: 'user-123',
        organizationId: 'org-123'
      };
      mockReq.body = { organizationId: 'org-123' };

      const middleware = requireOrganizationAccess('organizationId');
      await middleware(mockReq as any, mockRes as Response, mockNext);

      expect(mockNext).toHaveBeenCalledWith();
    });

    it('should extract orgId from query', async () => {
      mockReq.user = {
        id: 'user-123',
        organizationId: 'org-123'
      };
      mockReq.query = { organizationId: 'org-123' };

      const middleware = requireOrganizationAccess('organizationId');
      await middleware(mockReq as any, mockRes as Response, mockNext);

      expect(mockNext).toHaveBeenCalledWith();
    });

    it('should throw error if no orgId parameter', async () => {
      mockReq.user = {
        id: 'user-123',
        organizationId: 'org-123'
      };
      // No organizationId in params, body, or query

      const middleware = requireOrganizationAccess('organizationId');
      await middleware(mockReq as any, mockRes as Response, mockNext);

      expect(mockNext).toHaveBeenCalledWith(
        expect.objectContaining({
          message: "Organization ID parameter 'organizationId' is required"
        })
      );
    });

    it('should allow if user.organizationId matches', async () => {
      mockReq.user = {
        id: 'user-123',
        organizationId: 'org-123'
      };
      mockReq.params = { organizationId: 'org-123' };

      const middleware = requireOrganizationAccess('organizationId');
      await middleware(mockReq as any, mockRes as Response, mockNext);

      expect(mockNext).toHaveBeenCalledWith();
    });

    it('should verify via User Service if organizationId mismatch', async () => {
      mockReq.user = {
        id: 'user-123',
        organizationId: 'org-456' // Different from requested
      };
      mockReq.params = { organizationId: 'org-123' };

      mockUserServiceClient.isOrganizationMember.mockResolvedValue(true);

      const middleware = requireOrganizationAccess('organizationId');
      await middleware(mockReq as any, mockRes as Response, mockNext);

      expect(mockUserServiceClient.isOrganizationMember).toHaveBeenCalledWith(
        'user-123',
        'org-123',
        'test-token'
      );
      expect(mockNext).toHaveBeenCalledWith();
    });

    it('should deny if User Service confirms not a member', async () => {
      mockReq.user = {
        id: 'user-123',
        organizationId: 'org-456'
      };
      mockReq.params = { organizationId: 'org-123' };

      mockUserServiceClient.isOrganizationMember.mockResolvedValue(false);

      const middleware = requireOrganizationAccess('organizationId');
      await middleware(mockReq as any, mockRes as Response, mockNext);

      expect(mockNext).toHaveBeenCalledWith(
        expect.objectContaining({
          message: 'Access denied - not a member of this organization'
        })
      );
    });

    it('should throw error if user not associated với any organization', async () => {
      mockReq.user = {
        id: 'user-123'
        // No organizationId
      };
      mockReq.params = { organizationId: 'org-123' };

      const middleware = requireOrganizationAccess('organizationId');
      await middleware(mockReq as any, mockRes as Response, mockNext);

      expect(mockNext).toHaveBeenCalledWith(
        expect.objectContaining({
          message: 'User is not associated with any organization'
        })
      );
    });

    it('should check userServiceData.profile.organizationId as fallback', async () => {
      mockReq.user = {
        id: 'user-123'
        // No organizationId in user object
      };
      (mockReq as any).userServiceData = {
        profile: {
          organizationId: 'org-123'
        }
      };
      mockReq.params = { organizationId: 'org-123' };

      const middleware = requireOrganizationAccess('organizationId');
      await middleware(mockReq as any, mockRes as Response, mockNext);

      expect(mockNext).toHaveBeenCalledWith();
    });

    it('should use custom parameter name', async () => {
      mockReq.user = {
        id: 'user-123',
        organizationId: 'org-123'
      };
      mockReq.params = { orgId: 'org-123' };

      const middleware = requireOrganizationAccess('orgId');
      await middleware(mockReq as any, mockRes as Response, mockNext);

      expect(mockNext).toHaveBeenCalledWith();
    });
  });

  describe('requirePermission', () => {
    it('should bypass for Super Admin', async () => {
      mockReq.user = {
        id: 'admin-123',
        role: 'SUPER_ADMIN'
      };

      const middleware = requirePermission('canCreate');
      await middleware(mockReq as any, mockRes as Response, mockNext);

      expect(mockNext).toHaveBeenCalledWith();
    });

    it('should check permission from user object', async () => {
      mockReq.user = {
        id: 'user-123',
        canCreate: true
      } as any;

      const middleware = requirePermission('canCreate');
      await middleware(mockReq as any, mockRes as Response, mockNext);

      expect(mockNext).toHaveBeenCalledWith();
    });

    it('should check permission from userServiceData', async () => {
      mockReq.user = {
        id: 'user-123'
      };
      (mockReq as any).userServiceData = {
        permissions: {
          canUpdate: true
        }
      };

      const middleware = requirePermission('canUpdate');
      await middleware(mockReq as any, mockRes as Response, mockNext);

      expect(mockNext).toHaveBeenCalledWith();
    });

    it('should deny if permission is false', async () => {
      mockReq.user = {
        id: 'user-123',
        canDelete: false
      } as any;

      const middleware = requirePermission('canDelete');
      await middleware(mockReq as any, mockRes as Response, mockNext);

      expect(mockNext).toHaveBeenCalledWith(
        expect.objectContaining({
          message: 'Access denied - missing required permission: canDelete'
        })
      );
    });

    it('should deny if permission not found', async () => {
      mockReq.user = {
        id: 'user-123'
        // No canPublish permission
      };

      const middleware = requirePermission('canPublish');
      await middleware(mockReq as any, mockRes as Response, mockNext);

      expect(mockNext).toHaveBeenCalledWith(
        expect.objectContaining({
          message: 'Access denied - missing required permission: canPublish'
        })
      );
    });

    it('should work for all permission types', async () => {
      const permissions: Array<'canCreate' | 'canRead' | 'canUpdate' | 'canDelete' | 'canPublish' | 'canManageUsers'> = [
        'canCreate',
        'canRead',
        'canUpdate',
        'canDelete',
        'canPublish',
        'canManageUsers'
      ];

      for (const permission of permissions) {
        jest.clearAllMocks();
        
        mockReq.user = {
          id: 'user-123',
          [permission]: true
        } as any;

        const middleware = requirePermission(permission);
        await middleware(mockReq as any, mockRes as Response, mockNext);

        expect(mockNext).toHaveBeenCalledWith();
      }
    });

    it('should throw error if not authenticated', async () => {
      mockReq.user = undefined;

      const middleware = requirePermission('canCreate');
      await middleware(mockReq as any, mockRes as Response, mockNext);

      expect(mockNext).toHaveBeenCalledWith(
        expect.objectContaining({
          message: 'Authentication required'
        })
      );
    });
  });

  describe('Permission Priority', () => {
    it('should prioritize user[permission] over userServiceData', async () => {
      mockReq.user = {
        id: 'user-123',
        canCreate: true // Direct property
      } as any;
      (mockReq as any).userServiceData = {
        permissions: {
          canCreate: false // Should be ignored
        }
      };

      const middleware = requirePermission('canCreate');
      await middleware(mockReq as any, mockRes as Response, mockNext);

      expect(mockNext).toHaveBeenCalledWith();
    });

    it('should use userServiceData if user[permission] undefined', async () => {
      mockReq.user = {
        id: 'user-123'
        // canUpdate not defined
      } as any;
      (mockReq as any).userServiceData = {
        permissions: {
          canUpdate: true // Should be used
        }
      };

      const middleware = requirePermission('canUpdate');
      await middleware(mockReq as any, mockRes as Response, mockNext);

      expect(mockNext).toHaveBeenCalledWith();
    });
  });

  describe('Level Priority', () => {
    it('should prioritize permissions.level', async () => {
      mockReq.user = {
        id: 'user-123',
        permissions: {
          level: 80 // Highest priority
        },
        level: 50
      } as any;
      (mockReq as any).userServiceData = {
        permissions: {
          level: 60
        }
      };

      const middleware = enhancedRbacMiddleware(70);
      await middleware(mockReq as any, mockRes as Response, mockNext);

      expect(mockNext).toHaveBeenCalledWith();
    });

    it('should use userServiceData.permissions.level if permissions.level missing', async () => {
      mockReq.user = {
        id: 'user-123',
        level: 40
      } as any;
      (mockReq as any).userServiceData = {
        permissions: {
          level: 70 // Should be used
        }
      };

      const middleware = enhancedRbacMiddleware(60);
      await middleware(mockReq as any, mockRes as Response, mockNext);

      expect(mockNext).toHaveBeenCalledWith();
    });

    it('should use JWT level as last fallback', async () => {
      mockReq.user = {
        id: 'user-123',
        level: 90
      } as any;

      const middleware = enhancedRbacMiddleware(80);
      await middleware(mockReq as any, mockRes as Response, mockNext);

      expect(mockNext).toHaveBeenCalledWith();
    });
  });
});

