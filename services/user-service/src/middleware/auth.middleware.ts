// ============================================================================
// AUTHENTICATION MIDDLEWARE - Enhanced with Service Auth
// ============================================================================

import { Request, Response, NextFunction } from 'express';
import { AuthServiceClient } from '../services/auth-service.client';
import { userConfig } from '../config';
import { prisma } from '../utils/prisma.client';
const authServiceClient = new AuthServiceClient();

// Extend Express Request interface globally
declare global {
  namespace Express {
    interface Request {
      user?: {
        id: string;
        email: string;
        username: string;
        organizationId?: string;
        roles: string[];
        permissions: string[];
      };
    }
  }
}

export interface AuthenticatedRequest extends Request {
  user?: {
    id: string;
    email: string;
    username: string;
    organizationId?: string;
    roles: string[];
    permissions: string[];
  };
}

// ============================================================================
// SERVICE AUTHENTICATION (FOR INTER-SERVICE CALLS)
// ============================================================================

export const authenticateService = (req: Request, res: Response, next: NextFunction) => {
  try {
    const serviceToken = req.headers['x-service-token'] as string;
    const serviceName = req.headers['x-service-name'] as string;

    if (!serviceToken) {
      return res.status(401).json({
        success: false,
        error: {
          code: 'MISSING_SERVICE_TOKEN',
          message: 'Service token is required for inter-service calls'
        }
      });
    }

    // Validate service token
    if (serviceToken !== userConfig.serviceToken) {
      return res.status(403).json({
        success: false,
        error: {
          code: 'INVALID_SERVICE_TOKEN',
          message: 'Invalid service token'
        }
      });
    }

    // Log service call for monitoring
    console.log(`✅ Service call authenticated: ${serviceName || 'unknown-service'} → user-service`);

    next();
  } catch (error) {
    console.error('Service authentication error:', error);
    res.status(500).json({
      success: false,
      error: {
        code: 'SERVICE_AUTH_ERROR',
        message: 'Service authentication failed'
      }
    });
  }
  return;
};

// ============================================================================
// BEARER TOKEN AUTHENTICATION (FOR USER REQUESTS)
// ============================================================================

export const authenticateToken = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const authHeader = req.headers.authorization;
    const token = authHeader && authHeader.split(' ')[1]; // Bearer TOKEN

    if (!token) {
      return res.status(401).json({
        success: false,
        error: {
          code: 'NO_TOKEN',
          message: 'Access token is required'
        }
      });
    }

    // Verify token with Auth Service
    console.log('🔍 AUTH MIDDLEWARE: Verifying token with auth service...');
    const authUser = await authServiceClient.verifyToken(token);
    console.log('🔍 AUTH MIDDLEWARE: Auth user result:', authUser ? 'SUCCESS' : 'NULL');
    
    if (!authUser) {
      console.log('❌ AUTH MIDDLEWARE: Auth service returned null - token invalid');
      return res.status(401).json({
        success: false,
        error: {
          code: 'INVALID_TOKEN',
          message: 'Invalid or expired token'
        }
      });
    }

    // Get user profile and roles from User Service database
            console.log('🔍 AUTH MIDDLEWARE: Looking up user profile for:', authUser.id);
        console.log('🔍 AUTH MIDDLEWARE: DATABASE_URL:', process.env.DATABASE_URL?.substring(0, 100) + '...');
        console.log('🔍 AUTH MIDDLEWARE: CWD:', process.cwd());
        console.log('🔍 AUTH MIDDLEWARE: __dirname:', __dirname);
    
    // Test basic connection first
    try {
      const dbTest = await prisma.$queryRaw`SELECT current_database() as db_name` as any;
      console.log('🔍 AUTH MIDDLEWARE: Connected to database:', dbTest[0].db_name);
    } catch (dbError: any) {
      console.log('❌ AUTH MIDDLEWARE: Database connection error:', dbError.message);
    }
    
    const userProfile = await prisma.userProfile.findUnique({
      where: { userId: authUser.id },
      include: {
        userRoles: {
          include: {
            role: {
              include: {
                rolePermissions: {
                  include: {
                    permission: true
                  }
                }
              }
            }
          }
        }
      }
    });

    // Extract roles and permissions (empty arrays if no profile found)
    const roles: string[] = userProfile?.userRoles.map((ur: any) => ur.role.name as string) || [];
    const permissions: string[] = userProfile?.userRoles.flatMap((ur: any) => 
      ur.role.rolePermissions.map((rp: any) => rp.permission.name as string)
    ) || [];

    // Attach user info to request
    req.user = {
      id: authUser.id,
      email: authUser.email,
      username: authUser.username,
      organizationId: authUser.organizationId || userProfile?.organizationId || undefined,
      roles: [...new Set(roles)] as string[], // Remove duplicates
      permissions: [...new Set(permissions)] as string[] // Remove duplicates
    };

    next();
  } catch (error: any) {
    console.error('Authentication middleware error:', error);
    res.status(401).json({
      success: false,
      error: {
        code: 'AUTH_ERROR',
        message: 'Authentication failed'
      }
    });
  }
  return;
};

