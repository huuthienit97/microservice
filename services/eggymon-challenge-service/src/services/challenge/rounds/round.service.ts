/**
 * Round Service - Multi-Round Challenge System
 * Quản lý các vòng thi trong challenge
 */

import { prisma } from '../shared/database.config';
import { ServiceResult } from '../shared/types';

// ===============================
// ROUND TYPES
// ===============================

export interface RoundData {
  id: string;
  challengeId: string;
  name: string;
  description?: string;
  roundNumber: number;
  startDate: string;
  endDate: string;
  evaluationDeadline?: string;
  judgeRestPeriod: boolean;
  status: string;
  createdAt: string;
  updatedAt: string;
  evaluationCount?: number;
  submissionCount?: number;
  submissionRequirements?: any;
  judgingCriteria?: any;
}

export interface CreateRoundData {
  name: string;
  description?: string;
  roundNumber: number;
  startDate: string;
  endDate: string;
  evaluationDeadline?: string;
}

export interface UpdateRoundData {
  name?: string;
  description?: string;
  startDate?: string;
  endDate?: string;
  evaluationDeadline?: string;
  judgeRestPeriod?: boolean;
  status?: string;
  submissionRequirements?: any;
}

export interface RoundStats {
  roundInfo: {
    id: string;
    name: string;
    roundNumber: number;
    status: string;
  };
  participationStats: {
    totalParticipants: number;
    submittedCount: number;
    pendingCount: number;
    eliminatedCount: number;
  };
  submissionStats: {
    totalSubmissions: number;
    averageSubmissions: number;
    lateSubmissions: number;
  };
  evaluationStats: {
    totalEvaluations: number;
    completedEvaluations: number;
    pendingEvaluations: number;
    averageScore: number;
  };
  timeStats: {
    daysRemaining: number;
    isActive: boolean;
    isOverdue: boolean;
  };
}

// ===============================
// ROUND SERVICE CLASS
// ===============================

export class RoundService {
  /**
   * Get all rounds for a challenge
   */
  async getRounds(challengeId: string): Promise<ServiceResult<RoundData[]>> {
    try {
      // Verify challenge exists
      const challenge = await prisma.challenge.findUnique({
        where: { id: challengeId }
      });

      if (!challenge) {
        return {
          success: false,
          error: {
            code: 'CHALLENGE_NOT_FOUND',
            message: 'Challenge not found'
          }
        };
      }

      const rounds = await prisma.round.findMany({
        where: { challengeId },
        select: {
          id: true,
          challengeId: true,
          name: true,
          description: true,
          roundNumber: true,
          startDate: true,
          endDate: true,
          evaluationDeadline: true,
          judgeRestPeriod: true,
          status: true,
          createdAt: true,
          updatedAt: true,
          submissionRequirements: true,
          _count: {
            select: {
              evaluations: true,
              results: true,
              submissions: true
            }
          }
        },
        orderBy: { roundNumber: 'asc' }
      });

      const formattedRounds = rounds.map((round: any) => ({
        id: round.id,
        challengeId: round.challengeId,
        name: round.name,
        description: round.description,
        roundNumber: round.roundNumber,
        startDate: round.startDate.toISOString(),
        endDate: round.endDate.toISOString(),
        evaluationDeadline: round.evaluationDeadline?.toISOString(),
        judgeRestPeriod: round.judgeRestPeriod,
        status: round.status,
        createdAt: round.createdAt.toISOString(),
        updatedAt: round.updatedAt.toISOString(),
        evaluationCount: round._count.evaluations,
        submissionCount: round._count.submissions,
        submissionRequirements: round.submissionRequirements,
        advancementRules: round.advancementCriteria ? {
          advancementType: round.advancementPercentage ? 'PERCENTAGE' : 'SCORE_THRESHOLD',
          advancementValue: round.advancementPercentage || round.minScoreRequired || 0,
          minParticipants: round.maxParticipants
        } : null
      }));

      return {
        success: true,
        data: formattedRounds
      };

    } catch (error) {
      console.error('Get rounds error:', error);
      return {
        success: false,
        error: {
          code: 'GET_ROUNDS_ERROR',
          message: 'Failed to retrieve rounds',
          details: error instanceof Error ? error.message : 'Unknown error'
        }
      };
    }
  }

