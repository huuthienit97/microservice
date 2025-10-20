// ============================================================================
// ADMIN ROUTES MODULE - Administrative operations
// ============================================================================

import { Router } from 'express';
import { UserController } from '../../controllers/user.controller.simple';
import { ROUTE_PATHS } from '../constants/route.constants';
import { authenticateService } from '../../middleware/auth.middleware';

const router = Router();

// Apply service token authentication to all admin routes
router.use(authenticateService);

// ============================================================================
// ADMIN ROLE MANAGEMENT
// ============================================================================

/**
 * @swagger
 * /admin/roles:
 *   get:
 *     summary: Get all roles (Admin)
 *     tags: [Admin - Role Management]
 *     security: [bearerAuth: []]
 *     responses:
 *       200:
 *         description: Roles retrieved successfully
 *   post:
 *     summary: Create new role (Admin)
 *     tags: [Admin - Role Management]
 *     security: [bearerAuth: []]
 *     responses:
 *       201:
 *         description: Role created successfully
 */
router.get(ROUTE_PATHS.ADMIN_ROLES, UserController.getAllRoles);
router.post(ROUTE_PATHS.ADMIN_ROLES, UserController.createRole);

/**
 * @swagger
 * /admin/roles/{roleId}:
 *   put:
 *     summary: Update role (Admin)
 *     tags: [Admin - Role Management]
 *     security: [bearerAuth: []]
 *     responses:
 *       200:
 *         description: Role updated successfully
 *   delete:
 *     summary: Delete role (Admin)
 *     tags: [Admin - Role Management]
 *     security: [bearerAuth: []]
 *     responses:
 *       200:
 *         description: Role deleted successfully
 */
router.put(ROUTE_PATHS.ADMIN_ROLE_BY_ID, UserController.updateRole);
router.delete(ROUTE_PATHS.ADMIN_ROLE_BY_ID, UserController.deleteRole);

/**
 * @swagger
 * /admin/roles/{roleId}/permissions:
 *   post:
 *     summary: Assign permission to role (Admin)
 *     tags: [Admin - Role Management]
 *     security: [bearerAuth: []]
 *     parameters:
 *       - in: path
 *         name: roleId
 *         required: true
 *         schema:
 *           type: string
 *         description: Role ID
 *     responses:
 *       201:
 *         description: Permission assigned to role successfully
 */
router.post('/admin/roles/:roleId/permissions', UserController.assignPermissionToRole);

// ============================================================================
// ADMIN PERMISSION MANAGEMENT
// ============================================================================

/**
 * @swagger
 * /admin/permissions:
 *   get:
 *     summary: Get all permissions (Admin)
 *     tags: [Admin - Permission Management]
 *     security: [bearerAuth: []]
 *     responses:
 *       200:
 *         description: Permissions retrieved successfully
 *   post:
 *     summary: Create new permission (Admin)
 *     tags: [Admin - Permission Management]
 *     security: [bearerAuth: []]
 *     responses:
 *       201:
 *         description: Permission created successfully
 */
router.get(ROUTE_PATHS.ADMIN_PERMISSIONS, UserController.getAllPermissions);
router.post(ROUTE_PATHS.ADMIN_PERMISSIONS, UserController.createPermission);

/**
 * @swagger
 * /admin/permissions/{permissionId}:
 *   put:
 *     summary: Update permission (Admin)
 *     tags: [Admin - Permission Management]
 *     security: [bearerAuth: []]
 *     responses:
 *       200:
 *         description: Permission updated successfully
 *   delete:
 *     summary: Delete permission (Admin)
 *     tags: [Admin - Permission Management]
 *     security: [bearerAuth: []]
 *     responses:
 *       200:
 *         description: Permission deleted successfully
 */
router.put(ROUTE_PATHS.ADMIN_PERMISSION_BY_ID, UserController.updatePermission);
router.delete(ROUTE_PATHS.ADMIN_PERMISSION_BY_ID, UserController.deletePermission);

// ============================================================================
// ADMIN USER MANAGEMENT
// ============================================================================

/**
 * @swagger
 * /admin/users:
 *   get:
 *     summary: Get all users (Admin)
 *     tags: [Admin - User Management]
 *     security: [bearerAuth: []]
 *     responses:
 *       200:
 *         description: Users retrieved successfully
 */
router.get(ROUTE_PATHS.ADMIN_USERS, UserController.getAllUsers);

/**
 * @swagger
 * /admin/users/{userId}:
 *   get:
 *     summary: Get user with roles (Admin)
 *     tags: [Admin - User Management]
 *     security: [bearerAuth: []]
 *     responses:
 *       200:
 *         description: User retrieved successfully
 */
router.get(ROUTE_PATHS.ADMIN_USER_BY_ID, UserController.getUserWithRoles);

