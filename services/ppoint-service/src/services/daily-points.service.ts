/**
 * Daily Points Service
 * 
 * Handles daily points claiming, streak calculation, and daily point distribution
 */

import { PrismaClient } from '../../prisma/generated/client';
import { logger, loggerUtils, withPerformanceLogging } from '../utils/logger';
import { POINTS_CONSTANTS, config } from '../config';
import { pointsService } from './points.service';
import { userServiceClient } from './user-service.client';
import { ValidationError, ConflictError } from '../middleware/error.middleware';

// Initialize Prisma client
const prisma = new PrismaClient();

/**
 * Daily points interfaces
 */
export interface DailyPointsStatus {
  userId: string;
  organizationId: string | null;
  canClaim: boolean;
  claimedToday: boolean;
  lastClaimDate: Date | null;
  currentStreak: number;
  nextClaimAt: Date | undefined;
  pointsAmount: number;
  streakBonus: number;
  totalAmount: number;
}

export interface ClaimDailyPointsResult {
  success: boolean;
  pointsEarned: number;
  streakBonus: number;
  totalEarned: number;
  newStreak: number;
  nextClaimAt: Date;
  transaction: any;
}

export interface DailyPointsHistory {
  userId: string;
  organizationId: string | null;
  claimedAt: Date;
  basePoints: number;
  streakBonus: number;
  totalPoints: number;
  streakCount: number;
  metadata?: any;
  createdAt: Date;
}

/**
 * Daily Points Service Class
 */
export class DailyPointsService {
  /**
   * Get daily points status for a user
   */
  async getDailyPointsStatus(userId: string, organizationId?: string): Promise<DailyPointsStatus> {
    return withPerformanceLogging('get_daily_points_status', async () => {
      // Get user points balance to check last claim date and streak
      const userBalance = await prisma.userPoints.findFirst({
        where: {
          userId,
          organizationId: organizationId || null
        }
      });

      if (!userBalance) {
        // Create initial balance if doesn't exist
        await pointsService.createInitialBalance(userId, organizationId);
        return this.getInitialStatus(userId, organizationId);
      }

      const now = new Date();
      const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
      
      let lastClaimDate: Date | null = null;
      let canClaim = true;
      let claimedToday = false;
      let currentStreak = userBalance.dailyStreak;

      if (userBalance.lastDailyPoints) {
        lastClaimDate = new Date(userBalance.lastDailyPoints);
        const lastClaimDay = new Date(
          lastClaimDate.getFullYear(),
          lastClaimDate.getMonth(),
          lastClaimDate.getDate()
        );

        // Check if already claimed today
        if (lastClaimDay.getTime() === today.getTime()) {
          canClaim = false;
          claimedToday = true;
        }

        // Check if streak should be reset (missed yesterday)
        const yesterday = new Date(today);
        yesterday.setDate(yesterday.getDate() - 1);

        if (lastClaimDay.getTime() < yesterday.getTime()) {
          // Streak broken - reset to 0
          currentStreak = 0;
          await this.resetStreak(userId, organizationId);
        }
      }

      const basePoints = this.calculateDailyPoints();
      const streakBonus = this.calculateStreakBonus(currentStreak + (canClaim ? 1 : 0));
      const totalAmount = basePoints + streakBonus;

      // Next claim time is tomorrow at the same time
      const nextClaimAt = new Date(today);
      nextClaimAt.setDate(nextClaimAt.getDate() + 1);

      return {
        userId,
        organizationId: organizationId || null,
        canClaim,
        claimedToday,
        lastClaimDate,
        currentStreak,
        nextClaimAt: claimedToday ? nextClaimAt : undefined,
        pointsAmount: basePoints,
        streakBonus,
        totalAmount
      };
    }, { userId, organizationId });
  }