  /**
   * Get round by ID
   */
  async getRoundById(challengeId: string, roundId: string): Promise<ServiceResult<RoundData>> {
    try {
      const round = await prisma.round.findFirst({
        where: {
          id: roundId,
          challengeId
        },
        select: {
          id: true,
          challengeId: true,
          name: true,
          description: true,
          roundNumber: true,
          startDate: true,
          endDate: true,
          evaluationDeadline: true,
          judgeRestPeriod: true,
          status: true,
          createdAt: true,
          updatedAt: true,
          submissionRequirements: true,
          advancementCriteria: true,
          advancementPercentage: true,
          minScoreRequired: true,
          maxParticipants: true,
          _count: {
            select: {
              evaluations: true,
              results: true,
              submissions: true
            }
          }
        }
      });

      if (!round) {
        return {
          success: false,
          error: {
            code: 'ROUND_NOT_FOUND',
            message: 'Round not found'
          }
        };
      }

      const formattedRound: RoundData = {
        id: round.id,
        challengeId: round.challengeId,
        name: round.name,
        description: round.description,
        roundNumber: round.roundNumber,
        startDate: round.startDate.toISOString(),
        endDate: round.endDate.toISOString(),
        evaluationDeadline: round.evaluationDeadline?.toISOString(),
        judgeRestPeriod: round.judgeRestPeriod,
        status: round.status,
        createdAt: round.createdAt.toISOString(),
        updatedAt: round.updatedAt.toISOString(),
        evaluationCount: (round as any)._count.evaluations,
        submissionCount: (round as any)._count.submissions,
        submissionRequirements: round.submissionRequirements
      };

      return {
        success: true,
        data: formattedRound
      };

    } catch (error) {
      console.error('Get round by ID error:', error);
      return {
        success: false,
        error: {
          code: 'GET_ROUND_ERROR',
          message: 'Failed to retrieve round',
          details: error instanceof Error ? error.message : 'Unknown error'
        }
      };
    }
  }

