/**
 * Challenge Round Controller
 * Round management for multi-round challenges
 */

import { Request, Response, NextFunction } from 'express';
import { BaseController } from '../shared/base.controller';
import { challengeService } from '@/services/challenge.service';
import { challengeIdStringSchema } from '@/validators/challenge.validators';
import {
  validateCreateRound,
  validateUpdateRound,
  validateRoundId,
  validateRoundStatus,
  validateRoundQuery,
  validateRoundTimeline,
  roundIdSchema
} from '@/validators/round.validators';

export class ChallengeRoundController extends BaseController {
  /**
   * Get all rounds for a challenge
   * GET /api/v1/challenges/:challengeId/rounds
   */
  getRounds = this.asyncHandler(async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    const { challengeId } = req.params;

    // Validate challenge ID
    const { error: challengeIdError } = challengeIdStringSchema.validate(challengeId);
    if (challengeIdError) {
      this.responseUtils.error(res, 'INVALID_CHALLENGE_ID', 'Invalid challenge ID format', challengeIdError.details[0].message);
      return;
    }

    // Validate query parameters
    const { error: queryError, value: queryParams } = validateRoundQuery(req.query);
    if (queryError) {
      this.responseUtils.validationError(res, queryError.details.map(detail => detail.message).join(', '));
      return;
    }

    const result = await challengeService.getRounds(challengeId);
    this.responseUtils.handleServiceResult(res, result, 'Rounds retrieved successfully');
  });

  /**
   * Get round by ID
   * GET /api/v1/challenges/:challengeId/rounds/:roundId
   */
  getRoundById = this.asyncHandler(async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    const { challengeId, roundId } = req.params;

    // Validate IDs
    const { error: challengeIdError } = challengeIdStringSchema.validate(challengeId);
    const { error: roundIdError } = roundIdSchema.validate(roundId);
    
    if (challengeIdError || roundIdError) {
      this.responseUtils.error(res, 'INVALID_ID_FORMAT', 'Invalid ID format', 
        challengeIdError?.details[0].message || roundIdError?.details[0].message);
      return;
    }

    const result = await challengeService.getRoundById(challengeId, roundId);
    this.responseUtils.handleServiceResult(res, result, 'Round retrieved successfully');
  });

  /**
   * Create new round
   * POST /api/v1/challenges/:challengeId/rounds
   */
  createRound = this.asyncHandler(async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    const { challengeId } = req.params;

    // Validate challenge ID
    const { error: challengeIdError } = challengeIdStringSchema.validate(challengeId);
    if (challengeIdError) {
      this.responseUtils.error(res, 'INVALID_CHALLENGE_ID', 'Invalid challenge ID format', challengeIdError.details[0].message);
      return;
    }

    // Validate request body
    const { error, value: validatedData } = validateCreateRound(req.body);
    if (error) {
      this.responseUtils.validationError(res, error.details.map(detail => detail.message).join(', '));
      return;
    }

    // Validate round timeline consistency
    const timelineValidation = validateRoundTimeline(validatedData);
    if (!timelineValidation.isValid) {
      this.responseUtils.error(res, 'INVALID_TIMELINE', 'Invalid round timeline', timelineValidation.errors.join(', '));
      return;
    }

    const result = await challengeService.createRound(challengeId, validatedData);
    this.responseUtils.handleServiceResult(res, result, 'Round created successfully', 201);
  });

  /**
   * Update round
   * PUT /api/v1/challenges/:challengeId/rounds/:roundId
   */
  updateRound = this.asyncHandler(async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    const { challengeId, roundId } = req.params;

    // Validate IDs
    const { error: challengeIdError } = challengeIdStringSchema.validate(challengeId);
    const { error: roundIdError } = roundIdSchema.validate(roundId);
    
    if (challengeIdError || roundIdError) {
      this.responseUtils.error(res, 'INVALID_ID_FORMAT', 'Invalid ID format',
        challengeIdError?.details[0].message || roundIdError?.details[0].message);
      return;
    }

    // Validate request body
    const { error, value: validatedData } = validateUpdateRound(req.body);
    if (error) {
      this.responseUtils.validationError(res, error.details.map(detail => detail.message).join(', '));
      return;
    }

    // Validate timeline if dates are being updated
    if (validatedData.startDate || validatedData.endDate) {
      // Get existing round to merge with update data for validation
      const existingRound = await challengeService.getRoundById(challengeId, roundId);
      if (existingRound.success && existingRound.data) {
        const mergedData = {
          ...existingRound.data,
          ...validatedData
        };
        
        const timelineValidation = validateRoundTimeline(mergedData);
        if (!timelineValidation.isValid) {
          this.responseUtils.error(res, 'INVALID_TIMELINE', 'Invalid round timeline', timelineValidation.errors.join(', '));
          return;
        }
      }
    }

    const result = await challengeService.updateRound(challengeId, roundId, validatedData);
    this.responseUtils.handleServiceResult(res, result, 'Round updated successfully');
  });

  /**
   * Delete round
   * DELETE /api/v1/challenges/:challengeId/rounds/:roundId
   */
  deleteRound = this.asyncHandler(async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    const { challengeId, roundId } = req.params;

    // Validate IDs
    const { error: challengeIdError } = challengeIdStringSchema.validate(challengeId);
    const { error: roundIdError } = roundIdSchema.validate(roundId);
    
    if (challengeIdError || roundIdError) {
      this.responseUtils.error(res, 'INVALID_ID_FORMAT', 'Invalid ID format',
        challengeIdError?.details[0].message || roundIdError?.details[0].message);
      return;
    }

    const result = await challengeService.deleteRound(challengeId, roundId);
    this.responseUtils.handleServiceResult(res, result, 'Round deleted successfully');
  });

  /**
   * Get round statistics
   * GET /api/v1/challenges/:challengeId/rounds/:roundId/stats
   */
  getRoundStats = this.asyncHandler(async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    const { challengeId, roundId } = req.params;

    // Validate IDs
    const { error: challengeIdError } = challengeIdStringSchema.validate(challengeId);
    const { error: roundIdError } = roundIdSchema.validate(roundId);
    
    if (challengeIdError || roundIdError) {
      this.responseUtils.error(res, 'INVALID_ID_FORMAT', 'Invalid ID format',
        challengeIdError?.details[0].message || roundIdError?.details[0].message);
      return;
    }

    const result = await challengeService.getRoundStats(challengeId, roundId);
    this.responseUtils.handleServiceResult(res, result, 'Round statistics retrieved successfully');
  });

  /**
   * Update round status
   * PATCH /api/v1/challenges/:challengeId/rounds/:roundId/status
   */
  updateRoundStatus = this.asyncHandler(async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    const { challengeId, roundId } = req.params;

    // Validate IDs
    const { error: challengeIdError } = challengeIdStringSchema.validate(challengeId);
    const { error: roundIdError } = roundIdSchema.validate(roundId);
    
    if (challengeIdError || roundIdError) {
      this.responseUtils.error(res, 'INVALID_ID_FORMAT', 'Invalid ID format',
        challengeIdError?.details[0].message || roundIdError?.details[0].message);
      return;
    }

    // Validate request body
    const { error, value: validatedData } = validateRoundStatus(req.body);
    if (error) {
      this.responseUtils.validationError(res, error.details.map(detail => detail.message).join(', '));
      return;
    }

    const result = await challengeService.updateRoundStatus(challengeId, roundId, validatedData.status);
    this.responseUtils.handleServiceResult(res, result, 'Round status updated successfully');
  });
}

export const challengeRoundController = new ChallengeRoundController();
export default challengeRoundController;
