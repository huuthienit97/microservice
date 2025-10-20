import { Router } from 'express';
import { AnalyticsController } from '../controllers/analytics.controller';
import { authenticateToken, requireRole } from '../middleware/auth.middleware';

const router = Router();
const analyticsController = new AnalyticsController();

// Apply admin auth middleware once for all routes in this router
router.use(authenticateToken, requireRole(['super_admin', 'org_admin']));

// Swagger docs moved to routes/docs/analytics.routes.docs.ts
router.get('/analytics', analyticsController.getStorageAnalytics);
router.get('/overview', analyticsController.getStorageOverview);
router.get('/usage', analyticsController.getStorageUsage);
router.get('/file-types', analyticsController.getFileTypeAnalytics);
router.get('/users', analyticsController.getUserStorageStats);
router.get('/trends', analyticsController.getStorageTrends);
router.get('/health', analyticsController.getSystemHealth);
router.get('/performance', analyticsController.getPerformanceMetrics);
router.get('/stats', analyticsController.getStorageStats);

export default router;