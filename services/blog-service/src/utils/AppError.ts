/**
 * Custom Application Error class for standardized error handling
 */
export class AppError extends Error {
  public readonly statusCode: number;
  public readonly isOperational: boolean;
  public readonly code: string | undefined;
  public readonly details: any | undefined;

  constructor(
    message: string,
    statusCode = 500,
    isOperational = true,
    code?: string,
    details?: any
  ) {
    super(message);

    this.statusCode = statusCode;
    this.isOperational = isOperational;
    this.code = code;
    this.details = details;

    // Maintain proper stack trace for where our error was thrown (only available on V8)
    if (Error.captureStackTrace) {
      Error.captureStackTrace(this, AppError);
    }

    // Set the prototype explicitly to maintain instanceof checks
    Object.setPrototypeOf(this, AppError.prototype);
  }

  /**
   * Create a Bad Request error (400)
   */
  static badRequest(message: string, details?: any): AppError {
    return new AppError(message, 400, true, 'BAD_REQUEST', details);
  }

  /**
   * Create an Unauthorized error (401)
   */
  static unauthorized(message = 'Unauthorized access'): AppError {
    return new AppError(message, 401, true, 'UNAUTHORIZED');
  }

  /**
   * Create a Forbidden error (403)
   */
  static forbidden(message = 'Access forbidden'): AppError {
    return new AppError(message, 403, true, 'FORBIDDEN');
  }

  /**
   * Create a Not Found error (404)
   */
  static notFound(message = 'Resource not found'): AppError {
    return new AppError(message, 404, true, 'NOT_FOUND');
  }

  /**
   * Create a Conflict error (409)
   */
  static conflict(message: string, details?: any): AppError {
    return new AppError(message, 409, true, 'CONFLICT', details);
  }

  /**
   * Create a Validation error (422)
   */
  static validation(message: string, details?: any): AppError {
    return new AppError(message, 422, true, 'VALIDATION_ERROR', details);
  }

  /**
   * Create an Internal Server error (500)
   */
  static internal(message = 'Internal server error', details?: any): AppError {
    return new AppError(message, 500, false, 'INTERNAL_ERROR', details);
  }

  /**
   * Create a Service Unavailable error (503)
   */
  static serviceUnavailable(message = 'Service temporarily unavailable'): AppError {
    return new AppError(message, 503, true, 'SERVICE_UNAVAILABLE');
  }

  /**
   * Create a Rate Limit error (429)
   */
  static rateLimitExceeded(message = 'Too many requests'): AppError {
    return new AppError(message, 429, true, 'RATE_LIMIT_EXCEEDED');
  }

  /**
   * Convert error to JSON format
   */
  toJSON(): Record<string, any> {
    return {
      success: false,
      error: {
        message: this.message,
        statusCode: this.statusCode,
        code: this.code,
        ...(this.details && { details: this.details }),
        ...(process.env.NODE_ENV === 'development' && { stack: this.stack })
      },
      timestamp: new Date().toISOString()
    };
  }

  /**
   * Check if error is operational (expected) vs programming error
   */
  static isOperationalError(error: Error): boolean {
    if (error instanceof AppError) {
      return error.isOperational;
    }
    return false;
  }
}

export default AppError;