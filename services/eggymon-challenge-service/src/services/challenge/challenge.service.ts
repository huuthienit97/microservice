// Main Challenge Service - Orchestrator
// Coordinates between all modular services

import { challengeCrudService } from './core/challenge-crud.service';
import { challengeQueryService } from './core/challenge-query.service';
import { challengeFormatService } from './core/challenge-format.service';
import { categoryService } from './categories/category.service';
import { roundService } from './rounds/round.service';
import { submissionService } from './submissions/submission.service';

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
} from './shared/types';

/**
 * Main Challenge Service
 * Acts as orchestrator for all challenge-related operations
 */
export class ChallengeService {

  // ===============================
  // CORE CRUD OPERATIONS
  // ===============================

  /**
   * Create a new challenge
   */
  async create(
    data: CreateChallengeRequest, 
    createdBy: string
  ): Promise<CreateChallengeResult> {
    const result = await challengeCrudService.create(data, createdBy);
    
    if (result.success && result.data) {
      return {
        success: true,
        data: challengeFormatService.formatChallengeResponse(result.data)
      };
    }
    
    return result;
  }

  /**
   * Quick create challenge
   */
  async quickCreate(
    data: { title: string; description: string }, 
    createdBy: string
  ): Promise<CreateChallengeResult> {
    const result = await challengeCrudService.quickCreate(data, createdBy);
    
    if (result.success && result.data) {
      return {
        success: true,
        data: challengeFormatService.formatChallengeResponse(result.data)
      };
    }
    
    return result;
  }

  /**
   * Get challenge by ID
   */
  async getById(id: string, includeExtended: boolean = false): Promise<ChallengeResponse | null> {
    const challenge = await challengeCrudService.getById(id, includeExtended);
    
    if (!challenge) return null;
    
    return includeExtended 
      ? challengeFormatService.formatExtendedChallengeResponse(challenge)
      : challengeFormatService.formatChallengeResponse(challenge);
  }

  /**
   * Update challenge
   */
  async update(id: string, data: UpdateChallengeRequest): Promise<UpdateChallengeResult> {
    const result = await challengeCrudService.update(id, data);
    
    if (result.success && result.data) {
      return {
        success: true,
        data: challengeFormatService.formatChallengeResponse(result.data)
      };
    }
    
    return result;
  }

  /**
   * Delete challenge
   */
  async delete(id: string): Promise<DeleteChallengeResult> {
    return await challengeCrudService.delete(id);
  }

  // ===============================
  // QUERY OPERATIONS
  // ===============================

  /**
   * List challenges with filtering and pagination
   */
  async list(filters: ChallengeListQuery = {}): Promise<ChallengeListResponse> {
    const result = await challengeQueryService.list(filters);
    
    if (result.success && result.data) {
      return {
        success: true,
        data: {
          ...result.data,
          challenges: challengeFormatService.formatChallengeCards(result.data.challenges)
        }
      };
    }
    
    return result;
  }

  /**
   * Get admin challenges (all statuses)
   */
  async getAdminChallenges(filters: ChallengeListQuery = {}): Promise<ChallengeListResponse> {
    const result = await challengeQueryService.getAdminChallenges(filters);
    
    if (result.success && result.data) {
      return {
        success: true,
        data: {
          ...result.data,
          challenges: result.data.challenges.map((challenge: any) => 
            challengeFormatService.formatAdminChallengeResponse(challenge)
          )
        }
      };
    }
    
    return result;
  }

  /**
   * Get public challenges (published only)
   */
  async getPublicChallenges(filters: ChallengeListQuery = {}): Promise<ChallengeListResponse> {
    return this.list(filters);
  }

  /**
   * Search challenges
   */
  async searchChallenges(query: string, options: any = {}): Promise<ServiceResult<ChallengeResponse[]>> {
    const result = await challengeQueryService.searchChallenges(query, options);
    
    if (result.success && result.data) {
      return {
        success: true,
        data: challengeFormatService.formatChallengeCards(result.data)
      };
    }
    
    return result;
  }

  /**
   * Get featured challenges
   */
  async getFeaturedChallenges(limit: number = 6): Promise<ServiceResult<ChallengeResponse[]>> {
    const result = await challengeQueryService.getFeaturedChallenges(limit);
    
    if (result.success && result.data) {
      return {
        success: true,
        data: challengeFormatService.formatChallengeCards(result.data)
      };
    }
    
    return result;
  }

