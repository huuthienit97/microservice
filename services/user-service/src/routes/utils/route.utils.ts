// ============================================================================
// ROUTE UTILS - Helper functions for routes
// ============================================================================

import { Response, NextFunction } from 'express';
import { validationResult } from 'express-validator';
import { 
  ApiResponse, 
  PaginatedResponse, 
  PaginationMeta, 
  AuthenticatedRequest 
} from '../types/route.types';
import { 
  HTTP_STATUS, 
  VALIDATION_RULES 
} from '../constants/route.constants';

// ============================================================================
// RESPONSE FORMATTERS
// ============================================================================

export class ResponseFormatter {
  static success<T>(
    res: Response,
    data: T,
    message?: string,
    statusCode: number = HTTP_STATUS.OK
  ): void {
    const response: ApiResponse<T> = {
      success: true,
      data,
      message
    };
    
    res.status(statusCode).json(response);
  }

  static error(
    res: Response,
    code: string,
    message: string,
    statusCode: number = HTTP_STATUS.INTERNAL_SERVER_ERROR,
    details?: any
  ): void {
    const response: ApiResponse = {
      success: false,
      error: {
        code,
        message,
        details
      }
    };
    
    res.status(statusCode).json(response);
  }

  static validationError(
    res: Response,
    errors: any[]
  ): void {
    ResponseFormatter.error(
      res,
      'VALIDATION_ERROR',
      'Validation failed',
      HTTP_STATUS.BAD_REQUEST,
      errors
    );
  }

  static notFound(
    res: Response,
    resource: string = 'Resource'
  ): void {
    ResponseFormatter.error(
      res,
      'NOT_FOUND',
      `${resource} not found`,
      HTTP_STATUS.NOT_FOUND
    );
  }

  static unauthorized(
    res: Response,
    message: string = 'Unauthorized'
  ): void {
    ResponseFormatter.error(
      res,
      'UNAUTHORIZED',
      message,
      HTTP_STATUS.UNAUTHORIZED
    );
  }

  static forbidden(
    res: Response,
    message: string = 'Forbidden'
  ): void {
    ResponseFormatter.error(
      res,
      'FORBIDDEN',
      message,
      HTTP_STATUS.FORBIDDEN
    );
  }

  static conflict(
    res: Response,
    message: string = 'Resource already exists'
  ): void {
    ResponseFormatter.error(
      res,
      'CONFLICT',
      message,
      HTTP_STATUS.CONFLICT
    );
  }

  static paginated<T>(
    res: Response,
    items: T[],
    total: number,
    limit: number,
    offset: number,
    message?: string
  ): void {
    const pagination: PaginationMeta = {
      total,
      limit,
      offset,
      hasMore: offset + limit < total
    };

    const response: PaginatedResponse<T> = {
      success: true,
      data: {
        items,
        pagination
      }
    };

    if (message) {
      (response as any).message = message;
    }

    res.status(HTTP_STATUS.OK).json(response);
  }
}

// ============================================================================
// VALIDATION HELPERS
// ============================================================================

export class ValidationHelper {
  static handleValidationErrors(req: AuthenticatedRequest, res: Response): boolean {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      ResponseFormatter.validationError(res, errors.array());
      return false;
    }
    return true;
  }

  static isValidUUID(id: string): boolean {
    return VALIDATION_RULES.UUID_REGEX.test(id);
  }

  static validateUUIDs(ids: string[]): string[] {
    return ids.filter(id => !ValidationHelper.isValidUUID(id));
  }

  static sanitizeString(str: string, maxLength: number = 100): string {
    if (!str || typeof str !== 'string') return '';
    return str.trim().substring(0, maxLength);
  }

  static validateEmail(email: string): boolean {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email);
  }

  static validatePhone(phone: string): boolean {
    const phoneRegex = /^[\+]?[1-9][\d]{0,15}$/;
    return phoneRegex.test(phone);
  }

  static validateDateOfBirth(dateString: string): boolean {
    const date = new Date(dateString);
    const now = new Date();
    const minAge = new Date(now.getFullYear() - 150, now.getMonth(), now.getDate());
    
    return date instanceof Date && 
           !isNaN(date.getTime()) && 
           date <= now && 
           date >= minAge;
  }

  static parsePaginationQuery(query: any): { limit: number; offset: number } {
    const limit = Math.min(
      Math.max(parseInt(query.limit) || VALIDATION_RULES.PAGINATION.DEFAULT_LIMIT, 1),
      VALIDATION_RULES.PAGINATION.MAX_LIMIT
    );
    
    const offset = Math.max(
      parseInt(query.offset) || VALIDATION_RULES.PAGINATION.DEFAULT_OFFSET,
      0
    );

    return { limit, offset };
  }

  static sanitizeSearchQuery(search: string): string {
    if (!search || typeof search !== 'string') return '';
    return search.trim().replace(/[%_]/g, '\\$&').substring(0, 100);
  }
}

// ============================================================================
// MIDDLEWARE UTILITIES
// ============================================================================

