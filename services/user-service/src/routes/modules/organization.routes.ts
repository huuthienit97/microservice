// ============================================================================
// ORGANIZATION ROUTES MODULE
// ============================================================================

import { Router } from 'express';
import { UserController } from '../../controllers/user.controller.simple';
import { syncOrganizationValidation } from '../../controllers/user.controller.simple';
import { ROUTE_PATHS } from '../constants/route.constants';

const router = Router();

/**
 * @swagger
 * /organizations/sync:
 *   post:
 *     summary: Sync organization data
 *     description: Đồng bộ dữ liệu organization từ external sources
 *     tags:
 *       - Inter-Service
 *       - Organizations
 *     security:
 *       - serviceAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - organizationId
 *               - name
 *               - slug
 *             properties:
 *               organizationId:
 *                 type: string
 *                 format: uuid
 *                 description: Organization ID
 *                 example: "org-123e4567-e89b-12d3-a456-426614174000"
 *               name:
 *                 type: string
 *                 description: Organization name
 *                 example: "Demo Company"
 *               slug:
 *                 type: string
 *                 description: Organization slug
 *                 example: "demo-company"
 *               description:
 *                 type: string
 *                 description: Organization description
 *                 example: "Demo organization for testing"
 *               subscription:
 *                 type: string
 *                 enum: [free, basic, premium, enterprise]
 *                 description: Subscription tier
 *                 example: "premium"
 *               settings:
 *                 type: object
 *                 description: Organization settings
 *                 example: {"theme": "dark", "locale": "en"}
 *     responses:
 *       200:
 *         description: Organization synced successfully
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
 *                   example: "Organization synced successfully"
 *                 data:
 *                   type: object
 *                   properties:
 *                     organizationId:
 *                       type: string
 *                       format: uuid
 *                       example: "org-123e4567-e89b-12d3-a456-426614174000"
 *                     isNew:
 *                       type: boolean
 *                       example: false
 *                     updatedFields:
 *                       type: array
 *                       items:
 *                         type: string
 *                       example: ["name", "description"]
 *       400:
 *         description: Validation error
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *       500:
 *         description: Internal server error
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 */
router.post(ROUTE_PATHS.ORGANIZATIONS_SYNC, syncOrganizationValidation, UserController.syncOrganization);

/**
 * @swagger
 * /organizations:
 *   get:
 *     summary: Get organizations
 *     description: Lấy danh sách organizations với pagination và tìm kiếm
 *     tags:
 *       - Organizations
 *     security:
 *       - bearerAuth: []
 *       - serviceAuth: []
 *     parameters:
 *       - in: query
 *         name: limit
 *         schema:
 *           type: integer
 *           minimum: 1
 *           maximum: 100
 *           default: 20
 *         description: Number of organizations to return
 *         example: 20
 *       - in: query
 *         name: offset
 *         schema:
 *           type: integer
 *           minimum: 0
 *           default: 0
 *         description: Number of organizations to skip
 *         example: 0
 *       - in: query
 *         name: search
 *         schema:
 *           type: string
 *         description: Search organizations by name
 *         example: "demo"
 *       - in: query
 *         name: subscription
 *         schema:
 *           type: string
 *           enum: [free, basic, premium, enterprise]
 *         description: Filter by subscription tier
 *         example: "premium"
 *       - in: query
 *         name: isActive
 *         schema:
 *           type: boolean
 *         description: Filter by active status
 *         example: true
 *     responses:
 *       200:
 *         description: Organizations retrieved successfully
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
 *                     organizations:
 *                       type: array
 *                       items:
 *                         type: object
 *                         properties:
 *                           id:
 *                             type: string
 *                             format: uuid
 *                           organizationId:
 *                             type: string
 *                             format: uuid
 *                           name:
 *                             type: string
 *                             example: "Demo Company"
 *                           slug:
 *                             type: string
 *                             example: "demo-company"
 *                           description:
 *                             type: string
 *                             example: "Demo organization"
 *                           subscription:
 *                             type: string
 *                             example: "premium"
 *                           isActive:
 *                             type: boolean
 *                             example: true
 *                           memberCount:
 *                             type: integer
 *                             example: 25
 *                           createdAt:
 *                             type: string
 *                             format: date-time
 *                           updatedAt:
 *                             type: string
 *                             format: date-time
 *                     pagination:
 *                       type: object
 *                       properties:
 *                         total:
 *                           type: integer
 *                           example: 2
 *                         limit:
 *                           type: integer
 *                           example: 20
 *                         offset:
 *                           type: integer
 *                           example: 0
 *                         hasMore:
 *                           type: boolean
 *                           example: false
 *       401:
 *         description: Unauthorized
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *       500:
 *         description: Internal server error
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 */
router.get(ROUTE_PATHS.ORGANIZATIONS, UserController.getOrganizations);

/**
 * @swagger
 * /organizations/{id}:
 *   get:
 *     summary: Get organization by ID
 *     description: Lấy thông tin chi tiết organization theo ID
 *     tags:
 *       - Organizations
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         description: Organization ID
 *     responses:
 *       200:
 *         description: Organization retrieved successfully
 *       404:
 *         description: Organization not found
 */
router.get(ROUTE_PATHS.ORGANIZATION_BY_ID, UserController.getOrganizationById);

/**
 * @swagger
 * /organizations/{id}/members:
 *   get:
 *     summary: Get organization members
 *     description: Lấy danh sách members của organization
 *     tags:
 *       - Organizations
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         description: Organization ID
 *     responses:
 *       200:
 *         description: Members retrieved successfully
 *   post:
 *     summary: Add member to organization
 *     description: Thêm member vào organization (Organization Admin only)
 *     tags:
 *       - Organizations
 *     security:
 *       - bearerAuth: []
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
 *             required:
 *               - userId
 *               - roleId
 *             properties:
 *               userId:
 *                 type: string
 *                 description: User ID to add
 *               roleId:
 *                 type: string
 *                 description: Role ID to assign
 *     responses:
 *       201:
 *         description: Member added successfully
 */
router.get(ROUTE_PATHS.ORGANIZATION_MEMBERS, UserController.getOrganizationMembers);
router.post(ROUTE_PATHS.ORGANIZATION_MEMBERS, UserController.addOrganizationMember);

/**
 * @swagger
 * /organizations/{id}/members/{userId}:
 *   delete:
 *     summary: Remove member from organization
 *     description: Xóa member khỏi organization (Organization Admin only)
 *     tags:
 *       - Organizations
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         description: Organization ID
 *       - in: path
 *         name: userId
 *         required: true
 *         schema:
 *           type: string
 *         description: User ID to remove
 *     responses:
 *       200:
 *         description: Member removed successfully
 */
router.delete(ROUTE_PATHS.ORGANIZATION_MEMBER_BY_ID, UserController.removeOrganizationMember);

/**
 * @swagger
 * /organizations/{id}/owner:
 *   put:
 *     summary: Assign organization owner
 *     description: Assign Organization Admin làm owner của organization (Super Admin only)
 *     tags:
 *       - Organizations
 *     security:
 *       - bearerAuth: []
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
 *             required:
 *               - userId
 *             properties:
 *               userId:
 *                 type: string
 *                 description: User ID to assign as owner
 *     responses:
 *       200:
 *         description: Owner assigned successfully
 */
router.put(ROUTE_PATHS.ORGANIZATION_OWNER, UserController.assignOrganizationOwner);

export default router; 