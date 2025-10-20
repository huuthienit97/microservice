import { Request, Response, NextFunction } from 'express';
import { BaseFilesController } from './base-files.controller';

export class AdminFilesController extends BaseFilesController {
  getStorageStats = async (req: Request, res: Response, _next: NextFunction): Promise<void> => {
    try {
      if (!this.ensureAuthenticated(req, res)) return;
      const result = await this.getStorageService().getStorageStats();
      res.status(result.success ? 200 : 500).json(result);
    } catch (error) {
      console.error('Get storage stats error:', error);
      res.status(500).json({ success: false, error: { code: 'STATS_ERROR', message: 'Internal server error while fetching statistics' }, timestamp: new Date().toISOString() });
    }
  };
}


