/**
 * Analytics Routes
 * Comprehensive analytics and reporting endpoints for P-Point Service
 */

import { Router } from 'express';
import { authMiddleware } from '../middleware/auth.middleware';
import { rateLimitMiddleware } from '../middleware/rateLimit.middleware';
import { analyticsController } from '../controllers/analytics.controller';

const router = Router();

/**
 * @swagger
 * components:
 *   schemas:
 *     AnalyticsDashboard:
 *       type: object
 *       properties:
 *         totalUsers:
 *           type: integer
 *           description: Total number of active users
 *           example: 1250
 *         totalPoints:
 *           type: integer
 *           description: Total points in circulation
 *           example: 156780
 *         totalTasks:
 *           type: integer
 *           description: Total number of tasks
 *           example: 445
 *         completedTasks:
 *           type: integer
 *           description: Number of completed tasks
 *           example: 398
 *         dailyClaimsToday:
 *           type: integer
 *           description: Daily points claims today
 *           example: 89
 *         topPerformers:
 *           type: array
 *           items:
 *             type: object
 *             properties:
 *               userId:
 *                 type: string
 *               username:
 *                 type: string
 *               totalPoints:
 *                 type: integer
 *               rank:
 *                 type: integer
 *         recentActivity:
 *           type: array
 *           items:
 *             type: object
 *             properties:
 *               type:
 *                 type: string
 *                 enum: [task_completed, daily_claimed, points_transferred]
 *               userId:
 *                 type: string
 *               amount:
 *                 type: integer
 *               timestamp:
 *                 type: string
 *                 format: date-time
 *
 *     LeaderboardEntry:
 *       type: object
 *       properties:
 *         rank:
 *           type: integer
 *           example: 1
 *         userId:
 *           type: string
 *           example: "user123"
 *         username:
 *           type: string
 *           example: "john_doe"
 *         totalPoints:
 *           type: integer
 *           example: 2580
 *         tasksCompleted:
 *           type: integer
 *           example: 45
 *         dailyStreak:
 *           type: integer
 *           example: 28
 *         monthlyGrowth:
 *           type: number
 *           example: 15.2
 *           description: "Monthly points growth percentage"
 *
 *   tags:
 *     - name: Analytics
 *       description: Analytics and reporting operations
 */

/**
 * @swagger
 * /api/analytics/dashboard:
 *   get:
 *     tags: [Analytics]
 *     summary: Get analytics dashboard data
 *     description: |
 *       Get comprehensive analytics dashboard data including system overview,
 *       user statistics, task metrics, and recent activity summary.
 *       Requires Manager level permissions or higher.
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Analytics dashboard data retrieved successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 data:
 *                   $ref: '#/components/schemas/AnalyticsDashboard'
 *                 message:
 *                   type: string
 *                   example: "Dashboard data retrieved successfully"
 *                 timestamp:
 *                   type: string
 *                   format: date-time
 *             examples:
 *               dashboard_overview:
 *                 summary: Complete dashboard overview
 *                 value:
 *                   success: true
 *                   data:
 *                     totalUsers: 1250
 *                     totalPoints: 156780
 *                     totalTasks: 445
 *                     completedTasks: 398
 *                     dailyClaimsToday: 89
 *                     topPerformers:
 *                       - userId: "user123"
 *                         username: "john_doe"
 *                         totalPoints: 2580
 *                         rank: 1
 *                       - userId: "user456"
 *                         username: "jane_smith"
 *                         totalPoints: 2450
 *                         rank: 2
 *                     recentActivity:
 *                       - type: "task_completed"
 *                         userId: "user789"
 *                         amount: 150
 *                         timestamp: "2025-01-30T09:45:00Z"
 *                   message: "Dashboard data retrieved successfully"
 *                   timestamp: "2025-01-30T10:00:00Z"
 *       401:
 *         $ref: '#/components/responses/Unauthorized'
 *       403:
 *         $ref: '#/components/responses/Forbidden'
 *       501:
 *         description: Feature not yet implemented
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *             example:
 *               success: false
 *               error:
 *                 code: "NOT_IMPLEMENTED"
 *                 message: "Analytics dashboard endpoint not yet implemented"
 */
