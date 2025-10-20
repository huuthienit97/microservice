import { prisma } from '../shared/database.config';
import {
  CreateChallengeRequest,
  UpdateChallengeRequest,
  CreateChallengeResult,
  UpdateChallengeResult,
  DeleteChallengeResult,
  ServiceResult
} from '../shared/types';

/**
 * Challenge CRUD Operations Service
 * Handles basic Create, Read, Update, Delete operations for challenges
 */
export class ChallengeCrudService {
  
  /**
   * Parse date from various formats
   */
  private parseDate(dateInput: any): Date {
    if (!dateInput) {
      return new Date();
    }
    
    // If it's already a Date object
    if (dateInput instanceof Date) {
      return dateInput;
    }
    
    // If it's a string (ISO format)
    if (typeof dateInput === 'string') {
      return new Date(dateInput);
    }
    
    // If it's an object with year, month, day
    if (typeof dateInput === 'object' && dateInput.year && dateInput.month && dateInput.day) {
      return new Date(dateInput.year, dateInput.month - 1, dateInput.day);
    }
    
    // Default fallback
    return new Date(dateInput);
  }

  /**
   * Create a new challenge
   */
  async create(
    data: CreateChallengeRequest, 
    createdBy: string
  ): Promise<CreateChallengeResult> {
    try {
      // Auto-calculate isFreeContest from entryFee
      const isFreeContest = (data.entryFee ?? 0) === 0;

      // Create the challenge with minimal required fields
      const challenge = await prisma.challenge.create({
        data: {
          title: data.title,
          description: data.description,
          shortDescription: data.shortDescription || null,
          categoryId: data.categoryId || null,
          difficultyLevel: data.difficultyLevel ?? 3,
          maxParticipants: data.maxParticipants ?? 1000,
          minParticipants: data.minParticipants ?? 1,
          entryFee: data.entryFee ?? 0.00,
          isFreeContest,
          status: data.status || 'DRAFT',
          visibility: data.visibility || 'PUBLIC',
          registrationStartDate: this.parseDate(data.registrationStartDate),
          registrationEndDate: this.parseDate(data.registrationEndDate),
          submissionStartDate: this.parseDate(data.submissionStartDate || data.startDate || data.registrationEndDate),
          submissionEndDate: this.parseDate(data.submissionEndDate || data.endDate || data.registrationEndDate),
          evaluationEndDate: this.parseDate(data.evaluationEndDate || data.endDate || data.registrationEndDate),
          announcementDate: this.parseDate(data.announcementDate || data.endDate || data.registrationEndDate),
          submissionRequirements: data.submissionRequirements || { 
            allowedFileTypes: ['image/*'], 
            maxFileSize: 10, 
            maxFiles: 5, 
            requiredFields: [] 
          },
          judgingCriteria: data.judgingCriteria || [],
          rulesAndGuidelines: data.rulesAndGuidelines ?? 'Follow platform guidelines. No plagiarism. Respect submission deadlines.',
          totalPrizePool: data.totalPrizePool ?? 0.00,
          prizeDistribution: data.prizeDistribution || [],
          nftRewards: data.nftRewards ?? false,
          pointRewards: data.pointRewards ?? 0,
          bannerImageUrl: data.bannerImageUrl || null,
          thumbnailUrl: data.thumbnailUrl || null,
          brandColors: data.brandColors || null,
          createdBy: createdBy || 'system',
          searchTags: data.tags || ['nft', 'challenge'],
          featured: data.featured ?? false,
        },
        include: {
          category: true,
        }
      });

      return {
        success: true,
        data: challenge
      };

    } catch (error) {
      console.error('Create challenge error:', error);
      return {
        success: false,
        error: {
          code: 'DATABASE_ERROR',
          message: 'Failed to create challenge'
        }
      };
    }
  }

