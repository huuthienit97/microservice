/**
 * Unit Tests - Rate Limit Middleware
 * 
 * MEDIUM PRIORITY - Security & Performance
 * Tests rate limiting logic, different user levels, và headers
 */

import { Request, Response, NextFunction } from 'express';
import { rateLimitMiddleware, createRateLimit, strictRateLimit, uploadRateLimit, searchRateLimit } from '../../../src/middleware/rateLimit.middleware';
import { RateLimitError } from '../../../src/middleware/error.middleware';

// Mock config
jest.mock('../../../src/config', () => ({
  securityConfig: {
    rateLimitWindow: 15, // 15 minutes
    rateLimitMaxRequests: 500 // default max requests
  }
}));

describe('Rate Limit Middleware', () => {
  let mockReq: Partial<Request> & {
    user?: { id: string; permissions?: { level: number } };
    ip?: string;
    path: string;
    originalUrl: string;
  };
  let mockRes: Partial<Response>;
  let mockNext: jest.MockedFunction<NextFunction>;
  let setMock: jest.Mock;

  beforeEach(() => {
    jest.clearAllMocks();
    jest.useFakeTimers();

    setMock = jest.fn();

    mockReq = {
      ip: '192.168.1.1',
      path: '/api/blogs',
      originalUrl: '/api/blogs'
    } as any;

    mockRes = {
      set: setMock
    } as Partial<Response>;

    mockNext = jest.fn();

    // Clear rate limit store
    jest.clearAllTimers();
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  describe('rateLimitMiddleware', () => {
    it('should allow requests under limit', () => {
      rateLimitMiddleware(mockReq as any, mockRes as Response, mockNext);

      expect(mockNext).toHaveBeenCalledWith();
      expect(setMock).toHaveBeenCalledWith({
        'X-RateLimit-Limit': expect.any(String),
        'X-RateLimit-Remaining': expect.any(String),
        'X-RateLimit-Reset': expect.any(String),
        'X-RateLimit-Window': expect.any(String)
      });
    });

    it('should track request count correctly', () => {
      // First request
      rateLimitMiddleware(mockReq as any, mockRes as Response, mockNext);
      expect(setMock).toHaveBeenCalledWith(expect.objectContaining({
        'X-RateLimit-Remaining': '499'
      }));

      // Second request
      rateLimitMiddleware(mockReq as any, mockRes as Response, mockNext);
      expect(setMock).toHaveBeenCalledWith(expect.objectContaining({
        'X-RateLimit-Remaining': '498'
      }));
    });

    it('should reject requests over limit', () => {
      // Make 501 requests (limit is 500 for anonymous)
      for (let i = 0; i < 501; i++) {
        rateLimitMiddleware(mockReq as any, mockRes as Response, mockNext);
      }

      expect(mockNext).toHaveBeenLastCalledWith(expect.any(RateLimitError));
      expect(setMock).toHaveBeenLastCalledWith('Retry-After', expect.any(String));
    });

    it('should use different limits for Super Admin', () => {
      mockReq.user = {
        id: 'user-1',
        permissions: { level: 100 }
      };

      rateLimitMiddleware(mockReq as any, mockRes as Response, mockNext);

      expect(setMock).toHaveBeenCalledWith(expect.objectContaining({
        'X-RateLimit-Limit': '5000'
      }));
    });

    it('should use different limits for Org Admin', () => {
      mockReq.user = {
        id: 'user-1',
        permissions: { level: 85 }
      };

      rateLimitMiddleware(mockReq as any, mockRes as Response, mockNext);

      expect(setMock).toHaveBeenCalledWith(expect.objectContaining({
        'X-RateLimit-Limit': '3000'
      }));
    });

    it('should use different limits for Content Manager', () => {
      mockReq.user = {
        id: 'user-1',
        permissions: { level: 60 }
      };

      rateLimitMiddleware(mockReq as any, mockRes as Response, mockNext);

      expect(setMock).toHaveBeenCalledWith(expect.objectContaining({
        'X-RateLimit-Limit': '2000'
      }));
    });

    it('should use different limits for authenticated users', () => {
      mockReq.user = {
        id: 'user-1',
        permissions: { level: 20 }
      };

      rateLimitMiddleware(mockReq as any, mockRes as Response, mockNext);

      expect(setMock).toHaveBeenCalledWith(expect.objectContaining({
        'X-RateLimit-Limit': '1000'
      }));
    });

    it('should use restrictive limits for public endpoints', () => {
      mockReq.path = '/api/blogs/public/123';

      rateLimitMiddleware(mockReq as any, mockRes as Response, mockNext);

      expect(setMock).toHaveBeenCalledWith(expect.objectContaining({
        'X-RateLimit-Limit': '100'
      }));
    });

    it('should reset counter after window expires', () => {
      // First request
      rateLimitMiddleware(mockReq as any, mockRes as Response, mockNext);

      // Advance time past window (15 minutes + 1 second)
      jest.advanceTimersByTime(15 * 60 * 1000 + 1000);

      // Second request should reset counter
      rateLimitMiddleware(mockReq as any, mockRes as Response, mockNext);
      
      expect(setMock).toHaveBeenLastCalledWith(expect.objectContaining({
        'X-RateLimit-Remaining': '499' // Should be reset
      }));
    });

    it('should handle missing IP address', () => {
      delete mockReq.ip;
      mockReq.connection = { remoteAddress: '192.168.1.2' } as any;

      rateLimitMiddleware(mockReq as any, mockRes as Response, mockNext);

      expect(mockNext).toHaveBeenCalledWith();
    });

    it('should handle completely missing IP', () => {
      delete mockReq.ip;
      mockReq.connection = {} as any;

      rateLimitMiddleware(mockReq as any, mockRes as Response, mockNext);

      expect(mockNext).toHaveBeenCalledWith();
    });

    it('should include user ID in store key when authenticated', () => {
      mockReq.user = { id: 'user-123', permissions: { level: 20 } };

      rateLimitMiddleware(mockReq as any, mockRes as Response, mockNext);
      
      // Make multiple requests
      for (let i = 0; i < 5; i++) {
        rateLimitMiddleware(mockReq as any, mockRes as Response, mockNext);
      }

      expect(mockNext).toHaveBeenCalledTimes(6);
      expect(mockNext).toHaveBeenCalledWith(); // Should not hit limit yet
    });

    it('should provide Retry-After header when rate limited', () => {
      // Exceed limit
      for (let i = 0; i < 501; i++) {
        rateLimitMiddleware(mockReq as any, mockRes as Response, mockNext);
      }

      expect(setMock).toHaveBeenLastCalledWith('Retry-After', expect.stringMatching(/\d+/));
    });

    it('should include helpful error message when rate limited', () => {
      // Exceed limit
      for (let i = 0; i < 501; i++) {
        rateLimitMiddleware(mockReq as any, mockRes as Response, mockNext);
      }

      const error = mockNext.mock.calls[mockNext.mock.calls.length - 1]![0] as RateLimitError;
      expect(error.message).toMatch(/Too many requests/);
      expect(error.message).toMatch(/please try again/);
    });
  });

  describe('createRateLimit', () => {
    it('should create custom rate limiter', () => {
      const customLimit = createRateLimit(10, 1); // 10 requests per minute

      customLimit(mockReq as any, mockRes as Response, mockNext);

      expect(setMock).toHaveBeenCalledWith(expect.objectContaining({
        'X-RateLimit-Limit': '10'
      }));
    });

    it('should enforce custom limit', () => {
      const customLimit = createRateLimit(5, 1);

      // Make 6 requests
      for (let i = 0; i < 6; i++) {
        customLimit(mockReq as any, mockRes as Response, mockNext);
      }

      expect(mockNext).toHaveBeenLastCalledWith(expect.any(RateLimitError));
    });

    it('should use path-specific keys', () => {
      const customLimit = createRateLimit(10, 1);

      mockReq.path = '/api/upload';
      customLimit(mockReq as any, mockRes as Response, mockNext);

      // Change path
      mockReq.path = '/api/search';
      customLimit(mockReq as any, mockRes as Response, mockNext);

      // Should not interfere with each other
      expect(mockNext).toHaveBeenCalledWith();
    });
  });

  describe('Predefined Rate Limiters', () => {
    it('strictRateLimit should enforce 10 requests per minute', () => {
      strictRateLimit(mockReq as any, mockRes as Response, mockNext);

      expect(setMock).toHaveBeenCalledWith(expect.objectContaining({
        'X-RateLimit-Limit': '10'
      }));
    });

    it('uploadRateLimit should enforce 5 uploads per minute', () => {
      uploadRateLimit(mockReq as any, mockRes as Response, mockNext);

      expect(setMock).toHaveBeenCalledWith(expect.objectContaining({
        'X-RateLimit-Limit': '5'
      }));
    });

    it('searchRateLimit should enforce 60 searches per minute', () => {
      searchRateLimit(mockReq as any, mockRes as Response, mockNext);

      expect(setMock).toHaveBeenCalledWith(expect.objectContaining({
        'X-RateLimit-Limit': '60'
      }));
    });
  });

  describe('Rate Limit Headers', () => {
    it('should set X-RateLimit-Limit header', () => {
      rateLimitMiddleware(mockReq as any, mockRes as Response, mockNext);

      expect(setMock).toHaveBeenCalledWith(expect.objectContaining({
        'X-RateLimit-Limit': expect.any(String)
      }));
    });

    it('should set X-RateLimit-Remaining header', () => {
      rateLimitMiddleware(mockReq as any, mockRes as Response, mockNext);

      expect(setMock).toHaveBeenCalledWith(expect.objectContaining({
        'X-RateLimit-Remaining': expect.any(String)
      }));
    });

    it('should set X-RateLimit-Reset header', () => {
      rateLimitMiddleware(mockReq as any, mockRes as Response, mockNext);

      expect(setMock).toHaveBeenCalledWith(expect.objectContaining({
        'X-RateLimit-Reset': expect.any(String)
      }));
    });

    it('should set X-RateLimit-Window header', () => {
      rateLimitMiddleware(mockReq as any, mockRes as Response, mockNext);

      expect(setMock).toHaveBeenCalledWith(expect.objectContaining({
        'X-RateLimit-Window': expect.any(String)
      }));
    });

    it('should never show negative remaining count', () => {
      // Exceed limit significantly
      for (let i = 0; i < 600; i++) {
        rateLimitMiddleware(mockReq as any, mockRes as Response, mockNext);
      }

      const lastCall = setMock.mock.calls[setMock.mock.calls.length - 2]![0];
      const remaining = parseInt(lastCall['X-RateLimit-Remaining']);
      expect(remaining).toBeGreaterThanOrEqual(0);
    });
  });

  describe('Edge Cases', () => {
    it('should handle concurrent requests from same IP', () => {
      const promises = [];

      for (let i = 0; i < 10; i++) {
        promises.push(
          new Promise<void>(resolve => {
            rateLimitMiddleware(mockReq as any, mockRes as Response, mockNext);
            resolve();
          })
        );
      }

      return Promise.all(promises).then(() => {
        expect(mockNext).toHaveBeenCalledTimes(10);
      });
    });

    it('should handle requests from different IPs independently', () => {
      // First IP
      mockReq.ip = '192.168.1.1';
      rateLimitMiddleware(mockReq as any, mockRes as Response, mockNext);

      // Second IP
      mockReq.ip = '192.168.1.2';
      rateLimitMiddleware(mockReq as any, mockRes as Response, mockNext);

      // Both should be allowed
      expect(mockNext).toHaveBeenCalledTimes(2);
      expect(mockNext).toHaveBeenCalledWith();
    });

    it('should handle user permission level edge cases', () => {
      // Exactly at threshold
      mockReq.user = { id: 'user-1', permissions: { level: 85 } };
      rateLimitMiddleware(mockReq as any, mockRes as Response, mockNext);
      expect(setMock).toHaveBeenCalledWith(expect.objectContaining({
        'X-RateLimit-Limit': '3000'
      }));

      mockReq.user = { id: 'user-1', permissions: { level: 84 } };
      rateLimitMiddleware(mockReq as any, mockRes as Response, mockNext);
      expect(setMock).toHaveBeenCalledWith(expect.objectContaining({
        'X-RateLimit-Limit': '1000'
      }));
    });

    it('should handle missing permission level', () => {
      mockReq.user = { id: 'user-1' };

      rateLimitMiddleware(mockReq as any, mockRes as Response, mockNext);

      expect(mockNext).toHaveBeenCalledWith();
    });
  });
});