  /**
   * Create new round
   */
  async createRound(challengeId: string, roundData: CreateRoundData): Promise<ServiceResult<RoundData>> {
    try {
      // Verify challenge exists
      const challenge = await prisma.challenge.findUnique({
        where: { id: challengeId }
      });

      if (!challenge) {
        return {
          success: false,
          error: {
            code: 'CHALLENGE_NOT_FOUND',
            message: 'Challenge not found'
          }
        };
      }

      // Check if round number already exists
      const existingRound = await prisma.round.findFirst({
        where: {
          challengeId,
          roundNumber: roundData.roundNumber
        }
      });

      if (existingRound) {
        return {
          success: false,
          error: {
            code: 'ROUND_NUMBER_EXISTS',
            message: `Round number ${roundData.roundNumber} already exists`
          }
        };
      }

      // Validate dates
      const startDate = new Date(roundData.startDate);
      const endDate = new Date(roundData.endDate);

      if (startDate >= endDate) {
        return {
          success: false,
          error: {
            code: 'INVALID_DATE_RANGE',
            message: 'Start date must be before end date'
          }
        };
      }

      // Validate round dates are within challenge submission period
      // Allow dates from 00:00 of the submission start date
      const minAllowedStart = new Date(challenge.submissionStartDate);
      minAllowedStart.setHours(0, 0, 0, 0);

      if (startDate < minAllowedStart || endDate > challenge.submissionEndDate) {
        return {
          success: false,
          error: {
            code: 'ROUND_OUTSIDE_SUBMISSION_PERIOD',
            message: `Round dates must be within challenge submission period (${minAllowedStart.toISOString()} - ${challenge.submissionEndDate.toISOString()})`
          }
        };
      }

      // Check for date conflicts with existing rounds
      const existingRounds = await prisma.round.findMany({
        where: { challengeId },
        select: {
          id: true,
          roundNumber: true,
          startDate: true,
          endDate: true
        }
      });

      // Check for overlapping rounds
      for (const existingRound of existingRounds) {
        if (startDate < existingRound.endDate && endDate > existingRound.startDate) {
          return {
            success: false,
            error: {
              code: 'ROUND_DATE_CONFLICT',
              message: `Round dates conflict with existing round ${existingRound.roundNumber} (${existingRound.startDate.toISOString()} - ${existingRound.endDate.toISOString()})`
            }
          };
        }
      }

      const newRound = await prisma.round.create({
        data: {
          challengeId,
          name: roundData.name,
          description: roundData.description,
          roundNumber: roundData.roundNumber,
          startDate,
          endDate,
          evaluationDeadline: roundData.evaluationDeadline ? new Date(roundData.evaluationDeadline) : null,
          judgeRestPeriod: true
        },
        include: {
          _count: {
            select: {
              evaluations: true,
              results: true
            }
          }
        }
      });

      const formattedRound: RoundData = {
        id: newRound.id,
        challengeId: newRound.challengeId,
        name: newRound.name,
        description: newRound.description,
        roundNumber: newRound.roundNumber,
        startDate: newRound.startDate.toISOString(),
        endDate: newRound.endDate.toISOString(),
        evaluationDeadline: newRound.evaluationDeadline?.toISOString(),
        judgeRestPeriod: newRound.judgeRestPeriod,
        status: newRound.status,
        createdAt: newRound.createdAt.toISOString(),
        updatedAt: newRound.updatedAt.toISOString(),
        evaluationCount: (newRound as any)._count.evaluations,
        submissionCount: (newRound as any)._count.results
      };

      return {
        success: true,
        data: formattedRound
      };

    } catch (error) {
      console.error('Create round error:', error);
      return {
        success: false,
        error: {
          code: 'CREATE_ROUND_ERROR',
          message: 'Failed to create round',
          details: error instanceof Error ? error.message : 'Unknown error'
        }
      };
    }
  }

