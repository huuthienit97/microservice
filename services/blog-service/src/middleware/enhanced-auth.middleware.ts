import { Request, Response, NextFunction } from 'express';
import { AuthenticatedRequest } from './auth.middleware';
import { getUserServiceClient, extractAuthToken } from '../services/user-service.client';
import { AppError } from '../utils/AppError';

/**
 * Enhanced Authentication Middleware
 * Extends basic JWT auth with User Service integration
 * Fetches user permissions, roles, and organization info
 */
export const enhancedAuthMiddleware = async (
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    // First, run basic JWT authentication
    const user = req.user;
    if (!user || !user.id) {
      throw AppError.unauthorized('Authentication required');
    }

    // Get auth token for User Service calls
    const authToken = extractAuthToken(req.headers.authorization);
    if (!authToken) {
      throw AppError.unauthorized('Auth token required for enhanced authentication');
    }

    const userServiceClient = getUserServiceClient();

    try {
      // Fetch user permissions from User Service
      const [userPermissions, userProfile] = await Promise.all([
        userServiceClient.getUserPermissions(user.id, authToken),
        userServiceClient.getUserProfile(user.id, authToken)
      ]);

      // Enhance user object with User Service data
      if (userPermissions) {
        req.user = {
          ...user,
          permissions: {
            level: userPermissions.level,
            ...(userPermissions.roles && { roles: userPermissions.roles.map(role => role.toString()) })
          },
          ...(userPermissions.roles && { roles: userPermissions.roles.map(role => role.toString()) }),
          ...(userPermissions.canCreate !== undefined && { canCreate: userPermissions.canCreate }),
          ...(userPermissions.canRead !== undefined && { canRead: userPermissions.canRead }),
          ...(userPermissions.canUpdate !== undefined && { canUpdate: userPermissions.canUpdate }),
          ...(userPermissions.canDelete !== undefined && { canDelete: userPermissions.canDelete }),
          ...(userPermissions.canPublish !== undefined && { canPublish: userPermissions.canPublish }),
          ...(userPermissions.canManageUsers !== undefined && { canManageUsers: userPermissions.canManageUsers })
        };
      }

      // Add profile information
      if (userProfile) {
        const finalOrgId = userProfile.organizationId || user.organizationId;
        req.user = {
          ...req.user!,
          ...(userProfile.firstName && { firstName: userProfile.firstName }),
          ...(userProfile.lastName && { lastName: userProfile.lastName }),
          ...(userProfile.displayName && { displayName: userProfile.displayName }),
          ...(userProfile.avatarUrl && { avatar: userProfile.avatarUrl }),
          ...(finalOrgId && { organizationId: finalOrgId })
        };
      }

      // Cache User Service data for request duration
      (req as any).userServiceData = {
        permissions: userPermissions,
        profile: userProfile,
        fetchedAt: new Date()
      };

    } catch (userServiceError) {
      // Log warning but continue with basic JWT data
      console.warn(`User Service integration failed for user ${user.id}:`, 
        userServiceError instanceof Error ? userServiceError.message : 'Unknown error'
      );
      
      // Continue with basic JWT authentication if User Service is unavailable
    }

    next();
  } catch (error) {
    next(error);
  }
};

/**
 * Enhanced RBAC Middleware with User Service integration
 * Uses real-time permission data from User Service
 */
export const enhancedRbacMiddleware = (requiredLevel: number = 20) => {
  return async (
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction
  ): Promise<void> => {
    try {
      const user = req.user;
      
      if (!user) {
        throw AppError.unauthorized('Authentication required');
      }

      // Super Admin bypasses all checks
      if (user.role === 'SUPER_ADMIN') {
        return next();
      }

      // Try to use enhanced permissions first
      let userLevel = 0;
      
      if (user.permissions?.level) {
        userLevel = user.permissions.level;
      } else if ((req as any).userServiceData?.permissions?.level) {
        userLevel = (req as any).userServiceData.permissions.level;
      }

      // Fallback to JWT token level or default
      if (userLevel === 0) {
        userLevel = (user as any).level || 0;
      }

      if (userLevel < requiredLevel) {
        throw AppError.forbidden(`Insufficient permissions. Required level: ${requiredLevel}, User level: ${userLevel}`);
      }

      next();
    } catch (error) {
      next(error);
    }
  };
};

