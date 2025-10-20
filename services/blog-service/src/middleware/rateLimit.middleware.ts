import { Request, Response, NextFunction } from 'express';
import { RateLimitError } from './error.middleware';
import { securityConfig } from '../config';

// Extend Request interface locally
interface AuthenticatedRequest extends Request {
  user?: {
    id: string;
    permissions?: {
      level: number;
    };
  };
}

// In-memory store for rate limiting (use Redis in production)
interface RateLimitStore {
  [key: string]: {
    count: number;
    resetTime: number;
  };
}

const store: RateLimitStore = {};

// Clean up expired entries every minute
setInterval(() => {
  const now = Date.now();
  Object.keys(store).forEach(key => {
    if (store[key]!.resetTime < now) {
      delete store[key];
    }
  });
}, 60000);

/**
 * Rate limiting middleware
 * Limits requests based on IP address and user permissions
 */
export const rateLimitMiddleware = (req: AuthenticatedRequest, res: Response, next: NextFunction): void => {
  const ip = req.ip || req.connection.remoteAddress || 'unknown';
  const windowMs = securityConfig.rateLimitWindow * 60 * 1000; // Convert minutes to milliseconds
  const now = Date.now();
  const resetTime = now + windowMs;

  // Get rate limit based on user role or default
  let maxRequests = securityConfig.rateLimitMaxRequests;
  
  // If user is authenticated, adjust limits based on role
  if (req.user) {
    const userLevel = req.user.permissions?.level || 0;
    
    if (userLevel >= 100) {
      maxRequests = 5000; // Super Admin
    } else if (userLevel >= 85) {
      maxRequests = 3000; // Org Admin
    } else if (userLevel >= 60) {
      maxRequests = 2000; // Content Manager
    } else {
      maxRequests = 1000; // Member/Authenticated
    }
  } else {
    // Public endpoints - more restrictive
    if (req.path.startsWith('/api/blogs/public')) {
      maxRequests = 100; // Public blog access
    }
  }

  // Create store key
  const key = `${ip}:${req.user?.id || 'anonymous'}`;

  // Get or create rate limit entry
  if (!store[key] || store[key]!.resetTime < now) {
    store[key] = {
      count: 1,
      resetTime
    };
  } else {
    store[key]!.count++;
  }

  const { count, resetTime: entryResetTime } = store[key]!;

  // Set rate limit headers
  res.set({
    'X-RateLimit-Limit': maxRequests.toString(),
    'X-RateLimit-Remaining': Math.max(0, maxRequests - count).toString(),
    'X-RateLimit-Reset': Math.ceil(entryResetTime / 1000).toString(),
    'X-RateLimit-Window': securityConfig.rateLimitWindow.toString()
  });

  // Check if rate limit exceeded
  if (count > maxRequests) {
    const retryAfter = Math.ceil((entryResetTime - now) / 1000);
    res.set('Retry-After', retryAfter.toString());
    
    next(new RateLimitError(
      `Too many requests from this IP, please try again in ${Math.ceil(retryAfter / 60)} minutes.`
    ));
    return;
  }

  next();
};

/**
 * Custom rate limiter for specific endpoints
 */
export const createRateLimit = (maxRequests: number, windowMinutes: number) => {
  return (req: AuthenticatedRequest, res: Response, next: NextFunction): void => {
    const ip = req.ip || req.connection.remoteAddress || 'unknown';
    const windowMs = windowMinutes * 60 * 1000;
    const now = Date.now();
    const resetTime = now + windowMs;

    const key = `custom:${ip}:${req.path}`;

    if (!store[key] || store[key]!.resetTime < now) {
      store[key] = {
        count: 1,
        resetTime
      };
    } else {
      store[key]!.count++;
    }

    const { count, resetTime: entryResetTime } = store[key]!;

    res.set({
      'X-RateLimit-Limit': maxRequests.toString(),
      'X-RateLimit-Remaining': Math.max(0, maxRequests - count).toString(),
      'X-RateLimit-Reset': Math.ceil(entryResetTime / 1000).toString()
    });

    if (count > maxRequests) {
      const retryAfter = Math.ceil((entryResetTime - now) / 1000);
      res.set('Retry-After', retryAfter.toString());
      
      next(new RateLimitError(
        `Rate limit exceeded for this endpoint. Try again in ${Math.ceil(retryAfter / 60)} minutes.`
      ));
      return;
    }

    next();
  };
};

// Specific rate limiters for different operations
export const strictRateLimit = createRateLimit(10, 1); // 10 requests per minute
export const uploadRateLimit = createRateLimit(5, 1);  // 5 uploads per minute
export const searchRateLimit = createRateLimit(60, 1); // 60 searches per minute

export default rateLimitMiddleware;