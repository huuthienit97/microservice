/**
 * Authentication & Authorization Middleware for P-Point Service
 * 
 * Handles JWT token validation and RBAC permissions using inter-service communication
 */

import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';

import { logger, loggerUtils } from '../utils/logger';
import { AuthenticationError, AuthorizationError, ServiceUnavailableError } from './error.middleware';
import { authServiceClient, AuthServiceUser } from '../services/auth-service.client';
import { userServiceClient, UserPermissions } from '../services/user-service.client';

/**
 * Extended Request interface with user information
 */
export interface AuthenticatedRequest extends Request {
  user?: {
    id: string;
    email: string;
    firstName: string;
    lastName: string;
    username: string;
    organizationId?: string;
    permissions: string[];
    roles: string[];
    level: number;
    isActive: boolean;
  };
}

/**
 * Authentication options
 */
export interface AuthOptions {
  optional?: boolean;
  skipInactive?: boolean;
}

/**
 * Authorization options
 */
export interface AuthzOptions {
  permissions?: string[];
  minimumLevel?: number;
  requireAllPermissions?: boolean;
  organizationRequired?: boolean;
}

/**
 * Main authentication middleware
 * Validates JWT token and loads user information
 */
export const authenticateToken = (options: AuthOptions = {}) => {
  return async (req: AuthenticatedRequest, _res: Response, next: NextFunction): Promise<void> => {
    try {
      // Extract token from Authorization header
      const authHeader = req.headers.authorization;
      const token = authHeader && authHeader.split(' ')[1];

      if (!token) {
        if (options.optional) {
          return next();
        }
        throw new AuthenticationError('JWT token missing');
      }

      // Basic JWT structure validation (without verifying signature)
      let tokenPayload: any;
      try {
        tokenPayload = jwt.decode(token);
        if (!tokenPayload || typeof tokenPayload === 'string') {
          throw new Error('Invalid token format');
        }
      } catch (error) {
        throw new AuthenticationError('Invalid token format');
      }

      // Validate token with Auth Service
      let authUser: AuthServiceUser;
      try {
        authUser = await authServiceClient.verifyToken(token);
      } catch (error) {
        const errorMessage = error instanceof Error ? error.message : 'Token validation failed';
        
        // Log security event
        loggerUtils.logSecurityEvent(
          'TOKEN_VALIDATION_FAILED',
          tokenPayload.userId || 'unknown',
          req.ip,
          {
            endpoint: req.originalUrl,
            method: req.method,
            error: errorMessage,
            userAgent: req.get('User-Agent')
          }
        );

        if (errorMessage.includes('unavailable')) {
          throw new ServiceUnavailableError('Authentication service temporarily unavailable');
        }

        throw new AuthenticationError(errorMessage);
      }

      // Check if user is active
      if (!authUser.isActive && !options.skipInactive) {
        loggerUtils.logSecurityEvent(
          'INACTIVE_USER_ACCESS_ATTEMPT',
          authUser.id,
          req.ip,
          {
            endpoint: req.originalUrl,
            method: req.method,
            email: authUser.email
          }
        );
        throw new AuthenticationError('User account is inactive');
      }

      // Get user permissions from User Service
      let userPermissions: UserPermissions;
      try {
        userPermissions = await userServiceClient.getUserPermissions(authUser.id);
      } catch (error) {
        const errorMessage = error instanceof Error ? error.message : 'Permission retrieval failed';
        
        logger.warn('Permission retrieval failed', {
          userId: authUser.id,
          error: errorMessage
        });

        if (errorMessage.includes('unavailable')) {
          throw new ServiceUnavailableError('User service temporarily unavailable');
        }

        // If permissions can't be retrieved, create minimal permissions
        userPermissions = {
          userId: authUser.id,
          ...(authUser.organizationId && { organizationId: authUser.organizationId }),
          roles: [],
          permissions: ['basic_access'],
          level: 20, // Member level
          isActive: true
        };
      }

      // Build user object for request
      req.user = {
        id: authUser.id,
        email: authUser.email,
        firstName: authUser.firstName,
        lastName: authUser.lastName,
        username: authUser.username,
        ...(authUser.organizationId && { organizationId: authUser.organizationId }),
        permissions: userPermissions.permissions,
        roles: userPermissions.roles.map(role => role.name),
        level: userPermissions.level,
        isActive: authUser.isActive
      };

      // Log successful authentication
      logger.info('User authenticated successfully', {
        userId: req.user!.id,
        email: req.user!.email,
        level: req.user!.level,
        permissionCount: req.user!.permissions.length,
        endpoint: req.originalUrl
      });

      next();

    } catch (error) {
      if (error instanceof AuthenticationError || 
          error instanceof AuthorizationError || 
          error instanceof ServiceUnavailableError) {
        return next(error);
      }

      logger.error('Authentication middleware error', {
        error: error instanceof Error ? error.message : 'Unknown error',
        endpoint: req.originalUrl,
        method: req.method,
        ip: req.ip
      });

      return next(new AuthenticationError('Authentication failed'));
    }
  };
};