/**
 * Organization Access Middleware
 * Validates organization membership using User Service
 */
export const requireOrganizationAccess = (paramName: string = 'organizationId') => {
  return async (
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction
  ): Promise<void> => {
    try {
      const user = req.user;
      
      if (!user) {
        throw AppError.unauthorized('Authentication required');
      }

      // Super Admin can access any organization
      if (user.role === 'SUPER_ADMIN') {
        return next();
      }

      const requiredOrgId = req.params[paramName] || req.body[paramName] || req.query[paramName];
      
      if (!requiredOrgId) {
        throw AppError.badRequest(`Organization ID parameter '${paramName}' is required`);
      }

      // Check organization membership
      const userOrgId = user.organizationId || (req as any).userServiceData?.profile?.organizationId;

      if (!userOrgId) {
        throw AppError.forbidden('User is not associated with any organization');
      }

      if (userOrgId !== requiredOrgId) {
        // Double-check with User Service for real-time data
        const authToken = extractAuthToken(req.headers.authorization);
        if (authToken) {
          const userServiceClient = getUserServiceClient();
          const isMember = await userServiceClient.isOrganizationMember(user.id, requiredOrgId, authToken);
          
          if (!isMember) {
            throw AppError.forbidden('Access denied - not a member of this organization');
          }
        } else {
          throw AppError.forbidden('Access denied - not a member of this organization');
        }
      }

      next();
    } catch (error) {
      next(error);
    }
  };
};

/**
 * Permission-based Access Control
 * Checks specific permissions rather than levels
 */
export const requirePermission = (permission: 'canCreate' | 'canRead' | 'canUpdate' | 'canDelete' | 'canPublish' | 'canManageUsers') => {
  return async (
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction
  ): Promise<void> => {
    try {
      const user = req.user;
      
      if (!user) {
        throw AppError.unauthorized('Authentication required');
      }

      // Super Admin has all permissions
      if (user.role === 'SUPER_ADMIN') {
        return next();
      }

      // Check permission
      let hasPermission = false;

      // Try enhanced user permissions first
      if ((user as any)[permission] !== undefined) {
        hasPermission = (user as any)[permission];
      } else if ((req as any).userServiceData?.permissions?.[permission] !== undefined) {
        hasPermission = (req as any).userServiceData.permissions[permission];
      }

      if (!hasPermission) {
        throw AppError.forbidden(`Access denied - missing required permission: ${permission}`);
      }

      next();
    } catch (error) {
      next(error);
    }
  };
};

/**
 * Blog Author Ownership Middleware
 * Ensures user can only access their own blogs or has admin privileges
 */
export const requireBlogAuthorOrAdmin = async (
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const user = req.user;
    
    if (!user) {
      throw AppError.unauthorized('Authentication required');
    }

    // Super Admin and Org Admin can access any blog
    if (user.role === 'SUPER_ADMIN' || user.role === 'ORG_ADMIN') {
      return next();
    }

    // For blog operations, check ownership in the controller
    // This middleware just ensures basic permissions are met
    const userLevel = user.permissions?.level || (user as any).level || 0;
    
    if (userLevel < 20) { // Minimum Member level
      throw AppError.forbidden('Insufficient permissions for blog operations');
    }

    next();
  } catch (error) {
    next(error);
  }
};

/**
 * Middleware combinations for common use cases
 */
export const requireEnhancedMember = enhancedRbacMiddleware(20);
export const requireEnhancedContentManager = enhancedRbacMiddleware(50);
export const requireEnhancedOrgAdmin = enhancedRbacMiddleware(85);
export const requireEnhancedSuperAdmin = enhancedRbacMiddleware(100);

// Permission-based middlewares
export const requireCreatePermission = requirePermission('canCreate');
export const requireUpdatePermission = requirePermission('canUpdate');
export const requireDeletePermission = requirePermission('canDelete');
export const requirePublishPermission = requirePermission('canPublish');

export default {
  enhancedAuthMiddleware,
  enhancedRbacMiddleware,
  requireOrganizationAccess,
  requirePermission,
  requireBlogAuthorOrAdmin,
  requireEnhancedMember,
  requireEnhancedContentManager,
  requireEnhancedOrgAdmin,
  requireEnhancedSuperAdmin,
  requireCreatePermission,
  requireUpdatePermission,
  requireDeletePermission,
  requirePublishPermission
};