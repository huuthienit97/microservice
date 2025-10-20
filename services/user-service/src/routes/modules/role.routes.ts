// ============================================================================
// ROLE & PERMISSION ROUTES MODULE
// ============================================================================

import { Router } from 'express';
import { UserController } from '../../controllers/user.controller.simple';
import { 
  assignRoleValidation,
  getUserRolesValidation,
  getUserPermissionsValidation
} from '../../controllers/user.controller.simple';
import { authenticateToken, authenticateService } from '../../middleware/auth.middleware';
import { ROUTE_PATHS } from '../constants/route.constants';

const router = Router();

/**
 * @swagger
 * /roles/default:
 *   get:
 *     summary: Get default role for organization
 *     description: Lấy role mặc định cho organization
 *     tags:
 *       - Inter-Service
 *       - Roles & Permissions
 *     security:
 *       - serviceAuth: []
 *     parameters:
 *       - in: query
 *         name: organizationId
 *         schema:
 *           type: string
 *           format: uuid
 *         description: Organization ID (optional)
 *         example: "org-123e4567-e89b-12d3-a456-426614174000"
 *     responses:
 *       200:
 *         description: Default role retrieved successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 data:
 *                   $ref: '#/components/schemas/Role'
 *       404:
 *         description: No default role found
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 */
router.get(ROUTE_PATHS.ROLES_DEFAULT, authenticateService, UserController.getDefaultRole);

/**
 * @swagger
 * /roles/assign:
 *   post:
 *     summary: Assign role to user
 *     description: Gán role cho user (Inter-service hoặc Admin only)
 *     tags:
 *       - Inter-Service
 *       - Roles & Permissions
 *     security:
 *       - bearerAuth: []
 *       - serviceAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - userId
 *               - roleId
 *               - assignedBy
 *             properties:
 *               userId:
 *                 type: string
 *                 format: uuid
 *                 description: User ID to assign role to
 *                 example: "user-123e4567-e89b-12d3-a456-426614174000"
 *               roleId:
 *                 type: string
 *                 format: uuid
 *                 description: Role ID to assign
 *                 example: "role-456e7890-e89b-12d3-a456-426614174001"
 *               organizationId:
 *                 type: string
 *                 format: uuid
 *                 description: Organization context (optional)
 *                 example: "org-789e0123-e89b-12d3-a456-426614174002"
 *               assignedBy:
 *                 type: string
 *                 format: uuid
 *                 description: ID of user performing assignment
 *                 example: "admin-abc4567-e89b-12d3-a456-426614174003"
 *     responses:
 *       201:
 *         description: Role assigned successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 data:
 *                   $ref: '#/components/schemas/UserRole'
 *                 message:
 *                   type: string
 *                   example: "Role assigned successfully"
 *       400:
 *         description: Validation error or business rule violation
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *       404:
 *         description: User or role not found
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 */
router.post(ROUTE_PATHS.ROLES_ASSIGN, assignRoleValidation, authenticateService, UserController.assignRole);

/**
 * @swagger
 * /roles:
 *   get:
 *     summary: Get all roles
 *     description: Lấy danh sách tất cả roles
 *     tags:
 *       - Roles & Permissions
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: organizationId
 *         schema:
 *           type: string
 *           format: uuid
 *         description: Filter by organization
 *     responses:
 *       200:
 *         description: Roles retrieved successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 data:
 *                   type: array
 *                   items:
 *                     $ref: '#/components/schemas/Role'
 */
router.get(ROUTE_PATHS.ROLES_LIST, UserController.getAllRoles);

