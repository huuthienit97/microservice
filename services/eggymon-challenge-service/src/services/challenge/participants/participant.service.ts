import { PrismaClient } from '@prisma/client';
import { ServiceResult } from '../../../types/challenge.types';

// Type for ParticipantStatus
type ParticipantStatus = 'REGISTERED' | 'PAYMENT_PENDING' | 'QUALIFIED' | 'SUBMITTED' | 'ELIMINATED' | 'WINNER' | 'DISQUALIFIED';

const prisma = new PrismaClient() as any;

export interface ParticipantListQuery {
  page?: number;
  limit?: number;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
  status?: string;
  paymentStatus?: 'paid' | 'unpaid' | 'pending';
  currentRound?: number;
  isEliminated?: boolean;
  search?: string;
  includeSubmissions?: boolean;
  includeResults?: boolean;
  includeUserDetails?: boolean;
}

export interface ParticipantUpdateData {
  submissionStatus?: ParticipantStatus;
  entryFeePaid?: boolean;
  paymentRequired?: boolean;
  paymentTransactionId?: string | null;
  paymentDueDate?: Date | null;
  paymentMethod?: string | null;
  totalScore?: number | null;
  currentRound?: number;
  isEliminated?: boolean;
  eliminationRound?: number | null;
  notificationPrefs?: any;
  notes?: string | null;
}

export interface ParticipantStats {
  total: number;
  byStatus: { [key: string]: number };
  byRound: { [key: number]: number };
  paymentStats: {
    paid: number;
    unpaid: number;
    pending: number;
  };
  performanceStats: {
    averageScore: number;
    highestScore: number;
    lowestScore: number;
    eliminated: number;
  };
}

class ChallengeParticipantService {
  /**
   * Get participants for a challenge with filters and pagination
   */
  async getParticipants(challengeId: string, query: ParticipantListQuery): Promise<ServiceResult<any>> {
    try {
      const {
        page = 1,
        limit = 20,
        sortBy = 'registrationDate',
        sortOrder = 'desc',
        status,
        paymentStatus,
        currentRound,
        isEliminated,
        search,
        includeSubmissions = false,
        includeResults = false,
        includeUserDetails = true,
      } = query;

      // Build where clause
      const where: any = { challengeId };

      if (status) {
        where.submissionStatus = status;
      }

      if (paymentStatus === 'paid') {
        where.entryFeePaid = true;
      } else if (paymentStatus === 'unpaid') {
        where.entryFeePaid = false;
        where.paymentRequired = true;
      } else if (paymentStatus === 'pending') {
        where.entryFeePaid = false;
        where.paymentRequired = true;
        where.paymentDueDate = { gte: new Date() };
      }

      if (currentRound !== undefined) {
        where.currentRound = currentRound;
      }

      if (isEliminated !== undefined) {
        where.isEliminated = isEliminated;
      }

      if (search) {
        // Note: In real implementation, you'd join with user table for name search
        where.notes = { contains: search, mode: 'insensitive' };
      }

      // Build include clause
      const include: any = {};
      
      if (includeSubmissions) {
        include.submissions = {
          select: {
            id: true,
            title: true,
            status: true,
            submittedAt: true,
            averageScore: true,
          },
        };
      }

      if (includeResults) {
        include.results = {
          select: {
            id: true,
            finalRank: true,
            roundRank: true,
            totalScore: true,
          },
        };
      }

      // Calculate offset
      const skip = (page - 1) * limit;

      // Get participants and total count
      const [participants, totalCount] = await Promise.all([
        prisma.participant.findMany({
          where,
          include,
          skip,
          take: limit,
          orderBy: { [sortBy]: sortOrder },
        }),
        prisma.participant.count({ where }),
      ]);

      // Calculate pagination info
      const totalPages = Math.ceil(totalCount / limit);
      const hasNextPage = page < totalPages;
      const hasPrevPage = page > 1;

      return {
        success: true,
        data: {
          participants,
          pagination: {
            currentPage: page,
            totalPages,
            totalItems: totalCount,
            itemsPerPage: limit,
            hasNextPage,
            hasPrevPage,
          },
        },
      };
    } catch (error: any) {
      console.error('Error getting participants:', error);
      return {
        success: false,
        error: {
          code: 'DATABASE_ERROR',
          message: 'Failed to retrieve participants',
        },
      };
    }
  }