/**
 * Authorization middleware
 * Checks user permissions and access levels
 */
export const requirePermissions = (options: AuthzOptions) => {
  return (req: AuthenticatedRequest, _res: Response, next: NextFunction): void => {
    try {
      if (!req.user) {
        throw new AuthenticationError('Authentication required');
      }

      const user = req.user;

      // Check if organization is required
      if (options.organizationRequired && !user.organizationId) {
        loggerUtils.logSecurityEvent(
          'ORGANIZATION_REQUIRED',
          user.id,
          req.ip,
          {
            endpoint: req.originalUrl,
            method: req.method
          }
        );
        throw new AuthorizationError('Organization membership required');
      }

      // Check minimum permission level
      if (options.minimumLevel && user.level < options.minimumLevel) {
        loggerUtils.logSecurityEvent(
          'INSUFFICIENT_PERMISSION_LEVEL',
          user.id,
          req.ip,
          {
            endpoint: req.originalUrl,
            method: req.method,
            requiredLevel: options.minimumLevel,
            userLevel: user.level
          }
        );
        throw new AuthorizationError(`Minimum permission level ${options.minimumLevel} required`);
      }

      // Check specific permissions
      if (options.permissions && options.permissions.length > 0) {
        const hasPermissions = options.requireAllPermissions
          ? options.permissions.every(permission => user.permissions.includes(permission))
          : options.permissions.some(permission => user.permissions.includes(permission));

        if (!hasPermissions) {
          loggerUtils.logSecurityEvent(
            'INSUFFICIENT_PERMISSIONS',
            user.id,
            req.ip,
            {
              endpoint: req.originalUrl,
              method: req.method,
              requiredPermissions: options.permissions,
              userPermissions: user.permissions,
              requireAll: options.requireAllPermissions
            }
          );
          throw new AuthorizationError('Insufficient permissions');
        }
      }

      // Log successful authorization
      logger.debug('User authorized successfully', {
        userId: user.id,
        endpoint: req.originalUrl,
        requiredLevel: options.minimumLevel,
        requiredPermissions: options.permissions
      });

      next();

    } catch (error) {
      if (error instanceof AuthenticationError || error instanceof AuthorizationError) {
        return next(error);
      }

      logger.error('Authorization middleware error', {
        error: error instanceof Error ? error.message : 'Unknown error',
        endpoint: req.originalUrl,
        method: req.method,
        userId: req.user?.id
      });

      return next(new AuthorizationError('Authorization failed'));
    }
  };
};

/**
 * Predefined permission middlewares for common use cases
 */
export const authMiddleware = {
  // Authentication only
  authenticate: authenticateToken(),
  authenticateOptional: authenticateToken({ optional: true }),

  // Basic access (any authenticated user)
  requireAuth: [authenticateToken()],

  // Member level and above (Level 20+)
  requireMember: [
    authenticateToken(),
    requirePermissions({ minimumLevel: 20 })
  ],

  // Manager level and above (Level 70+)
  requireManager: [
    authenticateToken(),
    requirePermissions({ minimumLevel: 70 })
  ],

  // Organization admin level and above (Level 85+)
  requireOrgAdmin: [
    authenticateToken(),
    requirePermissions({ minimumLevel: 85, organizationRequired: true })
  ],

  // Super admin level (Level 100)
  requireSuperAdmin: [
    authenticateToken(),
    requirePermissions({ minimumLevel: 100 })
  ],

  // Points management permissions
  requirePointsAccess: [
    authenticateToken(),
    requirePermissions({ permissions: ['points_access'] })
  ],

  requirePointsManagement: [
    authenticateToken(),
    requirePermissions({ permissions: ['points_management'], minimumLevel: 70 })
  ],

  // Task management permissions
  requireTaskAccess: [
    authenticateToken(),
    requirePermissions({ permissions: ['task_access'] })
  ],

  requireTaskManagement: [
    authenticateToken(),
    requirePermissions({ permissions: ['task_management'], minimumLevel: 70 })
  ],

  requireTaskCreation: [
    authenticateToken(),
    requirePermissions({ permissions: ['task_creation'], minimumLevel: 85 })
  ],

  // Admin permissions
  requireAdminAccess: [
    authenticateToken(),
    requirePermissions({ permissions: ['admin_access'], minimumLevel: 85 })
  ]
};

/**
 * Helper function to get user ID from request
 */
export const getUserId = (req: AuthenticatedRequest): string => {
  if (!req.user?.id) {
    throw new AuthenticationError('User not authenticated');
  }
  return req.user.id;
};

/**
 * Helper function to check if user has permission
 */
export const hasPermission = (req: AuthenticatedRequest, permission: string): boolean => {
  return req.user?.permissions.includes(permission) || false;
};

/**
 * Helper function to check if user has minimum level
 */
export const hasMinimumLevel = (req: AuthenticatedRequest, minimumLevel: number): boolean => {
  return (req.user?.level || 0) >= minimumLevel;
};

export default authMiddleware;