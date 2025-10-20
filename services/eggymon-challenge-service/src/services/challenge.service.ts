// Legacy Challenge Service - Now uses modular architecture
// This file is kept for backward compatibility

import { challengeService as modularChallengeService } from './challenge/challenge.service';
import {
  CreateChallengeRequest,
  UpdateChallengeRequest,
  ChallengeListQuery,
  ChallengeResponse,
  ChallengeListResponse,
  CreateChallengeResult,
  UpdateChallengeResult,
  DeleteChallengeResult,
  ServiceResult
} from '@/types/challenge.types';

// ===============================
// LEGACY CHALLENGE SERVICE CLASS
// Delegates to modular services for backward compatibility
// ===============================

export class ChallengeService {
  
  /**
   * Create a new challenge
   */
  async create(
    data: CreateChallengeRequest, 
    createdBy: string
  ): Promise<CreateChallengeResult> {
    return modularChallengeService.create(data, createdBy);
  }

  /**
   * Quick create challenge
   */
  async quickCreate(
    data: { title: string; description: string }, 
    createdBy: string
  ): Promise<CreateChallengeResult> {
    return modularChallengeService.quickCreate(data, createdBy);
  }

  /**
   * List challenges with filtering and pagination
   */
  async list(filters: ChallengeListQuery = {}): Promise<ChallengeListResponse> {
    return modularChallengeService.list(filters);
  }

  /**
   * Get admin challenges (all statuses)
   */
  async getAdminChallenges(filters: ChallengeListQuery = {}): Promise<ChallengeListResponse> {
    return modularChallengeService.getAdminChallenges(filters);
  }

  /**
   * Get public challenges (published only)
   */
  async getPublicChallenges(filters: ChallengeListQuery = {}): Promise<ChallengeListResponse> {
    return modularChallengeService.getPublicChallenges(filters);
  }

  /**
   * Get challenge by ID
   */
  async getById(id: string): Promise<ChallengeResponse | null> {
    return modularChallengeService.getById(id, false);
  }

  /**
   * Update challenge
   */
  async update(id: string, data: UpdateChallengeRequest): Promise<UpdateChallengeResult> {
    return modularChallengeService.update(id, data);
  }

  /**
   * Delete challenge
   */
  async delete(id: string): Promise<DeleteChallengeResult> {
    return modularChallengeService.delete(id);
  }

  /**
   * Bulk delete challenges
   */
  async bulkDelete(ids: string[]): Promise<ServiceResult<{ deletedCount: number }>> {
    return modularChallengeService.bulkDelete(ids);
  }

  /**
   * Bulk update challenge status
   */
  async bulkUpdateStatus(ids: string[], status: string): Promise<ServiceResult<{ updatedCount: number }>> {
    return modularChallengeService.bulkUpdateStatus(ids, status);
  }

  // ===============================
  // STUB METHODS FOR NEW FEATURES
  // ===============================

  async getRounds(challengeId: string): Promise<ServiceResult<any>> {
    return modularChallengeService.getRounds(challengeId);
  }

  async createRound(challengeId: string, roundData: any): Promise<ServiceResult<any>> {
    return modularChallengeService.createRound(challengeId, roundData);
  }

  async getRoundById(challengeId: string, roundId: string): Promise<ServiceResult<any>> {
    return modularChallengeService.getRoundById(challengeId, roundId);
  }

  async updateRound(challengeId: string, roundId: string, updateData: any): Promise<ServiceResult<any>> {
    return modularChallengeService.updateRound(challengeId, roundId, updateData);
  }

  async deleteRound(challengeId: string, roundId: string): Promise<ServiceResult<any>> {
    return modularChallengeService.deleteRound(challengeId, roundId);
  }

  async getRoundStats(challengeId: string, roundId: string): Promise<ServiceResult<any>> {
    return modularChallengeService.getRoundStats(challengeId, roundId);
  }

  async updateRoundStatus(challengeId: string, roundId: string, status: string): Promise<ServiceResult<any>> {
    return modularChallengeService.updateRoundStatus(challengeId, roundId, status);
  }

  async getParticipants(challengeId: string): Promise<ServiceResult<any>> {
    return modularChallengeService.getParticipants(challengeId);
  }

  async registerParticipant(challengeId: string, userId: string): Promise<ServiceResult<any>> {
    return modularChallengeService.registerParticipant(challengeId, userId);
  }

  async unregisterParticipant(challengeId: string, userId: string): Promise<ServiceResult<any>> {
        return {
          success: false,
          error: {
        code: 'NOT_IMPLEMENTED',
        message: 'Participant management not implemented yet'
      }
    };
  }

  async getMyParticipation(challengeId: string, userId: string): Promise<ServiceResult<any>> {
        return {
          success: false,
          error: {
        code: 'NOT_REGISTERED',
        message: 'You are not registered for this challenge'
      }
    };
  }

  async getMyScores(challengeId: string, userId: string): Promise<ServiceResult<any>> {
    return modularChallengeService.getMyScores(challengeId, userId);
  }

