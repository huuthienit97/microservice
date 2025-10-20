/**
 * Daily Points Routes
 * 
 * All routes for daily points claiming and management including:
 * - Daily points status
 * - Points claiming
 * - Claim history
 * - Statistics and leaderboards
 */

import { Router } from 'express';
import { dailyPointsController } from '../controllers/daily-points.controller';
import { authMiddleware } from '../middleware/auth.middleware';
import { rateLimitMiddleware } from '../middleware/rateLimit.middleware';

const router = Router();

/**
 * @swagger
 * tags:
 *   - name: Daily Points
 *     description: Daily points claiming and management operations
 */

/**
 * @swagger
 * /api/daily-points/status:
 *   get:
 *     tags: [Daily Points]
 *     summary: Get daily points status
 *     description: Get current daily points status including claim availability and streak info
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Daily points status retrieved successfully
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/SuccessResponse'
 *             example:
 *               success: true
 *               data:
 *                 userId: "user123"
 *                 organizationId: "org456"
 *                 canClaim: true
 *                 claimedToday: false
 *                 lastClaimDate: "2025-01-29T10:00:00Z"
 *                 currentStreak: 14
 *                 nextClaimAt: "2025-01-31T00:00:00Z"
 *                 pointsAmount: 50
 *                 streakBonus: 10
 *                 totalAmount: 60
 *               message: "Daily points status retrieved successfully"
 *               timestamp: "2025-01-30T10:00:00Z"
 *       401:
 *         $ref: '#/components/responses/Unauthorized'
 *       500:
 *         $ref: '#/components/responses/InternalServerError'
 */
router.get('/status', authMiddleware.requireAuth, dailyPointsController.getStatus.bind(dailyPointsController));

/**
 * @swagger
 * /api/daily-points/claim:
 *   post:
 *     tags: [Daily Points]
 *     summary: Claim daily points
 *     description: Claim daily points for the authenticated user (once per day)
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       201:
 *         description: Daily points claimed successfully
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/SuccessResponse'
 *             example:
 *               success: true
 *               data:
 *                 success: true
 *                 pointsEarned: 50
 *                 streakBonus: 10
 *                 totalEarned: 60
 *                 newStreak: 15
 *                 nextClaimAt: "2025-01-31T00:00:00Z"
 *                 transaction:
 *                   id: "trans123"
 *                   transactionType: "daily"
 *                   amount: 60
 *                   balanceBefore: 1200
 *                   balanceAfter: 1260
 *               message: "Daily points claimed successfully"
 *               timestamp: "2025-01-30T10:00:00Z"
 *       400:
 *         $ref: '#/components/responses/BadRequest'
 *       401:
 *         $ref: '#/components/responses/Unauthorized'
 *       409:
 *         description: Daily points already claimed today
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *             example:
 *               success: false
 *               error:
 *                 code: "CONFLICT_ERROR"
 *                 message: "Daily points already claimed today"
 *               timestamp: "2025-01-30T10:00:00Z"
 */
router.post('/claim', 
  authMiddleware.requireAuth, 
  rateLimitMiddleware,
  dailyPointsController.claimPoints.bind(dailyPointsController)
);

/**
 * @swagger
 * /api/daily-points/history:
 *   get:
 *     tags: [Daily Points]
 *     summary: Get daily points claim history
 *     description: Get paginated history of daily points claims for the authenticated user
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: limit
 *         schema:
 *           type: integer
 *           minimum: 1
 *           maximum: 100
 *           default: 30
 *         description: Number of history records to retrieve
 *     responses:
 *       200:
 *         description: Daily points history retrieved successfully
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/SuccessResponse'
 *             example:
 *               success: true
 *               data:
 *                 history:
 *                   - userId: "user123"
 *                     claimDate: "2025-01-30T10:00:00Z"
 *                     basePoints: 50
 *                     streakBonus: 10
 *                     totalPoints: 60
 *                     streakCount: 15
 *                   - userId: "user123"
 *                     claimDate: "2025-01-29T10:00:00Z"
 *                     basePoints: 50
 *                     streakBonus: 10
 *                     totalPoints: 60
 *                     streakCount: 14
 *                 count: 2
 *                 limit: 30
 *               message: "Daily points history retrieved successfully"
 *       401:
 *         $ref: '#/components/responses/Unauthorized'
 */
router.get('/history', authMiddleware.requireAuth, dailyPointsController.getHistory.bind(dailyPointsController));

