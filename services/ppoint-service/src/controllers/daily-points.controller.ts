/**
 * Daily Points Controller
 * 
 * Handles HTTP requests for daily points claiming and management
 */

import { Response, NextFunction } from 'express';
import { dailyPointsService } from '../services/daily-points.service';
import { AuthenticatedRequest, getUserId } from '../middleware/auth.middleware';
import { logger } from '../utils/logger';

/**
 * Response helper functions
 */
const sendSuccess = (res: Response, data: any, message?: string, statusCode: number = 200) => {
  res.status(statusCode).json({
    success: true,
    data,
    message,
    timestamp: new Date().toISOString()
  });
};

/**
 * Daily Points Controller Class
 */
export class DailyPointsController {
  /**
   * Get daily points status for authenticated user
   * GET /api/daily-points/status
   */
  async getStatus(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const userId = getUserId(req);
      const organizationId = req.user?.organizationId;

      const status = await dailyPointsService.getDailyPointsStatus(userId, organizationId);

      sendSuccess(res, status, 'Daily points status retrieved successfully');

    } catch (error) {
      next(error);
    }
  }

  /**
   * Claim daily points for authenticated user
   * POST /api/daily-points/claim
   */
  async claimPoints(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const userId = getUserId(req);
      const organizationId = req.user?.organizationId;

      const result = await dailyPointsService.claimDailyPoints(userId, organizationId);

      // Serialize BigInt fields in transaction
      const serializedResult = {
        ...result,
        transaction: result.transaction ? {
          ...result.transaction,
          balanceBefore: result.transaction.balanceBefore ? Number(result.transaction.balanceBefore) : null,
          balanceAfter: result.transaction.balanceAfter ? Number(result.transaction.balanceAfter) : null
        } : null
      };

      logger.info('Daily points claimed via API', {
        userId,
        organizationId,
        pointsEarned: result.pointsEarned,
        streakBonus: result.streakBonus,
        totalEarned: result.totalEarned,
        newStreak: result.newStreak
      });

      sendSuccess(res, serializedResult, 'Daily points claimed successfully', 201);

    } catch (error) {
      next(error);
    }
  }

  /**
   * Get daily points claim history
   * GET /api/daily-points/history
   */
  async getHistory(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const userId = getUserId(req);
      const organizationId = req.user?.organizationId;

      // Parse query parameters
      const limit = Math.min(parseInt(req.query.limit as string) || 30, 100);

      const history = await dailyPointsService.getDailyPointsHistory(userId, organizationId, limit);

      sendSuccess(res, {
        history,
        count: history.length,
        limit
      }, 'Daily points history retrieved successfully');

    } catch (error) {
      next(error);
    }
  }

  /**
   * Get daily points statistics
   * GET /api/daily-points/stats
   */
  async getStats(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const userId = getUserId(req);
      const organizationId = req.user?.organizationId;

      const stats = await dailyPointsService.getDailyPointsStats(userId, organizationId);

      sendSuccess(res, stats, 'Daily points statistics retrieved successfully');

    } catch (error) {
      next(error);
    }
  }

  /**
   * Admin: Get daily points status for any user
   * GET /api/daily-points/admin/status/:userId
   */
  async adminGetStatus(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const { userId } = req.params;
      const organizationId = req.user?.organizationId;

      if (!userId) {
        res.status(400).json({
          success: false,
          error: {
            code: 'VALIDATION_ERROR',
            message: 'User ID is required'
          }
        });
        return;
      }

      const status = await dailyPointsService.getDailyPointsStatus(userId, organizationId);

      sendSuccess(res, status, 'User daily points status retrieved successfully');

    } catch (error) {
      next(error);
    }
  }

  /**
   * Admin: Get daily points statistics for any user
   * GET /api/daily-points/admin/stats/:userId
   */
  async adminGetStats(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const { userId } = req.params;
      const organizationId = req.user?.organizationId;

      if (!userId) {
        res.status(400).json({
          success: false,
          error: {
            code: 'VALIDATION_ERROR',
            message: 'User ID is required'
          }
        });
        return;
      }

      const stats = await dailyPointsService.getDailyPointsStats(userId, organizationId);

      logger.info('Admin accessed user daily points stats', {
        adminUserId: getUserId(req),
        targetUserId: userId,
        organizationId,
        totalClaims: stats.totalClaims,
        currentStreak: stats.currentStreak
      });

      sendSuccess(res, stats, 'User daily points statistics retrieved successfully');

    } catch (error) {
      next(error);
    }
  }

  /**
   * Admin: Get daily points history for any user
   * GET /api/daily-points/admin/history/:userId
   */
  async adminGetHistory(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const { userId } = req.params;
      const organizationId = req.user?.organizationId;

      if (!userId) {
        res.status(400).json({
          success: false,
          error: {
            code: 'VALIDATION_ERROR',
            message: 'User ID is required'
          }
        });
        return;
      }

      // Parse query parameters
      const limit = Math.min(parseInt(req.query.limit as string) || 30, 100);

      const history = await dailyPointsService.getDailyPointsHistory(userId, organizationId, limit);

      sendSuccess(res, {
        history,
        count: history.length,
        limit,
        userId
      }, 'User daily points history retrieved successfully');

    } catch (error) {
      next(error);
    }
  }

  /**
   * Get daily points leaderboard (Admin/Manager only)
   * GET /api/daily-points/leaderboard
   */
  async getLeaderboard(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const organizationId = req.user?.organizationId;
      const limit = Math.min(parseInt(req.query.limit as string) || 10, 50);

      // This would typically query aggregated data
      // For now, we'll return a placeholder response
      const leaderboard = {
        topStreaks: [],
        topEarners: [],
        organizationId,
        period: '30_days',
        limit,
        message: 'Leaderboard feature will be implemented in Phase 3'
      };

      sendSuccess(res, leaderboard, 'Daily points leaderboard retrieved successfully');

    } catch (error) {
      next(error);
    }
  }

  /**
   * Get daily points configuration
   * GET /api/daily-points/config
   */
  async getConfig(_req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const config = {
        basePoints: 50, // POINTS_CONSTANTS.BASE_DAILY_POINTS
        streakBonuses: {
          days_3_6: 5,
          days_7_13: 10,
          days_14_29: 20,
          days_30_plus: 30
        },
        timezone: 'UTC',
        resetTime: '00:00',
        description: 'Daily points can be claimed once per day. Consecutive days build up streak bonuses.'
      };

      sendSuccess(res, config, 'Daily points configuration retrieved successfully');

    } catch (error) {
      next(error);
    }
  }
}

// Export controller instance
export const dailyPointsController = new DailyPointsController();
export default dailyPointsController;