  /**
   * Claim daily points for a user
   */
  async claimDailyPoints(userId: string, organizationId?: string): Promise<ClaimDailyPointsResult> {
    return withPerformanceLogging('claim_daily_points', async () => {
      // Check if user can claim
      const status = await this.getDailyPointsStatus(userId, organizationId);

      if (!status.canClaim) {
        if (status.claimedToday) {
          throw new ConflictError('Daily points already claimed today');
        }
        throw new ValidationError('Cannot claim daily points at this time');
      }

      // Use database transaction for atomicity
      return await prisma.$transaction(async (tx) => {
        // Update user points balance with new streak and last claim date
        const newStreak = status.currentStreak + 1;
        const now = new Date();

        await tx.userPoints.updateMany({
          where: {
            userId,
            organizationId: organizationId || null
          },
          data: {
            dailyStreak: newStreak,
            lastDailyPoints: now,
            updatedAt: now
          }
        });

        // Create points transaction
        const transaction = await pointsService.processTransaction({
          userId,
          transactionType: POINTS_CONSTANTS.TRANSACTION_TYPES.DAILY,
          amount: status.totalAmount,
          sourceType: POINTS_CONSTANTS.SOURCE_TYPES.DAILY,
          sourceId: `daily_${now.toISOString().split('T')[0]}`,
          description: `Daily points claim (Day ${newStreak} streak)`,
          metadata: {
            basePoints: status.pointsAmount,
            streakBonus: status.streakBonus,
            streakCount: newStreak,
            claimDate: now.toISOString()
          },
          ...(organizationId && { organizationId }),
          isReversible: false
        });

        // Create daily points history record
        await tx.dailyPointsHistory.create({
          data: {
            userId,
            organizationId: organizationId || null,
            claimedAt: now,
            pointsDate: now,
            basePoints: status.pointsAmount,
            streakBonus: status.streakBonus,
            totalAwarded: status.totalAmount,
            streakCount: newStreak
          }
        });

        // Calculate next claim time (tomorrow)
        const nextClaimAt = new Date(now);
        nextClaimAt.setDate(nextClaimAt.getDate() + 1);
        nextClaimAt.setHours(0, 0, 0, 0); // Reset to start of day

        logger.info('Daily points claimed successfully', {
          userId,
          organizationId,
          pointsEarned: status.pointsAmount,
          streakBonus: status.streakBonus,
          totalEarned: status.totalAmount,
          newStreak,
          transactionId: transaction.id
        });

        loggerUtils.logPointsTransaction(
          userId,
          'daily',
          status.totalAmount,
          'daily',
          true
        );

        // Soft sync PPoint summary to User Service profile metadata
        try {
          const balance = await pointsService.getUserPointsBalance(userId, organizationId || undefined);
          await userServiceClient.updateUserPointsSummary(userId, {
            totalPoints: Number(balance.totalPoints),
            availablePoints: Number(balance.availablePoints),
            spentPoints: Number(balance.spentPoints),
            pendingPoints: Number(balance.pendingPoints),
            dailyStreak: newStreak
          });
        } catch (_syncError) {
          // ignore sync errors
        }

        return {
          success: true,
          pointsEarned: status.pointsAmount,
          streakBonus: status.streakBonus,
          totalEarned: status.totalAmount,
          newStreak,
          nextClaimAt,
          transaction
        };
      });
    }, { userId, organizationId });
  }

  /**
   * Get daily points claim history
   */
  async getDailyPointsHistory(
    userId: string, 
    organizationId?: string, 
    limit: number = 30
  ): Promise<DailyPointsHistory[]> {
    return withPerformanceLogging('get_daily_points_history', async () => {
      const maxLimit = Math.min(limit, 100);
      
      const history = await prisma.dailyPointsHistory.findMany({
        where: {
          userId,
          organizationId: organizationId || null
        },
        orderBy: {
          claimedAt: 'desc'
        },
        take: maxLimit
      });

      return history.map(h => ({
        userId: h.userId,
        organizationId: h.organizationId,
        claimedAt: h.claimedAt,
        basePoints: h.basePoints,
        streakBonus: h.streakBonus,
        totalPoints: h.totalAwarded,
        streakCount: h.streakCount,
        metadata: null,
        createdAt: h.claimedAt
      }));
    }, { userId, organizationId, limit });
  }

