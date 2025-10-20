/**
 * Error Handling Middleware for P-Point Service
 * 
 * Centralized error handling with proper logging and response formatting.
 * Handles different types of errors and returns appropriate responses.
 */

import { Request, Response, NextFunction } from 'express';
import { Prisma } from '../../prisma/generated/client';
import { logger, loggerUtils } from '../utils/logger';
import { config, HTTP_STATUS } from '../config';

/**
 * Custom error classes
 */
export class AppError extends Error {
  public statusCode: number;
  public code: string;
  public isOperational: boolean;
  public details?: any;

  constructor(message: string, statusCode: number, code: string, details?: any) {
    super(message);
    this.statusCode = statusCode;
    this.code = code;
    this.isOperational = true;
    this.details = details;

    Error.captureStackTrace(this, this.constructor);
  }
}

export class ValidationError extends AppError {
  constructor(message: string, details?: any) {
    super(message, HTTP_STATUS.BAD_REQUEST, 'VALIDATION_ERROR', details);
  }
}

export class AuthenticationError extends AppError {
  constructor(message: string = 'Authentication required') {
    super(message, HTTP_STATUS.UNAUTHORIZED, 'AUTHENTICATION_REQUIRED');
  }
}

export class AuthorizationError extends AppError {
  constructor(message: string = 'Insufficient permissions') {
    super(message, HTTP_STATUS.FORBIDDEN, 'INSUFFICIENT_PERMISSIONS');
  }
}

export class NotFoundError extends AppError {
  constructor(resource: string = 'Resource') {
    super(`${resource} not found`, HTTP_STATUS.NOT_FOUND, 'RESOURCE_NOT_FOUND');
  }
}

export class ConflictError extends AppError {
  constructor(message: string, details?: any) {
    super(message, HTTP_STATUS.CONFLICT, 'RESOURCE_CONFLICT', details);
  }
}

export class RateLimitError extends AppError {
  constructor(message: string = 'Too many requests') {
    super(message, HTTP_STATUS.TOO_MANY_REQUESTS, 'RATE_LIMIT_EXCEEDED');
  }
}

export class ServiceUnavailableError extends AppError {
  constructor(message: string = 'Service temporarily unavailable') {
    super(message, HTTP_STATUS.SERVICE_UNAVAILABLE, 'SERVICE_UNAVAILABLE');
  }
}

/**
 * Error response interface
 */
interface ErrorResponse {
  success: false;
  error: {
    code: string;
    message: string;
    details?: any;
    stack?: string;
  };
  timestamp: string;
  path?: string;
  method?: string;
}

/**
 * Handle Prisma database errors
 */
function handlePrismaError(error: Prisma.PrismaClientKnownRequestError): AppError {
  switch (error.code) {
    case 'P2002':
      // Unique constraint violation
      const target = error.meta?.target as string[] | undefined;
      const field = target ? target.join(', ') : 'field';
      return new ConflictError(
        `Duplicate value for ${field}. This record already exists.`,
        { field: target, constraint: 'unique' }
      );

    case 'P2025':
      // Record not found
      return new NotFoundError('Record');

    case 'P2003':
      // Foreign key constraint violation
      return new ValidationError(
        'Referenced record does not exist',
        { constraint: 'foreign_key', field: error.meta?.field_name }
      );

    case 'P2014':
      // Required relation missing
      return new ValidationError(
        'Required relation is missing',
        { relation: error.meta?.relation_name }
      );

    case 'P2011':
      // Null constraint violation
      return new ValidationError(
        'Required field is missing',
        { field: error.meta?.constraint }
      );

    case 'P2012':
      // Missing required value
      return new ValidationError(
        'Missing required value',
        { field: error.meta?.constraint }
      );

    case 'P1008':
      // Database timeout
      return new ServiceUnavailableError('Database operation timed out');

    case 'P1001':
      // Connection error
      return new ServiceUnavailableError('Database connection failed');

    default:
      logger.error('Unhandled Prisma error:', { code: error.code, message: error.message });
      return new AppError(
        'Database operation failed',
        HTTP_STATUS.INTERNAL_SERVER_ERROR,
        'DATABASE_ERROR',
        config.debugMode ? { prismaCode: error.code, prismaMessage: error.message } : undefined
      );
  }
}

/**
 * Handle JWT errors (from jsonwebtoken library)
 */
function handleJWTError(error: any): AppError {
  if (error.name === 'TokenExpiredError') {
    return new AuthenticationError('Token has expired');
  }
  
  if (error.name === 'JsonWebTokenError') {
    return new AuthenticationError('Invalid token');
  }
  
  if (error.name === 'NotBeforeError') {
    return new AuthenticationError('Token not active yet');
  }

  return new AuthenticationError('Token validation failed');
}

/**
 * Handle validation errors (from Joi or similar)
 */