  /**
   * Get trending challenges
   */
  async getTrendingChallenges(limit: number = 10): Promise<ServiceResult<ChallengeResponse[]>> {
    const result = await challengeQueryService.getTrendingChallenges(limit);
    
    if (result.success && result.data) {
      return {
        success: true,
        data: challengeFormatService.formatChallengeCards(result.data)
      };
    }
    
    return result;
  }

  /**
   * Get challenge statistics
   */
  async getChallengeStats(challengeId: string): Promise<ServiceResult<any>> {
    return await challengeQueryService.getChallengeStats(challengeId);
  }

  /**
   * Get challenge timeline/progress
   */
  async getChallengeProgress(challengeId: string): Promise<ServiceResult<any>> {
    const challenge = await challengeCrudService.getById(challengeId, false);
    
    if (!challenge) {
      return {
        success: false,
        error: {
          code: 'CHALLENGE_NOT_FOUND',
          message: 'Challenge not found'
        }
      };
    }

    const timeline = challengeFormatService.formatChallengeTimeline(challenge);
    
    return {
      success: true,
      data: timeline
    };
  }

  // ===============================
  // BULK OPERATIONS
  // ===============================

  /**
   * Bulk delete challenges
   */
  async bulkDelete(ids: string[]): Promise<ServiceResult<{ deletedCount: number }>> {
    return await challengeCrudService.bulkDelete(ids);
  }

  /**
   * Bulk update status
   */
  async bulkUpdateStatus(ids: string[], status: string): Promise<ServiceResult<{ updatedCount: number }>> {
    return await challengeCrudService.bulkUpdateStatus(ids, status);
  }

  // ===============================
  // CATEGORY OPERATIONS
  // ===============================

  /**
   * Get all active categories
   */
  async getActiveCategories(): Promise<ServiceResult<any[]>> {
    return await categoryService.getActiveCategories();
  }

  /**
   * Get all categories (admin view)
   */
  async getAllCategories(): Promise<ServiceResult<any[]>> {
    return await categoryService.getAllCategories();
  }

  /**
   * Get category by ID with recent challenges
   */
  async getCategoryById(id: string): Promise<ServiceResult<any>> {
    return await categoryService.getCategoryById(id);
  }

  /**
   * Create new category
   */
  async createCategory(data: {
    name: string;
    description?: string;
    iconUrl?: string;
    color?: string;
    sortOrder?: number;
  }): Promise<ServiceResult<any>> {
    return await categoryService.createCategory(data);
  }

  /**
   * Update category
   */
  async updateCategory(id: string, data: {
    name?: string;
    description?: string;
    iconUrl?: string;
    color?: string;
    sortOrder?: number;
    isActive?: boolean;
  }): Promise<ServiceResult<any>> {
    return await categoryService.updateCategory(id, data);
  }

  /**
   * Delete category
   */
  async deleteCategory(id: string): Promise<ServiceResult<{ message: string }>> {
    return await categoryService.deleteCategory(id);
  }

  /**
   * Get category statistics
   */
  async getCategoryStats(id: string): Promise<ServiceResult<any>> {
    return await categoryService.getCategoryStats(id);
  }

  /**
   * Reorder categories
   */
  async reorderCategories(categoryOrders: { id: string; sortOrder: number }[]): Promise<ServiceResult<{ message: string }>> {
    return await categoryService.reorderCategories(categoryOrders);
  }

  /**
   * Initialize default categories
   */
  async initializeDefaultCategories(): Promise<ServiceResult<any[]>> {
    return await categoryService.initializeDefaultCategories();
  }

  // ===============================
  // ROUND OPERATIONS
  // ===============================

  /**
   * Get all rounds for a challenge
   */
  async getRounds(challengeId: string): Promise<ServiceResult<any>> {
    return await roundService.getRounds(challengeId);
  }

  /**
   * Get round by ID
   */
  async getRoundById(challengeId: string, roundId: string): Promise<ServiceResult<any>> {
    return await roundService.getRoundById(challengeId, roundId);
  }

  /**
   * Create new round
   */
  async createRound(challengeId: string, roundData: any): Promise<ServiceResult<any>> {
    return await roundService.createRound(challengeId, roundData);
  }

  /**
   * Update round
   */
  async updateRound(challengeId: string, roundId: string, updateData: any): Promise<ServiceResult<any>> {
    return await roundService.updateRound(challengeId, roundId, updateData);
  }

