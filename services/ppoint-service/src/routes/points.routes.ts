/**
 * Points Management Routes
 * 
 * All routes for points management including:
 * - Balance checking
 * - Transaction history  
 * - Points transfer
 * - Admin point management
 */

import { Router } from 'express';
import { pointsController } from '../controllers/points.controller';
import { authMiddleware } from '../middleware/auth.middleware';
import { rateLimitMiddleware } from '../middleware/rateLimit.middleware';

const router = Router();

/**
 * @swagger
 * tags:
 *   - name: Points
 *     description: Points management operations
 */

/**
 * @swagger
 * /api/points/balance:
 *   get:
 *     tags: [Points]
 *     summary: Get user points balance
 *     description: Retrieve the current points balance for the authenticated user
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Points balance retrieved successfully
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/SuccessResponse'
 *             example:
 *               success: true
 *               data:
 *                 userId: "user123"
 *                 organizationId: "org456"
 *                 totalPoints: 1250
 *                 availablePoints: 980
 *                 spentPoints: 270
 *                 pendingPoints: 0
 *                 dailyStreak: 15
 *                 lastDailyPoints: "2025-01-30"
 *                 createdAt: "2025-01-15T10:00:00Z"
 *                 updatedAt: "2025-01-30T10:00:00Z"
 *               message: "Points balance retrieved successfully"
 *               timestamp: "2025-01-30T10:00:00Z"
 *       401:
 *         $ref: '#/components/responses/Unauthorized'
 *       500:
 *         $ref: '#/components/responses/InternalServerError'
 */
router.get('/balance', authMiddleware.requireAuth, pointsController.getBalance.bind(pointsController));

/**
 * @swagger
 * /api/points/history:
 *   get:
 *     tags: [Points]
 *     summary: Get points transaction history
 *     description: Retrieve paginated transaction history for the authenticated user
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: limit
 *         schema:
 *           type: integer
 *           minimum: 1
 *           maximum: 100
 *           default: 20
 *         description: Number of transactions to retrieve
 *       - in: query
 *         name: offset
 *         schema:
 *           type: integer
 *           minimum: 0
 *           default: 0
 *         description: Number of transactions to skip
 *       - in: query
 *         name: transactionType
 *         schema:
 *           type: string
 *           enum: [earned, spent, bonus, penalty, daily]
 *         description: Filter by transaction type
 *       - in: query
 *         name: sourceType
 *         schema:
 *           type: string
 *           enum: [task, daily, bonus, admin, exchange]
 *         description: Filter by source type
 *       - in: query
 *         name: startDate
 *         schema:
 *           type: string
 *           format: date-time
 *         description: Filter transactions from this date
 *       - in: query
 *         name: endDate
 *         schema:
 *           type: string
 *           format: date-time
 *         description: Filter transactions until this date
 *     responses:
 *       200:
 *         description: Transaction history retrieved successfully
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/SuccessResponse'
 *       401:
 *         $ref: '#/components/responses/Unauthorized'
 *       400:
 *         $ref: '#/components/responses/BadRequest'
 */
router.get('/history', authMiddleware.requireAuth, pointsController.getHistory.bind(pointsController));

/**
 * @swagger
 * /api/points/summary:
 *   get:
 *     tags: [Points]
 *     summary: Get points summary
 *     description: Get comprehensive points summary including balance, recent transactions, and monthly stats
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Points summary retrieved successfully
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/SuccessResponse'
 *             example:
 *               success: true
 *               data:
 *                 balance:
 *                   totalPoints: 1250
 *                   availablePoints: 980
 *                   dailyStreak: 15
 *                 recentTransactions: []
 *                 monthlyEarned: 450
 *                 monthlySpent: 120
 *               message: "Points summary retrieved successfully"
 *       401:
 *         $ref: '#/components/responses/Unauthorized'
 */  
router.get('/summary', authMiddleware.requireAuth, pointsController.getSummary.bind(pointsController));

/**
 * @swagger
 * /api/points/transfer:
 *   post:
 *     tags: [Points]
 *     summary: Transfer points to another user
 *     description: Transfer points from authenticated user to another user (Manager level required)
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - toUserId
 *               - amount
 *             properties:
 *               toUserId:
 *                 type: string
 *                 description: ID of the recipient user
 *               amount:
 *                 type: integer
 *                 minimum: 1
 *                 maximum: 10000
 *                 description: Amount of points to transfer
 *               description:
 *                 type: string
 *                 maxLength: 500
 *                 description: Optional transfer description
 *           example:
 *             toUserId: "user456"
 *             amount: 100
 *             description: "Great work on the project!"
 *     responses:
 *       201:
 *         description: Points transferred successfully
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/SuccessResponse'
 *       400:
 *         $ref: '#/components/responses/BadRequest'
 *       401:
 *         $ref: '#/components/responses/Unauthorized'
 *       403:
 *         $ref: '#/components/responses/Forbidden'
 */
