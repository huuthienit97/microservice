// ============================================================================
// AUTHENTICATION MIDDLEWARE
// ============================================================================

import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { config } from '../config';
import { PrismaClient } from '../../prisma/generated/client';

const prisma = new PrismaClient();

// Extend Request interface
declare global {
  namespace Express {
    interface Request {
      user?: {
        id: string;
        email: string;
        organizationId?: string;
        roles: string[];
        permissions: string[];
      };
    }
  }
}

// ============================================================================
// JWT PAYLOAD INTERFACE
// ============================================================================

interface JWTPayload {
  userId: string;
  email: string;
  organizationId?: string;
  roles: string[];
  permissions: string[];
  iat: number;
  exp: number;
}

// ============================================================================
// AUTHENTICATION MIDDLEWARE
// ============================================================================

export const authenticateToken = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const authHeader = req.header('Authorization');
    const token = authHeader && authHeader.startsWith('Bearer ') 
      ? authHeader.substring(7) 
      : null;

    if (!token) {
      res.status(401).json({
        success: false,
        error: {
          code: 'UNAUTHORIZED',
          message: 'Access token is required'
        }
      });
      return;
    }

    // Verify JWT token
    const decoded = jwt.verify(token, config.jwt.secret) as JWTPayload;

    // Check if user still exists and is active
    const user = await prisma.user.findUnique({
      where: { id: decoded.userId },
      select: {
        id: true,
        email: true,
        isActive: true,
        organizationId: true
      }
    });

    if (!user || !user.isActive) {
      res.status(401).json({
        success: false,
        error: {
          code: 'UNAUTHORIZED',
          message: 'User not found or inactive'
        }
      });
      return;
    }

    // Add user info to request
    req.user = {
      id: decoded.userId,
      email: decoded.email,
      organizationId: decoded.organizationId,
      roles: decoded.roles,
      permissions: decoded.permissions
    };

    next();
  } catch (error) {
    console.error('Authentication error:', error);
    
    if (error instanceof jwt.TokenExpiredError) {
      res.status(401).json({
        success: false,
        error: {
          code: 'TOKEN_EXPIRED',
          message: 'Token has expired'
        }
      });
      return;
    }

    if (error instanceof jwt.JsonWebTokenError) {
      res.status(401).json({
        success: false,
        error: {
          code: 'INVALID_TOKEN',
          message: 'Invalid token'
        }
      });
      return;
    }

    res.status(401).json({
      success: false,
      error: {
        code: 'UNAUTHORIZED',
        message: 'User not authenticated'
      }
    });
  }
};

// ============================================================================
// OPTIONAL AUTHENTICATION MIDDLEWARE
// ============================================================================

export const optionalAuth = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const authHeader = req.header('Authorization');
    const token = authHeader && authHeader.startsWith('Bearer ') 
      ? authHeader.substring(7) 
      : null;

    if (!token) {
      next();
      return;
    }

    // Verify JWT token
    const decoded = jwt.verify(token, config.jwt.secret) as JWTPayload;

    // Check if user still exists and is active
    const user = await prisma.user.findUnique({
      where: { id: decoded.userId },
      select: {
        id: true,
        email: true,
        isActive: true,
        organizationId: true
      }
    });

    if (user && user.isActive) {
      req.user = {
        id: decoded.userId,
        email: decoded.email,
        organizationId: decoded.organizationId,
        roles: decoded.roles,
        permissions: decoded.permissions
      };
    }

    next();
  } catch (error) {
    // For optional auth, we just proceed without user
    next();
  }
};

// ============================================================================
// EXPORTS
// ============================================================================

export { authenticateToken as requireAuth };
export default authenticateToken; 