  /**
   * Update round
   */
  async updateRound(challengeId: string, roundId: string, updateData: UpdateRoundData): Promise<ServiceResult<RoundData>> {
    try {
      // Verify round exists and belongs to challenge
      const existingRound = await prisma.round.findFirst({
        where: { 
          id: roundId,
          challengeId 
        }
      });

      if (!existingRound) {
        return {
          success: false,
          error: {
            code: 'ROUND_NOT_FOUND',
            message: 'Round not found'
          }
        };
      }

      // Validate dates if provided
      if (updateData.startDate && updateData.endDate) {
        const startDate = new Date(updateData.startDate);
        const endDate = new Date(updateData.endDate);

        if (startDate >= endDate) {
          return {
            success: false,
            error: {
              code: 'INVALID_DATE_RANGE',
              message: 'Start date must be before end date'
            }
          };
        }

        // Get challenge for submission period validation
        const challenge = await prisma.challenge.findUnique({
          where: { id: challengeId },
          select: { submissionStartDate: true, submissionEndDate: true }
        });

        if (!challenge) {
          return {
            success: false,
            error: {
              code: 'CHALLENGE_NOT_FOUND',
              message: 'Challenge not found'
            }
          };
        }

        // Validate round dates are within challenge submission period
        const minAllowedStart = new Date(challenge.submissionStartDate);
        minAllowedStart.setHours(0, 0, 0, 0);

        if (startDate < minAllowedStart || endDate > challenge.submissionEndDate) {
          return {
            success: false,
            error: {
              code: 'ROUND_OUTSIDE_SUBMISSION_PERIOD',
              message: `Round dates must be within challenge submission period (${minAllowedStart.toISOString()} - ${challenge.submissionEndDate.toISOString()})`
            }
          };
        }

        // Check for date conflicts with other rounds (exclude current round)
        const otherRounds = await prisma.round.findMany({
          where: {
            challengeId,
            id: { not: roundId } // Exclude current round
          },
          select: { id: true, roundNumber: true, startDate: true, endDate: true }
        });

        for (const otherRound of otherRounds) {
          if (startDate < otherRound.endDate && endDate > otherRound.startDate) {
            return {
              success: false,
              error: {
                code: 'ROUND_DATE_CONFLICT',
                message: `Round dates conflict with existing round ${otherRound.roundNumber} (${otherRound.startDate.toISOString()} - ${otherRound.endDate.toISOString()})`
              }
            };
          }
        }
      }

      const updateFields: any = {};

      if (updateData.name) updateFields.name = updateData.name;
      if (updateData.description !== undefined) updateFields.description = updateData.description;
      if (updateData.startDate) updateFields.startDate = new Date(updateData.startDate);
      if (updateData.endDate) updateFields.endDate = new Date(updateData.endDate);
      if (updateData.evaluationDeadline) updateFields.evaluationDeadline = new Date(updateData.evaluationDeadline);
      if (updateData.judgeRestPeriod !== undefined) updateFields.judgeRestPeriod = updateData.judgeRestPeriod;
      if (updateData.status) updateFields.status = updateData.status;
      if (updateData.submissionRequirements !== undefined) updateFields.submissionRequirements = updateData.submissionRequirements;

      const updatedRound = await prisma.round.update({
        where: { id: roundId },
        data: updateFields,
        include: {
          _count: {
            select: {
              evaluations: true,
              results: true
            }
          }
        }
      });

      const formattedRound: RoundData = {
        id: updatedRound.id,
        challengeId: updatedRound.challengeId,
        name: updatedRound.name,
        description: updatedRound.description,
        roundNumber: updatedRound.roundNumber,
        startDate: updatedRound.startDate.toISOString(),
        endDate: updatedRound.endDate.toISOString(),
        evaluationDeadline: updatedRound.evaluationDeadline?.toISOString(),
        judgeRestPeriod: updatedRound.judgeRestPeriod,
        status: updatedRound.status,
        createdAt: updatedRound.createdAt.toISOString(),
        updatedAt: updatedRound.updatedAt.toISOString(),
        evaluationCount: (updatedRound as any)._count.evaluations,
        submissionCount: (updatedRound as any)._count.results
      };

      return {
        success: true,
        data: formattedRound
      };

    } catch (error) {
      console.error('Update round error:', error);
      return {
        success: false,
        error: {
          code: 'UPDATE_ROUND_ERROR',
          message: 'Failed to update round',
          details: error instanceof Error ? error.message : 'Unknown error'
        }
      };
    }
  }

  /**
   * Delete round
   */
  async deleteRound(challengeId: string, roundId: string): Promise<ServiceResult<{ message: string }>> {
    try {
      // Verify round exists and belongs to challenge
      const existingRound = await prisma.round.findFirst({
        where: { 
          id: roundId,
          challengeId 
        }
      });

      if (!existingRound) {
        return {
          success: false,
          error: {
            code: 'ROUND_NOT_FOUND',
            message: 'Round not found'
          }
        };
      }

      // Check if round has submissions or evaluations
      const hasData = await prisma.round.findFirst({
        where: { id: roundId },
        include: {
          _count: {
            select: {
              evaluations: true,
              results: true
            }
          }
        }
      });

      if (hasData && ((hasData as any)._count.evaluations > 0 || (hasData as any)._count.results > 0)) {
        return {
          success: false,
          error: {
            code: 'ROUND_HAS_DATA',
            message: 'Cannot delete round with existing submissions or evaluations'
          }
        };
      }

      await prisma.round.delete({
        where: { id: roundId }
      });

      return {
        success: true,
        data: {
          message: `Round "${existingRound.name}" deleted successfully`
        }
      };

    } catch (error) {
      console.error('Delete round error:', error);
      return {
        success: false,
        error: {
          code: 'DELETE_ROUND_ERROR',
          message: 'Failed to delete round',
          details: error instanceof Error ? error.message : 'Unknown error'
        }
      };
    }
  }