  /**
   * Get participant statistics for a challenge
   */
  async getParticipantStats(challengeId: string): Promise<ServiceResult<ParticipantStats>> {
    try {
      // Get all participants for the challenge
      const participants = await prisma.participant.findMany({
        where: { challengeId },
        select: {
          submissionStatus: true,
          currentRound: true,
          entryFeePaid: true,
          paymentRequired: true,
          paymentDueDate: true,
          totalScore: true,
          isEliminated: true,
        },
      });

      const total = participants.length;

      // Calculate status distribution
      const byStatus: { [key: string]: number } = {};
      participants.forEach((p: any) => {
        const status = p.submissionStatus;
        byStatus[status] = (byStatus[status] || 0) + 1;
      });

      // Calculate round distribution
      const byRound: { [key: number]: number } = {};
      participants.forEach((p: any) => {
        const round = p.currentRound;
        byRound[round] = (byRound[round] || 0) + 1;
      });

      // Calculate payment statistics
      const paymentStats = {
        paid: participants.filter((p: any) => p.entryFeePaid).length,
        unpaid: participants.filter((p: any) => p.paymentRequired && !p.entryFeePaid).length,
        pending: participants.filter((p: any) => 
          p.paymentRequired && 
          !p.entryFeePaid && 
          p.paymentDueDate && 
          p.paymentDueDate > new Date()
        ).length,
      };

      // Calculate performance statistics
      const scoresArray = participants
        .filter((p: any) => p.totalScore !== null)
        .map((p: any) => Number(p.totalScore));

      const performanceStats = {
        averageScore: scoresArray.length > 0 ? 
          scoresArray.reduce((a: number, b: number) => a + b, 0) / scoresArray.length : 0,
        highestScore: scoresArray.length > 0 ? Math.max(...scoresArray) : 0,
        lowestScore: scoresArray.length > 0 ? Math.min(...scoresArray) : 0,
        eliminated: participants.filter((p: any) => p.isEliminated).length,
      };

      return {
        success: true,
        data: {
          total,
          byStatus,
          byRound,
          paymentStats,
          performanceStats,
        },
      };
    } catch (error: any) {
      console.error('Error getting participant stats:', error);
      return {
        success: false,
        error: {
          code: 'DATABASE_ERROR',
          message: 'Failed to retrieve participant statistics',
        },
      };
    }
  }

  /**
   * Get single participant by ID
   */
  async getParticipantById(challengeId: string, participantId: string): Promise<ServiceResult<any>> {
    try {
      const participant = await prisma.participant.findFirst({
        where: {
          id: participantId,
          challengeId,
        },
        include: {
          submissions: {
            select: {
              id: true,
              title: true,
              status: true,
              submittedAt: true,
              averageScore: true,
              evaluationStatus: true,
            },
          },
          results: {
            select: {
              id: true,
              finalRank: true,
              totalScore: true,
              roundRank: true,
              createdAt: true,
            },
            orderBy: { createdAt: 'asc' },
          },
          challenge: {
            select: {
              id: true,
              title: true,
              status: true,
              entryFee: true,
              maxParticipants: true,
            },
          },
        },
      });

      if (!participant) {
        return {
          success: false,
          error: {
            code: 'PARTICIPANT_NOT_FOUND',
            message: 'Participant not found',
          },
        };
      }

      return {
        success: true,
        data: participant,
      };
    } catch (error: any) {
      console.error('Error getting participant by ID:', error);
      return {
        success: false,
        error: {
          code: 'DATABASE_ERROR',
          message: 'Failed to retrieve participant details',
        },
      };
    }
  }

  /**
   * Update participant details
   */
  async updateParticipant(
    challengeId: string, 
    participantId: string, 
    updateData: ParticipantUpdateData
  ): Promise<ServiceResult<any>> {
    try {
      // Check if participant exists
      const existingParticipant = await prisma.participant.findFirst({
        where: {
          id: participantId,
          challengeId,
        },
      });

      if (!existingParticipant) {
        return {
          success: false,
          error: {
            code: 'PARTICIPANT_NOT_FOUND',
            message: 'Participant not found',
          },
        };
      }

      // Update participant
      const updatedParticipant = await prisma.participant.update({
        where: { id: participantId },
        data: {
          ...updateData,
          updatedAt: new Date(),
        },
        include: {
          challenge: {
            select: {
              id: true,
              title: true,
            },
          },
        },
      });

      return {
        success: true,
        data: updatedParticipant,
        message: 'Participant updated successfully',
      };
    } catch (error: any) {
      console.error('Error updating participant:', error);
      return {
        success: false,
        error: {
          code: 'DATABASE_ERROR',
          message: 'Failed to update participant',
        },
      };
    }
  }

