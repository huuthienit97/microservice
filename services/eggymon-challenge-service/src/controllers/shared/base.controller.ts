/**
 * Base Controller Class
 * Common functionality for all controllers
 */

import { Request, Response, NextFunction } from 'express';
import { ResponseUtils } from './response.utils';

export abstract class BaseController {
  protected responseUtils = ResponseUtils;

  /**
   * Get user ID from request (from auth middleware)
   */
  protected getUserId(req: Request): string {
    return req.user?.id || req.user?.userId || 'system';
  }

  /**
   * Check if user is authenticated
   */
  protected isAuthenticated(req: Request): boolean {
    return !!(req.user?.id || req.user?.userId);
  }

  /**
   * Require authentication and return user ID
   */
  protected requireAuth(req: Request, res: Response): string | null {
    const userId = this.getUserId(req);
    if (!userId || userId === 'system') {
      this.responseUtils.authRequired(res);
      return null;
    }
    return userId;
  }

  /**
   * Handle async controller methods with error catching
   */
  protected asyncHandler(
    fn: (req: Request, res: Response, next: NextFunction) => Promise<void>
  ) {
    return (req: Request, res: Response, next: NextFunction): void => {
      Promise.resolve(fn(req, res, next)).catch(next);
    };
  }

  /**
   * Parse pagination parameters from query
   */
  protected getPaginationParams(req: Request): { page: number; limit: number } {
    const page = Math.max(1, parseInt(req.query.page as string) || 1);
    const limit = Math.min(100, Math.max(1, parseInt(req.query.limit as string) || 20));
    return { page, limit };
  }

  /**
   * Parse sort parameters from query
   */
  protected getSortParams(req: Request, defaultSortBy = 'createdAt'): { 
    sortBy: string; 
    sortOrder: 'asc' | 'desc' 
  } {
    const sortBy = (req.query.sortBy as string) || defaultSortBy;
    const sortOrder = (req.query.sortOrder as string) === 'asc' ? 'asc' : 'desc';
    return { sortBy, sortOrder };
  }

  /**
   * Parse search parameter from query
   */
  protected getSearchParam(req: Request): string | undefined {
    const search = req.query.search as string;
    return search && search.trim().length > 0 ? search.trim() : undefined;
  }
}

export default BaseController;