  /**
   * Get round statistics
   */
  async getRoundStats(challengeId: string, roundId: string): Promise<ServiceResult<RoundStats>> {
    try {
      const round = await prisma.round.findFirst({
        where: { 
          id: roundId,
          challengeId 
        },
        include: {
          evaluations: true,
          results: {
            include: {
              participant: true
            }
          }
        }
      });

      if (!round) {
        return {
          success: false,
          error: {
            code: 'ROUND_NOT_FOUND',
            message: 'Round not found'
          }
        };
      }

      const now = new Date();
      const daysRemaining = Math.ceil((round.endDate.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
      
      const participants = (round as any).results.map((result: any) => result.participant);
      const submittedCount = participants.filter((p: any) => p.submissionStatus === 'SUBMITTED').length;
      const eliminatedCount = participants.filter((p: any) => p.isEliminated).length;

      const evaluations = (round as any).evaluations;
      const completedEvaluations = evaluations.filter((e: any) => e.status === 'COMPLETED').length;
      const averageScore = evaluations.length > 0 
        ? evaluations.reduce((sum: number, e: any) => sum + Number(e.totalScore || 0), 0) / evaluations.length 
        : 0;

      const stats: RoundStats = {
        roundInfo: {
          id: round.id,
          name: round.name,
          roundNumber: round.roundNumber,
          status: round.status
        },
        participationStats: {
          totalParticipants: participants.length,
          submittedCount,
          pendingCount: participants.length - submittedCount,
          eliminatedCount
        },
        submissionStats: {
          totalSubmissions: (round as any).results.length,
          averageSubmissions: participants.length > 0 ? (round as any).results.length / participants.length : 0,
          lateSubmissions: 0 // TODO: Calculate late submissions based on submission dates
        },
        evaluationStats: {
          totalEvaluations: evaluations.length,
          completedEvaluations,
          pendingEvaluations: evaluations.length - completedEvaluations,
          averageScore: Math.round(averageScore * 100) / 100
        },
        timeStats: {
          daysRemaining,
          isActive: round.status === 'ACTIVE',
          isOverdue: now > round.endDate
        }
      };

      return {
        success: true,
        data: stats
      };

    } catch (error) {
      console.error('Get round stats error:', error);
      return {
        success: false,
        error: {
          code: 'GET_ROUND_STATS_ERROR',
          message: 'Failed to retrieve round statistics',
          details: error instanceof Error ? error.message : 'Unknown error'
        }
      };
    }
  }

  /**
   * Update round status
   */
  async updateRoundStatus(challengeId: string, roundId: string, status: string): Promise<ServiceResult<RoundData>> {
    try {
      const validStatuses = ['UPCOMING', 'ACTIVE', 'EVALUATION', 'BREAK', 'COMPLETED'];
      
      if (!validStatuses.includes(status)) {
        return {
          success: false,
          error: {
            code: 'INVALID_STATUS',
            message: `Invalid status. Valid statuses: ${validStatuses.join(', ')}`
          }
        };
      }

      const result = await this.updateRound(challengeId, roundId, { status });
      return result;

    } catch (error) {
      console.error('Update round status error:', error);
      return {
        success: false,
        error: {
          code: 'UPDATE_STATUS_ERROR',
          message: 'Failed to update round status',
          details: error instanceof Error ? error.message : 'Unknown error'
        }
      };
    }
  }
}

export const roundService = new RoundService();
export default roundService;
