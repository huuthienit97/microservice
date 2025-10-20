// Authentication Middleware for NFT Service
import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import axios from 'axios';
import config from '../config';
import { AuthenticationError, AuthorizationError } from './error.middleware';
import { nftLogger } from '../config/logger';

// Extended Request interface
export interface AuthenticatedRequest extends Request {
  user: {
    userId: string;
    email: string;
    username: string;
    roles: string[];
    permissions: string[];
    walletAddress?: string;
    isVerifiedCreator?: boolean;
  };
}

// JWT payload interface
interface JWTPayload {
  userId: string;
  email: string;
  username: string;
  iat: number;
  exp: number;
}

// User service response interface
interface UserServiceResponse {
  success: boolean;
  data: {
    user: {
      id: string;
      email: string;
      username: string;
      walletAddress?: string;
      isVerifiedCreator?: boolean;
    };
    roles: string[];
    permissions: string[];
  };
}

class AuthService {
  private static instance: AuthService;
  
  private constructor() {}

  public static getInstance(): AuthService {
    if (!AuthService.instance) {
      AuthService.instance = new AuthService();
    }
    return AuthService.instance;
  }

  // Verify JWT token
  public verifyToken(token: string): JWTPayload {
    try {
      return jwt.verify(token, config.JWT_SECRET) as JWTPayload;
    } catch (error) {
      if (error instanceof jwt.TokenExpiredError) {
        throw new AuthenticationError('Token expired');
      } else if (error instanceof jwt.JsonWebTokenError) {
        throw new AuthenticationError('Invalid token');
      }
      throw new AuthenticationError('Token verification failed');
    }
  }

  // Get user details from User Service
  public async getUserDetails(userId: string): Promise<UserServiceResponse['data']> {
    try {
      const response = await axios.get<UserServiceResponse>(
        `${config.USER_SERVICE_URL}/api/users/${userId}/details`,
        {
          timeout: 5000,
          headers: {
            'Content-Type': 'application/json'
          }
        }
      );

      if (!response.data.success) {
        throw new AuthenticationError('Failed to get user details');
      }

      return response.data.data;
    } catch (error) {
      if (axios.isAxiosError(error)) {
        if (error.response?.status === 404) {
          throw new AuthenticationError('User not found');
        } else if (error.response?.status === 401) {
          throw new AuthenticationError('Invalid authentication');
        }
      }
      
      nftLogger.error('Failed to get user details from User Service', error);
      throw new AuthenticationError('Authentication service unavailable');
    }
  }

  // Check if user has required permission
  public hasPermission(userPermissions: string[], requiredPermission: string): boolean {
    return userPermissions.includes(requiredPermission) || 
           userPermissions.includes('super_admin') ||
           userPermissions.includes('*');
  }

  // Check if user has any of the required permissions
  public hasAnyPermission(userPermissions: string[], requiredPermissions: string[]): boolean {
    return requiredPermissions.some(permission => this.hasPermission(userPermissions, permission));
  }

  // Check if user has required role
  public hasRole(userRoles: string[], requiredRole: string): boolean {
    return userRoles.includes(requiredRole) || userRoles.includes('super_admin');
  }
}

const authService = AuthService.getInstance();

// Authentication middleware
export const authenticate = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    // Skip auth in development if configured
    if (config.SKIP_AUTH && config.NODE_ENV === 'development') {
      // Mock user for development
      (req as AuthenticatedRequest).user = {
        userId: 'dev-user-id',
        email: 'dev@example.com',
        username: 'developer',
        roles: ['super_admin'],
        permissions: ['*'],
        walletAddress: '0x1234567890123456789012345678901234567890',
        isVerifiedCreator: true
      };
      return next();
    }

    // Extract token from Authorization header
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      throw new AuthenticationError('Missing or invalid authorization header');
    }

    const token = authHeader.substring(7); // Remove 'Bearer ' prefix

    // Verify JWT token
    const payload = authService.verifyToken(token);

    // Get user details from User Service
    const userDetails = await authService.getUserDetails(payload.userId);

    // Attach user info to request
    (req as AuthenticatedRequest).user = {
      userId: userDetails.user.id,
      email: userDetails.user.email,
      username: userDetails.user.username,
      roles: userDetails.roles,
      permissions: userDetails.permissions,
      walletAddress: userDetails.user.walletAddress,
      isVerifiedCreator: userDetails.user.isVerifiedCreator
    };

    // Log authentication
    nftLogger.info('User authenticated', {
      userId: userDetails.user.id,
      username: userDetails.user.username,
      endpoint: req.path
    });

    next();
  } catch (error) {
    if (error instanceof AuthenticationError) {
      nftLogger.securityEvent('authentication_failed', undefined, req.ip, {
        endpoint: req.path,
        userAgent: req.get('User-Agent'),
        error: error.message
      });
    }
    next(error);
  }
};