router.get('/dashboard', 
  authMiddleware.requireManager,
  rateLimitMiddleware,
  analyticsController.getDashboard.bind(analyticsController)
);

/**
 * @swagger
 * /api/analytics/leaderboard:
 *   get:
 *     tags: [Analytics]
 *     summary: Get user leaderboard rankings
 *     description: |
 *       Get paginated leaderboard showing top users ranked by total points,
 *       with filtering and sorting options. Available to all authenticated users.
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: limit
 *         schema:
 *           type: integer
 *           minimum: 1
 *           maximum: 100
 *           default: 50
 *         description: Number of leaderboard entries to retrieve
 *       - in: query
 *         name: offset
 *         schema:
 *           type: integer
 *           minimum: 0
 *           default: 0
 *         description: Number of entries to skip
 *       - in: query
 *         name: organizationId
 *         schema:
 *           type: string
 *         description: Filter by organization (Admin only)
 *       - in: query
 *         name: period
 *         schema:
 *           type: string
 *           enum: [all_time, monthly, weekly, daily]
 *           default: all_time
 *         description: Time period for rankings
 *       - in: query
 *         name: sortBy
 *         schema:
 *           type: string
 *           enum: [total_points, tasks_completed, daily_streak, monthly_growth]
 *           default: total_points
 *         description: Sort criteria for rankings
 *     responses:
 *       200:
 *         description: Leaderboard retrieved successfully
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
 *                     leaderboard:
 *                       type: array
 *                       items:
 *                         $ref: '#/components/schemas/LeaderboardEntry'
 *                     total:
 *                       type: integer
 *                       example: 1250
 *                     limit:
 *                       type: integer
 *                       example: 50
 *                     offset:
 *                       type: integer
 *                       example: 0
 *                     currentUserRank:
 *                       type: integer
 *                       example: 45
 *                       description: "Current user's rank in the leaderboard"
 *                 message:
 *                   type: string
 *                   example: "Leaderboard retrieved successfully"
 *             examples:
 *               top_users:
 *                 summary: Top 3 users leaderboard
 *                 value:
 *                   success: true
 *                   data:
 *                     leaderboard:
 *                       - rank: 1
 *                         userId: "user123"
 *                         username: "john_doe"
 *                         totalPoints: 2580
 *                         tasksCompleted: 45
 *                         dailyStreak: 28
 *                         monthlyGrowth: 15.2
 *                       - rank: 2
 *                         userId: "user456"
 *                         username: "jane_smith"
 *                         totalPoints: 2450
 *                         tasksCompleted: 42
 *                         dailyStreak: 25
 *                         monthlyGrowth: 12.8
 *                       - rank: 3
 *                         userId: "user789"
 *                         username: "bob_wilson"
 *                         totalPoints: 2340
 *                         tasksCompleted: 38
 *                         dailyStreak: 22
 *                         monthlyGrowth: 18.5
 *                     total: 1250
 *                     limit: 50
 *                     offset: 0
 *                     currentUserRank: 45
 *                   message: "Leaderboard retrieved successfully"
 *       400:
 *         $ref: '#/components/responses/BadRequest'
 *       401:
 *         $ref: '#/components/responses/Unauthorized'
 *       501:
 *         description: Feature not yet implemented
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *             example:
 *               success: false
 *               error:
 *                 code: "NOT_IMPLEMENTED"
 *                 message: "Leaderboard endpoint not yet implemented"
 */
router.get('/leaderboard', 
  authMiddleware.requireAuth,
  rateLimitMiddleware,
  analyticsController.getLeaderboard.bind(analyticsController)
);

export default router;