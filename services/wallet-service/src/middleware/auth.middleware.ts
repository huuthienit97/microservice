import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import axios from 'axios';
import { config } from '../config';
import { logger } from '../utils/logger';
import { UnauthorizedError, ForbiddenError } from './error.middleware';

/**
 * Authentication Middleware
 * JWT token validation and user context setup
 */

interface JWTPayload {
  userId?: string;
  id?: string;
  email?: string;
  roles?: string[];
  permissions?: string[];
  organizationId?: string;
  iat?: number;
  exp?: number;
}

interface AuthenticatedRequest extends Request {
  user?: {
    userId: string;
    id: string;
    email?: string;
    roles?: string[];
    permissions?: string[];
    organizationId?: string;
  };
}

/**
 * Extract JWT token from request headers
 */
const extractToken = (req: Request): string | null => {
  const authHeader = req.headers.authorization;
  
  if (!authHeader) {
    return null;
  }

  // Support both "Bearer token" and "token" formats
  if (authHeader.startsWith('Bearer ')) {
    return authHeader.substring(7);
  }
  
  return authHeader;
};

/**
 * Verify JWT token locally
 */
const verifyTokenLocally = (token: string): JWTPayload => {
  try {
    const decoded = jwt.verify(token, config.jwt.secret) as JWTPayload;
    return decoded;
  } catch (error) {
    if (error.name === 'TokenExpiredError') {
      throw new UnauthorizedError('Token has expired');
    }
    if (error.name === 'JsonWebTokenError') {
      throw new UnauthorizedError('Invalid token');
    }
    throw new UnauthorizedError('Token verification failed');
  }
};

/**
 * Verify token with Auth Service (fallback or additional validation)
 */
const verifyTokenWithAuthService = async (token: string): Promise<any> => {
  try {
    const response = await axios.get(`${config.services.auth}/api/auth/me`, {
      headers: {
        Authorization: `Bearer ${token}`
      },
      timeout: 5000 // 5 second timeout
    });

    if (response.data.success && response.data.data) {
      return response.data.data;
    }

    throw new UnauthorizedError('Invalid token from auth service');

  } catch (error) {
    if (error.response?.status === 401) {
      throw new UnauthorizedError('Token validation failed');
    }
    
    // If auth service is down, log warning and continue with local validation
    logger.warn('Auth service unavailable, using local token validation', {
      error: error.message,
      authServiceUrl: config.services.auth,
      category: 'AUTH_SERVICE_ERROR'
    });
    
    return null; // Will fallback to local validation
  }
};

/**
 * Main authentication middleware
 */
export const authMiddleware = async (
  req: AuthenticatedRequest, 
  res: Response, 
  next: NextFunction
): Promise<void> => {
  const startTime = Date.now();
  
  try {
    // Extract token
    const token = extractToken(req);
    
    if (!token) {
      throw new UnauthorizedError('Authentication token required');
    }

    // Verify token locally first
    const decoded = verifyTokenLocally(token);
    
    // Extract user information
    const userId = decoded.userId || decoded.id;
    if (!userId) {
      throw new UnauthorizedError('Invalid token payload - missing user ID');
    }

    // Set user context
    req.user = {
      userId,
      id: userId,
      email: decoded.email,
      roles: decoded.roles || [],
      permissions: decoded.permissions || [],
      organizationId: decoded.organizationId
    };

    // Optional: Verify with auth service for additional security
    // This can be enabled for high-security operations
    if (process.env.VERIFY_WITH_AUTH_SERVICE === 'true') {
      try {
        const authServiceUser = await verifyTokenWithAuthService(token);
        if (authServiceUser) {
          // Update user context with auth service data
          req.user = {
            ...req.user,
            ...authServiceUser
          };
        }
      } catch (authServiceError) {
        // Auth service verification failed, but local verification passed
        logger.warn('Auth service verification failed, continuing with local auth', {
          userId,
          error: authServiceError.message,
          category: 'AUTH_VERIFICATION'
        });
      }
    }

    // Log successful authentication
    logger.debug('User authenticated successfully', {
      userId,
      email: decoded.email,
      roles: decoded.roles,
      responseTime: Date.now() - startTime,
      category: 'AUTHENTICATION'
    });

    next();

  } catch (error) {
    logger.error('Authentication failed', {
      error: error.message,
      userAgent: req.get('User-Agent'),
      ip: req.ip,
      path: req.path,
      method: req.method,
      responseTime: Date.now() - startTime,
      category: 'AUTH_ERROR'
    });

    // Clear any partial user context
    delete req.user;
    
    next(error);
  }
};

