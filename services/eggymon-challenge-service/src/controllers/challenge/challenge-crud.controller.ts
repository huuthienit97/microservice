/**
 * Challenge CRUD Controller
 * Basic Create, Read, Update, Delete operations for challenges
 */

import { Request, Response, NextFunction } from 'express';
import { BaseController } from '../shared/base.controller';
import { challengeService } from '@/services/challenge.service';
import {
  validateCreateChallenge,
  validateUpdateChallenge,
  validateChallengeListQuery,
  validateChallengeId,
} from '@/validators/challenge.validators';

export class ChallengeCrudController extends BaseController {
  /**
   * Create a new challenge
   * POST /api/v1/challenges
   */
  create = this.asyncHandler(async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    // 1. Validate request body
    const { error, value: validatedData } = validateCreateChallenge(req.body);
    if (error) {
      this.responseUtils.validationError(res, error.details.map(detail => ({
        field: detail.path.join('.'),
        message: detail.message,
        code: detail.type,
      })));
      return;
    }

    // 2. Get user from authentication middleware
    const createdBy = this.getUserId(req);

    // 3. Create challenge via service
    const result = await challengeService.create(validatedData, createdBy);

    // 4. Return response
    this.responseUtils.handleServiceResult(res, result, 'Challenge created successfully', 201);
  });

  /**
   * Get challenge by ID
   * GET /api/v1/challenges/:id
   */
  getById = this.asyncHandler(async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    // 1. Validate challenge ID
    const { error: idError, value: validatedParams } = validateChallengeId(req.params);
    if (idError) {
      this.responseUtils.error(res, 'INVALID_CHALLENGE_ID', 'Invalid challenge ID format', idError.details[0].message);
      return;
    }

    // 2. Parse query options
    const options = {
      includeCategory: req.query.includeCategory === 'true',
      includeRounds: req.query.includeRounds === 'true',
      includeParticipants: req.query.includeParticipants === 'true',
      includeSubmissions: req.query.includeSubmissions === 'true',
      includeAnalytics: req.query.includeAnalytics === 'true',
      computeStats: req.query.computeStats !== 'false', // Default true
    };

    // 3. Get challenge from service
    const challenge = await challengeService.getById(validatedParams.id);

    // 4. Return response
    if (challenge) {
      this.responseUtils.success(res, challenge);
    } else {
      this.responseUtils.notFound(res, 'challenge');
    }
  });

  /**
   * List challenges with filtering and pagination
   * GET /api/v1/challenges
   */
  list = this.asyncHandler(async (req: Request, res: Response, next: NextFunction): Promise<void> => {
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

    // 2. Get challenges from service
    const result = await challengeService.list(validatedQuery);

    // 3. Return response
    res.status(200).json({
      ...result,
      timestamp: new Date().toISOString(),
    });
  });

  /**
   * Update challenge
   * PUT /api/v1/challenges/:id
   */
  update = this.asyncHandler(async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    // 1. Validate challenge ID
    const { error: idError, value: validatedParams } = validateChallengeId(req.params);
    if (idError) {
      this.responseUtils.error(res, 'INVALID_CHALLENGE_ID', 'Invalid challenge ID format', idError.details[0].message);
      return;
    }

    // 2. Validate request body
    const updateData = { ...req.body, id: validatedParams.id };
    const { error, value: validatedData } = validateUpdateChallenge(updateData);
    if (error) {
      this.responseUtils.validationError(res, error.details.map(detail => ({
        field: detail.path.join('.'),
        message: detail.message,
        code: detail.type,
      })));
      return;
    }

    // 3. Get user from authentication middleware
    const updatedBy = this.getUserId(req);

    // 4. Update challenge via service
    const result = await challengeService.update(validatedParams.id, validatedData);

    // 5. Return response
    this.responseUtils.handleServiceResult(res, result, 'Challenge updated successfully');
  });

  /**
   * Delete challenge
   * DELETE /api/v1/challenges/:id
   */
  delete = this.asyncHandler(async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    // 1. Validate challenge ID
    const { error: idError, value: validatedParams } = validateChallengeId(req.params);
    if (idError) {
      this.responseUtils.error(res, 'INVALID_CHALLENGE_ID', 'Invalid challenge ID format', idError.details[0].message);
      return;
    }

    // 2. Get user from authentication middleware
    const deletedBy = this.getUserId(req);

    // 3. Delete challenge via service
    const result = await challengeService.delete(validatedParams.id);

    // 4. Return response
    this.responseUtils.handleServiceResult(res, result, 'Challenge deleted successfully');
  });

  /**
   * Get challenge statistics
   * GET /api/v1/challenges/:id/stats
   */
  getStats = this.asyncHandler(async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    // 1. Validate challenge ID
    const { error: idError, value: validatedParams } = validateChallengeId(req.params);
    if (idError) {
      this.responseUtils.error(res, 'INVALID_CHALLENGE_ID', 'Invalid challenge ID format', idError.details[0].message);
      return;
    }

    // 2. Get challenge stats from service
    const challenge = await challengeService.getById(validatedParams.id);
    
    if (!challenge) {
      this.responseUtils.notFound(res, 'challenge');
      return;
    }
    
    const stats = {
      challengeId: challenge.id,
      overview: {
        status: challenge.status,
        participantCount: challenge.participantCount,
        submissionCount: challenge.submissionCount,
        viewCount: 0
      }
    };

    // 3. Return response
    this.responseUtils.success(res, stats);
  });

  /**
   * Update challenge status
   * PATCH /api/v1/challenges/:id/status
   */
  updateStatus = this.asyncHandler(async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    // 1. Validate challenge ID
    const { error: idError, value: validatedParams } = validateChallengeId(req.params);
    if (idError) {
      this.responseUtils.error(res, 'INVALID_CHALLENGE_ID', 'Invalid challenge ID format', idError.details[0].message);
      return;
    }

    // 2. Validate status
    const { status } = req.body;
    const validStatuses = ['DRAFT', 'PUBLISHED', 'REGISTRATION_OPEN', 'REGISTRATION_CLOSED', 'SUBMISSION_OPEN', 'SUBMISSION_CLOSED', 'EVALUATION', 'COMPLETED', 'CANCELLED'];
    
    if (!status || !validStatuses.includes(status)) {
      this.responseUtils.error(res, 'INVALID_STATUS', 'Invalid status value', `Status must be one of: ${validStatuses.join(', ')}`);
      return;
    }

    // 3. Get user from authentication middleware
    const updatedBy = this.getUserId(req);

    // 4. Update status via service
    const result = await challengeService.update(validatedParams.id, { status });

    // 5. Return response
    this.responseUtils.handleServiceResult(res, result, `Challenge status updated to ${status}`);
  });
}

export const challengeCrudController = new ChallengeCrudController();
export default challengeCrudController;