  /**
   * Delete round
   */
  async deleteRound(challengeId: string, roundId: string): Promise<ServiceResult<any>> {
    return await roundService.deleteRound(challengeId, roundId);
  }

  /**
   * Get round statistics
   */
  async getRoundStats(challengeId: string, roundId: string): Promise<ServiceResult<any>> {
    return await roundService.getRoundStats(challengeId, roundId);
  }

  /**
   * Update round status
   */
  async updateRoundStatus(challengeId: string, roundId: string, status: string): Promise<ServiceResult<any>> {
    return await roundService.updateRoundStatus(challengeId, roundId, status);
  }

  // ===============================
  // STUB METHODS FOR FUTURE MODULES
  // ===============================

  // Participant Management (to be implemented in participants module)
  async getParticipants(challengeId: string): Promise<ServiceResult<any>> {
    return {
      success: true,
      data: [],
      error: { code: 'NOT_IMPLEMENTED', message: 'Participant management module not yet implemented' }
    };
  }

  async registerParticipant(challengeId: string, userId: string): Promise<ServiceResult<any>> {
    return {
      success: false,
      error: {
        code: 'NOT_IMPLEMENTED',
        message: 'Participant management module not yet implemented'
      }
    };
  }

  // Scoring & Leaderboard (to be implemented in scoring module)
  async getMyScores(challengeId: string, userId: string): Promise<ServiceResult<any>> {
    return {
      success: true,
      data: {
        participant: {
          totalScore: 0,
          currentRound: 1,
          status: 'NOT_REGISTERED'
        },
        submissions: []
      },
      error: { code: 'NOT_IMPLEMENTED', message: 'Scoring module not yet implemented' }
    };
  }

  async getLeaderboard(challengeId: string, options: { limit?: number } = {}): Promise<ServiceResult<any>> {
    return {
      success: true,
      data: [],
      error: { code: 'NOT_IMPLEMENTED', message: 'Scoring module not yet implemented' }
    };
  }

  // Submission Management (to be implemented in submissions module)
  async submitEntry(challengeId: string, roundId: string, userId: string, submissionData: any): Promise<ServiceResult<any>> {
    try {
      // Import prisma for participant lookup
      const { PrismaClient } = require('@prisma/client');
      const prisma = new PrismaClient() as any;

      // Find participant for this user and challenge
      const participant = await prisma.participant.findFirst({
        where: {
          challengeId: challengeId,
          userId: userId
        }
      });

      if (!participant) {
        return {
          success: false,
          error: {
            code: 'PARTICIPANT_NOT_FOUND',
            message: 'User is not registered for this challenge'
          }
        };
      }

      // Validate round timing - check if submission is within round time window
      const round = await prisma.round.findFirst({
        where: {
          id: roundId,
          challengeId: challengeId,
          status: 'ACTIVE'
        }
      });

      if (!round) {
        return {
          success: false,
          error: {
            code: 'ROUND_NOT_FOUND',
            message: 'Round not found or not active'
          }
        };
      }

      // Check if current time is within round submission window
      const now = new Date();
      if (now < round.startDate || now > round.endDate) {
        return {
          success: false,
          error: {
            code: 'ROUND_NOT_ACTIVE',
            message: `Round submission period is from ${round.startDate.toISOString()} to ${round.endDate.toISOString()}. Current time: ${now.toISOString()}`
          }
        };
      }

      // Create submission using submission service
      const createSubmissionData = {
        challengeId: challengeId,
        participantId: participant.id,
        roundId: roundId,
        title: submissionData.title,
        description: submissionData.description,
        submissionData: submissionData.submissionData || submissionData,
        fileIds: submissionData.fileIds
      };

      const result = await submissionService.createSubmission(createSubmissionData);

      return result;
    } catch (error: any) {
      console.error('Submit entry error:', error);
      return {
        success: false,
        error: {
          code: 'SUBMISSION_ERROR',
          message: error.message || 'Failed to submit entry'
        }
      };
    }
  }

  async getMySubmissions(challengeId: string, userId: string, filters: any = {}): Promise<ServiceResult<any>> {
    return {
      success: true,
      data: [],
      error: { code: 'NOT_IMPLEMENTED', message: 'Submission management module not yet implemented' }
    };
  }
}

// ===============================
// EXPORT SERVICE INSTANCE
// ===============================

export const challengeService = new ChallengeService();
export default challengeService;