// Authorization middleware factory
export const authorize = (
  requiredPermissions: string[] = [],
  requiredRoles: string[] = [],
  options: {
    requireAll?: boolean; // true = need ALL permissions, false = need ANY permission
    allowOwner?: boolean; // Allow if user is the owner of the resource
  } = {}
) => {
  return (req: Request, res: Response, next: NextFunction): void => {
    try {
      const user = (req as AuthenticatedRequest).user;
      
      if (!user) {
        throw new AuthenticationError('User not authenticated');
      }

      // Check roles first
      if (requiredRoles.length > 0) {
        const hasRequiredRole = requiredRoles.some(role => 
          authService.hasRole(user.roles, role)
        );
        
        if (!hasRequiredRole) {
          throw new AuthorizationError(`Required role: ${requiredRoles.join(' or ')}`);
        }
      }

      // Check permissions
      if (requiredPermissions.length > 0) {
        let hasPermission = false;
        
        if (options.requireAll) {
          // Need ALL permissions
          hasPermission = requiredPermissions.every(permission =>
            authService.hasPermission(user.permissions, permission)
          );
        } else {
          // Need ANY permission
          hasPermission = authService.hasAnyPermission(user.permissions, requiredPermissions);
        }

        if (!hasPermission) {
          throw new AuthorizationError(`Required permission: ${requiredPermissions.join(options.requireAll ? ' and ' : ' or ')}`);
        }
      }

      // Log authorization
      nftLogger.info('User authorized', {
        userId: user.userId,
        username: user.username,
        endpoint: req.path,
        requiredPermissions,
        requiredRoles
      });

      next();
    } catch (error) {
      if (error instanceof AuthorizationError) {
        const user = (req as AuthenticatedRequest).user;
        nftLogger.securityEvent('authorization_failed', user?.userId, req.ip, {
          endpoint: req.path,
          requiredPermissions,
          requiredRoles,
          userPermissions: user?.permissions,
          userRoles: user?.roles
        });
      }
      next(error);
    }
  };
};

// NFT-specific authorization middlewares
export const requireNFTCreator = authorize(['mint_nft', 'create_collection']);
export const requireMarketplaceAccess = authorize(['manage_marketplace', 'list_nft']);
export const requireAuctionAccess = authorize(['create_auction', 'manage_auctions']);
export const requireAdminAccess = authorize([], ['org_admin', 'super_admin']);
export const requireSuperAdmin = authorize([], ['super_admin']);

// Owner-specific authorization (for checking resource ownership)
export const requireOwnershipOrAdmin = (resourceType: 'nft' | 'collection' | 'auction' | 'listing') => {
  return (req: Request, res: Response, next: NextFunction): void => {
    // This will be implemented with actual resource ownership checks
    // For now, allow admin access or pass to next middleware for ownership check
    const user = (req as AuthenticatedRequest).user;
    
    if (!user) {
      return next(new AuthenticationError('User not authenticated'));
    }

    // Super admin can access everything
    if (authService.hasRole(user.roles, 'super_admin')) {
      return next();
    }

    // For other users, the specific route handler will check ownership
    next();
  };
};

// Wallet ownership verification middleware
export const requireWalletOwnership = (req: Request, res: Response, next: NextFunction): void => {
  const user = (req as AuthenticatedRequest).user;
  const walletAddress = req.params.walletAddress || req.body.walletAddress;

  if (!user) {
    return next(new AuthenticationError('User not authenticated'));
  }

  // Super admin can access any wallet
  if (authService.hasRole(user.roles, 'super_admin')) {
    return next();
  }

  // Check if user owns the wallet
  if (!user.walletAddress || 
      user.walletAddress.toLowerCase() !== walletAddress?.toLowerCase()) {
    return next(new AuthorizationError('Wallet ownership required'));
  }

  next();
};

// Optional authentication (for public endpoints that can benefit from user context)
export const optionalAuth = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const authHeader = req.headers.authorization;
    
    if (authHeader && authHeader.startsWith('Bearer ')) {
      const token = authHeader.substring(7);
      
      try {
        const payload = authService.verifyToken(token);
        const userDetails = await authService.getUserDetails(payload.userId);
        
        (req as AuthenticatedRequest).user = {
          userId: userDetails.user.id,
          email: userDetails.user.email,
          username: userDetails.user.username,
          roles: userDetails.roles,
          permissions: userDetails.permissions,
          walletAddress: userDetails.user.walletAddress,
          isVerifiedCreator: userDetails.user.isVerifiedCreator
        };
      } catch (error) {
        // Ignore auth errors for optional auth
        nftLogger.debug('Optional auth failed', error);
      }
    }
    
    next();
  } catch (error) {
    // Continue without auth for optional endpoints
    next();
  }
};

export default authService;