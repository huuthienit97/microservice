/**
 * Response Utilities for Controllers
 * Standardized response formatting and error handling
 */

import { Response } from 'express';

export interface ApiResponse<T = any> {
  success: boolean;
  data?: T;
  message?: string;
  error?: {
    code: string;
    message: string;
    details?: any;
  };
  timestamp: string;
}

export class ResponseUtils {
  /**
   * Send success response
   */
  static success<T>(res: Response, data?: T, message?: string, statusCode = 200): void {
    const response: ApiResponse<T> = {
      success: true,
      data,
      message,
      timestamp: new Date().toISOString(),
    };

    res.status(statusCode).json(response);
  }

  /**
   * Send error response
   */
  static error(
    res: Response, 
    code: string, 
    message: string, 
    details?: any, 
    statusCode = 400
  ): void {
    const response: ApiResponse = {
      success: false,
      error: {
        code,
        message,
        details,
      },
      timestamp: new Date().toISOString(),
    };

    res.status(statusCode).json(response);
  }

  /**
   * Send validation error response
   */
  static validationError(res: Response, details: any): void {
    this.error(res, 'VALIDATION_ERROR', 'Invalid request data', details, 400);
  }

  /**
   * Send not found error response
   */
  static notFound(res: Response, resource: string): void {
    this.error(res, `${resource.toUpperCase()}_NOT_FOUND`, `${resource} not found`, null, 404);
  }

  /**
   * Send authentication required error
   */
  static authRequired(res: Response): void {
    this.error(res, 'AUTHENTICATION_REQUIRED', 'User authentication required', null, 401);
  }

  /**
   * Send internal server error
   */
  static internalError(res: Response, message = 'Internal server error'): void {
    this.error(res, 'INTERNAL_ERROR', message, null, 500);
  }

  /**
   * Handle service result and send appropriate response
   */
  static handleServiceResult<T>(
    res: Response, 
    result: { success: boolean; data?: T; error?: any; message?: string },
    successMessage?: string,
    successStatusCode = 200
  ): void {
    if (result.success) {
      this.success(res, result.data, successMessage || result.message, successStatusCode);
    } else {
      const statusCode = this.getStatusCodeFromError(result.error);
      res.status(statusCode).json({
        success: false,
        error: result.error,
        timestamp: new Date().toISOString(),
      });
    }
  }

  /**
   * Get appropriate status code from error
   */
  private static getStatusCodeFromError(error?: any): number {
    if (!error?.code) return 500;

    const errorCodeMap: Record<string, number> = {
      'VALIDATION_ERROR': 400,
      'INVALID_ID_FORMAT': 400,
      'INVALID_CHALLENGE_ID': 400,
      'INVALID_ROUND_ID': 400,
      'INVALID_TIMELINE': 400,
      'AUTHENTICATION_REQUIRED': 401,
      'PERMISSION_DENIED': 403,
      'CHALLENGE_NOT_FOUND': 404,
      'ROUND_NOT_FOUND': 404,
      'CATEGORY_NOT_FOUND': 404,
      'DUPLICATE_SLUG': 409,
      'DUPLICATE_NAME': 409,
      'CATEGORY_HAS_CHALLENGES': 409,
      'INVALID_STATUS_TRANSITION': 409,
    };

    return errorCodeMap[error.code] || 500;
  }
}

export default ResponseUtils;