export class MiddlewareUtils {
  static asyncHandler(fn: (req: AuthenticatedRequest, res: Response, next: NextFunction) => Promise<any>) {
    return (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
      Promise.resolve(fn(req, res, next)).catch(next);
    };
  }

  static requireAuth(req: AuthenticatedRequest, res: Response, _next: NextFunction): boolean {
    if (!req.user) {
      ResponseFormatter.unauthorized(res, 'Authentication required');
      return false;
    }
    return true;
  }

  static requirePermission(permission: string) {
    return (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
      if (!MiddlewareUtils.requireAuth(req, res, next)) return;
      
      if (!req.user!.permissions.includes(permission)) {
        ResponseFormatter.forbidden(res, `Permission '${permission}' required`);
        return;
      }
      
      next();
    };
  }

  static requireRole(role: string) {
    return (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
      if (!MiddlewareUtils.requireAuth(req, res, next)) return;
      
      if (!req.user!.roles.includes(role)) {
        ResponseFormatter.forbidden(res, `Role '${role}' required`);
        return;
      }
      
      next();
    };
  }

  static requireOwnership(userIdParam: string = 'userId') {
    return (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
      if (!MiddlewareUtils.requireAuth(req, res, next)) return;
      
      const targetUserId = req.params[userIdParam];
      if (req.user!.id !== targetUserId) {
        ResponseFormatter.forbidden(res, 'You can only access your own resources');
        return;
      }
      
      next();
    };
  }

  static optionalAuth(_req: AuthenticatedRequest, _res: Response, next: NextFunction) {
    // Auth is optional, just continue
    next();
  }
}

// ============================================================================
// ROUTE PARAMETER HELPERS
// ============================================================================

export class RouteParamHelper {
  static extractUserId(req: AuthenticatedRequest): string | null {
    const userId = req.params.userId;
    if (!userId || !ValidationHelper.isValidUUID(userId)) {
      return null;
    }
    return userId;
  }

  static extractRoleId(req: AuthenticatedRequest): string | null {
    const roleId = req.params.roleId;
    if (!roleId || !ValidationHelper.isValidUUID(roleId)) {
      return null;
    }
    return roleId;
  }

  static extractOrganizationId(req: AuthenticatedRequest): string | null {
    const orgId = req.params.organizationId || req.query.organizationId as string;
    if (!orgId || !ValidationHelper.isValidUUID(orgId)) {
      return null;
    }
    return orgId;
  }

  static extractPermissionId(req: AuthenticatedRequest): string | null {
    const permissionId = req.params.permissionId;
    if (!permissionId || !ValidationHelper.isValidUUID(permissionId)) {
      return null;
    }
    return permissionId;
  }
}

// ============================================================================
// ERROR HANDLING UTILITIES
// ============================================================================

export class ErrorHandler {
  static handleDatabaseError(error: any, res: Response, operation: string = 'operation') {
    console.error(`Database error during ${operation}:`, error);
    
    if (error.code === 'P2002') {
      ResponseFormatter.conflict(res, 'Resource already exists');
      return;
    }
    
    if (error.code === 'P2025') {
      ResponseFormatter.notFound(res, 'Resource');
      return;
    }
    
    ResponseFormatter.error(
      res,
      'DATABASE_ERROR',
      `Database error during ${operation}`,
      HTTP_STATUS.INTERNAL_SERVER_ERROR
    );
  }

  static handleServiceError(error: any, res: Response, serviceName: string = 'service') {
    console.error(`${serviceName} error:`, error);
    
    ResponseFormatter.error(
      res,
      'SERVICE_ERROR',
      `${serviceName} is temporarily unavailable`,
      HTTP_STATUS.INTERNAL_SERVER_ERROR
    );
  }

  static handleValidationError(error: any, res: Response) {
    console.error('Validation error:', error);
    
    ResponseFormatter.validationError(res, Array.isArray(error) ? error : [error]);
  }
}

// ============================================================================
// SWAGGER UTILITIES
// ============================================================================

export class SwaggerUtils {
  static createSuccessResponse(description: string, schema?: any) {
    return {
      description,
      content: schema ? {
        'application/json': {
          schema
        }
      } : undefined
    };
  }

  static createErrorResponse(description: string) {
    return {
      description,
      content: {
        'application/json': {
          schema: {
            type: 'object',
            properties: {
              success: { type: 'boolean', example: false },
              error: {
                type: 'object',
                properties: {
                  code: { type: 'string' },
                  message: { type: 'string' },
                  details: { type: 'object' }
                }
              }
            }
          }
        }
      }
    };
  }

  static createPaginatedResponse(itemSchema: any) {
    return {
      type: 'object',
      properties: {
        success: { type: 'boolean', example: true },
        data: {
          type: 'object',
          properties: {
            items: {
              type: 'array',
              items: itemSchema
            },
            pagination: {
              type: 'object',
              properties: {
                total: { type: 'integer' },
                limit: { type: 'integer' },
                offset: { type: 'integer' },
                hasMore: { type: 'boolean' }
              }
            }
          }
        }
      }
    };
  }
} 