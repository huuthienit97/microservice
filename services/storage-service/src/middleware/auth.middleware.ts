import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import axios from 'axios';
import config from '../config';

// Extend Express Request interface
declare global {
  namespace Express {
    interface Request {
      user?: {
        userId?: string;
        id?: string;
        email: string;
        firstName?: string;
        lastName?: string;
        organizationId?: string | null;
        roles?: string[];
        role?: string;
        permissions?: string[];
      };
    }
  }
}

export interface JWTPayload {
  userId: string;
  id?: string; // For backward compatibility
  email: string;
  firstName?: string;
  lastName?: string;
  organizationId?: string | null;
  roles?: string[];
  role?: string; // For backward compatibility
  permissions?: string[];
  iat: number;
  exp: number;
}

// Optional authentication - sets req.user if token is valid, but doesn't block if missing
export const optionalAuthenticateToken = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const authHeader = req.headers.authorization;
    // Allow token from Authorization header OR query string (for <img>/<video> tags)
    let token = authHeader?.startsWith('Bearer ') ? authHeader.slice(7) : null;
    if (!token && typeof req.query.token === 'string' && req.query.token.length > 0) {
      token = req.query.token as string;
    }

    if (!token) {
      // No token provided - continue without user
      next();
      return;
    }

    if (!config.jwtSecret) {
      console.error('JWT_SECRET not configured');
      // Continue without user instead of blocking
      next();
      return;
    }

    try {
      const decoded = jwt.verify(token, config.jwtSecret) as JWTPayload;
      req.user = {
        userId: decoded.userId || decoded.id,
        id: decoded.id || decoded.userId,
        email: decoded.email,
        firstName: decoded.firstName,
        lastName: decoded.lastName,
        organizationId: decoded.organizationId,
        roles: decoded.roles,
        role: decoded.role,
        permissions: decoded.permissions
      };
    } catch (jwtError) {
      console.warn('Invalid token provided, continuing without user:', jwtError);
      // Invalid token - continue without user
    }

    next();
  } catch (error) {
    console.error('Optional auth middleware error:', error);
    // Even if there's an error, continue without user
    next();
  }
};

export const authenticateToken = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const authHeader = req.headers.authorization;
    // Accept token from Authorization header OR query string
    let token = authHeader?.startsWith('Bearer ') ? authHeader.slice(7) : null;
    if (!token && typeof req.query.token === 'string' && req.query.token.length > 0) {
      token = req.query.token as string;
    }

    if (!token) {
      res.status(401).json({
        success: false,
        error: {
          code: 'AUTHENTICATION_REQUIRED',
          message: 'Access token is required'
        },
        timestamp: new Date().toISOString()
      });
      return;
    }

    // Verify JWT token
    const decoded = jwt.verify(token, config.jwtSecret) as JWTPayload;
    
    // Validate with auth service
    const authResponse = await axios.get(`${config.authServiceUrl}/api/auth/me`, {
      headers: {
        Authorization: `Bearer ${token}`
      },
      timeout: 5000
    });

    if (!authResponse.data.success) {
      res.status(401).json({
        success: false,
        error: {
          code: 'INVALID_TOKEN',
          message: 'Token validation failed'
        },
        timestamp: new Date().toISOString()
      });
      return;
    }

    // Get user roles and permissions from user service
    try {
      const userResponse = await axios.get(`${config.userServiceUrl}/api/users/${decoded.userId}/roles`, {
        headers: {
          Authorization: `Bearer ${token}`
        },
        timeout: 5000
      });

      const permissionsResponse = await axios.get(`${config.userServiceUrl}/api/users/${decoded.userId}/permissions`, {
        headers: {
          Authorization: `Bearer ${token}`
        },
        timeout: 5000
      });

      req.user = {
        userId: decoded.userId,
        id: decoded.userId || decoded.id,
        email: decoded.email,
        firstName: decoded.firstName,
        lastName: decoded.lastName,
        organizationId: decoded.organizationId,
        roles: decoded.roles,
        role: userResponse.data.data?.[0]?.name || 'member',
        permissions: permissionsResponse.data.data || []
      };
    } catch (error) {
      // If user service is unavailable, continue with basic user info
      console.warn('User service unavailable, continuing with basic auth:', (error as Error).message);
      req.user = {
        userId: decoded.userId,
        id: decoded.userId || decoded.id,
        email: decoded.email,
        firstName: decoded.firstName,
        lastName: decoded.lastName,
        organizationId: decoded.organizationId,
        roles: decoded.roles,
        role: decoded.role,
        permissions: decoded.permissions
      };
    }

    next();
  } catch (error) {
    console.error('Authentication error:', error);
    
    if ((error as Error).name === 'JsonWebTokenError') {
      res.status(401).json({
        success: false,
        error: {
          code: 'INVALID_TOKEN',
          message: 'Invalid or malformed token'
        },
        timestamp: new Date().toISOString()
      });
      return;
    }

    if ((error as Error).name === 'TokenExpiredError') {
      res.status(401).json({
        success: false,
        error: {
          code: 'TOKEN_EXPIRED',
          message: 'Token has expired'
        },
        timestamp: new Date().toISOString()
      });
      return;
    }

    if ((error as any).code === 'ECONNREFUSED' || (error as any).code === 'ETIMEDOUT') {
      res.status(503).json({
        success: false,
        error: {
          code: 'AUTH_SERVICE_UNAVAILABLE',
          message: 'Authentication service is currently unavailable'
        },
        timestamp: new Date().toISOString()
      });
      return;
    }

    res.status(500).json({
      success: false,
      error: {
        code: 'AUTHENTICATION_ERROR',
        message: 'An error occurred during authentication'
      },
      timestamp: new Date().toISOString()
    });
  }
};

