// ============================================================================
// HEALTH ROUTES MODULE
// ============================================================================

import { Router } from 'express';
import { UserController } from '../../controllers/user.controller.simple';
import { ROUTE_PATHS } from '../constants/route.constants';

const router = Router();

/**
 * @swagger
 * /health:
 *   get:
 *     summary: User Service health check
 *     description: Kiểm tra tình trạng sức khỏe của User Service, bao gồm database connection và system status
 *     tags:
 *       - Health
 *     responses:
 *       200:
 *         description: Service is healthy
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
 *                     status:
 *                       type: string
 *                       example: "healthy"
 *                     timestamp:
 *                       type: string
 *                       format: date-time
 *                       example: "2024-01-15T10:30:00.000Z"
 *                     uptime:
 *                       type: number
 *                       example: 3600
 *                     version:
 *                       type: string
 *                       example: "1.0.0"
 *                     environment:
 *                       type: string
 *                       example: "development"
 *                     database:
 *                       type: object
 *                       properties:
 *                         connected:
 *                           type: boolean
 *                           example: true
 *                         responseTime:
 *                           type: number
 *                           example: 10
 *       500:
 *         description: Service is unhealthy
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: false
 *                 error:
 *                   type: object
 *                   properties:
 *                     code:
 *                       type: string
 *                       example: "HEALTH_CHECK_FAILED"
 *                     message:
 *                       type: string
 *                       example: "Service is unhealthy"
 *                     details:
 *                       type: object
 *                       properties:
 *                         database:
 *                           type: object
 *                           properties:
 *                             connected:
 *                               type: boolean
 *                               example: false
 *                             error:
 *                               type: string
 *                               example: "Connection timeout"
 */
router.get(ROUTE_PATHS.HEALTH, UserController.health);

export default router; 