/**
 * @swagger
 * /admin/users/{userId}/status:
 *   put:
 *     summary: Update user status (Admin)
 *     tags: [Admin - User Management]
 *     security: [bearerAuth: []]
 *     responses:
 *       200:
 *         description: User status updated successfully
 */
router.put(ROUTE_PATHS.ADMIN_USER_STATUS, UserController.updateUserStatus);

/**
 * @swagger
 * /admin/users:
 *   post:
 *     summary: Create new user (Admin)
 *     tags: [Admin - User Management]
 *     security: [bearerAuth: []]
 *     responses:
 *       201:
 *         description: User created successfully
 */
router.post(ROUTE_PATHS.ADMIN_USERS, UserController.createUser);

/**
 * @swagger
 * /admin/users/{userId}:
 *   put:
 *     summary: Update user (Admin)
 *     tags: [Admin - User Management]
 *     security: [bearerAuth: []]
 *     responses:
 *       200:
 *         description: User updated successfully
 *   delete:
 *     summary: Delete user (Admin)
 *     tags: [Admin - User Management]
 *     security: [bearerAuth: []]
 *     responses:
 *       200:
 *         description: User deleted successfully
 */
router.put(ROUTE_PATHS.ADMIN_USER_BY_ID, UserController.updateUser);
router.delete(ROUTE_PATHS.ADMIN_USER_BY_ID, UserController.deleteUser);

// ============================================================================
// ADMIN ORGANIZATION MANAGEMENT
// ============================================================================

/**
 * @swagger
 * /admin/organizations:
 *   get:
 *     summary: Get all organizations (Super Admin)
 *     description: Lấy danh sách tất cả organizations với thông tin chi tiết
 *     tags: [Admin - Organization Management]
 *     security: [bearerAuth: []]
 *     parameters:
 *       - in: query
 *         name: limit
 *         schema:
 *           type: integer
 *           default: 20
 *         description: Number of organizations to return
 *       - in: query
 *         name: offset
 *         schema:
 *           type: integer
 *           default: 0
 *         description: Number of organizations to skip
 *       - in: query
 *         name: search
 *         schema:
 *           type: string
 *         description: Search organizations by name
 *     responses:
 *       200:
 *         description: Organizations retrieved successfully
 *   post:
 *     summary: Create new organization (Super Admin)
 *     description: Tạo organization mới
 *     tags: [Admin - Organization Management]
 *     security: [bearerAuth: []]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - name
 *               - slug
 *             properties:
 *               name:
 *                 type: string
 *                 description: Organization name
 *               slug:
 *                 type: string
 *                 description: Organization slug (unique)
 *               description:
 *                 type: string
 *                 description: Organization description
 *               subscription:
 *                 type: string
 *                 enum: [free, basic, premium, enterprise]
 *                 default: free
 *               settings:
 *                 type: object
 *                 description: Organization settings
 *     responses:
 *       201:
 *         description: Organization created successfully
 */
router.get(ROUTE_PATHS.ADMIN_ORGANIZATIONS, UserController.adminGetOrganizations);
router.post(ROUTE_PATHS.ADMIN_ORGANIZATIONS, UserController.adminCreateOrganization);

/**
 * @swagger
 * /admin/organizations/{id}:
 *   get:
 *     summary: Get organization details (Super Admin)
 *     description: Lấy thông tin chi tiết organization với member statistics
 *     tags: [Admin - Organization Management]
 *     security: [bearerAuth: []]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         description: Organization ID
 *     responses:
 *       200:
 *         description: Organization details retrieved successfully
 *   put:
 *     summary: Update organization (Super Admin)
 *     description: Cập nhật thông tin organization
 *     tags: [Admin - Organization Management]
 *     security: [bearerAuth: []]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         description: Organization ID
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               name:
 *                 type: string
 *               description:
 *                 type: string
 *               subscription:
 *                 type: string
 *                 enum: [free, basic, premium, enterprise]
 *               settings:
 *                 type: object
 *               isActive:
 *                 type: boolean
 *     responses:
 *       200:
 *         description: Organization updated successfully
 *   delete:
 *     summary: Delete organization (Super Admin)
 *     description: Xóa organization (chỉ khi không còn members)
 *     tags: [Admin - Organization Management]
 *     security: [bearerAuth: []]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         description: Organization ID
 *     responses:
 *       200:
 *         description: Organization deleted successfully
 *       400:
 *         description: Organization has members and cannot be deleted
 */
router.get(ROUTE_PATHS.ADMIN_ORGANIZATION_BY_ID, UserController.adminGetOrganizationById);
router.put(ROUTE_PATHS.ADMIN_ORGANIZATION_BY_ID, UserController.adminUpdateOrganization);
router.delete(ROUTE_PATHS.ADMIN_ORGANIZATION_BY_ID, UserController.adminDeleteOrganization);

export default router; 