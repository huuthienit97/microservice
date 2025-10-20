/**
 * Unit Tests - Error Middleware
 * 
 * HIGH PRIORITY - Error Handling
 * Tests error conversion, formatting, và development vs production modes
 */

import { Request, Response, NextFunction } from 'express';
import { Prisma } from '@prisma/client';
import {
  errorHandler,
  ValidationError,
  AuthenticationError,
  AuthorizationError,
  NotFoundError,
  ConflictError,
  RateLimitError,
  ServiceUnavailableError,
  catchAsync
} from '../../../src/middleware/error.middleware';
import { AppError } from '../../../src/utils/AppError';

describe('Error Middleware', () => {
  let mockReq: Partial<Request>;
  let mockRes: Partial<Response>;
  let mockNext: NextFunction;
  let mockJson: jest.Mock;
  let mockStatus: jest.Mock;

  beforeEach(() => {
    jest.clearAllMocks();

    mockJson = jest.fn();
    mockStatus = jest.fn().mockReturnThis();

    mockReq = {
      originalUrl: '/api/test',
      method: 'GET'
    };

    mockRes = {
      status: mockStatus,
      json: mockJson
    };

    mockNext = jest.fn();
  });

  describe('Custom Error Classes', () => {
    it('should create ValidationError với correct properties', () => {
      const error = new ValidationError('Invalid data', { field: 'email' });

      expect(error).toBeInstanceOf(AppError);
      expect(error.statusCode).toBe(400);
      expect(error.code).toBe('VALIDATION_ERROR');
      expect(error.details).toEqual({ field: 'email' });
    });

    it('should create AuthenticationError', () => {
      const error = new AuthenticationError();

      expect(error.statusCode).toBe(401);
      expect(error.code).toBe('AUTHENTICATION_REQUIRED');
      expect(error.message).toBe('Authentication required');
    });

    it('should create AuthorizationError', () => {
      const error = new AuthorizationError();

      expect(error.statusCode).toBe(403);
      expect(error.code).toBe('INSUFFICIENT_PERMISSIONS');
    });

    it('should create NotFoundError', () => {
      const error = new NotFoundError('Blog');

      expect(error.statusCode).toBe(404);
      expect(error.message).toBe('Blog not found');
    });

    it('should create ConflictError', () => {
      const error = new ConflictError('Slug already exists');

      expect(error.statusCode).toBe(409);
      expect(error.code).toBe('RESOURCE_CONFLICT');
    });

    it('should create RateLimitError', () => {
      const error = new RateLimitError();

      expect(error.statusCode).toBe(429);
      expect(error.code).toBe('RATE_LIMIT_EXCEEDED');
    });

    it('should create ServiceUnavailableError', () => {
      const error = new ServiceUnavailableError();

      expect(error.statusCode).toBe(503);
      expect(error.code).toBe('SERVICE_UNAVAILABLE');
    });
  });

  describe('errorHandler - AppError', () => {
    it('should handle AppError correctly in development', () => {
      const originalEnv = process.env.NODE_ENV;
      process.env.NODE_ENV = 'development';
      
      const error = new AppError('Test error', 400, true, 'TEST_ERROR');

      errorHandler(error, mockReq as Request, mockRes as Response, mockNext);

      expect(mockStatus).toHaveBeenCalledWith(400);
      expect(mockJson).toHaveBeenCalledWith({
        success: false,
        error: expect.objectContaining({
          code: 'TEST_ERROR',
          message: 'Test error',
          timestamp: expect.any(String),
          path: '/api/test',
          stack: expect.any(String)
        })
      });

      process.env.NODE_ENV = originalEnv;
    });

    it('should handle AppError in production (operational)', () => {
      const originalEnv = process.env.NODE_ENV;
      process.env.NODE_ENV = 'production';
      
      const error = new AppError('Operational error', 400, true, 'OPERATIONAL');

      errorHandler(error, mockReq as Request, mockRes as Response, mockNext);

      expect(mockStatus).toHaveBeenCalledWith(400);
      expect(mockJson).toHaveBeenCalledWith({
        success: false,
        error: expect.objectContaining({
          code: 'OPERATIONAL',
          message: 'Operational error',
          timestamp: expect.any(String),
          path: '/api/test'
        })
      });

      // Should NOT include stack in production
      const jsonCall = mockJson.mock.calls[0][0];
      expect(jsonCall.error.stack).toBeUndefined();

      process.env.NODE_ENV = originalEnv;
    });

    it('should hide non-operational errors in production', () => {
      const originalEnv = process.env.NODE_ENV;
      process.env.NODE_ENV = 'production';
      const consoleErrorSpy = jest.spyOn(console, 'error').mockImplementation();
      
      const error = new AppError('Programming error', 500, false, 'PROGRAMMING_ERROR');

      errorHandler(error, mockReq as Request, mockRes as Response, mockNext);

      expect(mockStatus).toHaveBeenCalledWith(500);
      expect(mockJson).toHaveBeenCalledWith({
        success: false,
        error: expect.objectContaining({
          code: 'INTERNAL_SERVER_ERROR',
          message: 'Something went wrong!'
        })
      });

      consoleErrorSpy.mockRestore();
      process.env.NODE_ENV = originalEnv;
    });
  });

  describe('errorHandler - Prisma Errors', () => {
    it('should handle P2002 (unique constraint violation)', () => {
      const consoleErrorSpy = jest.spyOn(console, 'error').mockImplementation();
      
      const error = new Prisma.PrismaClientKnownRequestError('Unique constraint failed', {
        code: 'P2002',
        clientVersion: '5.0.0',
        meta: { target: ['email'] }
      });

      errorHandler(error, mockReq as Request, mockRes as Response, mockNext);

      expect(mockStatus).toHaveBeenCalledWith(409);
      expect(mockJson).toHaveBeenCalledWith(
        expect.objectContaining({
          success: false,
          error: expect.objectContaining({
            code: 'RESOURCE_CONFLICT'
          })
        })
      );

      consoleErrorSpy.mockRestore();
    });

    it('should handle P2025 (record not found)', () => {
      const consoleErrorSpy = jest.spyOn(console, 'error').mockImplementation();
      
      const error = new Prisma.PrismaClientKnownRequestError('Record not found', {
        code: 'P2025',
        clientVersion: '5.0.0'
      });

      errorHandler(error, mockReq as Request, mockRes as Response, mockNext);

      expect(mockStatus).toHaveBeenCalledWith(404);

      consoleErrorSpy.mockRestore();
    });

    it('should handle P2003 (foreign key constraint)', () => {
      const consoleErrorSpy = jest.spyOn(console, 'error').mockImplementation();
      
      const error = new Prisma.PrismaClientKnownRequestError('Foreign key constraint failed', {
        code: 'P2003',
        clientVersion: '5.0.0',
        meta: { field_name: 'categoryId' }
      });

      errorHandler(error, mockReq as Request, mockRes as Response, mockNext);

      expect(mockStatus).toHaveBeenCalledWith(400);

      consoleErrorSpy.mockRestore();
    });

    it('should handle PrismaClientValidationError', () => {
      const consoleErrorSpy = jest.spyOn(console, 'error').mockImplementation();
      
      const error = new Prisma.PrismaClientValidationError('Validation failed', {
        clientVersion: '5.0.0'
      });

      errorHandler(error, mockReq as Request, mockRes as Response, mockNext);

      expect(mockStatus).toHaveBeenCalledWith(400);
      expect(mockJson).toHaveBeenCalledWith(
        expect.objectContaining({
          error: expect.objectContaining({
            message: 'Database validation error'
          })
        })
      );

      consoleErrorSpy.mockRestore();
    });
  });

  describe('errorHandler - JWT Errors', () => {
    it('should handle JsonWebTokenError', () => {
      const consoleErrorSpy = jest.spyOn(console, 'error').mockImplementation();
      
      const error = new Error('jwt malformed');
      error.name = 'JsonWebTokenError';

      errorHandler(error, mockReq as Request, mockRes as Response, mockNext);

      expect(mockStatus).toHaveBeenCalledWith(401);
      expect(mockJson).toHaveBeenCalledWith(
        expect.objectContaining({
          error: expect.objectContaining({
            message: 'Invalid token. Please log in again.'
          })
        })
      );

      consoleErrorSpy.mockRestore();
    });

    it('should handle TokenExpiredError', () => {
      const consoleErrorSpy = jest.spyOn(console, 'error').mockImplementation();
      
      const error = new Error('jwt expired');
      error.name = 'TokenExpiredError';

      errorHandler(error, mockReq as Request, mockRes as Response, mockNext);

      expect(mockStatus).toHaveBeenCalledWith(401);
      expect(mockJson).toHaveBeenCalledWith(
        expect.objectContaining({
          error: expect.objectContaining({
            message: 'Your token has expired. Please log in again.'
          })
        })
      );

      consoleErrorSpy.mockRestore();
    });
  });

  describe('errorHandler - Generic Errors', () => {
    it('should convert unknown errors to AppError in development', () => {
      const originalEnv = process.env.NODE_ENV;
      process.env.NODE_ENV = 'development';
      const consoleErrorSpy = jest.spyOn(console, 'error').mockImplementation();
      
      const error = new Error('Unknown error');

      errorHandler(error, mockReq as Request, mockRes as Response, mockNext);

      expect(mockStatus).toHaveBeenCalledWith(500);
      expect(mockJson).toHaveBeenCalledWith(
        expect.objectContaining({
          error: expect.objectContaining({
            message: 'Unknown error'
          })
        })
      );

      consoleErrorSpy.mockRestore();
      process.env.NODE_ENV = originalEnv;
    });

    it('should hide error details in production', () => {
      const originalEnv = process.env.NODE_ENV;
      process.env.NODE_ENV = 'production';
      const consoleErrorSpy = jest.spyOn(console, 'error').mockImplementation();
      
      const error = new Error('Internal details');

      errorHandler(error, mockReq as Request, mockRes as Response, mockNext);

      expect(mockStatus).toHaveBeenCalledWith(500);
      expect(mockJson).toHaveBeenCalledWith(
        expect.objectContaining({
          error: expect.objectContaining({
            message: 'Something went wrong!'
          })
        })
      );

      consoleErrorSpy.mockRestore();
      process.env.NODE_ENV = originalEnv;
    });

    it('should log all errors to console', () => {
      const consoleErrorSpy = jest.spyOn(console, 'error').mockImplementation();
      
      const error = new Error('Test error');

      errorHandler(error, mockReq as Request, mockRes as Response, mockNext);

      expect(consoleErrorSpy).toHaveBeenCalled();

      consoleErrorSpy.mockRestore();
    });
  });

  describe('catchAsync', () => {
    it('should catch async errors và pass to next', async () => {
      const asyncFn = async () => {
        throw new Error('Async error');
      };

      const wrappedFn = catchAsync(asyncFn);
      await wrappedFn(mockReq as Request, mockRes as Response, mockNext);

      expect(mockNext).toHaveBeenCalledWith(expect.any(Error));
    });

    it('should not interfere với successful async functions', async () => {
      const asyncFn = async (req: Request, res: Response) => {
        res.json({ success: true });
      };

      const wrappedFn = catchAsync(asyncFn);
      await wrappedFn(mockReq as Request, mockRes as Response, mockNext);

      expect(mockNext).not.toHaveBeenCalledWith(expect.any(Error));
    });

    it('should handle promise rejections', async () => {
      const asyncFn = () => Promise.reject(new Error('Rejected'));

      const wrappedFn = catchAsync(asyncFn);
      await wrappedFn(mockReq as Request, mockRes as Response, mockNext);

      expect(mockNext).toHaveBeenCalledWith(expect.any(Error));
    });
  });

  describe('Error Response Format', () => {
    it('should include all required fields in development', () => {
      const originalEnv = process.env.NODE_ENV;
      process.env.NODE_ENV = 'development';
      
      const error = new AppError('Test', 400, true, 'TEST_CODE');

      errorHandler(error, mockReq as Request, mockRes as Response, mockNext);

      const responseData = mockJson.mock.calls[0][0];
      expect(responseData).toHaveProperty('success', false);
      expect(responseData.error).toHaveProperty('code');
      expect(responseData.error).toHaveProperty('message');
      expect(responseData.error).toHaveProperty('timestamp');
      expect(responseData.error).toHaveProperty('path');
      expect(responseData.error).toHaveProperty('stack');

      process.env.NODE_ENV = originalEnv;
    });

    it('should not include stack in production', () => {
      const originalEnv = process.env.NODE_ENV;
      process.env.NODE_ENV = 'production';
      
      const error = new AppError('Test', 400, true, 'TEST');

      errorHandler(error, mockReq as Request, mockRes as Response, mockNext);

      const responseData = mockJson.mock.calls[0][0];
      expect(responseData.error.stack).toBeUndefined();

      process.env.NODE_ENV = originalEnv;
    });

    it('should include correct timestamp format', () => {
      const error = new AppError('Test', 400);

      errorHandler(error, mockReq as Request, mockRes as Response, mockNext);

      const responseData = mockJson.mock.calls[0][0];
      expect(responseData.error.timestamp).toMatch(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}/);
    });

    it('should include request path', () => {
      mockReq.originalUrl = '/api/blogs/123';
      
      const error = new AppError('Test', 400);

      errorHandler(error, mockReq as Request, mockRes as Response, mockNext);

      const responseData = mockJson.mock.calls[0][0];
      expect(responseData.error.path).toBe('/api/blogs/123');
    });
  });

  describe('Prisma Error Conversion', () => {
    it('should handle P2002 và convert to ConflictError', () => {
      const consoleErrorSpy = jest.spyOn(console, 'error').mockImplementation();
      
      const prismaError = new Prisma.PrismaClientKnownRequestError(
        'Unique constraint failed on the fields: (`slug`)',
        {
          code: 'P2002',
          clientVersion: '5.0.0',
          meta: { target: ['slug'] }
        }
      );

      errorHandler(prismaError, mockReq as Request, mockRes as Response, mockNext);

      expect(mockStatus).toHaveBeenCalledWith(409);
      expect(mockJson).toHaveBeenCalledWith(
        expect.objectContaining({
          error: expect.objectContaining({
            code: 'RESOURCE_CONFLICT'
          })
        })
      );

      consoleErrorSpy.mockRestore();
    });

    it('should handle P2014 và convert to ValidationError', () => {
      const consoleErrorSpy = jest.spyOn(console, 'error').mockImplementation();
      
      const prismaError = new Prisma.PrismaClientKnownRequestError(
        'Invalid ID provided',
        {
          code: 'P2014',
          clientVersion: '5.0.0',
          meta: { target: 'id' }
        }
      );

      errorHandler(prismaError, mockReq as Request, mockRes as Response, mockNext);

      expect(mockStatus).toHaveBeenCalledWith(400);

      consoleErrorSpy.mockRestore();
    });

    it('should handle unknown Prisma errors as internal error', () => {
      const consoleErrorSpy = jest.spyOn(console, 'error').mockImplementation();
      
      const prismaError = new Prisma.PrismaClientKnownRequestError(
        'Unknown error',
        {
          code: 'P9999' as any,
          clientVersion: '5.0.0'
        }
      );

      errorHandler(prismaError, mockReq as Request, mockRes as Response, mockNext);

      expect(mockStatus).toHaveBeenCalledWith(500);
      expect(mockJson).toHaveBeenCalledWith(
        expect.objectContaining({
          error: expect.objectContaining({
            code: 'DATABASE_ERROR'
          })
        })
      );

      consoleErrorSpy.mockRestore();
    });
  });

  describe('Environment-Specific Behavior', () => {
    it('should show detailed errors in development', () => {
      const originalEnv = process.env.NODE_ENV;
      process.env.NODE_ENV = 'development';
      
      const error = new Error('Detailed error information');

      errorHandler(error, mockReq as Request, mockRes as Response, mockNext);

      const responseData = mockJson.mock.calls[0][0];
      expect(responseData.error.message).toBe('Detailed error information');
      expect(responseData.error.stack).toBeDefined();

      process.env.NODE_ENV = originalEnv;
    });

    it('should hide error details in production', () => {
      const originalEnv = process.env.NODE_ENV;
      process.env.NODE_ENV = 'production';
      const consoleErrorSpy = jest.spyOn(console, 'error').mockImplementation();
      
      const error = new Error('Internal implementation details');

      errorHandler(error, mockReq as Request, mockRes as Response, mockNext);

      const responseData = mockJson.mock.calls[0][0];
      expect(responseData.error.message).toBe('Something went wrong!');
      expect(responseData.error.stack).toBeUndefined();

      consoleErrorSpy.mockRestore();
      process.env.NODE_ENV = originalEnv;
    });
  });

  describe('Edge Cases', () => {
    it('should handle error without message', () => {
      const consoleErrorSpy = jest.spyOn(console, 'error').mockImplementation();
      
      const error = new Error();

      errorHandler(error, mockReq as Request, mockRes as Response, mockNext);

      expect(mockStatus).toHaveBeenCalledWith(500);
      expect(mockJson).toHaveBeenCalled();

      consoleErrorSpy.mockRestore();
    });

    it('should handle error with custom properties', () => {
      const error = new AppError('Test', 400, true, 'TEST', { custom: 'data' });

      errorHandler(error, mockReq as Request, mockRes as Response, mockNext);

      expect(mockJson).toHaveBeenCalledWith(
        expect.objectContaining({
          error: expect.any(Object)
        })
      );
    });

    it('should handle null error gracefully', () => {
      const consoleErrorSpy = jest.spyOn(console, 'error').mockImplementation();
      
      errorHandler(null as any, mockReq as Request, mockRes as Response, mockNext);

      expect(mockStatus).toHaveBeenCalled();
      expect(mockJson).toHaveBeenCalled();

      consoleErrorSpy.mockRestore();
    });
  });

  describe('Response Status Codes', () => {
    it('should use correct status code từ AppError', () => {
      const testCases = [
        { error: new ValidationError('Test'), expectedStatus: 400 },
        { error: new AuthenticationError(), expectedStatus: 401 },
        { error: new AuthorizationError(), expectedStatus: 403 },
        { error: new NotFoundError(), expectedStatus: 404 },
        { error: new ConflictError('Test'), expectedStatus: 409 },
        { error: new RateLimitError(), expectedStatus: 429 },
        { error: new ServiceUnavailableError(), expectedStatus: 503 }
      ];

      testCases.forEach(({ error, expectedStatus }) => {
        jest.clearAllMocks();
        
        errorHandler(error, mockReq as Request, mockRes as Response, mockNext);
        
        expect(mockStatus).toHaveBeenCalledWith(expectedStatus);
      });
    });

    it('should default to 500 for unknown errors', () => {
      const consoleErrorSpy = jest.spyOn(console, 'error').mockImplementation();
      
      const error = new Error('Unknown');

      errorHandler(error, mockReq as Request, mockRes as Response, mockNext);

      expect(mockStatus).toHaveBeenCalledWith(500);

      consoleErrorSpy.mockRestore();
    });
  });
});