  async getLeaderboard(challengeId: string, options: { limit?: number } = {}): Promise<ServiceResult<any>> {
    return modularChallengeService.getLeaderboard(challengeId, options);
  }

  async getChallengeProgress(challengeId: string): Promise<ServiceResult<any>> {
    return modularChallengeService.getChallengeProgress(challengeId);
  }

  async submitEntry(challengeId: string, roundId: string, userId: string, submissionData: any): Promise<ServiceResult<any>> {
    return modularChallengeService.submitEntry(challengeId, roundId, userId, submissionData);
  }

  async getMySubmissions(challengeId: string, userId: string, filters: any = {}): Promise<ServiceResult<any>> {
    return modularChallengeService.getMySubmissions(challengeId, userId, filters);
  }

  async getSubmissionDetails(challengeId: string, submissionId: string, userId: string): Promise<ServiceResult<any>> {
        return {
          success: false,
          error: {
        code: 'SUBMISSION_NOT_FOUND',
        message: 'Submission not found'
      }
    };
  }

  async updateSubmission(challengeId: string, submissionId: string, userId: string, updateData: any): Promise<ServiceResult<any>> {
      return {
        success: false,
        error: {
        code: 'NOT_IMPLEMENTED',
        message: 'Submission update not implemented yet'
      }
    };
  }

  // ===============================
  // CATEGORY OPERATIONS
  // ===============================

  async getActiveCategories(): Promise<ServiceResult<any[]>> {
    return modularChallengeService.getActiveCategories();
  }

  async getAllCategories(): Promise<ServiceResult<any[]>> {
    return modularChallengeService.getAllCategories();
  }

  async getCategoryById(id: string): Promise<ServiceResult<any>> {
    return modularChallengeService.getCategoryById(id);
  }

  async createCategory(data: any): Promise<ServiceResult<any>> {
    return modularChallengeService.createCategory(data);
  }

  async updateCategory(id: string, data: any): Promise<ServiceResult<any>> {
    return modularChallengeService.updateCategory(id, data);
  }

  async deleteCategory(id: string): Promise<ServiceResult<{ message: string }>> {
    return modularChallengeService.deleteCategory(id);
  }

  async getCategoryStats(id: string): Promise<ServiceResult<any>> {
    return modularChallengeService.getCategoryStats(id);
  }

  async reorderCategories(categoryOrders: { id: string; sortOrder: number }[]): Promise<ServiceResult<{ message: string }>> {
    return modularChallengeService.reorderCategories(categoryOrders);
  }

  async initializeDefaultCategories(): Promise<ServiceResult<any[]>> {
    return modularChallengeService.initializeDefaultCategories();
  }

  // ===============================
  // PRIVATE HELPER METHODS
  // ===============================

  /**
   * Format challenge response
   * @deprecated Use challengeFormatService instead
   */
  private formatChallengeResponse(challenge: any): ChallengeResponse {
    return {
      id: challenge.id,
      title: challenge.title,
      description: challenge.description,
      shortDescription: challenge.shortDescription,
      status: challenge.status,
      visibility: challenge.visibility,
      isFreeContest: challenge.isFreeContest,
      entryFee: Number(challenge.entryFee),
      maxParticipants: challenge.maxParticipants,
      minParticipants: challenge.minParticipants,
      registrationStartDate: challenge.registrationStartDate?.toISOString(),
      registrationEndDate: challenge.registrationEndDate?.toISOString(),
      submissionStartDate: challenge.submissionStartDate?.toISOString(),
      submissionEndDate: challenge.submissionEndDate?.toISOString(),
      evaluationEndDate: challenge.evaluationEndDate?.toISOString(),
      announcementDate: challenge.announcementDate?.toISOString(),
      totalPrizePool: Number(challenge.totalPrizePool),
      prizeDistribution: challenge.prizeDistribution,
      nftRewards: challenge.nftRewards,
      pointRewards: challenge.pointRewards,
      submissionRequirements: challenge.submissionRequirements,
      judgingCriteria: challenge.judgingCriteria,
      rulesAndGuidelines: challenge.rulesAndGuidelines,
      brandColors: challenge.brandColors,

      category: challenge.category ? {
        id: challenge.category.id,
        name: challenge.category.name,
        color: challenge.category.color,
        iconUrl: challenge.category.iconUrl
      } : undefined,
      difficultyLevel: challenge.difficultyLevel,
      bannerImageUrl: challenge.bannerImageUrl,
      thumbnailUrl: challenge.thumbnailUrl,
      createdBy: challenge.createdBy,
      createdAt: challenge.createdAt?.toISOString(),
      updatedAt: challenge.updatedAt?.toISOString(),
      viewCount: challenge.viewCount,
      participantCount: challenge.participantCount,
      submissionCount: challenge.submissionCount,
      searchTags: challenge.searchTags,
      featured: challenge.featured,
      trendingScore: Number(challenge.trendingScore)
    };
  }
}

// ===============================
// EXPORT SERVICE INSTANCE
// ===============================

export const challengeService = new ChallengeService();
export default challengeService;