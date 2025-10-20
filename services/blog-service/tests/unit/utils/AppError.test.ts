/**
 * Unit Tests - AppError
 * 
 * Tests cho custom AppError class
 */

import { AppError } from '../../../src/utils/AppError';

describe('AppError', () => {
  describe('Constructor', () => {
    it('should create error with message and status code', () => {
      const error = new AppError('Test error', 400);
      expect(error.message).toBe('Test error');
      expect(error.statusCode).toBe(400);
    });

    it('should default to 500 status code', () => {
      const error = new AppError('Test error');
      expect(error.statusCode).toBe(500);
    });

    it('should set isOperational to true by default', () => {
      const error = new AppError('Test error');
      expect(error.isOperational).toBe(true);
    });

    it('should set custom code', () => {
      const error = new AppError('Test error', 400, true, 'CUSTOM_CODE');
      expect(error.code).toBe('CUSTOM_CODE');
    });

    it('should set details', () => {
      const details = { field: 'email', reason: 'invalid' };
      const error = new AppError('Test error', 400, true, 'ERROR', details);
      expect(error.details).toEqual(details);
    });

    it('should be instanceof Error', () => {
      const error = new AppError('Test error');
      expect(error).toBeInstanceOf(Error);
    });

    it('should be instanceof AppError', () => {
      const error = new AppError('Test error');
      expect(error).toBeInstanceOf(AppError);
    });

    it('should capture stack trace', () => {
      const error = new AppError('Test error');
      expect(error.stack).toBeDefined();
    });
  });

  describe('Static Factory Methods', () => {
    describe('badRequest', () => {
      it('should create 400 error', () => {
        const error = AppError.badRequest('Bad request');
        expect(error.statusCode).toBe(400);
        expect(error.code).toBe('BAD_REQUEST');
        expect(error.isOperational).toBe(true);
      });

      it('should include details', () => {
        const details = { field: 'email' };
        const error = AppError.badRequest('Bad request', details);
        expect(error.details).toEqual(details);
      });
    });

    describe('unauthorized', () => {
      it('should create 401 error', () => {
        const error = AppError.unauthorized();
        expect(error.statusCode).toBe(401);
        expect(error.code).toBe('UNAUTHORIZED');
        expect(error.message).toBe('Unauthorized access');
      });

      it('should use custom message', () => {
        const error = AppError.unauthorized('Custom message');
        expect(error.message).toBe('Custom message');
      });
    });

    describe('forbidden', () => {
      it('should create 403 error', () => {
        const error = AppError.forbidden();
        expect(error.statusCode).toBe(403);
        expect(error.code).toBe('FORBIDDEN');
        expect(error.message).toBe('Access forbidden');
      });

      it('should use custom message', () => {
        const error = AppError.forbidden('Custom forbidden');
        expect(error.message).toBe('Custom forbidden');
      });
    });

    describe('notFound', () => {
      it('should create 404 error', () => {
        const error = AppError.notFound();
        expect(error.statusCode).toBe(404);
        expect(error.code).toBe('NOT_FOUND');
        expect(error.message).toBe('Resource not found');
      });

      it('should use custom message', () => {
        const error = AppError.notFound('Blog not found');
        expect(error.message).toBe('Blog not found');
      });
    });

    describe('conflict', () => {
      it('should create 409 error', () => {
        const error = AppError.conflict('Slug already exists');
        expect(error.statusCode).toBe(409);
        expect(error.code).toBe('CONFLICT');
      });

      it('should include details', () => {
        const details = { slug: 'test-post' };
        const error = AppError.conflict('Conflict', details);
        expect(error.details).toEqual(details);
      });
    });

    describe('validation', () => {
      it('should create 422 error', () => {
        const error = AppError.validation('Validation failed');
        expect(error.statusCode).toBe(422);
        expect(error.code).toBe('VALIDATION_ERROR');
      });

      it('should include validation details', () => {
        const details = { errors: [{ field: 'title', message: 'Required' }] };
        const error = AppError.validation('Validation failed', details);
        expect(error.details).toEqual(details);
      });
    });

    describe('internal', () => {
      it('should create 500 error', () => {
        const error = AppError.internal();
        expect(error.statusCode).toBe(500);
        expect(error.code).toBe('INTERNAL_ERROR');
        expect(error.message).toBe('Internal server error');
      });

      it('should be non-operational', () => {
        const error = AppError.internal();
        expect(error.isOperational).toBe(false);
      });

      it('should use custom message', () => {
        const error = AppError.internal('Database connection failed');
        expect(error.message).toBe('Database connection failed');
      });
    });

    describe('serviceUnavailable', () => {
      it('should create 503 error', () => {
        const error = AppError.serviceUnavailable();
        expect(error.statusCode).toBe(503);
        expect(error.code).toBe('SERVICE_UNAVAILABLE');
      });
    });

    describe('rateLimitExceeded', () => {
      it('should create 429 error', () => {
        const error = AppError.rateLimitExceeded();
        expect(error.statusCode).toBe(429);
        expect(error.code).toBe('RATE_LIMIT_EXCEEDED');
        expect(error.message).toBe('Too many requests');
      });
    });
  });

  describe('toJSON', () => {
    it('should convert error to JSON format', () => {
      const error = new AppError('Test error', 400, true, 'TEST_CODE');
      const json = error.toJSON();
      
      expect(json.success).toBe(false);
      expect(json.error.message).toBe('Test error');
      expect(json.error.statusCode).toBe(400);
      expect(json.error.code).toBe('TEST_CODE');
      expect(json.timestamp).toBeDefined();
    });

    it('should include details when present', () => {
      const details = { field: 'email' };
      const error = new AppError('Test error', 400, true, 'TEST', details);
      const json = error.toJSON();
      
      expect(json.error.details).toEqual(details);
    });

    it('should include stack trace in development', () => {
      const originalEnv = process.env.NODE_ENV;
      process.env.NODE_ENV = 'development';
      
      const error = new AppError('Test error');
      const json = error.toJSON();
      
      expect(json.error.stack).toBeDefined();
      
      process.env.NODE_ENV = originalEnv;
    });

    it('should not include stack trace in production', () => {
      const originalEnv = process.env.NODE_ENV;
      process.env.NODE_ENV = 'production';
      
      const error = new AppError('Test error');
      const json = error.toJSON();
      
      expect(json.error.stack).toBeUndefined();
      
      process.env.NODE_ENV = originalEnv;
    });

    it('should format timestamp as ISO string', () => {
      const error = new AppError('Test error');
      const json = error.toJSON();
      
      expect(json.timestamp).toMatch(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/);
    });
  });

  describe('isOperationalError', () => {
    it('should return true for operational AppError', () => {
      const error = new AppError('Test error', 400, true);
      expect(AppError.isOperationalError(error)).toBe(true);
    });

    it('should return false for non-operational AppError', () => {
      const error = new AppError('Test error', 500, false);
      expect(AppError.isOperationalError(error)).toBe(false);
    });

    it('should return false for regular Error', () => {
      const error = new Error('Test error');
      expect(AppError.isOperationalError(error)).toBe(false);
    });

    it('should return false for non-Error objects', () => {
      const notAnError = { message: 'Not an error' };
      expect(AppError.isOperationalError(notAnError as Error)).toBe(false);
    });
  });

  describe('Error Properties', () => {
    it('should have name property', () => {
      const error = new AppError('Test error');
      expect(error.name).toBe('Error');
    });

    it('should be throwable', () => {
      expect(() => {
        throw new AppError('Test error', 400);
      }).toThrow(AppError);
    });

    it('should be catchable', () => {
      try {
        throw new AppError('Test error', 400);
      } catch (error) {
        expect(error).toBeInstanceOf(AppError);
        if (error instanceof AppError) {
          expect(error.statusCode).toBe(400);
        }
      }
    });
  });

  describe('Error Chaining', () => {
    it('should work with try-catch blocks', () => {
      const throwError = () => {
        throw AppError.notFound('Resource not found');
      };

      try {
        throwError();
        fail('Should have thrown error');
      } catch (error) {
        expect(error).toBeInstanceOf(AppError);
        if (error instanceof AppError) {
          expect(error.statusCode).toBe(404);
        }
      }
    });

    it('should preserve error details through Promise rejection', async () => {
      const asyncError = async () => {
        throw AppError.validation('Invalid data', { field: 'email' });
      };

      try {
        await asyncError();
        fail('Should have thrown error');
      } catch (error) {
        expect(error).toBeInstanceOf(AppError);
        if (error instanceof AppError) {
          expect(error.code).toBe('VALIDATION_ERROR');
          expect(error.details).toEqual({ field: 'email' });
        }
      }
    });
  });
});