function handleValidationError(error: any): AppError {
  if (error.isJoi || error.name === 'ValidationError') {
    const details = error.details ? error.details.map((detail: any) => ({
      field: detail.path?.join('.'),
      message: detail.message,
      value: detail.context?.value
    })) : undefined;

    return new ValidationError(
      error.details?.[0]?.message || 'Validation failed',
      details
    );
  }

  return new ValidationError('Input validation failed');
}

/**
 * Main error handling middleware
 */
export const errorHandler = (
  error: any,
  req: Request,
  res: Response,
  _next: NextFunction
): void => {
  let appError: AppError;

  // Convert known error types to AppError
  if (error instanceof AppError) {
    appError = error;
  } else if (error instanceof Prisma.PrismaClientKnownRequestError) {
    appError = handlePrismaError(error);
  } else if (error.name?.includes('JWT') || error.name?.includes('Token')) {
    appError = handleJWTError(error);
  } else if (error.isJoi || error.name === 'ValidationError') {
    appError = handleValidationError(error);
  } else if (error.code === 'ECONNREFUSED' || error.code === 'ENOTFOUND') {
    appError = new ServiceUnavailableError('External service unavailable');
  } else if (error.code === 'ETIMEDOUT') {
    appError = new ServiceUnavailableError('Request timeout');
  } else {
    // Unknown error
    appError = new AppError(
      config.debugMode ? error.message : 'Internal server error',
      HTTP_STATUS.INTERNAL_SERVER_ERROR,
      'INTERNAL_ERROR',
      config.debugMode ? { originalError: error.message, stack: error.stack } : undefined
    );
  }

  // Log the error
  const logData = {
    error: {
      message: appError.message,
      code: appError.code,
      statusCode: appError.statusCode,
      stack: appError.stack
    },
    request: {
      method: req.method,
      url: req.originalUrl,
      ip: req.ip,
      userAgent: req.get('User-Agent'),
      userId: (req as any).user?.id,
      body: config.debugMode ? req.body : undefined
    },
    details: appError.details
  };

  if (appError.statusCode >= 500) {
    logger.error('Server Error:', logData);
  } else if (appError.statusCode >= 400) {
    logger.warn('Client Error:', logData);
  }

  // Log to security if it's an auth-related error
  if (appError instanceof AuthenticationError || appError instanceof AuthorizationError) {
    loggerUtils.logSecurityEvent(
      appError.code,
      (req as any).user?.id,
      req.ip,
      { url: req.originalUrl, method: req.method }
    );
  }

  // Prepare error response
  const errorResponse: ErrorResponse = {
    success: false,
    error: {
      code: appError.code,
      message: appError.message,
      details: appError.details
    },
    timestamp: new Date().toISOString(),
    path: req.originalUrl,
    method: req.method
  };

  // Include stack trace in development mode
  if (config.debugMode && appError.stack) {
    errorResponse.error.stack = appError.stack;
  }

  // Send error response
  res.status(appError.statusCode).json(errorResponse);
};

/**
 * 404 Not Found handler
 */
export const notFoundHandler = (req: Request, _res: Response, next: NextFunction): void => {
  const error = new NotFoundError(`Route ${req.originalUrl}`);
  next(error);
};

/**
 * Async error wrapper utility
 */
export const asyncHandler = (fn: Function) => {
  return (req: Request, res: Response, next: NextFunction) => {
    Promise.resolve(fn(req, res, next)).catch(next);
  };
};

/**
 * Error factory functions for common use cases
 */
export const ErrorFactory = {
  // Points-related errors
  insufficientPoints: (required: number, available: number) =>
    new ValidationError('Insufficient points', { required, available }),
  
  dailyPointsAlreadyClaimed: () =>
    new ConflictError('Daily points already claimed today'),
  
  // Task-related errors
  taskNotFound: (taskId: string) =>
    new NotFoundError(`Task ${taskId}`),
  
  taskAlreadyCompleted: (taskId: string) =>
    new ConflictError(`Task ${taskId} is already completed`),
  
  taskExpired: (taskId: string) =>
    new ValidationError(`Task ${taskId} has expired`),
  
  maxTasksReached: (maxTasks: number) =>
    new ValidationError(`Maximum number of tasks reached (${maxTasks})`),
  
  // User-related errors
  userNotFound: (userId: string) =>
    new NotFoundError(`User ${userId}`),
  
  organizationNotFound: (orgId: string) =>
    new NotFoundError(`Organization ${orgId}`),
  
  // Service communication errors
  authServiceUnavailable: () =>
    new ServiceUnavailableError('Authentication service is currently unavailable'),
  
  userServiceUnavailable: () =>
    new ServiceUnavailableError('User service is currently unavailable'),
  
  // Configuration errors
  invalidConfiguration: (configType: string) =>
    new ValidationError(`Invalid configuration for ${configType}`),
  
  // Generic business logic errors
  businessRuleViolation: (rule: string, details?: any) =>
    new ValidationError(`Business rule violation: ${rule}`, details)
};

export default errorHandler;