import { Request, Response, NextFunction } from 'express';
import { logger } from '../utils/logger';
import { config } from '../config';

/**
 * Custom Error Classes
 */
export class AppError extends Error {
  public statusCode: number;
  public code: string;
  public isOperational: boolean;
  public details?: any;

  constructor(
    message: string,
    statusCode: number = 500,
    code: string = 'INTERNAL_ERROR',
    details?: any
  ) {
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
    super(message, 400, 'VALIDATION_ERROR', details);
  }
}

export class NotFoundError extends AppError {
  constructor(resource: string, identifier?: string) {
    const message = identifier 
      ? `${resource} with identifier '${identifier}' not found`
      : `${resource} not found`;
    super(message, 404, 'NOT_FOUND', { resource, identifier });
  }
}

export class UnauthorizedError extends AppError {
  constructor(message: string = 'Unauthorized access') {
    super(message, 401, 'UNAUTHORIZED');
  }
}

export class ForbiddenError extends AppError {
  constructor(message: string = 'Forbidden access') {
    super(message, 403, 'FORBIDDEN');
  }
}

export class ConflictError extends AppError {
  constructor(message: string, details?: any) {
    super(message, 409, 'CONFLICT', details);
  }
}

export class InsufficientBalanceError extends AppError {
  constructor(requested: number, available: number, currency: string) {
    super(
      `Insufficient balance. Requested: ${requested} ${currency}, Available: ${available} ${currency}`,
      400,
      'INSUFFICIENT_BALANCE',
      { requested, available, currency }
    );
  }
}

export class TransactionLimitExceededError extends AppError {
  constructor(limit: number, currency: string, limitType: string) {
    super(
      `Transaction limit exceeded. ${limitType} limit: ${limit} ${currency}`,
      400,
      'TRANSACTION_LIMIT_EXCEEDED',
      { limit, currency, limitType }
    );
  }
}

export class FraudDetectedError extends AppError {
  constructor(riskScore: number, factors: string[]) {
    super(
      'Transaction blocked due to suspicious activity',
      400,
      'FRAUD_DETECTED',
      { riskScore, factors }
    );
  }
}

export class PaymentMethodInvalidError extends AppError {
  constructor(message: string, details?: any) {
    super(message, 400, 'PAYMENT_METHOD_INVALID', details);
  }
}

export class CurrencyNotSupportedError extends AppError {
  constructor(currency: string) {
    super(
      `Currency '${currency}' is not supported`,
      400,
      'CURRENCY_NOT_SUPPORTED',
      { currency }
    );
  }
}

export class WalletFrozenError extends AppError {
  constructor(walletId: string, reason?: string) {
    super(
      `Wallet '${walletId}' is temporarily frozen${reason ? `: ${reason}` : ''}`,
      400,
      'WALLET_FROZEN',
      { walletId, reason }
    );
  }
}

export class ExternalServiceError extends AppError {
  constructor(service: string, operation: string, details?: any) {
    super(
      `External service error: ${service} - ${operation}`,
      502,
      'EXTERNAL_SERVICE_ERROR',
      { service, operation, ...details }
    );
  }
}

/**
 * Error Response Factory
 */
export class ErrorFactory {
  static insufficientBalance(requested: number, available: number, currency: string = 'USD') {
    return new InsufficientBalanceError(requested, available, currency);
  }

  static transactionLimitExceeded(limit: number, currency: string, limitType: string) {
    return new TransactionLimitExceededError(limit, currency, limitType);
  }

  static fraudDetected(riskScore: number, factors: string[]) {
    return new FraudDetectedError(riskScore, factors);
  }

  static walletNotFound(walletId: string) {
    return new NotFoundError('Wallet', walletId);
  }

  static transactionNotFound(transactionId: string) {
    return new NotFoundError('Transaction', transactionId);
  }

  static paymentMethodNotFound(paymentMethodId: string) {
    return new NotFoundError('Payment Method', paymentMethodId);
  }

  static invalidPaymentMethod(message: string, details?: any) {
    return new PaymentMethodInvalidError(message, details);
  }

  static currencyNotSupported(currency: string) {
    return new CurrencyNotSupportedError(currency);
  }

  static walletFrozen(walletId: string, reason?: string) {
    return new WalletFrozenError(walletId, reason);
  }

  static externalServiceError(service: string, operation: string, details?: any) {
    return new ExternalServiceError(service, operation, details);
  }
}

/**
 * Global Error Handler Middleware
 */
export const errorHandler = (
  error: Error,
  req: Request,
  res: Response,
  next: NextFunction
): void => {
  let err = error;

  // Convert non-AppError to AppError
  if (!(error instanceof AppError)) {
    // Handle specific error types
    if (error.name === 'ValidationError') {
      err = new ValidationError(error.message);
    } else if (error.name === 'CastError') {
      err = new ValidationError('Invalid data format');
    } else if (error.name === 'JsonWebTokenError') {
      err = new UnauthorizedError('Invalid token');
    } else if (error.name === 'TokenExpiredError') {
      err = new UnauthorizedError('Token expired');
    } else if (error.message.includes('duplicate key')) {
      err = new ConflictError('Resource already exists');
    } else {
      err = new AppError(
        config.service.env === 'production' ? 'Something went wrong' : error.message,
        500,
        'INTERNAL_ERROR'
      );
    }
  }

  const appError = err as AppError;
  const userId = (req as any).user?.userId || (req as any).user?.id;

  // Log error
  logger.error('Error Handler', {
    error: {
      message: appError.message,
      code: appError.code,
      statusCode: appError.statusCode,
      stack: appError.stack,
      details: appError.details
    },
    request: {
      method: req.method,
      url: req.originalUrl,
      headers: {
        'user-agent': req.get('User-Agent'),
        'content-type': req.get('Content-Type')
      },
      body: req.method !== 'GET' ? req.body : undefined,
      query: req.query,
      params: req.params,
      userId,
      ip: req.ip
    },
    category: 'ERROR'
  });

  // Log security events for specific error types
  if (appError.code === 'FRAUD_DETECTED') {
    logger.error('Security Alert - Fraud Detected', {
      userId,
      riskScore: appError.details?.riskScore,
      factors: appError.details?.factors,
      ip: req.ip,
      userAgent: req.get('User-Agent'),
      category: 'SECURITY'
    });
  }

  // Prepare error response
  const errorResponse = {
    success: false,
    error: {
      code: appError.code,
      message: appError.message,
      ...(appError.details && { details: appError.details }),
      ...(config.service.env === 'development' && { stack: appError.stack })
    },
    timestamp: new Date().toISOString(),
    requestId: (req as any).requestId
  };

  // Send error response
  res.status(appError.statusCode).json(errorResponse);
};

/**
 * Async Error Handler Wrapper
 */
export const asyncHandler = (fn: Function) => {
  return (req: Request, res: Response, next: NextFunction) => {
    Promise.resolve(fn(req, res, next)).catch(next);
  };
};

/**
 * 404 Not Found Handler
 */
export const notFoundHandler = (req: Request, res: Response, next: NextFunction): void => {
  const error = new NotFoundError('Route', `${req.method} ${req.originalUrl}`);
  next(error);
};

/**
 * Validation Error Handler
 */
export const handleValidationError = (validationResult: any) => {
  if (validationResult.error) {
    const details = validationResult.error.details.map((detail: any) => ({
      field: detail.path.join('.'),
      message: detail.message,
      value: detail.context?.value
    }));

    throw new ValidationError(
      'Validation failed',
      details
    );
  }
};