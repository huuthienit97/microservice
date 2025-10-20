import { Request, Response, NextFunction } from 'express';
import { StorageService } from '../services/storage.service';
import { AnalyticsFilters } from '../types/storage.types';

export class AnalyticsController {
  private storageService: StorageService;

  constructor() {
    this.storageService = new StorageService();
  }

  private buildFilters(query: Request['query']): AnalyticsFilters {
    const filters: AnalyticsFilters = {};

    if (query.dateFrom) filters.dateFrom = new Date(query.dateFrom as string);
    if (query.dateTo) filters.dateTo = new Date(query.dateTo as string);
    if (query.userId) filters.userId = query.userId as string;
    if (query.fileType) filters.fileType = query.fileType as string;
    if (query.groupBy && ['day', 'week', 'month'].includes(query.groupBy as string)) {
      filters.groupBy = query.groupBy as 'day' | 'week' | 'month';
    }
    if (query.includeDeleted !== undefined) {
      filters.includeDeleted = (query.includeDeleted as string) === 'true';
    }
    return filters;
  }

  private sendError(res: Response, statusCode: number, code: string, message: string) {
    res.status(statusCode).json({
      success: false,
      error: { code, message },
      timestamp: new Date().toISOString()
    });
  }

  /**
   * Get comprehensive storage analytics
   */
  getStorageAnalytics = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const filters = this.buildFilters(req.query);
      const result = await this.storageService.getStorageAnalytics(filters);
      res.status(result.success ? 200 : 500).json(result);
    } catch (error) {
      console.error('Analytics controller error:', error);
      this.sendError(res, 500, 'ANALYTICS_CONTROLLER_ERROR', 'Internal server error while generating analytics');
    }
  };

  /**
   * Get basic storage statistics (legacy endpoint)
   */
  getStorageStats = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const result = await this.storageService.getStorageStats();
      res.status(result.success ? 200 : 500).json(result);
    } catch (error) {
      console.error('Storage stats controller error:', error);
      this.sendError(res, 500, 'STATS_CONTROLLER_ERROR', 'Internal server error while getting storage stats');
    }
  };

  /**
   * Get storage overview only
   */
  getStorageOverview = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const filters = this.buildFilters(req.query);
      const result = await this.storageService.getStorageAnalytics(filters);

      if (result.success && result.data) {
        res.status(200).json({
          success: true,
          data: result.data.overview,
          timestamp: result.timestamp
        });
      } else {
        res.status(500).json(result);
      }
    } catch (error) {
      console.error('Storage overview controller error:', error);
      this.sendError(res, 500, 'OVERVIEW_CONTROLLER_ERROR', 'Internal server error while getting storage overview');
    }
  };

  /**
   * Get storage usage metrics
   */
  getStorageUsage = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const result = await this.storageService.getStorageAnalytics();

      if (result.success && result.data) {
        res.status(200).json({
          success: true,
          data: result.data.usage,
          timestamp: result.timestamp
        });
      } else {
        res.status(500).json(result);
      }
    } catch (error) {
      console.error('Storage usage controller error:', error);
      this.sendError(res, 500, 'USAGE_CONTROLLER_ERROR', 'Internal server error while getting storage usage');
    }
  };

  /**
   * Get file type analytics
   */
  getFileTypeAnalytics = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const filters = this.buildFilters(req.query);
      const result = await this.storageService.getStorageAnalytics(filters);

      if (result.success && result.data) {
        res.status(200).json({
          success: true,
          data: result.data.fileTypes,
          timestamp: result.timestamp
        });
      } else {
        res.status(500).json(result);
      }
    } catch (error) {
      console.error('File type analytics controller error:', error);
      this.sendError(res, 500, 'FILE_TYPE_ANALYTICS_ERROR', 'Internal server error while getting file type analytics');
    }
  };

  /**
   * Get user storage statistics
   */
  getUserStorageStats = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const filters = this.buildFilters(req.query);
      const result = await this.storageService.getStorageAnalytics(filters);

      if (result.success && result.data) {
        res.status(200).json({
          success: true,
          data: result.data.userStats,
          timestamp: result.timestamp
        });
      } else {
        res.status(500).json(result);
      }
    } catch (error) {
      console.error('User storage stats controller error:', error);
      this.sendError(res, 500, 'USER_STATS_ERROR', 'Internal server error while getting user storage stats');
    }
  };

  /**
   * Get storage trends
   */
  getStorageTrends = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const filters = this.buildFilters(req.query);
      const result = await this.storageService.getStorageAnalytics(filters);

      if (result.success && result.data) {
        res.status(200).json({
          success: true,
          data: result.data.trends,
          timestamp: result.timestamp
        });
      } else {
        res.status(500).json(result);
      }
    } catch (error) {
      console.error('Storage trends controller error:', error);
      this.sendError(res, 500, 'TRENDS_ERROR', 'Internal server error while getting storage trends');
    }
  };

  /**
   * Get system health metrics
   */
  getSystemHealth = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const result = await this.storageService.getStorageAnalytics();

      if (result.success && result.data) {
        res.status(200).json({
          success: true,
          data: result.data.health,
          timestamp: result.timestamp
        });
      } else {
        res.status(500).json(result);
      }
    } catch (error) {
      console.error('System health controller error:', error);
      this.sendError(res, 500, 'HEALTH_ERROR', 'Internal server error while getting system health');
    }
  };

  /**
   * Get performance metrics
   */
  getPerformanceMetrics = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const filters = this.buildFilters(req.query);
      const result = await this.storageService.getStorageAnalytics(filters);

      if (result.success && result.data) {
        res.status(200).json({
          success: true,
          data: result.data.performance,
          timestamp: result.timestamp
        });
      } else {
        res.status(500).json(result);
      }
    } catch (error) {
      console.error('Performance metrics controller error:', error);
      this.sendError(res, 500, 'PERFORMANCE_ERROR', 'Internal server error while getting performance metrics');
    }
  };
}