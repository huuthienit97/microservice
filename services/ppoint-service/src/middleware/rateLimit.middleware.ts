/**
 * Rate Limiting Middleware for P-Point Service
 * 
 * Implements rate limiting to prevent abuse and ensure fair usage.
 * Different limits for different endpoints and user types.
 */

import rateLimit from 'express-rate-limit';
import { Request, Response, NextFunction } from 'express';
import { config } from '../config';
import { logger, loggerUtils } from '../utils/logger';
import { RateLimitError } from './error.middleware';

/**
 * Rate limit store interface (for future Redis implementation)
 * Currently unused but kept for future implementation
 */
// interface RateLimitStore {
//   incr(key: string, callback: (error: any, hits?: number, resetTime?: Date) => void): void;
//   decrement(key: string): void;
//   resetKey(key: string): void;
// }

/**
 * Enhanced request interface with user information
 */
interface AuthenticatedRequest extends Request {
  user?: {
    id: string;
    email: string;
    organizationId?: string;
    permissions: string[];
  };
}

/**
 * Rate limit key generator
 */
const generateKey = (req: AuthenticatedRequest): string => {
  // Use user ID if authenticated, otherwise use IP
  const identifier = req.user?.id || req.ip;
  const route = req.route?.path || req.path;
  return `rate_limit:${identifier}:${route}`;
};

/**
 * Rate limit message generator
 */
const generateMessage = (req: AuthenticatedRequest): string => {
  const endpoint = req.originalUrl;
  const identifier = req.user?.id ? `User ${req.user.id}` : `IP ${req.ip}`;
  return `Rate limit exceeded for ${identifier} on ${endpoint}`;
};

/**
 * Rate limit skip function for certain conditions
 */
const skipRateLimit = (req: AuthenticatedRequest): boolean => {
  // Skip rate limiting for health checks
  if (req.path.startsWith('/health')) {
    return true;
  }

  // Skip for super admin users (optional)
  if (req.user?.permissions?.includes('bypass_rate_limits')) {
    return true;
  }

  return false;
};

/**
 * Rate limit exceeded handler
 */
const rateLimitHandler = (req: AuthenticatedRequest, res: Response): void => {
  const message = generateMessage(req);
  
  // Log rate limit violation
  loggerUtils.logSecurityEvent(
    'RATE_LIMIT_EXCEEDED',
    req.user?.id,
    req.ip,
    {
      endpoint: req.originalUrl,
      method: req.method,
      userAgent: req.get('User-Agent')
    }
  );

  logger.warn('Rate limit exceeded:', {
    userId: req.user?.id,
    ip: req.ip,
    endpoint: req.originalUrl,
    method: req.method,
    userAgent: req.get('User-Agent')
  });

  // Send rate limit error response
  const error = new RateLimitError(message);
  res.status(error.statusCode).json({
    success: false,
    error: {
      code: error.code,
      message: error.message
    },
    timestamp: new Date().toISOString(),
    retryAfter: res.get('Retry-After')
  });
};

/**
 * Default rate limiter
 */
export const rateLimitMiddleware = rateLimit({
  windowMs: config.rateLimitWindowMs, // 15 minutes default
  max: config.rateLimitMaxRequests, // 100 requests per window default
  message: 'Too many requests from this IP, please try again later',
  standardHeaders: true, // Return rate limit info in headers
  legacyHeaders: false,
  keyGenerator: generateKey,
  skip: skipRateLimit,
  handler: rateLimitHandler
  
  // Note: Uses default memory store (no store property needed)
});

/**
 * Strict rate limiter for sensitive endpoints
 */
export const strictRateLimitMiddleware = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 10, // 10 requests per window
  message: 'Too many requests to sensitive endpoint',
  standardHeaders: true,
  legacyHeaders: false,
  keyGenerator: generateKey,
  skip: skipRateLimit,
  handler: rateLimitHandler
});

/**
 * Daily points specific rate limiter
 */
export const dailyPointsRateLimitMiddleware = rateLimit({
  windowMs: 24 * 60 * 60 * 1000, // 24 hours
  max: config.rateLimitDailyPointsMax, // 5 requests per day default
  message: 'Daily points claim limit exceeded',
  standardHeaders: true,
  legacyHeaders: false,
  keyGenerator: (req: AuthenticatedRequest) => {
    // Use user ID for daily points (more restrictive)
    const userId = req.user?.id || req.ip;
    return `daily_points:${userId}`;
  },
  skip: skipRateLimit,
  handler: rateLimitHandler
});

/**
 * Task submission rate limiter
 */
export const taskSubmissionRateLimitMiddleware = rateLimit({
  windowMs: 60 * 1000, // 1 minute
  max: 5, // 5 task submissions per minute
  message: 'Too many task submissions, please wait',
  standardHeaders: true,
  legacyHeaders: false,
  keyGenerator: (req: AuthenticatedRequest) => {
    const userId = req.user?.id || req.ip;
    return `task_submission:${userId}`;
  },
  skip: skipRateLimit,
  handler: rateLimitHandler
});

