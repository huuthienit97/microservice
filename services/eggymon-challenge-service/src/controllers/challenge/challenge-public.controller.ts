/**
 * Challenge Public Controller
 * Public endpoints that don't require authentication
 */

import { Request, Response, NextFunction } from 'express';
import { BaseController } from '../shared/base.controller';
import { challengeService } from '@/services/challenge.service';
import { validateChallengeListQuery } from '@/validators/challenge.validators';
import { ChallengeStatus, ChallengeVisibility } from '@/types/challenge.types';

export class ChallengePublicController extends BaseController {
  /**
   * Get public challenges (no authentication required)
   * GET /api/v1/challenges/public
   */
  getPublic = this.asyncHandler(async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    // 1. Validate query parameters
    const { error, value: validatedQuery } = validateChallengeListQuery(req.query);
    if (error) {
      this.responseUtils.validationError(res, error.details.map(detail => ({
        field: detail.path.join('.'),
        message: detail.message,
        code: detail.type,
      })));
      return;
    }

    // 2. Force public visibility and published status
    const publicQuery = {
      ...validatedQuery,
      visibility: ChallengeVisibility.PUBLIC,
      status: validatedQuery.status || ChallengeStatus.PUBLISHED,
    };

    // 3. Get public challenges from service
    const result = await challengeService.list(publicQuery);

    // 4. Return response
    res.status(200).json({
      ...result,
      timestamp: new Date().toISOString(),
    });
  });

  /**
   * Search challenges by text
   * GET /api/v1/challenges/search
   */
  search = this.asyncHandler(async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    const { q: searchQuery, ...otherParams } = req.query;

    if (!searchQuery || typeof searchQuery !== 'string' || searchQuery.trim().length < 2) {
      this.responseUtils.error(res, 'INVALID_SEARCH_QUERY', 'Search query must be at least 2 characters long');
      return;
    }

    // 1. Validate other query parameters
    const queryWithSearch = { ...otherParams, search: searchQuery.trim() };
    const { error, value: validatedQuery } = validateChallengeListQuery(queryWithSearch);
    
    if (error) {
      this.responseUtils.validationError(res, error.details.map(detail => ({
        field: detail.path.join('.'),
        message: detail.message,
        code: detail.type,
      })));
      return;
    }

    // 2. Search challenges via service
    const result = await challengeService.list(validatedQuery);

    // 3. Return response with search metadata
    res.status(200).json({
      ...result,
      searchQuery: searchQuery.trim(),
      timestamp: new Date().toISOString(),
    });
  });

  /**
   * Get featured challenges
   * GET /api/v1/challenges/featured
   */
  getFeatured = this.asyncHandler(async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    const { limit = 10 } = req.query;

    const query = {
      featured: true,
      visibility: ChallengeVisibility.PUBLIC,
      status: ChallengeStatus.PUBLISHED,
      limit: Math.min(50, Math.max(1, parseInt(limit as string) || 10)),
      page: 1,
      sortBy: 'createdAt' as const,
      sortOrder: 'desc' as const,
    };

    const result = await challengeService.list(query);

    res.status(200).json({
      ...result,
      timestamp: new Date().toISOString(),
    });
  });

  /**
   * Get trending challenges
   * GET /api/v1/challenges/trending
   */
  getTrending = this.asyncHandler(async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    const { limit = 10 } = req.query;

    const query = {
      visibility: ChallengeVisibility.PUBLIC,
      status: ChallengeStatus.PUBLISHED,
      limit: Math.min(50, Math.max(1, parseInt(limit as string) || 10)),
      page: 1,
      sortBy: 'trendingScore' as const,
      sortOrder: 'desc' as const,
    };

    const result = await challengeService.list(query);

    res.status(200).json({
      ...result,
      timestamp: new Date().toISOString(),
    });
  });

  /**
   * Get challenges by category
   * GET /api/v1/challenges/category/:categoryId
   */
  getByCategory = this.asyncHandler(async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    const { categoryId } = req.params;
    const { page = 1, limit = 20 } = req.query;

    if (!categoryId) {
      this.responseUtils.error(res, 'INVALID_CATEGORY_ID', 'Category ID is required');
      return;
    }

    const query = {
      categoryId,
      visibility: ChallengeVisibility.PUBLIC,
      status: ChallengeStatus.PUBLISHED,
      page: Math.max(1, parseInt(page as string) || 1),
      limit: Math.min(100, Math.max(1, parseInt(limit as string) || 20)),
      sortBy: 'createdAt' as const,
      sortOrder: 'desc' as const,
    };

    const result = await challengeService.list(query);

    res.status(200).json({
      ...result,
      timestamp: new Date().toISOString(),
    });
  });
}

export const challengePublicController = new ChallengePublicController();
export default challengePublicController;
