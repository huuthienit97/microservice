/**
 * Analytics Controller
 */

import { Response, NextFunction } from 'express';
import { analyticsService, LeaderboardOptions } from '../services/analytics.service';
import { AuthenticatedRequest } from '../middleware/auth.middleware';

const sendSuccess = (res: Response, data: any, message?: string, statusCode: number = 200) => {
  res.status(statusCode).json({ success: true, data, message, timestamp: new Date().toISOString() });
};

export class AnalyticsController {
  async getDashboard(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const organizationId = req.user?.organizationId;
      const data = await analyticsService.getDashboard(organizationId);
      sendSuccess(res, data, 'Dashboard data retrieved successfully');
    } catch (error) {
      next(error);
    }
  }

  async getLeaderboard(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const organizationId = req.query.organizationId as string | undefined;
      const limit = req.query.limit ? parseInt(req.query.limit as string) : 50;
      const offset = req.query.offset ? parseInt(req.query.offset as string) : 0;
      const options: LeaderboardOptions = {
        limit,
        offset,
        ...(organizationId ? { organizationId } : {})
      };
      const result = await analyticsService.getLeaderboard(options);
      sendSuccess(res, result, 'Leaderboard retrieved successfully');
    } catch (error) {
      next(error);
    }
  }
}

export const analyticsController = new AnalyticsController();
export default analyticsController;