// ============================================================================
// OPTIONAL AUTHENTICATION (FOR PUBLIC/PRIVATE ENDPOINTS)  
// ============================================================================

export const optionalAuth = async (req: Request, _res: Response, next: NextFunction) => {
  try {
    const authHeader = req.headers.authorization;
    const token = authHeader && authHeader.split(' ')[1];

    if (!token) {
      return next(); // No token, proceed without user context
    }

    // Try to verify token, but don't fail if invalid
    try {
      const authUser = await authServiceClient.verifyToken(token);
      
      if (authUser) {
        // Get user profile and roles from User Service database
        const userProfile = await prisma.userProfile.findUnique({
          where: { userId: authUser.id },
          include: {
            userRoles: {
              include: {
                role: {
                  include: {
                    rolePermissions: {
                      include: {
                        permission: true
                      }
                    }
                  }
                }
              }
            }
          }
        });

        const roles: string[] = userProfile?.userRoles.map((ur: any) => ur.role.name as string) || [];
        const permissions: string[] = userProfile?.userRoles.flatMap((ur: any) => 
          ur.role.rolePermissions.map((rp: any) => rp.permission.name as string)
        ) || [];

        req.user = {
          id: authUser.id,
          email: authUser.email,
          username: authUser.username,
          organizationId: authUser.organizationId || userProfile?.organizationId || undefined,
          roles: [...new Set(roles)] as string[],
          permissions: [...new Set(permissions)] as string[]
        };
      }
    } catch (error) {
      // Token invalid or expired, continue without user context
    }

    next();
  } catch (error) {
    console.error('Optional auth middleware error:', error);
    next(); // Continue even if there's an error
  }
  return;
};

// ============================================================================
// PERMISSION-BASED AUTHORIZATION
// ============================================================================

export const requirePermission = (permission: string) => {
  return (req: Request, res: Response, next: NextFunction) => {
    if (!req.user) {
      return res.status(401).json({
        success: false,
        error: {
          code: 'AUTHENTICATION_REQUIRED',
          message: 'Authentication required for this action'
        }
      });
    }

    if (!req.user.permissions.includes(permission)) {
      return res.status(403).json({
        success: false,
        error: {
          code: 'INSUFFICIENT_PERMISSIONS',
          message: `Permission '${permission}' is required for this action`
        }
      });
    }

    next();
    return;
  };
};

// ============================================================================
// ROLE-BASED AUTHORIZATION
// ============================================================================

export const requireRole = (role: string) => {
  return (req: Request, res: Response, next: NextFunction) => {
    if (!req.user) {
      return res.status(401).json({
        success: false,
        error: {
          code: 'AUTHENTICATION_REQUIRED',
          message: 'Authentication required for this action'
        }
      });
    }

    if (!req.user.roles.includes(role)) {
      return res.status(403).json({
        success: false,
        error: {
          code: 'INSUFFICIENT_ROLE',
          message: `Role '${role}' is required for this action`
        }
      });
    }

    next();
    return;
  };
};

// ============================================================================
// ORGANIZATION-BASED AUTHORIZATION
// ============================================================================

export const requireOrganization = (req: Request, res: Response, next: NextFunction) => {
  if (!req.user) {
    return res.status(401).json({
      success: false,
      error: {
        code: 'AUTHENTICATION_REQUIRED',
        message: 'Authentication required for this action'
      }
    });
  }

  if (!req.user.organizationId) {
    return res.status(403).json({
      success: false,
      error: {
        code: 'NO_ORGANIZATION',
        message: 'User must belong to an organization for this action'
      }
    });
  }

  next();
  return;
};

// ============================================================================
// ADMIN AUTHORIZATION
// ============================================================================

export const requireAdmin = (req: Request, res: Response, next: NextFunction) => {
  if (!req.user) {
    return res.status(401).json({
      success: false,
      error: {
        code: 'AUTHENTICATION_REQUIRED',
        message: 'Authentication required for this action'
      }
    });
  }

  const adminRoles = ['admin', 'super_admin', 'system_admin'];
  const hasAdminRole = req.user.roles.some(role => adminRoles.includes(role));

  if (!hasAdminRole) {
    return res.status(403).json({
      success: false,
      error: {
        code: 'ADMIN_REQUIRED',
        message: 'Admin privileges required for this action'
      }
    });
  }

  next();
  return;
}; 