/**
 * Unit Tests for Response Utils
 * 
 * Tests response formatting utilities:
 * - Error response formatting
 * - Authentication checking
 */

import { Request, Response } from 'express';
import { sendError, ensureAuthenticated } from '../../../src/utils/response.utils';

describe('Response Utils', () => {
  let mockResponse: Partial<Response>;
  let statusMock: jest.Mock;
  let jsonMock: jest.Mock;

  beforeEach(() => {
    jsonMock = jest.fn();
    statusMock = jest.fn().mockReturnValue({ json: jsonMock });
    
    mockResponse = {
      status: statusMock,
      json: jsonMock
    };
  });

  describe('sendError', () => {
    it('should send error response with correct status code', () => {
      sendError(mockResponse as Response, 400, 'BAD_REQUEST', 'Invalid input');

      expect(statusMock).toHaveBeenCalledWith(400);
      expect(jsonMock).toHaveBeenCalledWith({
        success: false,
        error: {
          code: 'BAD_REQUEST',
          message: 'Invalid input'
        },
        timestamp: expect.any(String)
      });
    });

    it('should send 401 unauthorized error', () => {
      sendError(mockResponse as Response, 401, 'UNAUTHORIZED', 'Authentication required');

      expect(statusMock).toHaveBeenCalledWith(401);
      expect(jsonMock).toHaveBeenCalledWith({
        success: false,
        error: {
          code: 'UNAUTHORIZED',
          message: 'Authentication required'
        },
        timestamp: expect.any(String)
      });
    });

    it('should send 403 forbidden error', () => {
      sendError(mockResponse as Response, 403, 'FORBIDDEN', 'Access denied');

      expect(statusMock).toHaveBeenCalledWith(403);
      expect(jsonMock).toHaveBeenCalledWith({
        success: false,
        error: {
          code: 'FORBIDDEN',
          message: 'Access denied'
        },
        timestamp: expect.any(String)
      });
    });

    it('should send 404 not found error', () => {
      sendError(mockResponse as Response, 404, 'NOT_FOUND', 'Resource not found');

      expect(statusMock).toHaveBeenCalledWith(404);
      expect(jsonMock).toHaveBeenCalledWith({
        success: false,
        error: {
          code: 'NOT_FOUND',
          message: 'Resource not found'
        },
        timestamp: expect.any(String)
      });
    });

    it('should send 500 internal server error', () => {
      sendError(mockResponse as Response, 500, 'INTERNAL_ERROR', 'Something went wrong');

      expect(statusMock).toHaveBeenCalledWith(500);
      expect(jsonMock).toHaveBeenCalledWith({
        success: false,
        error: {
          code: 'INTERNAL_ERROR',
          message: 'Something went wrong'
        },
        timestamp: expect.any(String)
      });
    });

    it('should include valid ISO timestamp', () => {
      const dateSpy = jest.spyOn(Date.prototype, 'toISOString');
      
      sendError(mockResponse as Response, 400, 'ERROR', 'Test error');

      expect(dateSpy).toHaveBeenCalled();
      expect(jsonMock).toHaveBeenCalledWith(
        expect.objectContaining({
          timestamp: expect.stringMatching(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/)
        })
      );

      dateSpy.mockRestore();
    });

    it('should handle custom error codes', () => {
      sendError(mockResponse as Response, 422, 'VALIDATION_ERROR', 'Data validation failed');

      expect(statusMock).toHaveBeenCalledWith(422);
      expect(jsonMock).toHaveBeenCalledWith({
        success: false,
        error: {
          code: 'VALIDATION_ERROR',
          message: 'Data validation failed'
        },
        timestamp: expect.any(String)
      });
    });

    it('should handle empty message', () => {
      sendError(mockResponse as Response, 400, 'ERROR', '');

      expect(jsonMock).toHaveBeenCalledWith({
        success: false,
        error: {
          code: 'ERROR',
          message: ''
        },
        timestamp: expect.any(String)
      });
    });
  });

  describe('ensureAuthenticated', () => {
    let mockRequest: Partial<Request>;

    beforeEach(() => {
      mockRequest = {};
    });

    it('should return true when user is authenticated', () => {
      mockRequest.user = {
        userId: 'user-123',
        email: 'test@example.com',
        roles: ['user']
      };

      const result = ensureAuthenticated(mockRequest as Request, mockResponse as Response);

      expect(result).toBe(true);
      expect(statusMock).not.toHaveBeenCalled();
      expect(jsonMock).not.toHaveBeenCalled();
    });

    it('should return false and send error when user is not authenticated', () => {
      mockRequest.user = undefined;

      const result = ensureAuthenticated(mockRequest as Request, mockResponse as Response);

      expect(result).toBe(false);
      expect(statusMock).toHaveBeenCalledWith(401);
      expect(jsonMock).toHaveBeenCalledWith({
        success: false,
        error: {
          code: 'AUTHENTICATION_REQUIRED',
          message: 'User authentication required'
        },
        timestamp: expect.any(String)
      });
    });

    it('should handle null user', () => {
      mockRequest.user = null as any;

      const result = ensureAuthenticated(mockRequest as Request, mockResponse as Response);

      expect(result).toBe(false);
      expect(statusMock).toHaveBeenCalledWith(401);
    });

    it('should return true for user with minimal properties', () => {
      mockRequest.user = {
        email: 'minimal@example.com'
      } as any;

      const result = ensureAuthenticated(mockRequest as Request, mockResponse as Response);

      expect(result).toBe(true);
    });

    it('should return true for admin user', () => {
      mockRequest.user = {
        userId: 'admin-123',
        email: 'admin@example.com',
        roles: ['super_admin'],
        permissions: ['*']
      };

      const result = ensureAuthenticated(mockRequest as Request, mockResponse as Response);

      expect(result).toBe(true);
    });
  });
});