  /**
   * Quick create challenge with default values
   */
  async quickCreate(
    data: { title: string; description: string }, 
    createdBy: string
  ): Promise<CreateChallengeResult> {
    try {
      const now = new Date();
      const tomorrow = new Date(now.getTime() + 24 * 60 * 60 * 1000);
      const nextWeek = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);

      const challenge = await prisma.challenge.create({
        data: {
          title: data.title,
          description: data.description,
          status: 'DRAFT',
          visibility: 'PUBLIC',
          isFreeContest: true,
          entryFee: 0,
          maxParticipants: 1000,
          minParticipants: 1,
          registrationStartDate: now,
          registrationEndDate: tomorrow,
          submissionStartDate: tomorrow,
          submissionEndDate: nextWeek,
          evaluationEndDate: new Date(nextWeek.getTime() + 24 * 60 * 60 * 1000),
          announcementDate: new Date(nextWeek.getTime() + 48 * 60 * 60 * 1000),
          submissionRequirements: { 
            allowedFileTypes: ['image/*'], 
            maxFileSize: 10, 
            maxFiles: 5, 
            requiredFields: [] 
          },
          judgingCriteria: [],
          rulesAndGuidelines: 'Standard contest rules apply.',
          totalPrizePool: 0,
          nftRewards: false,
          pointRewards: 0,
          createdBy,
          searchTags: [],
          featured: false,
        },
        include: {
          category: true,
        }
      });

      return {
        success: true,
        data: challenge
      };

    } catch (error) {
      console.error('Quick create challenge error:', error);
      return {
        success: false,
        error: {
          code: 'DATABASE_ERROR',
          message: 'Failed to create challenge'
        }
      };
    }
  }

  /**
   * Get challenge by ID
   */
  async getById(id: string, includeRelations: boolean = true): Promise<any | null> {
    try {
      const challenge = await prisma.challenge.findUnique({
        where: { id },
        include: includeRelations ? {
          category: true,
          rounds: {
            orderBy: { roundNumber: 'asc' }
          },
          participants: {
            take: 10 // Limit for performance
          }
        } : undefined
      });

      return challenge;

    } catch (error) {
      console.error('Get challenge by ID error:', error);
      return null;
    }
  }

  /**
   * Update challenge
   */
  async update(id: string, data: UpdateChallengeRequest): Promise<UpdateChallengeResult> {
    try {
      // Check if challenge exists
      const existingChallenge = await prisma.challenge.findUnique({
        where: { id }
      });

      if (!existingChallenge) {
        return {
          success: false,
          error: {
            code: 'CHALLENGE_NOT_FOUND',
            message: 'Challenge not found'
          }
        };
      }

      // Auto-calculate isFreeContest if entryFee is provided
      const updateData = { ...data };
      if (data.entryFee !== undefined) {
        updateData.isFreeContest = data.entryFee === 0;
      }

      // Update challenge
      const updatedChallenge = await prisma.challenge.update({
        where: { id },
        data: {
          ...updateData,
          updatedAt: new Date()
        },
        include: {
          category: true,
        }
      });

      return {
        success: true,
        data: updatedChallenge
      };

    } catch (error) {
      console.error('Update challenge error:', error);
      return {
        success: false,
        error: {
          code: 'DATABASE_ERROR',
          message: 'Failed to update challenge'
        }
      };
    }
  }

  /**
   * Delete challenge
   */
  async delete(id: string): Promise<DeleteChallengeResult> {
    try {
      const challenge = await prisma.challenge.findUnique({
        where: { id }
      });

      if (!challenge) {
        return {
          success: false,
          error: {
            code: 'CHALLENGE_NOT_FOUND',
            message: 'Challenge not found'
          },
          message: 'Challenge not found'
        };
      }

      // Delete challenge and all related data (cascade)
      await prisma.challenge.delete({
        where: { id }
      });

      return {
        success: true,
        message: 'Challenge deleted successfully'
      };

    } catch (error) {
      console.error('Delete challenge error:', error);
      return {
        success: false,
        error: {
          code: 'DATABASE_ERROR',
          message: 'Failed to delete challenge'
        },
        message: 'Failed to delete challenge'
      };
    }
  }

  /**
   * Bulk operations
   */
  async bulkDelete(ids: string[]): Promise<ServiceResult<{ deletedCount: number }>> {
    try {
      const result = await prisma.challenge.deleteMany({
        where: {
          id: { in: ids }
        }
      });

      return {
        success: true,
        data: { deletedCount: result.count }
      };

    } catch (error) {
      console.error('Bulk delete challenges error:', error);
      return {
        success: false,
        error: {
          code: 'DATABASE_ERROR',
          message: 'Failed to delete challenges'
        }
      };
    }
  }

  async bulkUpdateStatus(ids: string[], status: string): Promise<ServiceResult<{ updatedCount: number }>> {
    try {
      const result = await prisma.challenge.updateMany({
        where: {
          id: { in: ids }
        },
        data: {
          status: status as any,
          updatedAt: new Date()
        }
      });

      return {
        success: true,
        data: { updatedCount: result.count }
      };

    } catch (error) {
      console.error('Bulk update status error:', error);
      return {
        success: false,
        error: {
          code: 'DATABASE_ERROR',
          message: 'Failed to update challenge status'
        }
      };
    }
  }
}

export const challengeCrudService = new ChallengeCrudService();
export default challengeCrudService;
