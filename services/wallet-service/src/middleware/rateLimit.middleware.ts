import rateLimit from 'express-rate-limit';
import { Request, Response, NextFunction } from 'express';
import { config } from '../config';
import { logger } from '../utils/logger';

/**
 * Rate Limiting Middleware
 * Protects API endpoints from abuse and implements fair usage policies
 */

/**
 * Default rate limiter for general API endpoints
 */
export const rateLimitMiddleware = rateLimit({
  windowMs: config.security.rateLimitWindowMs, // 1 hour
  max: config.security.rateLimitMaxRequests, // 1000 requests per hour
  message: {
    success: false,
    error: {
      code: 'RATE_LIMIT_EXCEEDED',
      message: 'Too many requests from this IP, please try again later',
      retryAfter: Math.ceil(config.security.rateLimitWindowMs / 1000)
    },
    timestamp: new Date().toISOString()
  },
  standardHeaders: true, // Include rate limit headers
  legacyHeaders: false,
  keyGenerator: (req: Request) => {
    // Use user ID if authenticated, otherwise IP address
    const userId = (req as any).user?.userId || (req as any).user?.id;
    return userId || req.ip;
  },
  handler: (req: Request, res: Response, next: NextFunction) => {
    const userId = (req as any).user?.userId || (req as any).user?.id;
    
    logger.warn('Rate limit exceeded', {
      ip: req.ip,
      userId,
      endpoint: req.originalUrl,
      method: req.method,
      userAgent: req.get('User-Agent'),
      category: 'RATE_LIMIT'
    });

    res.status(429).json({
      success: false,
      error: {
        code: 'RATE_LIMIT_EXCEEDED',
        message: 'Too many requests from this IP, please try again later',
        retryAfter: Math.ceil(config.security.rateLimitWindowMs / 1000)
      },
      timestamp: new Date().toISOString()
    });
  }
});

/**
 * Strict rate limiter for write operations (transactions, payments)
 */
export const strictRateLimitMiddleware = rateLimit({
  windowMs: config.security.rateLimitWindowMs, // 1 hour
  max: 100, // 100 write operations per hour
  message: {
    success: false,
    error: {
      code: 'WRITE_RATE_LIMIT_EXCEEDED',
      message: 'Too many write operations from this user, please try again later',
      retryAfter: Math.ceil(config.security.rateLimitWindowMs / 1000)
    },
    timestamp: new Date().toISOString()
  },
  keyGenerator: (req: Request) => {
    const userId = (req as any).user?.userId || (req as any).user?.id;
    return `write:${userId || req.ip}`;
  },
  handler: (req: Request, res: Response, next: NextFunction) => {
    const userId = (req as any).user?.userId || (req as any).user?.id;
    
    logger.error('Write operation rate limit exceeded', {
      ip: req.ip,
      userId,
      endpoint: req.originalUrl,
      method: req.method,
      userAgent: req.get('User-Agent'),
      category: 'SECURITY'
    });

    res.status(429).json({
      success: false,
      error: {
        code: 'WRITE_RATE_LIMIT_EXCEEDED',
        message: 'Too many write operations from this user, please try again later',
        retryAfter: Math.ceil(config.security.rateLimitWindowMs / 1000)
      },
      timestamp: new Date().toISOString()
    });
  }
});

/**
 * Very strict rate limiter for high-value transactions
 */
export const highValueTransactionRateLimit = rateLimit({
  windowMs: config.security.rateLimitWindowMs, // 1 hour
  max: 10, // 10 high-value transactions per hour
  message: {
    success: false,
    error: {
      code: 'HIGH_VALUE_RATE_LIMIT_EXCEEDED',
      message: 'Too many high-value transactions, please try again later or contact support',
      retryAfter: Math.ceil(config.security.rateLimitWindowMs / 1000),
      support: 'For assistance with high-value transactions, please contact our support team'
    },
    timestamp: new Date().toISOString()
  },
  keyGenerator: (req: Request) => {
    const userId = (req as any).user?.userId || (req as any).user?.id;
    return `high_value:${userId || req.ip}`;
  },
  handler: (req: Request, res: Response, next: NextFunction) => {
    const userId = (req as any).user?.userId || (req as any).user?.id;
    
    logger.error('High-value transaction rate limit exceeded', {
      ip: req.ip,
      userId,
      endpoint: req.originalUrl,
      method: req.method,
      amount: req.body?.amount,
      currency: req.body?.currency,
      userAgent: req.get('User-Agent'),
      category: 'SECURITY'
    });

    // Additional security alert for high-value transaction abuse
    logger.error('Security Alert - High-value transaction abuse detected', {
      userId,
      ip: req.ip,
      userAgent: req.get('User-Agent'),
      endpoint: req.originalUrl,
      category: 'SECURITY_ALERT'
    });

    res.status(429).json({
      success: false,
      error: {
        code: 'HIGH_VALUE_RATE_LIMIT_EXCEEDED',
        message: 'Too many high-value transactions, please try again later or contact support',
        retryAfter: Math.ceil(config.security.rateLimitWindowMs / 1000),
        support: 'For assistance with high-value transactions, please contact our support team'
      },
      timestamp: new Date().toISOString()
    });
  }
});

/**
 * Relaxed rate limiter for read operations
 */
