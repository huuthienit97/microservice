import { Request, Response, NextFunction } from 'express';
import { Prisma } from '@prisma/client';
import { AppError } from '../utils/AppError';

export class ValidationError extends AppError {
  constructor(message: string, details?: any) {
    super(message, 400, true, 'VALIDATION_ERROR', details);
    this.name = 'ValidationError';
  }
}

export class AuthenticationError extends AppError {
  constructor(message: string = 'Authentication required') {
    super(message, 401, true, 'AUTHENTICATION_REQUIRED');
    this.name = 'AuthenticationError';
  }
}

export class AuthorizationError extends AppError {
  constructor(message: string = 'Insufficient permissions') {
    super(message, 403, true, 'INSUFFICIENT_PERMISSIONS');
    this.name = 'AuthorizationError';
  }
}

export class NotFoundError extends AppError {
  constructor(resource: string = 'Resource') {
    super(`${resource} not found`, 404, true, 'RESOURCE_NOT_FOUND');
    this.name = 'NotFoundError';
  }
}

export class ConflictError extends AppError {
  constructor(message: string) {
    super(message, 409, true, 'RESOURCE_CONFLICT');
    this.name = 'ConflictError';
  }
}

export class RateLimitError extends AppError {
  constructor(message: string = 'Rate limit exceeded') {
    super(message, 429, true, 'RATE_LIMIT_EXCEEDED');
    this.name = 'RateLimitError';
  }
}

export class ServiceUnavailableError extends AppError {
  constructor(message: string = 'Service temporarily unavailable') {
    super(message, 503, true, 'SERVICE_UNAVAILABLE');
    this.name = 'ServiceUnavailableError';
  }
}

// Error response interface
interface ErrorResponse {
  success: false;
  error: {
    code: string;
    message: string;
    details?: any;
    timestamp: string;
    path: string;
    stack?: string;
  };
}

// Handle Prisma errors
const handlePrismaError = (error: Prisma.PrismaClientKnownRequestError): AppError => {
  switch (error.code) {
    case 'P2002':
      return new ConflictError(`Duplicate field value: ${error.meta?.target}`);
    case 'P2014':
      return new ValidationError(`Invalid ID: ${error.meta?.target}`);
    case 'P2003':
      return new ValidationError(`Invalid input data: ${error.meta?.field_name}`);
    case 'P2025':
      return new NotFoundError('Record');
    case 'P2016':
      return new ValidationError('Invalid query parameters');
    case 'P2021':
      return new AppError('Database table does not exist', 500, true, 'DATABASE_ERROR');
    case 'P2022':
      return new AppError('Database column does not exist', 500, true, 'DATABASE_ERROR');
    default:
      return new AppError('Database operation failed', 500, true, 'DATABASE_ERROR');
  }
};

// Handle JWT errors
const handleJWTError = (): AppError => {
  return new AuthenticationError('Invalid token. Please log in again.');
};

const handleJWTExpiredError = (): AppError => {
  return new AuthenticationError('Your token has expired. Please log in again.');
};

// Send error response in development
const sendErrorDev = (err: AppError, res: Response, req: Request): void => {
  const errorResponse: ErrorResponse = {
    success: false,
    error: {
      code: err.code || 'INTERNAL_SERVER_ERROR',
      message: err.message,
      details: err.name === 'ValidationError' ? err : undefined,
      timestamp: new Date().toISOString(),
      path: req.originalUrl,
      ...(err.stack && { stack: err.stack })
    }
  };

  res.status(err.statusCode || 500).json(errorResponse);
};

// Send error response in production
const sendErrorProd = (err: AppError, res: Response, req: Request): void => {
  // Only send operational errors to client
  if (err.isOperational) {
    const errorResponse: ErrorResponse = {
      success: false,
      error: {
        code: err.code || 'UNKNOWN_ERROR',
        message: err.message,
        timestamp: new Date().toISOString(),
        path: req.originalUrl
      }
    };

    res.status(err.statusCode).json(errorResponse);
  } else {
    // Don't leak error details in production
    console.error('ERROR 💥', err);

    const errorResponse: ErrorResponse = {
      success: false,
      error: {
        code: 'INTERNAL_SERVER_ERROR',
        message: 'Something went wrong!',
        timestamp: new Date().toISOString(),
        path: req.originalUrl
      }
    };

    res.status(500).json(errorResponse);
  }
};

// Main error handler middleware
export const errorHandler = (
  err: Error,
  req: Request,
  res: Response,
  next: NextFunction
): void => {
  let error = { ...err } as AppError;
  error.message = err.message;

  // Log error
  console.error(err);

  // Handle different types of errors
  if (err instanceof Prisma.PrismaClientKnownRequestError) {
    error = handlePrismaError(err);
  } else if (err instanceof Prisma.PrismaClientValidationError) {
    error = new ValidationError('Database validation error');
  } else if (err.name === 'JsonWebTokenError') {
    error = handleJWTError();
  } else if (err.name === 'TokenExpiredError') {
    error = handleJWTExpiredError();
  } else if (err.name === 'CastError') {
    error = new ValidationError(`Invalid ${(err as any).path}: ${(err as any).value}`);
  } else if (err.name === 'ValidationError') {
    const messages = Object.values((err as any).errors).map((val: any) => val.message);
    error = new ValidationError(`Invalid input data: ${messages.join('. ')}`);
  } else if (!(err instanceof AppError)) {
    // Convert unknown errors to AppError
    error = new AppError(
      process.env.NODE_ENV === 'development' ? err.message : 'Something went wrong!',
      500,
      true,
      'INTERNAL_SERVER_ERROR'
    );
  }

  // Send error response
  if (process.env.NODE_ENV === 'development') {
    sendErrorDev(error, res, req);
  } else {
    sendErrorProd(error, res, req);
  }
};

// Async error catcher wrapper
export const catchAsync = (fn: Function) => {
  return (req: Request, res: Response, next: NextFunction) => {
    Promise.resolve(fn(req, res, next)).catch(next);
  };
};

// Handle unhandled promise rejections
process.on('unhandledRejection', (err: Error) => {
  console.error('UNHANDLED PROMISE REJECTION! 💥 Shutting down...');
  console.error(err.name, err.message);
  process.exit(1);
});

// Handle uncaught exceptions
process.on('uncaughtException', (err: Error) => {
  console.error('UNCAUGHT EXCEPTION! 💥 Shutting down...');
  console.error(err.name, err.message);
  process.exit(1);
});

export default errorHandler;