  /**
   * Remove participant from challenge
   */
  async removeParticipant(challengeId: string, participantId: string): Promise<ServiceResult<any>> {
    try {
      // Check if participant exists
      const existingParticipant = await prisma.participant.findFirst({
        where: {
          id: participantId,
          challengeId,
        },
      });

      if (!existingParticipant) {
        return {
          success: false,
          error: {
            code: 'PARTICIPANT_NOT_FOUND',
            message: 'Participant not found',
          },
        };
      }

      // Check if participant was approved (REGISTERED) before decrementing count
      const wasApproved = existingParticipant.submissionStatus === 'REGISTERED';

      // Remove participant (this will cascade delete submissions, results, etc.)
      await prisma.participant.delete({
        where: { id: participantId },
      });

      // Update challenge participant count only if participant was approved
      if (wasApproved) {
        await prisma.challenge.update({
          where: { id: challengeId },
          data: {
            participantCount: {
              decrement: 1,
            },
          },
        });
      }

      return {
        success: true,
        message: 'Participant removed successfully',
      };
    } catch (error: any) {
      console.error('Error removing participant:', error);
      return {
        success: false,
        error: {
          code: 'DATABASE_ERROR',
          message: 'Failed to remove participant',
        },
      };
    }
  }

  /**
   * Bulk update participants
   */
  async bulkUpdateParticipants(
    challengeId: string, 
    participantIds: string[], 
    updateData: ParticipantUpdateData
  ): Promise<ServiceResult<any>> {
    try {
      // Verify all participants exist and belong to the challenge
      const existingParticipants = await prisma.participant.findMany({
        where: {
          id: { in: participantIds },
          challengeId,
        },
        select: { id: true },
      });

      if (existingParticipants.length !== participantIds.length) {
        return {
          success: false,
          error: {
            code: 'SOME_PARTICIPANTS_NOT_FOUND',
            message: 'Some participants were not found or do not belong to this challenge',
          },
        };
      }

      // Perform bulk update
      const updateResult = await prisma.participant.updateMany({
        where: {
          id: { in: participantIds },
          challengeId,
        },
        data: {
          ...updateData,
          updatedAt: new Date(),
        },
      });

      return {
        success: true,
        data: {
          updatedCount: updateResult.count,
          participantIds,
        },
        message: `Successfully updated ${updateResult.count} participants`,
      };
    } catch (error: any) {
      console.error('Error bulk updating participants:', error);
      return {
        success: false,
        error: {
          code: 'DATABASE_ERROR',
          message: 'Failed to bulk update participants',
        },
      };
    }
  }

  /**
   * Export participants data
   */
  async exportParticipants(challengeId: string, format: string): Promise<ServiceResult<any>> {
    try {
      const participants = await prisma.participant.findMany({
        where: { challengeId },
        include: {
          submissions: {
            select: {
              id: true,
              title: true,
              status: true,
              submittedAt: true,
              averageScore: true,
            },
          },
          results: {
            select: {
              finalRank: true,
              totalScore: true,
              roundRank: true,
            },
          },
          challenge: {
            select: {
              title: true,
              entryFee: true,
            },
          },
        },
        orderBy: { registrationDate: 'asc' },
      });

      if (format === 'csv') {
        // Convert to CSV format
        const csvHeader = [
          'Participant ID',
          'User ID',
          'Registration Date',
          'Status',
          'Current Round',
          'Total Score',
          'Entry Fee Paid',
          'Is Eliminated',
          'Submissions Count',
          'Best Score',
        ].join(',');

        const csvRows = participants.map((p: any) => [
          p.id,
          p.userId,
          p.registrationDate.toISOString(),
          p.submissionStatus,
          p.currentRound,
          p.totalScore || 0,
          p.entryFeePaid,
          p.isEliminated,
          p.submissions.length,
          p.results.length > 0 ? Math.max(...p.results.map((r: any) => Number(r.totalScore))) : 0,
        ].join(','));

        const csvData = [csvHeader, ...csvRows].join('\n');

        return {
          success: true,
          data: csvData,
        };
      } else {
        // Return JSON format
        return {
          success: true,
          data: {
            challengeId,
            exportedAt: new Date().toISOString(),
            totalParticipants: participants.length,
            participants,
          },
        };
      }
    } catch (error: any) {
      console.error('Error exporting participants:', error);
      return {
        success: false,
        error: {
          code: 'DATABASE_ERROR',
          message: 'Failed to export participants data',
        },
      };
    }
  }
}

export const challengeParticipantService = new ChallengeParticipantService();