/**
 * Admin operations rate limiter
 */
export const adminRateLimitMiddleware = rateLimit({
  windowMs: 60 * 1000, // 1 minute
  max: 30, // 30 admin operations per minute
  message: 'Too many admin operations, please wait',
  standardHeaders: true,
  legacyHeaders: false,
  keyGenerator: (req: AuthenticatedRequest) => {
    const userId = req.user?.id || req.ip;
    return `admin_ops:${userId}`;
  },
  skip: (req: AuthenticatedRequest) => {
    // Skip health checks
    if (req.path.startsWith('/health')) {
      return true;
    }
    // Don't skip for admin operations - they should be rate limited
    return false;
  },
  handler: rateLimitHandler
});

/**
 * Analytics endpoints rate limiter (more lenient)
 */
export const analyticsRateLimitMiddleware = rateLimit({
  windowMs: 60 * 1000, // 1 minute
  max: 60, // 60 analytics requests per minute
  message: 'Too many analytics requests',
  standardHeaders: true,
  legacyHeaders: false,
  keyGenerator: generateKey,
  skip: skipRateLimit,
  handler: rateLimitHandler
});

/**
 * File upload rate limiter
 */
export const uploadRateLimitMiddleware = rateLimit({
  windowMs: 60 * 1000, // 1 minute
  max: 10, // 10 uploads per minute
  message: 'Too many file uploads, please wait',
  standardHeaders: true,
  legacyHeaders: false,
  keyGenerator: generateKey,
  skip: skipRateLimit,
  handler: rateLimitHandler
});

/**
 * Dynamic rate limiter based on user permissions
 */
export const dynamicRateLimitMiddleware = (req: AuthenticatedRequest, res: Response, next: NextFunction): void => {
  // Determine rate limits based on user role/permissions
  let windowMs = config.rateLimitWindowMs;
  let maxRequests = config.rateLimitMaxRequests;

  if (req.user?.permissions) {
    if (req.user.permissions.includes('super_admin')) {
      maxRequests = maxRequests * 5; // 5x more requests for super admin
    } else if (req.user.permissions.includes('org_admin')) {
      maxRequests = maxRequests * 3; // 3x more for org admin
    } else if (req.user.permissions.includes('manager')) {
      maxRequests = maxRequests * 2; // 2x more for manager
    }
  }

  // Create dynamic rate limiter
  const dynamicLimiter = rateLimit({
    windowMs,
    max: maxRequests,
    message: `Rate limit exceeded (${maxRequests} requests per ${windowMs/1000/60} minutes)`,
    standardHeaders: true,
    legacyHeaders: false,
    keyGenerator: generateKey,
    skip: skipRateLimit,
    handler: rateLimitHandler
  });

  dynamicLimiter(req, res, next);
};

/**
 * Rate limit configuration utility
 */
export const RateLimitConfig = {
  // Get current rate limit info for a user
  getUserRateLimit: (req: AuthenticatedRequest) => {
    const isAuthenticated = !!req.user;
    const userType = req.user?.permissions?.includes('super_admin') ? 'super_admin' :
                    req.user?.permissions?.includes('org_admin') ? 'org_admin' :
                    req.user?.permissions?.includes('manager') ? 'manager' : 'member';
    
    const multiplier = userType === 'super_admin' ? 5 :
                      userType === 'org_admin' ? 3 :
                      userType === 'manager' ? 2 : 1;

    return {
      isAuthenticated,
      userType,
      windowMs: config.rateLimitWindowMs,
      maxRequests: config.rateLimitMaxRequests * multiplier,
      dailyPointsMax: config.rateLimitDailyPointsMax
    };
  },

  // Create custom rate limiter
  createCustomRateLimiter: (options: {
    windowMs: number;
    max: number;
    message: string;
    skipFunction?: (req: AuthenticatedRequest) => boolean;
  }) => {
    return rateLimit({
      windowMs: options.windowMs,
      max: options.max,
      message: options.message,
      standardHeaders: true,
      legacyHeaders: false,
      keyGenerator: generateKey,
      skip: options.skipFunction || skipRateLimit,
      handler: rateLimitHandler
    });
  }
};

/**
 * Rate limit monitoring utility
 */
export const RateLimitMonitor = {
  // Log rate limit statistics
  logStats: () => {
    // This would integrate with Redis or other store to get stats
    logger.info('Rate limit monitoring not yet implemented');
  },

  // Reset rate limits for a user (admin function)
  resetUserLimits: async (userId: string) => {
    // This would reset all rate limits for a specific user
    logger.info(`Rate limit reset requested for user: ${userId}`);
    // Implementation would depend on the store (Redis, etc.)
  },

  // Get current rate limit status for a user
  getUserStatus: async (userId: string) => {
    // This would return current rate limit status
    return {
      userId,
      currentRequests: 0,
      maxRequests: config.rateLimitMaxRequests,
      resetTime: new Date(Date.now() + config.rateLimitWindowMs)
    };
  }
};

export default rateLimitMiddleware;