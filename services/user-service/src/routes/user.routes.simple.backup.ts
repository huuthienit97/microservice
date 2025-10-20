// ============================================================================
// SIMPLIFIED USER ROUTES - REFACTORED WITH MODULES
// ============================================================================

import { Router } from 'express';
// import { SWAGGER_TAGS, SWAGGER_TAG_DESCRIPTIONS } from './constants/route.constants';

// Import route modules
import healthRoutes from './modules/health.routes';
import profileRoutes from './modules/profile.routes';
import roleRoutes from './modules/role.routes';
import organizationRoutes from './modules/organization.routes';
import adminRoutes from './modules/admin.routes';

const router = Router();

/**
 * @swagger
 * tags:
 *   - name: Health
 *     description: Service health monitoring và system status
 *   - name: User Profiles
 *     description: User profile management và extended user data
 *   - name: Roles & Permissions
 *     description: RBAC system management - roles, permissions, assignments
 *   - name: Organizations
 *     description: Organization và team management
 *   - name: Inter-Service
 *     description: Service-to-service communication endpoints (Auth Service → User Service)
 *   - name: Admin - Role Management
 *     description: Administrative role management operations
 *   - name: Admin - Permission Management
 *     description: Administrative permission management operations
 *   - name: Admin - User Management
 *     description: Administrative user management operations
 */

// ============================================================================
// MOUNT ROUTE MODULES
// ============================================================================

// Health routes
router.use(healthRoutes);

// Profile routes
router.use(profileRoutes);

// Role & Permission routes
router.use(roleRoutes);

// Organization routes
router.use(organizationRoutes);

// Admin routes
router.use(adminRoutes);

export default router; 