/**
 * Unit Tests - Not Found Middleware
 * 
 * MEDIUM PRIORITY - Error Handling
 * Tests 404 handler cho non-existent routes
 */

import { Request, Response, NextFunction } from 'express';
import { notFoundHandler } from '../../../src/middleware/notFound.middleware';
import { NotFoundError } from '../../../src/middleware/error.middleware';

describe('Not Found Middleware', () => {
  let mockReq: Partial<Request>;
  let mockRes: Partial<Response>;
  let mockNext: jest.MockedFunction<NextFunction>;

  beforeEach(() => {
    mockReq = {
      originalUrl: '/api/non-existent-route',
      method: 'GET',
      path: '/api/non-existent-route'
    };

    mockRes = {};

    mockNext = jest.fn();
  });

  describe('notFoundHandler', () => {
    it('should call next with NotFoundError', () => {
      notFoundHandler(mockReq as Request, mockRes as Response, mockNext);

      expect(mockNext).toHaveBeenCalledTimes(1);
      expect(mockNext).toHaveBeenCalledWith(expect.any(NotFoundError));
    });

    it('should include route in error message', () => {
      mockReq.originalUrl = '/api/blogs/invalid-id';

      notFoundHandler(mockReq as Request, mockRes as Response, mockNext);

      const error = mockNext.mock.calls[0]![0] as NotFoundError;
      expect(error.message).toContain('/api/blogs/invalid-id');
    });

    it('should have descriptive error message', () => {
      notFoundHandler(mockReq as Request, mockRes as Response, mockNext);

      const error = mockNext.mock.calls[0]![0] as NotFoundError;
      expect(error.message).toMatch(/not found/i);
      expect(error.message).toContain('on this server');
    });

    it('should handle different routes', () => {
      const routes = [
        '/api/blogs/123',
        '/api/categories/invalid',
        '/api/comments/xyz',
        '/api/media/abc',
        '/nonexistent'
      ];

      routes.forEach(route => {
        mockReq.originalUrl = route;
        mockNext.mockClear();

        notFoundHandler(mockReq as Request, mockRes as Response, mockNext);

        const error = mockNext.mock.calls[0]![0] as NotFoundError;
        expect(error.message).toContain(route);
      });
    });

    it('should handle root path', () => {
      mockReq.originalUrl = '/';

      notFoundHandler(mockReq as Request, mockRes as Response, mockNext);

      const error = mockNext.mock.calls[0]![0] as NotFoundError;
      expect(error.message).toContain('/');
    });

    it('should handle paths with query parameters', () => {
      mockReq.originalUrl = '/api/blogs?page=1&limit=10';

      notFoundHandler(mockReq as Request, mockRes as Response, mockNext);

      const error = mockNext.mock.calls[0]![0] as NotFoundError;
      expect(error.message).toContain('/api/blogs?page=1&limit=10');
    });

    it('should handle paths with special characters', () => {
      mockReq.originalUrl = '/api/blogs/test%20blog';

      notFoundHandler(mockReq as Request, mockRes as Response, mockNext);

      const error = mockNext.mock.calls[0]![0] as NotFoundError;
      expect(error.message).toContain('/api/blogs/test%20blog');
    });

    it('should handle very long URLs', () => {
      const longUrl = '/api/' + 'a'.repeat(1000);
      mockReq.originalUrl = longUrl;

      notFoundHandler(mockReq as Request, mockRes as Response, mockNext);

      const error = mockNext.mock.calls[0]![0] as NotFoundError;
      expect(error.message).toContain(longUrl);
    });

    it('should not call response methods directly', () => {
      const sendMock = jest.fn();
      const statusMock = jest.fn();
      const jsonMock = jest.fn();

      mockRes.send = sendMock;
      mockRes.status = statusMock;
      mockRes.json = jsonMock;

      notFoundHandler(mockReq as Request, mockRes as Response, mockNext);

      expect(sendMock).not.toHaveBeenCalled();
      expect(statusMock).not.toHaveBeenCalled();
      expect(jsonMock).not.toHaveBeenCalled();
    });

    it('should work with different HTTP methods', () => {
      const methods = ['GET', 'POST', 'PUT', 'DELETE', 'PATCH'];

      methods.forEach(method => {
        mockReq.method = method;
        mockNext.mockClear();

        notFoundHandler(mockReq as Request, mockRes as Response, mockNext);

        expect(mockNext).toHaveBeenCalledWith(expect.any(NotFoundError));
      });
    });

    it('should handle missing originalUrl gracefully', () => {
      delete mockReq.originalUrl;

      // Should not throw
      expect(() => {
        notFoundHandler(mockReq as Request, mockRes as Response, mockNext);
      }).not.toThrow();

      expect(mockNext).toHaveBeenCalled();
    });

    it('should pass error to next middleware only once', () => {
      notFoundHandler(mockReq as Request, mockRes as Response, mockNext);

      expect(mockNext).toHaveBeenCalledTimes(1);
    });

    it('should create new error instance for each call', () => {
      notFoundHandler(mockReq as Request, mockRes as Response, mockNext);
      const error1 = mockNext.mock.calls[0]![0];

      mockNext.mockClear();

      notFoundHandler(mockReq as Request, mockRes as Response, mockNext);
      const error2 = mockNext.mock.calls[0]![0];

      expect(error1).not.toBe(error2);
    });
  });

  describe('Integration with Error Handler', () => {
    it('should be compatible with error middleware', () => {
      notFoundHandler(mockReq as Request, mockRes as Response, mockNext);

      const error = mockNext.mock.calls[0]![0] as NotFoundError;

      // NotFoundError should have expected properties
      expect(error).toHaveProperty('message');
      expect(error).toHaveProperty('statusCode');
      expect(error).toHaveProperty('isOperationalError');
    });

    it('should pass operational error', () => {
      notFoundHandler(mockReq as Request, mockRes as Response, mockNext);

      const error = mockNext.mock.calls[0]![0] as NotFoundError;
      expect(error.isOperationalError).toBe(true);
    });

    it('should have 404 status code', () => {
      notFoundHandler(mockReq as Request, mockRes as Response, mockNext);

      const error = mockNext.mock.calls[0]![0] as NotFoundError;
      expect(error.statusCode).toBe(404);
    });
  });

  describe('Edge Cases', () => {
    it('should handle empty string URL', () => {
      mockReq.originalUrl = '';

      notFoundHandler(mockReq as Request, mockRes as Response, mockNext);

      expect(mockNext).toHaveBeenCalledWith(expect.any(NotFoundError));
    });

    it('should handle URL with only slashes', () => {
      mockReq.originalUrl = '///';

      notFoundHandler(mockReq as Request, mockRes as Response, mockNext);

      const error = mockNext.mock.calls[0]![0] as NotFoundError;
      expect(error.message).toContain('///');
    });

    it('should handle URL with hash', () => {
      mockReq.originalUrl = '/api/blogs#section';

      notFoundHandler(mockReq as Request, mockRes as Response, mockNext);

      const error = mockNext.mock.calls[0]![0] as NotFoundError;
      expect(error.message).toContain('/api/blogs#section');
    });

    it('should handle URL with encoded characters', () => {
      mockReq.originalUrl = '/api/blogs/%E2%9C%93';

      notFoundHandler(mockReq as Request, mockRes as Response, mockNext);

      const error = mockNext.mock.calls[0]![0] as NotFoundError;
      expect(error.message).toContain('%E2%9C%93');
    });

    it('should not modify request object', () => {
      const originalReq = { ...mockReq };

      notFoundHandler(mockReq as Request, mockRes as Response, mockNext);

      expect(mockReq).toEqual(originalReq);
    });

    it('should not modify response object', () => {
      const originalRes = { ...mockRes };

      notFoundHandler(mockReq as Request, mockRes as Response, mockNext);

      expect(mockRes).toEqual(originalRes);
    });
  });
});