/**
 * @swagger
 * /api/daily-points/stats:
 *   get:
 *     tags: [Daily Points]
 *     summary: Get daily points statistics
 *     description: Get comprehensive daily points statistics for the authenticated user
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Daily points statistics retrieved successfully
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/SuccessResponse'
 *             example:
 *               success: true
 *               data:
 *                 totalClaims: 45
 *                 totalPointsEarned: 2250
 *                 totalStreakBonus: 350
 *                 currentStreak: 15
 *                 longestStreak: 28
 *                 averageDaily: 58
 *                 lastSevenDays: []
 *               message: "Daily points statistics retrieved successfully"
 *       401:
 *         $ref: '#/components/responses/Unauthorized'
 */
router.get('/stats', authMiddleware.requireAuth, dailyPointsController.getStats.bind(dailyPointsController));

/**
 * @swagger
 * /api/daily-points/config:
 *   get:
 *     tags: [Daily Points]
 *     summary: Get daily points configuration
 *     description: Get current daily points system configuration and rules
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Daily points configuration retrieved successfully
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/SuccessResponse'
 *             example:
 *               success: true
 *               data:
 *                 basePoints: 50
 *                 streakBonuses:
 *                   days_3_6: 5
 *                   days_7_13: 10
 *                   days_14_29: 20
 *                   days_30_plus: 30
 *                 timezone: "UTC"
 *                 resetTime: "00:00"
 *                 description: "Daily points can be claimed once per day. Consecutive days build up streak bonuses."
 *               message: "Daily points configuration retrieved successfully"
 *       401:
 *         $ref: '#/components/responses/Unauthorized'
 */
router.get('/config', authMiddleware.requireAuth, dailyPointsController.getConfig.bind(dailyPointsController));

/**
 * @swagger
 * /api/daily-points/leaderboard:
 *   get:
 *     tags: [Daily Points]
 *     summary: Get daily points leaderboard
 *     description: Get daily points leaderboard (Manager level required)
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: limit
 *         schema:
 *           type: integer
 *           minimum: 1
 *           maximum: 50
 *           default: 10
 *         description: Number of top users to retrieve
 *     responses:
 *       200:
 *         description: Daily points leaderboard retrieved successfully
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/SuccessResponse'
 *       401:
 *         $ref: '#/components/responses/Unauthorized'
 *       403:
 *         $ref: '#/components/responses/Forbidden'
 */
router.get('/leaderboard', 
  authMiddleware.requireManager, 
  dailyPointsController.getLeaderboard.bind(dailyPointsController)
);

/**
 * Admin Routes - Require Admin permissions
 */

/**
 * @swagger
 * /api/daily-points/admin/status/{userId}:
 *   get:
 *     tags: [Daily Points]
 *     summary: Admin get user daily points status
 *     description: Get daily points status for any user (Admin only)
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: userId
 *         required: true
 *         schema:
 *           type: string
 *         description: ID of the user to get status for
 *     responses:
 *       200:
 *         description: User daily points status retrieved successfully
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
router.get('/admin/status/:userId', 
  authMiddleware.requireAdminAccess, 
  dailyPointsController.adminGetStatus.bind(dailyPointsController)
);

/**
 * @swagger
 * /api/daily-points/admin/stats/{userId}:
 *   get:
 *     tags: [Daily Points]
 *     summary: Admin get user daily points statistics
 *     description: Get daily points statistics for any user (Admin only)
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: userId
 *         required: true
 *         schema:
 *           type: string
 *         description: ID of the user to get statistics for
 *     responses:
 *       200:
 *         description: User daily points statistics retrieved successfully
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
router.get('/admin/stats/:userId', 
  authMiddleware.requireAdminAccess, 
  dailyPointsController.adminGetStats.bind(dailyPointsController)
);

/**
 * @swagger
 * /api/daily-points/admin/history/{userId}:
 *   get:
 *     tags: [Daily Points]
 *     summary: Admin get user daily points history
 *     description: Get daily points claim history for any user (Admin only)
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: userId
 *         required: true
 *         schema:
 *           type: string
 *         description: ID of the user to get history for
 *       - in: query
 *         name: limit
 *         schema:
 *           type: integer
 *           minimum: 1
 *           maximum: 100
 *           default: 30
 *         description: Number of history records to retrieve
 *     responses:
 *       200:
 *         description: User daily points history retrieved successfully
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
router.get('/admin/history/:userId', 
  authMiddleware.requireAdminAccess, 
  dailyPointsController.adminGetHistory.bind(dailyPointsController)
);

export default router;