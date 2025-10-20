/**
 * Challenge Admin Controller
 * Admin-specific operations for challenge management
 */

import { Request, Response, NextFunction } from 'express';
import { BaseController } from '../shared/base.controller';
import { challengeService } from '@/services/challenge.service';
import Joi from 'joi';
import { randomUUID } from 'crypto';

export class ChallengeAdminController extends BaseController {
  /**
   * Quick create challenge for admin (development helper)
   * POST /api/v1/challenges/admin/quick-create
   */
  quickCreate = this.asyncHandler(async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    // Minimal schema
    const schema = Joi.object({
      title: Joi.string().min(5).max(255).required(),
      description: Joi.string().min(50).max(5000).required(),
      shortDescription: Joi.string().max(500).optional(),
      categoryId: Joi.string().uuid().optional(),
      registrationHours: Joi.number().integer().min(24).default(24),
      submissionHours: Joi.number().integer().min(48).default(48),
      evaluationHours: Joi.number().integer().min(72).default(72),
      announcementDelayHours: Joi.number().integer().min(1).default(24),
      featured: Joi.boolean().default(false)
    });

    const { error, value } = schema.validate(req.body, { abortEarly: false });
    if (error) {
      this.responseUtils.validationError(res, error.details.map(d => ({ 
        field: d.path.join('.'), 
        message: d.message 
      })));
      return;
    }

    const now = new Date();
    const registrationStartDate = new Date(now.getTime() + 60 * 60 * 1000);
    const registrationEndDate = new Date(registrationStartDate.getTime() + value.registrationHours * 60 * 60 * 1000);
    const submissionStartDate = new Date(registrationEndDate.getTime() + 60 * 60 * 1000);
    const submissionEndDate = new Date(submissionStartDate.getTime() + value.submissionHours * 60 * 60 * 1000);
    const evaluationEndDate = new Date(submissionEndDate.getTime() + value.evaluationHours * 60 * 60 * 1000);
    const announcementDate = new Date(evaluationEndDate.getTime() + value.announcementDelayHours * 60 * 60 * 1000);

    const createdBy = this.getUserId(req);

    const payload: any = {
      title: value.title,
      description: value.description,
      shortDescription: value.shortDescription,
      categoryId: value.categoryId,
      difficultyLevel: 3,
      maxParticipants: 1000,
      minParticipants: 1,
      entryFee: 0,
      isFreeContest: true,
      registrationStartDate: registrationStartDate.toISOString(),
      registrationEndDate: registrationEndDate.toISOString(),
      submissionStartDate: submissionStartDate.toISOString(),
      submissionEndDate: submissionEndDate.toISOString(),
      evaluationEndDate: evaluationEndDate.toISOString(),
      announcementDate: announcementDate.toISOString(),
      submissionRequirements: {
        allowedFileTypes: ['jpg','jpeg','png','gif','pdf'],
        maxFileSize: 50,
        maxFiles: 5,
        requiredFields: ['title','description','tags']
      },
      judgingCriteria: [
        { criteriaId: randomUUID(), name: 'Creativity', description: 'Originality and creativity', weight: 40, maxScore: 100 },
        { criteriaId: randomUUID(), name: 'Technical Quality', description: 'Execution and quality', weight: 40, maxScore: 100 },
        { criteriaId: randomUUID(), name: 'Impact', description: 'Engagement and impact', weight: 20, maxScore: 100 }
      ],
      rulesAndGuidelines: 'Follow platform guidelines. No plagiarism. Respect submission deadlines.',
      totalPrizePool: 0,
      prizeDistribution: [],
      nftRewards: false,
      pointRewards: 0,
      status: 'DRAFT',
      visibility: 'PUBLIC',
      bannerImageUrl: undefined,
      thumbnailUrl: undefined,
      brandColors: undefined,
      searchTags: ['nft','challenge'],
      featured: value.featured,
    };

    const result = await challengeService.create(payload, createdBy);
    this.responseUtils.handleServiceResult(res, result, 'Challenge quick-created', 201);
  });

  /**
   * Get all challenges for admin (including private/draft)
   * GET /api/v1/challenges/admin
   */
  getAdminChallenges = this.asyncHandler(async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    // TODO: Add admin authentication middleware
    const filters: any = {
      ...this.getPaginationParams(req),
      search: this.getSearchParam(req),
      ...this.getSortParams(req),
    };

    // Add status filter if provided
    if (req.query.status) {
      filters.status = req.query.status as any; // Cast to ChallengeStatus
    }

    // Add visibility filter if provided  
    if (req.query.visibility) {
      filters.visibility = req.query.visibility as any; // Cast to ChallengeVisibility
    }

    const result = await challengeService.list(filters);

    this.responseUtils.success(res, result.data);
  });

  /**
   * Update challenge (Admin only)
   * PUT /api/v1/challenges/admin/:id
   */
  updateChallenge = this.asyncHandler(async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    const { id } = req.params;
    const updateData = req.body;
    const updatedBy = this.getUserId(req);

    // Basic validation for admin update
    const updateSchema = Joi.object({
      title: Joi.string().min(3).max(200),
      description: Joi.string().min(10).max(5000),
      shortDescription: Joi.string().max(500).allow('', null),
      status: Joi.string().valid(
        'DRAFT', 'PUBLISHED', 'REGISTRATION_OPEN', 'REGISTRATION_CLOSED',
        'SUBMISSION_OPEN', 'SUBMISSION_CLOSED', 'EVALUATION', 'COMPLETED',
        'CANCELLED', 'ARCHIVED'
      ),
      visibility: Joi.string().valid('PUBLIC', 'PRIVATE', 'INVITE_ONLY'),
      featured: Joi.boolean(),
      difficultyLevel: Joi.number().integer().min(1).max(5),
      maxParticipants: Joi.number().integer().min(1),
      minParticipants: Joi.number().integer().min(1),
      entryFee: Joi.number().min(0),
      isFreeContest: Joi.boolean(),
      searchTags: Joi.array().items(Joi.string().max(50)),
      bannerImageUrl: Joi.string().uri().allow('', null),
      thumbnailUrl: Joi.string().uri().allow('', null),
      rulesAndGuidelines: Joi.string().max(10000).allow('', null),
      
      // Timeline fields
      registrationStartDate: Joi.date().iso(),
      registrationEndDate: Joi.date().iso(),
      submissionStartDate: Joi.date().iso(),
      submissionEndDate: Joi.date().iso(),
      evaluationEndDate: Joi.date().iso(),
      announcementDate: Joi.date().iso(),
      
      // Reward fields
      totalPrizePool: Joi.number().min(0),
      nftRewards: Joi.boolean(),
      pointRewards: Joi.number().integer().min(0),
      
      // Category
      categoryId: Joi.string().pattern(/^[a-z0-9]{25}$/),
      
      // Submission requirements
      submissionRequirements: Joi.object({
        allowedFileTypes: Joi.array().items(Joi.string()),
        maxFileSize: Joi.number().integer().min(1),
        maxFiles: Joi.number().integer().min(1),
        requiredFields: Joi.array().items(Joi.string()),
      }),
    }).min(1); // At least one field must be provided

    const { error, value } = updateSchema.validate(updateData);
    if (error) {
      this.responseUtils.validationError(res, error.details[0].message);
      return;
    }

    const result = await challengeService.update(id, value);
    this.responseUtils.handleServiceResult(res, result, 'Challenge updated successfully');
  });

  /**
   * Delete challenge (Admin only)
   * DELETE /api/v1/challenges/admin/:id
   */
  deleteChallenge = this.asyncHandler(async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    const { id } = req.params;
    const deletedBy = this.getUserId(req);

    const result = await challengeService.delete(id);
    this.responseUtils.handleServiceResult(res, result, 'Challenge deleted successfully');
  });

  /**
   * Bulk delete challenges (Admin only)
   * DELETE /api/v1/challenges/admin/bulk
   */
  bulkDelete = this.asyncHandler(async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    const { ids } = req.body;

    if (!Array.isArray(ids) || ids.length === 0) {
      this.responseUtils.error(res, 'INVALID_REQUEST', 'IDs array is required');
      return;
    }

    const result = await challengeService.bulkDelete(ids);
    this.responseUtils.handleServiceResult(res, result, 'Challenges deleted successfully');
  });

  /**
   * Bulk update challenge status (Admin only)
   * PATCH /api/v1/challenges/admin/bulk-status
   */
  bulkUpdateStatus = this.asyncHandler(async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    const { ids, status } = req.body;

    if (!Array.isArray(ids) || ids.length === 0) {
      this.responseUtils.error(res, 'INVALID_REQUEST', 'IDs array is required');
      return;
    }

    if (!status) {
      this.responseUtils.error(res, 'INVALID_REQUEST', 'Status is required');
      return;
    }

    const result = await challengeService.bulkUpdateStatus(ids, status);
    this.responseUtils.handleServiceResult(res, result, 'Challenge statuses updated successfully');
  });
}

export const challengeAdminController = new ChallengeAdminController();
export default challengeAdminController;