/**
 * @swagger
 * /{userId}/roles:
 *   get:
 *     summary: Get user roles
 *     description: Lấy danh sách roles của user
 *     tags:
 *       - Roles & Permissions
 *     security:
 *       - bearerAuth: []
 *       - serviceAuth: []
 *     parameters:
 *       - in: path
 *         name: userId
 *         required: true
 *         schema:
 *           type: string
 *           format: uuid
 *         description: User ID
 *         example: "user-123e4567-e89b-12d3-a456-426614174000"
 *       - in: query
 *         name: organizationId
 *         schema:
 *           type: string
 *           format: uuid
 *         description: Filter by organization
 *         example: "org-456e7890-e89b-12d3-a456-426614174001"
 *     responses:
 *       200:
 *         description: User roles retrieved successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 data:
 *                   type: array
 *                   items:
 *                     type: object
 *                     properties:
 *                       role:
 *                         $ref: '#/components/schemas/Role'
 *                       permissions:
 *                         type: array
 *                         items:
 *                           type: string
 *                         description: List of permission slugs
 *                         example: ["user:read", "user:write", "role:read"]
 *                       context:
 *                         type: object
 *                         properties:
 *                           organizationId:
 *                             type: string
 *                             format: uuid
 *                           teamId:
 *                             type: string
 *                             format: uuid
 *                             nullable: true
 *       404:
 *         description: User not found
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 */
// Support both Bearer token (user requests) and Service token (inter-service)
const flexibleAuth = (req: any, res: any, next: any) => {
  const serviceToken = req.headers['x-service-token'];
  const bearerToken = req.headers.authorization;
  
  if (serviceToken) {
    // Inter-service call
    return authenticateService(req, res, next);
  } else if (bearerToken) {
    // User request
    return authenticateToken(req, res, next);
  } else {
    return res.status(401).json({
      success: false,
      error: {
        code: 'NO_AUTH',
        message: 'Either service token or bearer token is required'
      }
    });
  }
};

router.get(ROUTE_PATHS.USER_ROLES, getUserRolesValidation, flexibleAuth, UserController.getUserRoles);

/**
 * @swagger
 * /{userId}/permissions:
 *   get:
 *     summary: Get user permissions
 *     description: Lấy danh sách permissions của user
 *     tags:
 *       - Roles & Permissions
 *     security:
 *       - bearerAuth: []
 *       - serviceAuth: []
 *     parameters:
 *       - in: path
 *         name: userId
 *         required: true
 *         schema:
 *           type: string
 *           format: uuid
 *         description: User ID
 *         example: "user-123e4567-e89b-12d3-a456-426614174000"
 *       - in: query
 *         name: organizationId
 *         schema:
 *           type: string
 *           format: uuid
 *         description: Filter by organization
 *       - in: query
 *         name: teamId
 *         schema:
 *           type: string
 *           format: uuid
 *         description: Filter by team
 *     responses:
 *       200:
 *         description: User permissions retrieved successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 data:
 *                   type: object
 *                   properties:
 *                     permissions:
 *                       type: array
 *                       items:
 *                         type: string
 *                       description: List of permission slugs
 *                       example: ["user:read", "user:write", "user:delete", "role:read", "role:assign"]
 *                     cached:
 *                       type: boolean
 *                       description: Whether permissions are from cache
 *                       example: true
 *                     lastUpdated:
 *                       type: string
 *                       format: date-time
 *                       example: "2024-01-15T10:30:00.000Z"
 *       404:
 *         description: User not found
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 */
router.get(ROUTE_PATHS.USER_PERMISSIONS, getUserPermissionsValidation, flexibleAuth, UserController.getUserPermissions);

/**
 * @swagger
 * /{userId}/roles/{roleId}:
 *   delete:
 *     summary: Remove role from user
 *     description: Xóa role khỏi user
 *     tags:
 *       - Roles & Permissions
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: userId
 *         required: true
 *         schema:
 *           type: string
 *           format: uuid
 *         description: User ID
 *       - in: path
 *         name: roleId
 *         required: true
 *         schema:
 *           type: string
 *           format: uuid
 *         description: Role ID
 *       - in: query
 *         name: organizationId
 *         schema:
 *           type: string
 *           format: uuid
 *         description: Organization context
 *     responses:
 *       200:
 *         description: Role removed successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 message:
 *                   type: string
 *                   example: "Role removed successfully"
 *       404:
 *         description: User role not found
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 */
router.delete(ROUTE_PATHS.USER_ROLE_REMOVE, UserController.removeUserRole);

export default router; 