  /**
   * Get daily points statistics for a user
   */
  async getDailyPointsStats(userId: string, organizationId?: string): Promise<{
    totalClaims: number;
    totalPointsEarned: number;
    totalStreakBonus: number;
    currentStreak: number;
    longestStreak: number;
    averageDaily: number;
    lastSevenDays: DailyPointsHistory[];
  }> {
    return withPerformanceLogging('get_daily_points_stats', async () => {
      const userBalance = await prisma.userPoints.findFirst({
        where: {
          userId,
          organizationId: organizationId || null
        }
      });

      const currentStreak = userBalance?.dailyStreak || 0;

      // Get all daily points history
      const allHistory = await prisma.dailyPointsHistory.findMany({
        where: {
          userId,
          organizationId: organizationId || null
        },
        orderBy: {
          claimedAt: 'desc'
        }
      });

      // Calculate statistics
      const totalClaims = allHistory.length;
      const totalPointsEarned = allHistory.reduce((sum, h) => sum + h.basePoints, 0);
      const totalStreakBonus = allHistory.reduce((sum, h) => sum + h.streakBonus, 0);

      // Find longest streak
      let longestStreak = 0;
      let currentSequence = 0;
      
      // Sort by date ascending to calculate streaks properly
      const sortedHistory = [...allHistory].reverse();
      
      for (let i = 0; i < sortedHistory.length; i++) {
        if (i === 0) {
          currentSequence = 1;
        } else {
          const prevItem = sortedHistory[i - 1];
          const currItem = sortedHistory[i];
          if (!prevItem || !currItem) continue;
          
          const prevDate = new Date(prevItem.claimedAt);
          const currDate = new Date(currItem.claimedAt);
          const dayDiff = Math.floor((currDate.getTime() - prevDate.getTime()) / (1000 * 60 * 60 * 24));
          
          if (dayDiff === 1) {
            currentSequence++;
          } else {
            longestStreak = Math.max(longestStreak, currentSequence);
            currentSequence = 1;
          }
        }
      }
      longestStreak = Math.max(longestStreak, currentSequence);

      // Average daily points
      const averageDaily = totalClaims > 0 ? Math.round((totalPointsEarned + totalStreakBonus) / totalClaims) : 0;

      // Last seven days
      const sevenDaysAgo = new Date();
      sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);
      
      const lastSevenDaysRaw = allHistory.filter(h => 
        new Date(h.claimedAt) >= sevenDaysAgo
      );
      
      const lastSevenDays = lastSevenDaysRaw.map(h => ({
        userId: h.userId,
        organizationId: h.organizationId,
        claimedAt: h.claimedAt,
        basePoints: h.basePoints,
        streakBonus: h.streakBonus,
        totalPoints: h.totalAwarded,
        streakCount: h.streakCount,
        metadata: null,
        createdAt: h.claimedAt
      }));

      return {
        totalClaims,
        totalPointsEarned,
        totalStreakBonus,
        currentStreak,
        longestStreak,
        averageDaily,
        lastSevenDays
      };
    }, { userId, organizationId });
  }

  /**
   * Reset streak for a user (used when streak is broken)
   */
  private async resetStreak(userId: string, organizationId?: string): Promise<void> {
    await prisma.userPoints.updateMany({
      where: {
        userId,
        organizationId: organizationId || null
      },
      data: {
        dailyStreak: 0,
        updatedAt: new Date()
      }
    });

    logger.info('Daily points streak reset', { userId, organizationId });
  }

  /**
   * Calculate base daily points amount
   */
  private calculateDailyPoints(): number {
    // Ưu tiên lấy từ environment (DEFAULT_DAILY_POINTS), mặc định 10
    return config.defaultDailyPoints;
  }

  /**
   * Calculate streak bonus points
   */
  private calculateStreakBonus(streakCount: number): number {
    if (streakCount < 3) return 0; // No bonus for first 2 days
    if (streakCount < 7) return 5; // Small bonus for 3-6 days
    if (streakCount < 14) return 10; // Medium bonus for 1-2 weeks
    if (streakCount < 30) return 20; // Large bonus for 2-4 weeks
    return 30; // Max bonus for 30+ days
  }

  /**
   * Get initial status for new users
   */
  private getInitialStatus(userId: string, organizationId?: string): DailyPointsStatus {
    const basePoints = this.calculateDailyPoints();
    const streakBonus = this.calculateStreakBonus(1);
    
    return {
      userId,
      organizationId: organizationId || null,
      canClaim: true,
      claimedToday: false,
      lastClaimDate: null,
      currentStreak: 0,
      nextClaimAt: undefined,
      pointsAmount: basePoints,
      streakBonus,
      totalAmount: basePoints + streakBonus
    };
  }
}

// Export singleton instance
export const dailyPointsService = new DailyPointsService();
export default dailyPointsService;