/**
 * Challenge Submission Controller
 * Media upload and submission management
 */

import { Request, Response, NextFunction } from 'express';
import { BaseController } from '../shared/base.controller';
import { challengeService } from '@/services/challenge.service';
import { challengeIdSchema } from '@/validators/challenge.validators';
import Joi from 'joi';

export class ChallengeSubmissionController extends BaseController {
  /**
   * Submit entry for round
   * POST /api/v1/challenges/:challengeId/rounds/:roundId/submit
   */
  submitEntry = this.asyncHandler(async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    const { challengeId, roundId } = req.params;
    const { title, description, mediaUrls, tags } = req.body;

    // Validate IDs
    const { error: challengeIdError } = challengeIdSchema.validate(challengeId);
    const { error: roundIdError } = challengeIdSchema.validate(roundId);
    
    if (challengeIdError || roundIdError) {
      this.responseUtils.error(res, 'INVALID_ID_FORMAT', 'Invalid ID format',
        challengeIdError?.details[0].message || roundIdError?.details[0].message);
      return;
    }

    // Validate submission data
    const submissionSchema = Joi.object({
      title: Joi.string().min(3).max(200).required(),
      description: Joi.string().min(10).max(5000).required(),
      mediaUrls: Joi.array().items(Joi.string().uri()).optional(),
      tags: Joi.string().optional()
    });

    const { error, value } = submissionSchema.validate({ title, description, mediaUrls, tags });
    if (error) {
      this.responseUtils.validationError(res, error.details.map(d => ({ 
        field: d.path.join('.'), 
        message: d.message 
      })));
      return;
    }

    const userId = this.requireAuth(req, res);
    if (!userId) return;

    // Handle file uploads (if any)
    const files = req.files as Express.Multer.File[] || [];
    
    const result = await challengeService.submitEntry(challengeId, roundId, userId, {
      ...value,
      files
    });

    this.responseUtils.handleServiceResult(res, result, 'Submission created successfully', 201);
  });

  /**
   * Get my submissions
   * GET /api/v1/challenges/:challengeId/my-submissions
   */
  getMySubmissions = this.asyncHandler(async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    const { challengeId } = req.params;
    const { roundId } = req.query;

    // Validate challenge ID
    const { error: idError } = challengeIdSchema.validate(challengeId);
    if (idError) {
      this.responseUtils.error(res, 'INVALID_CHALLENGE_ID', 'Invalid challenge ID format', idError.details[0].message);
      return;
    }

    const userId = this.requireAuth(req, res);
    if (!userId) return;

    const result = await challengeService.getMySubmissions(challengeId, userId, {
      roundId: roundId as string
    });

    this.responseUtils.handleServiceResult(res, result, 'Submissions retrieved successfully');
  });

  /**
   * Get submission details
   * GET /api/v1/challenges/:challengeId/submissions/:submissionId
   */
  getSubmissionDetails = this.asyncHandler(async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    const { challengeId, submissionId } = req.params;

    // Validate IDs
    const { error: challengeIdError } = challengeIdSchema.validate(challengeId);
    const { error: submissionIdError } = challengeIdSchema.validate(submissionId);
    
    if (challengeIdError || submissionIdError) {
      this.responseUtils.error(res, 'INVALID_ID_FORMAT', 'Invalid ID format',
        challengeIdError?.details[0].message || submissionIdError?.details[0].message);
      return;
    }

    const userId = this.requireAuth(req, res);
    if (!userId) return;

    const result = await challengeService.getSubmissionDetails(challengeId, submissionId, userId);
    this.responseUtils.handleServiceResult(res, result, 'Submission details retrieved successfully');
  });

  /**
   * Update submission
   * PUT /api/v1/challenges/:challengeId/submissions/:submissionId
   */
  updateSubmission = this.asyncHandler(async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    const { challengeId, submissionId } = req.params;
    const { title, description, mediaUrls } = req.body;

    // Validate IDs
    const { error: challengeIdError } = challengeIdSchema.validate(challengeId);
    const { error: submissionIdError } = challengeIdSchema.validate(submissionId);
    
    if (challengeIdError || submissionIdError) {
      this.responseUtils.error(res, 'INVALID_ID_FORMAT', 'Invalid ID format',
        challengeIdError?.details[0].message || submissionIdError?.details[0].message);
      return;
    }

    const userId = this.requireAuth(req, res);
    if (!userId) return;

    // Handle file uploads (if any)
    const files = req.files as Express.Multer.File[] || [];

    const result = await challengeService.updateSubmission(challengeId, submissionId, userId, {
      title,
      description,
      mediaUrls,
      files
    });

    this.responseUtils.handleServiceResult(res, result, 'Submission updated successfully');
  });

  /**
   * Delete submission
   * DELETE /api/v1/challenges/:challengeId/submissions/:submissionId
   */
  deleteSubmission = this.asyncHandler(async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    const { challengeId, submissionId } = req.params;

    // Validate IDs
    const { error: challengeIdError } = challengeIdSchema.validate(challengeId);
    const { error: submissionIdError } = challengeIdSchema.validate(submissionId);
    
    if (challengeIdError || submissionIdError) {
      this.responseUtils.error(res, 'INVALID_ID_FORMAT', 'Invalid ID format',
        challengeIdError?.details[0].message || submissionIdError?.details[0].message);
      return;
    }

    const userId = this.requireAuth(req, res);
    if (!userId) return;

    // This method would need to be implemented in the service
    // const result = await challengeService.deleteSubmission(challengeId, submissionId, userId);
    
    // For now, return not implemented
    this.responseUtils.error(res, 'NOT_IMPLEMENTED', 'Delete submission not yet implemented', null, 501);
  });

  /**
   * Get all submissions for a challenge (Admin only)
   * GET /api/v1/challenges/:challengeId/submissions
   */
  getAllSubmissions = this.asyncHandler(async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    const { challengeId } = req.params;
    const { roundId, page = 1, limit = 20, status } = req.query;

    // Validate challenge ID
    const { error: idError } = challengeIdSchema.validate(challengeId);
    if (idError) {
      this.responseUtils.error(res, 'INVALID_CHALLENGE_ID', 'Invalid challenge ID format', idError.details[0].message);
      return;
    }

    // TODO: Add admin authorization check here

    const filters = {
      roundId: roundId as string,
      status: status as string,
      page: Math.max(1, parseInt(page as string) || 1),
      limit: Math.min(100, Math.max(1, parseInt(limit as string) || 20))
    };

    // This method would need to be implemented in the service
    // const result = await challengeService.getAllSubmissions(challengeId, filters);
    
    // For now, return not implemented
    this.responseUtils.error(res, 'NOT_IMPLEMENTED', 'Get all submissions not yet implemented', null, 501);
  });
}

export const challengeSubmissionController = new ChallengeSubmissionController();
export default challengeSubmissionController;