router.post('/transfer', 
  authMiddleware.requireManager, 
  rateLimitMiddleware, 
  pointsController.transferPoints.bind(pointsController)
);

/**
 * @swagger
 * /api/points/types:
 *   get:
 *     tags: [Points]
 *     summary: Get available transaction types
 *     description: Get all available transaction types, source types, and system limits
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Transaction types retrieved successfully
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/SuccessResponse'
 *             example:
 *               success: true
 *               data:
 *                 transactionTypes: ["earned", "spent", "bonus", "penalty", "daily"]
 *                 sourceTypes: ["task", "daily", "bonus", "admin", "exchange"]
 *                 limits:
 *                   minDailyPoints: 1
 *                   maxDailyPoints: 1000
 *                   minTaskPoints: 1
 *                   maxTaskPoints: 10000
 *       401:
 *         $ref: '#/components/responses/Unauthorized'
 */
router.get('/types', authMiddleware.requireAuth, pointsController.getTransactionTypes.bind(pointsController));

/**
 * Admin Routes - Require Admin permissions
 */

/**
 * @swagger
 * /api/points/admin/add:
 *   post:
 *     tags: [Points]
 *     summary: Admin add points to user
 *     description: Add points to any user account (Admin only)
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - userId
 *               - amount
 *             properties:
 *               userId:
 *                 type: string
 *                 description: ID of the target user
 *               amount:
 *                 type: integer
 *                 minimum: 1
 *                 maximum: 10000
 *                 description: Amount of points to add
 *               description:
 *                 type: string
 *                 maxLength: 500
 *                 description: Optional description for the adjustment
 *               transactionType:
 *                 type: string
 *                 enum: [bonus, earned]
 *                 default: bonus
 *                 description: Type of transaction
 *           example:
 *             userId: "user123"
 *             amount: 500
 *             description: "Performance bonus"
 *             transactionType: "bonus"
 *     responses:
 *       201:
 *         description: Points added successfully
 *       400:
 *         $ref: '#/components/responses/BadRequest'
 *       401:
 *         $ref: '#/components/responses/Unauthorized'
 *       403:
 *         $ref: '#/components/responses/Forbidden'
 */
router.post('/admin/add', 
  authMiddleware.requireAdminAccess, 
  rateLimitMiddleware,
  pointsController.adminAddPoints.bind(pointsController)
);

/**
 * @swagger
 * /api/points/admin/deduct:
 *   post:
 *     tags: [Points]
 *     summary: Admin deduct points from user
 *     description: Deduct points from any user account (Admin only)
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - userId
 *               - amount
 *             properties:
 *               userId:
 *                 type: string
 *                 description: ID of the target user
 *               amount:
 *                 type: integer
 *                 minimum: 1
 *                 description: Amount of points to deduct
 *               description:
 *                 type: string
 *                 maxLength: 500
 *                 description: Optional description for the penalty
 *           example:
 *             userId: "user123"
 *             amount: 100
 *             description: "Policy violation penalty"
 *     responses:
 *       201:
 *         description: Points deducted successfully
 *       400:
 *         $ref: '#/components/responses/BadRequest'
 *       401:
 *         $ref: '#/components/responses/Unauthorized'
 *       403:
 *         $ref: '#/components/responses/Forbidden'
 */
router.post('/admin/deduct', 
  authMiddleware.requireAdminAccess, 
  rateLimitMiddleware,
  pointsController.adminDeductPoints.bind(pointsController)
);

/**
 * @swagger
 * /api/points/admin/balance/{userId}:
 *   get:
 *     tags: [Points]
 *     summary: Admin get user balance
 *     description: Get points balance for any user (Admin only)
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: userId
 *         required: true
 *         schema:
 *           type: string
 *         description: ID of the user to get balance for
 *     responses:
 *       200:
 *         description: User points balance retrieved successfully
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/SuccessResponse'
 *       400:
 *         $ref: '#/components/responses/BadRequest'
 *       401:
 *         $ref: '#/components/responses/Unauthorized'
 *       403:
 *         $ref: '#/components/responses/Forbidden'
 *       404:
 *         $ref: '#/components/responses/NotFound'
 */
router.get('/admin/balance/:userId', 
  authMiddleware.requireAdminAccess, 
  pointsController.adminGetUserBalance.bind(pointsController)
);

export default router;