export const requirePermission = (requiredPermission: string) => {
  return (req: Request, res: Response, next: NextFunction): void => {
    if (!req.user) {
      res.status(401).json({
        success: false,
        error: {
          code: 'AUTHENTICATION_REQUIRED',
          message: 'User authentication required'
        },
        timestamp: new Date().toISOString()
      });
      return;
    }

    const userPermissions = req.user.permissions || [];
    
    if (!userPermissions.includes(requiredPermission) && !userPermissions.includes('*')) {
      res.status(403).json({
        success: false,
        error: {
          code: 'INSUFFICIENT_PERMISSIONS',
          message: `Required permission: ${requiredPermission}`
        },
        timestamp: new Date().toISOString()
      });
      return;
    }

    next();
  };
};

export const requireRole = (requiredRoles: string | string[]) => {
  const roles = Array.isArray(requiredRoles) ? requiredRoles : [requiredRoles];
  
  return (req: Request, res: Response, next: NextFunction): void => {
    if (!req.user) {
      res.status(401).json({
        success: false,
        error: {
          code: 'AUTHENTICATION_REQUIRED',
          message: 'User authentication required'
        },
        timestamp: new Date().toISOString()
      });
      return;
    }

    // Handle both single role và roles array from JWT
    const userRoles: string[] = req.user.roles || (req.user.role ? [req.user.role] : ['member']);
    
    // Check if user has any of the required roles (with flexible matching)
    const hasRequiredRole = roles.some(requiredRole => {
      return userRoles.some(userRole => {
        // Exact match
        if (userRole === requiredRole) return true;
        
        // Handle Super Admin variations
        if (userRole === 'Super Admin' && (requiredRole === 'super_admin' || requiredRole === 'admin')) return true;
        if (userRole === 'super_admin' && requiredRole === 'Super Admin') return true;
        
        // Handle Org Admin variations  
        if (userRole === 'Org Admin' && (requiredRole === 'org_admin' || requiredRole === 'admin')) return true;
        if (userRole === 'org_admin' && requiredRole === 'Org Admin') return true;
        
        return false;
      });
    });
    
    // Super Admin should always have access
    const isSuperAdmin = userRoles.some(role => 
      role === 'Super Admin' || role === 'super_admin'
    );
    
    if (!hasRequiredRole && !isSuperAdmin) {
      res.status(403).json({
        success: false,
        error: {
          code: 'INSUFFICIENT_ROLE',
          message: `Required role: ${roles.join(' or ')}. Your roles: ${userRoles.join(', ')}`
        },
        timestamp: new Date().toISOString()
      });
      return;
    }

    next();
  };
};

export const optionalAuth = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const authHeader = req.headers.authorization;
    // Accept token from Authorization header OR query string
    let token = authHeader?.startsWith('Bearer ') ? authHeader.slice(7) : null;
    if (!token && typeof req.query.token === 'string' && req.query.token.length > 0) {
      token = req.query.token as string;
    }

    if (!token) {
      // No token provided, continue without authentication
      next();
      return;
    }

    // Try to authenticate if token is provided
    const decoded = jwt.verify(token, config.jwtSecret) as JWTPayload;
    req.user = {
      userId: decoded.userId,
      id: decoded.userId || decoded.id,
      email: decoded.email,
      firstName: decoded.firstName,
      lastName: decoded.lastName,
      organizationId: decoded.organizationId,
      roles: decoded.roles,
      role: decoded.role,
      permissions: decoded.permissions
    };
    
    next();
  } catch (error) {
    // If authentication fails, continue without user context
    // This allows public endpoints to work even with invalid tokens
    next();
  }
};

// Rate limiting per user
export const userRateLimit = (windowMs: number, maxRequests: number) => {
  const userRequests = new Map<string, { count: number; resetTime: number }>();

  return (req: Request, res: Response, next: NextFunction): void => {
    const userId = req.user?.id || req.ip || 'anonymous';
    const now = Date.now();
    const userLimit = userRequests.get(userId);

    if (!userLimit || now > userLimit.resetTime) {
      userRequests.set(userId, {
        count: 1,
        resetTime: now + windowMs
      });
      next();
      return;
    }

    if (userLimit.count >= maxRequests) {
      res.status(429).json({
        success: false,
        error: {
          code: 'USER_RATE_LIMIT_EXCEEDED',
          message: 'Too many requests from this user'
        },
        timestamp: new Date().toISOString()
      });
      return;
    }

    userLimit.count++;
    next();
  };
}; 