/**
 * Optional authentication middleware (allows both authenticated and anonymous access)
 */
export const optionalAuthMiddleware = async (
  req: AuthenticatedRequest, 
  res: Response, 
  next: NextFunction
): Promise<void> => {
  const token = extractToken(req);
  
  if (!token) {
    // No token provided, continue without user context
    return next();
  }

  try {
    // If token is provided, validate it
    await authMiddleware(req, res, next);
  } catch (error) {
    // If token validation fails, continue without user context
    logger.warn('Optional auth failed, continuing without authentication', {
      error: error.message,
      path: req.path,
      category: 'OPTIONAL_AUTH'
    });
    
    delete req.user;
    next();
  }
};

/**
 * Role-based authorization middleware
 */
export const requireRole = (requiredRoles: string | string[]) => {
  return (req: AuthenticatedRequest, res: Response, next: NextFunction): void => {
    if (!req.user) {
      throw new UnauthorizedError('Authentication required');
    }

    const userRoles = req.user.roles || [];
    const roles = Array.isArray(requiredRoles) ? requiredRoles : [requiredRoles];

    const hasRequiredRole = roles.some(role => userRoles.includes(role));

    if (!hasRequiredRole) {
      logger.warn('Access denied - insufficient role', {
        userId: req.user.userId,
        userRoles,
        requiredRoles: roles,
        path: req.path,
        method: req.method,
        category: 'AUTHORIZATION_ERROR'
      });

      throw new ForbiddenError(`Required role not found. Need one of: ${roles.join(', ')}`);
    }

    next();
  };
};

/**
 * Permission-based authorization middleware
 */
export const requirePermission = (requiredPermissions: string | string[]) => {
  return (req: AuthenticatedRequest, res: Response, next: NextFunction): void => {
    if (!req.user) {
      throw new UnauthorizedError('Authentication required');
    }

    const userPermissions = req.user.permissions || [];
    const permissions = Array.isArray(requiredPermissions) ? requiredPermissions : [requiredPermissions];

    const hasRequiredPermission = permissions.some(permission => 
      userPermissions.includes(permission)
    );

    if (!hasRequiredPermission) {
      logger.warn('Access denied - insufficient permissions', {
        userId: req.user.userId,
        userPermissions,
        requiredPermissions: permissions,
        path: req.path,
        method: req.method,
        category: 'AUTHORIZATION_ERROR'
      });

      throw new ForbiddenError(`Required permission not found. Need one of: ${permissions.join(', ')}`);
    }

    next();
  };
};

/**
 * Admin role check middleware
 */
export const requireAdmin = requireRole(['SUPER_ADMIN', 'ADMIN']);

/**
 * Organization access check middleware
 */
export const requireOrganizationAccess = (req: AuthenticatedRequest, res: Response, next: NextFunction): void => {
  if (!req.user) {
    throw new UnauthorizedError('Authentication required');
  }

  // Extract organization ID from params or body
  const organizationId = req.params.organizationId || req.body.organizationId;
  
  if (!organizationId) {
    return next(); // No organization context required
  }

  // Check if user belongs to the organization or is admin
  const userOrgId = req.user.organizationId;
  const userRoles = req.user.roles || [];
  const isAdmin = userRoles.some(role => ['SUPER_ADMIN', 'ADMIN'].includes(role));

  if (!isAdmin && userOrgId !== organizationId) {
    logger.warn('Access denied - organization mismatch', {
      userId: req.user.userId,
      userOrgId,
      requestedOrgId: organizationId,
      path: req.path,
      method: req.method,
      category: 'ORGANIZATION_ACCESS_ERROR'
    });

    throw new ForbiddenError('Access denied to this organization');
  }

  next();
};

/**
 * Rate limiting by user ID
 */
export const getUserIdForRateLimit = (req: AuthenticatedRequest): string => {
  return req.user?.userId || req.ip;
};

// Export the AuthenticatedRequest type for use in other files
export { AuthenticatedRequest };