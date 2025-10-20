import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { AppError } from '../utils/AppError';

/**
 * Map user roles and permissions to permission level
 */
const getPermissionLevel = (roles: string[], permissions: string[]): number => {
  // Check for Super Admin role (highest priority)
  if (roles.includes('Super Admin') || roles.includes('SUPER_ADMIN')) {
    return 100;
  }
  
  // Check for Org Admin role
  if (roles.includes('Org Admin') || roles.includes('ORG_ADMIN')) {
    return 85;
  }
  
  // Check for Manager role
  if (roles.includes('Manager') || roles.includes('MANAGER')) {
    return 70;
  }
  
  // Check for Content Manager via permissions
  if (permissions.includes('content:write') || permissions.includes('blogs:write')) {
    return 50;
  }
  
  // Check for basic permissions
  if (permissions.length > 0) {
    return 20;
  }
  
  // Default member level
  return 20;
};

// Extend Request interface for authenticated requests
export interface AuthenticatedRequest extends Request {
  // Keep user loosely typed to avoid conflicts with other ambient Request.user typings
  user?: any;
}

/**
 * JWT Authentication Middleware
 * Verifies JWT token and extracts user information
 */
export const authMiddleware = async (
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    // Extract token from Authorization header
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      throw AppError.unauthorized('No token provided');
    }

    const token = authHeader.substring(7); // Remove 'Bearer ' prefix

    // Verify JWT token
    const jwtSecret = process.env.JWT_SECRET;
    if (!jwtSecret) {
      throw AppError.internal('JWT secret not configured');
    }

    let decoded: any;
    try {
      decoded = jwt.verify(token, jwtSecret);
    } catch (error) {
      if (error instanceof jwt.TokenExpiredError) {
        throw AppError.unauthorized('Token expired');
      } else if (error instanceof jwt.JsonWebTokenError) {
        throw AppError.unauthorized('Invalid token');
      } else {
        throw AppError.unauthorized('Token verification failed');
      }
    }

    // Extract user information from token and normalize role
    const rolesFromToken: string[] = decoded.roles || [];
    const normalizedRole = decoded.role
      || (rolesFromToken.includes('Super Admin') || rolesFromToken.includes('SUPER_ADMIN')
          ? 'SUPER_ADMIN'
          : rolesFromToken.includes('Org Admin') || rolesFromToken.includes('ORG_ADMIN')
          ? 'ORG_ADMIN'
          : undefined);

    const user = {
      id: decoded.id || decoded.userId,
      email: decoded.email,
      role: normalizedRole,
      organizationId: decoded.organizationId,
      roles: rolesFromToken,
      permissions: decoded.permissions || [],
      // Map roles to permission level for RBAC
      permissionLevel: getPermissionLevel(rolesFromToken, decoded.permissions || [])
    };

    // Validate required user fields
    if (!user.id) {
      throw AppError.unauthorized('Invalid token payload - missing user ID');
    }

    // Attach user to request object
    req.user = user;

    next();
  } catch (error) {
    next(error);
  }
};

/**
 * Optional Authentication Middleware
 * Extracts user info if token is present, but doesn't require authentication
 */
export const optionalAuthMiddleware = async (
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const authHeader = req.headers.authorization;
    
    // If no token, continue without user
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return next();
    }

    const token = authHeader.substring(7);
    const jwtSecret = process.env.JWT_SECRET;

    if (!jwtSecret) {
      return next(); // Continue without user if JWT not configured
    }

    try {
      const decoded: any = jwt.verify(token, jwtSecret);
      
      const user = {
        id: decoded.id || decoded.userId,
        email: decoded.email,
        role: decoded.role,
        organizationId: decoded.organizationId,
        roles: decoded.roles || [],
        permissions: decoded.permissions || [],
        // Map roles to permission level for RBAC
        permissionLevel: getPermissionLevel(decoded.roles || [], decoded.permissions || [])
      };

      if (user.id) {
        req.user = user;
      }
    } catch (error) {
      // Token invalid, but continue without user for optional auth
      console.warn('Optional auth failed:', error instanceof Error ? error.message : 'Unknown error');
    }

    next();
  } catch (error) {
    next(error);
  }
};

/**
 * Role-based Access Control Middleware
 * Checks if user has required role/permission level
 */
export const rbacMiddleware = (requiredLevel: number = 20) => {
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

      // Check permission level
      const userLevel = (user as any).permissionLevel || 0;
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
 * Role-based middleware factory
 */
export const requireRole = (roles: string | string[]) => {
  const allowedRoles = Array.isArray(roles) ? roles : [roles];
  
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

      if (!user.role || !allowedRoles.includes(user.role)) {
        throw AppError.forbidden(`Access denied. Required roles: ${allowedRoles.join(', ')}`);
      }

      next();
    } catch (error) {
      next(error);
    }
  };
};

/**
 * Organization membership middleware
 * Checks if user belongs to the required organization
 */
export const requireOrganization = (paramName: string = 'organizationId') => {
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

      if (user.organizationId !== requiredOrgId) {
        throw AppError.forbidden('Access denied - not a member of this organization');
      }

      next();
    } catch (error) {
      next(error);
    }
  };
};

/**
 * Author ownership middleware
 * Checks if user is the author of the resource or has admin privileges
 */
export const requireAuthorOrAdmin = (getAuthorId: (req: AuthenticatedRequest) => string | undefined) => {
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

      // Super Admin and Org Admin can access any resource
      if (user.role === 'SUPER_ADMIN' || user.role === 'ORG_ADMIN') {
        return next();
      }

      const authorId = getAuthorId(req);
      
      if (!authorId) {
        throw AppError.badRequest('Unable to determine resource author');
      }

      // User can only access their own resources
      if (user.id !== authorId) {
        throw AppError.forbidden('Access denied - you can only access your own resources');
      }

      next();
    } catch (error) {
      next(error);
    }
  };
};

/**
 * Permission level constants
 */
export const PERMISSION_LEVELS = {
  MEMBER: 20,           // Basic member access
  CONTENT_MANAGER: 50,  // Can manage content
  ORG_ADMIN: 85,        // Organization administrator
  SUPER_ADMIN: 100      // System administrator
} as const;

/**
 * Common RBAC middleware combinations
 */
export const requireMember = rbacMiddleware(PERMISSION_LEVELS.MEMBER);
export const requireContentManager = rbacMiddleware(PERMISSION_LEVELS.CONTENT_MANAGER);
export const requireOrgAdmin = rbacMiddleware(PERMISSION_LEVELS.ORG_ADMIN);
export const requireSuperAdmin = rbacMiddleware(PERMISSION_LEVELS.SUPER_ADMIN);

export default {
  authMiddleware,
  optionalAuthMiddleware,
  rbacMiddleware,
  requireRole,
  requireOrganization,
  requireAuthorOrAdmin,
  requireMember,
  requireContentManager,
  requireOrgAdmin,
  requireSuperAdmin,
  PERMISSION_LEVELS
};