export const readOnlyRateLimit = rateLimit({
  windowMs: config.security.rateLimitWindowMs, // 1 hour
  max: 2000, // 2000 read operations per hour
  message: {
    success: false,
    error: {
      code: 'READ_RATE_LIMIT_EXCEEDED',
      message: 'Too many read requests, please try again later',
      retryAfter: Math.ceil(config.security.rateLimitWindowMs / 1000)
    },
    timestamp: new Date().toISOString()
  },
  keyGenerator: (req: Request) => {
    const userId = (req as any).user?.userId || (req as any).user?.id;
    return `read:${userId || req.ip}`;
  }
});

/**
 * Admin operations rate limiter
 */
export const adminRateLimit = rateLimit({
  windowMs: config.security.rateLimitWindowMs, // 1 hour
  max: 500, // 500 admin operations per hour
  message: {
    success: false,
    error: {
      code: 'ADMIN_RATE_LIMIT_EXCEEDED',
      message: 'Too many administrative operations, please try again later',
      retryAfter: Math.ceil(config.security.rateLimitWindowMs / 1000)
    },
    timestamp: new Date().toISOString()
  },
  keyGenerator: (req: Request) => {
    const userId = (req as any).user?.userId || (req as any).user?.id;
    return `admin:${userId || req.ip}`;
  },
  handler: (req: Request, res: Response, next: NextFunction) => {
    const userId = (req as any).user?.userId || (req as any).user?.id;
    
    logger.warn('Admin rate limit exceeded', {
      ip: req.ip,
      userId,
      endpoint: req.originalUrl,
      method: req.method,
      userAgent: req.get('User-Agent'),
      category: 'ADMIN_SECURITY'
    });

    res.status(429).json({
      success: false,
      error: {
        code: 'ADMIN_RATE_LIMIT_EXCEEDED',
        message: 'Too many administrative operations, please try again later',
        retryAfter: Math.ceil(config.security.rateLimitWindowMs / 1000)
      },
      timestamp: new Date().toISOString()
    });
  }
});

/**
 * Dynamic rate limiter based on transaction amount
 */
export const createDynamicRateLimit = (baseLimit: number = 100) => {
  return rateLimit({
    windowMs: config.security.rateLimitWindowMs,
    max: (req: Request) => {
      const amount = parseFloat(req.body?.amount || '0');
      
      // Reduce limit for higher amounts
      if (amount > 10000) return Math.floor(baseLimit * 0.1); // 90% reduction
      if (amount > 5000) return Math.floor(baseLimit * 0.2);  // 80% reduction
      if (amount > 1000) return Math.floor(baseLimit * 0.5);  // 50% reduction
      
      return baseLimit;
    },
    message: (req: Request) => {
      const amount = parseFloat(req.body?.amount || '0');
      return {
        success: false,
        error: {
          code: 'DYNAMIC_RATE_LIMIT_EXCEEDED',
          message: `Rate limit exceeded for transaction amount ${amount}`,
          retryAfter: Math.ceil(config.security.rateLimitWindowMs / 1000)
        },
        timestamp: new Date().toISOString()
      };
    },
    keyGenerator: (req: Request) => {
      const userId = (req as any).user?.userId || (req as any).user?.id;
      const amount = parseFloat(req.body?.amount || '0');
      return `dynamic:${userId || req.ip}:${amount > 1000 ? 'high' : 'normal'}`;
    }
  });
};

/**
 * IP-based rate limiter for unauthenticated requests
 */
export const ipRateLimit = rateLimit({
  windowMs: config.security.rateLimitWindowMs,
  max: 50, // 50 requests per hour for unauthenticated requests
  message: {
    success: false,
    error: {
      code: 'IP_RATE_LIMIT_EXCEEDED',
      message: 'Too many requests from this IP address, please authenticate or try again later',
      retryAfter: Math.ceil(config.security.rateLimitWindowMs / 1000)
    },
    timestamp: new Date().toISOString()
  },
  keyGenerator: (req: Request) => req.ip,
  skip: (req: Request) => {
    // Skip if user is authenticated
    return !!(req as any).user;
  }
});

/**
 * Rate limit configuration for different endpoint types
 */
export const rateLimitConfig = {
  // Health and info endpoints - very permissive
  health: rateLimit({
    windowMs: 60 * 1000, // 1 minute
    max: 60, // 60 requests per minute
    standardHeaders: true,
    legacyHeaders: false
  }),

  // Authentication endpoints - moderate
  auth: rateLimit({
    windowMs: 15 * 60 * 1000, // 15 minutes
    max: 5, // 5 attempts per 15 minutes
    message: {
      success: false,
      error: {
        code: 'AUTH_RATE_LIMIT_EXCEEDED',
        message: 'Too many authentication attempts, please try again later',
        retryAfter: 15 * 60
      },
      timestamp: new Date().toISOString()
    }
  }),

  // Payment method operations - strict
  paymentMethods: rateLimit({
    windowMs: config.security.rateLimitWindowMs,
    max: 20, // 20 payment method operations per hour
    keyGenerator: (req: Request) => {
      const userId = (req as any).user?.userId || (req as any).user?.id;
      return `payment_methods:${userId || req.ip}`;
    }
  })
};

/**
 * Middleware to apply rate limiting based on endpoint type
 */
export const applyRateLimit = (type: keyof typeof rateLimitConfig) => {
  return rateLimitConfig[type];
};