// Error Handling Middleware
import { Request, Response, NextFunction } from 'express';
import { nftLogger } from '../config/logger';

// Custom error classes
export class AppError extends Error {
  public statusCode: number;
  public status: string;
  public isOperational: boolean;

  constructor(message: string, statusCode: number) {
    super(message);
    this.statusCode = statusCode;
    this.status = `${statusCode}`.startsWith('4') ? 'fail' : 'error';
    this.isOperational = true;

    Error.captureStackTrace(this, this.constructor);
  }
}

export class ValidationError extends AppError {
  constructor(message: string, field?: string) {
    super(message, 400);
    this.name = 'ValidationError';
    if (field) {
      nftLogger.validationError(field, '', message);
    }
  }
}

export class AuthenticationError extends AppError {
  constructor(message: string = 'Authentication failed') {
    super(message, 401);
    this.name = 'AuthenticationError';
  }
}

export class AuthorizationError extends AppError {
  constructor(message: string = 'Insufficient permissions') {
    super(message, 403);
    this.name = 'AuthorizationError';
  }
}

export class NotFoundError extends AppError {
  constructor(resource: string = 'Resource') {
    super(`${resource} not found`, 404);
    this.name = 'NotFoundError';
  }
}

export class ConflictError extends AppError {
  constructor(message: string) {
    super(message, 409);
    this.name = 'ConflictError';
  }
}

export class BlockchainError extends AppError {
  public transactionHash?: string;
  
  constructor(message: string, transactionHash?: string) {
    super(message, 500);
    this.name = 'BlockchainError';
    this.transactionHash = transactionHash;
  }
}

export class IPFSError extends AppError {
  constructor(message: string) {
    super(message, 500);
    this.name = 'IPFSError';
  }
}

// Error response formatter
const formatErrorResponse = (error: AppError | Error, req: Request) => {
  const response: any = {
    success: false,
    error: {
      message: error.message,
      timestamp: new Date().toISOString(),
      path: req.path,
      method: req.method
    }
  };

  if (error instanceof AppError) {
    response.error.code = error.name.replace('Error', '').toUpperCase();
    
    // Add specific error details
    if (error instanceof BlockchainError && error.transactionHash) {
      response.error.transactionHash = error.transactionHash;
    }
  }

  // Include stack trace in development
  if (process.env.NODE_ENV === 'development' && error.stack) {
    response.error.stack = error.stack;
  }

  return response;
};

// Main error handler middleware
export const errorHandler = (
  error: Error,
  req: Request,
  res: Response,
  next: NextFunction
): void => {
  let appError = error as AppError;

  // Convert known errors to AppError
  if (!(error instanceof AppError)) {
    if (error.name === 'ValidationError') {
      appError = new ValidationError(error.message);
    } else if (error.name === 'CastError') {
      appError = new ValidationError('Invalid ID format');
    } else if (error.name === 'JsonWebTokenError') {
      appError = new AuthenticationError('Invalid token');
    } else if (error.name === 'TokenExpiredError') {
      appError = new AuthenticationError('Token expired');
    } else if (error.message.includes('duplicate key')) {
      appError = new ConflictError('Resource already exists');
    } else {
      appError = new AppError('Internal server error', 500);
    }
  }

  // Log error
  nftLogger.apiError(
    req.method,
    req.path,
    appError,
    (req as any).user?.userId
  );

  // Send error response
  const statusCode = appError.statusCode || 500;
  const errorResponse = formatErrorResponse(appError, req);

  res.status(statusCode).json(errorResponse);
};

// Async error handler wrapper
export const catchAsync = (fn: Function) => {
  return (req: Request, res: Response, next: NextFunction) => {
    Promise.resolve(fn(req, res, next)).catch(next);
  };
};

// 404 Not Found handler
export const notFoundHandler = (req: Request, res: Response, next: NextFunction) => {
  const error = new NotFoundError(`Route ${req.originalUrl}`);
  next(error);
};