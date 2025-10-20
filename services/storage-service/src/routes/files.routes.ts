import { Router } from 'express';
import { authenticateToken, requireRole, userRateLimit } from '../middleware/auth.middleware';

// Code-only sub-routers (Swagger docs moved to routes/docs)
import publicRoutes from './files/files.public.routes';
import generalRoutes from './files/files.general.routes';
import bulkRoutes from './files/files.bulk.routes';
import versionRoutes from './files/files.version.routes';
import adminRoutes from './files/files.admin.routes';

const router = Router();

// Public endpoints (no auth, optional auth handled inside sub-router if needed)
router.use('', publicRoutes);

// Authenticated endpoints with per-user rate limit
router.use(authenticateToken);
router.use(userRateLimit(15 * 60 * 1000, 50));

// General file operations
router.use('', generalRoutes);

// Bulk operations
router.use('/bulk', bulkRoutes);

// File versioning
router.use('', versionRoutes);

// Admin-only operations
router.use('/admin', requireRole(['super_admin', 'org_admin']), adminRoutes);

export default router;


