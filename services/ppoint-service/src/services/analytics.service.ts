/**
 * Analytics Service
 *
 * Cung cấp các phép tính dashboard và leaderboard dựa trên dữ liệu hiện có
 * của hệ thống P-Point (user_points, tasks, point_transactions, daily_points_history).
 */

import { PrismaClient } from '../../prisma/generated/client';
import { withPerformanceLogging } from '../utils/logger';

const prisma = new PrismaClient();

export interface AnalyticsDashboardData {
  totalUsers: number;
  totalPoints: number;
  totalTasks: number;
  completedTasks: number;
  dailyClaimsToday: number;
  topPerformers: Array<{
    userId: string;
    totalPoints: number;
    rank: number;
  }>;
  recentActivity: Array<{
    type: 'task_completed' | 'daily_claimed' | 'points_transferred' | 'bonus_awarded' | 'spent';
    userId: string;
    amount: number;
    timestamp: string;
  }>;
}

export interface LeaderboardOptions {
  limit?: number;
  offset?: number;
  organizationId?: string;
  period?: 'all_time' | 'monthly' | 'weekly' | 'daily';
  sortBy?: 'total_points' | 'tasks_completed' | 'daily_streak' | 'monthly_growth';
}

export interface LeaderboardEntry {
  rank: number;
  userId: string;
  totalPoints: number;
  dailyStreak: number;
}

export class AnalyticsService {
  async getDashboard(organizationId?: string): Promise<AnalyticsDashboardData> {
    return withPerformanceLogging('analytics_dashboard', async () => {
      const todayStart = new Date();
      todayStart.setHours(0, 0, 0, 0);

      const [
        totalUsersDistinct,
        userPointsAgg,
        totalTasks,
        completedTasks,
        dailyClaimsToday,
        topUsers,
        recentTx
      ] = await Promise.all([
        prisma.userPoints.findMany({
          where: organizationId ? { organizationId } : { organizationId: null },
          select: { userId: true },
          distinct: ['userId']
        }),
        prisma.userPoints.findMany({
          where: organizationId ? { organizationId } : { organizationId: null },
          select: { totalPoints: true }
        }),
        prisma.tasks.count({ where: organizationId ? { organizationId } : { organizationId: null } }),
        prisma.tasks.count({ where: { ...(organizationId ? { organizationId } : { organizationId: null }), status: 'completed' } }),
        prisma.dailyPointsHistory.count({ where: { ...(organizationId ? { organizationId } : { organizationId: null }), claimedAt: { gte: todayStart } } }),
        prisma.userPoints.findMany({
          where: organizationId ? { organizationId } : { organizationId: null },
          orderBy: { totalPoints: 'desc' },
          take: 5,
          select: { userId: true, totalPoints: true }
        }),
        prisma.pointTransactions.findMany({
          where: organizationId ? { organizationId } : { organizationId: null },
          orderBy: { createdAt: 'desc' },
          take: 20,
          select: { userId: true, transactionType: true, sourceType: true, amount: true, createdAt: true }
        })
      ]);

      const totalPoints = userPointsAgg.reduce((sum, r) => sum + Number(r.totalPoints || 0n), 0);

      const topPerformers = topUsers.map((u, idx) => ({
        userId: u.userId,
        totalPoints: Number(u.totalPoints || 0n),
        rank: idx + 1
      }));

      const recentActivity = recentTx.map((t) => {
        let type: AnalyticsDashboardData['recentActivity'][number]['type'] = 'spent';
        if (t.sourceType === 'task' && t.transactionType === 'earned') type = 'task_completed';
        else if (t.sourceType === 'daily') type = 'daily_claimed';
        else if (t.sourceType === 'transfer') type = 'points_transferred';
        else if (t.transactionType === 'bonus') type = 'bonus_awarded';

        return {
          type,
          userId: t.userId,
          amount: Math.abs(t.amount),
          timestamp: t.createdAt.toISOString()
        };
      });

      return {
        totalUsers: totalUsersDistinct.length,
        totalPoints,
        totalTasks,
        completedTasks,
        dailyClaimsToday,
        topPerformers,
        recentActivity
      };
    }, { organizationId });
  }

  async getLeaderboard(options: LeaderboardOptions = {}): Promise<{ leaderboard: LeaderboardEntry[]; total: number; limit: number; offset: number; }> {
    return withPerformanceLogging('analytics_leaderboard', async () => {
      const limit = Math.min(options.limit ?? 50, 100);
      const offset = options.offset ?? 0;

      // Chỉ hỗ trợ sort theo total_points và period all_time ở Phase 1
      const where: any = options.organizationId ? { organizationId: options.organizationId } : { organizationId: null };

      const [rows, total] = await Promise.all([
        prisma.userPoints.findMany({
          where,
          orderBy: { totalPoints: 'desc' },
          skip: offset,
          take: limit,
          select: { userId: true, totalPoints: true, dailyStreak: true }
        }),
        prisma.userPoints.count({ where })
      ]);

      const leaderboard: LeaderboardEntry[] = rows.map((r, idx) => ({
        rank: offset + idx + 1,
        userId: r.userId,
        totalPoints: Number(r.totalPoints || 0n),
        dailyStreak: r.dailyStreak
      }));

      return { leaderboard, total, limit, offset };
    }, options);
  }
}

export const analyticsService = new AnalyticsService();
export default analyticsService;


