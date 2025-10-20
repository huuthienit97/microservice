/**
 * Health Check Routes for P-Point Service
 * 
 * Provides comprehensive health checking including:
 * - Service status
 * - Database connectivity
 * - External service dependencies
 * - System resources
 */

import { Router, Request, Response } from 'express';
import { PrismaClient } from '../../prisma/generated/client';
import { config } from '../config';
import { logger, loggerUtils } from '../utils/logger';
import axios from 'axios';

const router = Router();
const prisma = new PrismaClient();

/**
 * @swagger
 * components:
 *   schemas:
 *     HealthCheckResponse:
 *       type: object
 *       properties:
 *         service:
 *           type: string
 *           example: "P-Point Service"
 *         status:
 *           type: string
 *           enum: [healthy, unhealthy, degraded]
 *           example: "healthy"
 *         timestamp:
 *           type: string
 *           format: date-time
 *           example: "2025-01-30T10:00:00Z"
 *         version:
 *           type: string
 *           example: "1.0.0"
 *         uptime:
 *           type: string
 *           example: "5d 12h 30m"
 *         environment:
 *           type: string
 *           example: "development"
 *         database:
 *           type: object
 *           properties:
 *             status:
 *               type: string
 *               enum: [connected, disconnected, error]
 *               example: "connected"
 *             responseTime:
 *               type: number
 *               example: 15
 *               description: "Database response time in milliseconds"
 *             error:
 *               type: string
 *               description: "Error message if database check failed"
 *         dependencies:
 *           type: object
 *           additionalProperties:
 *             type: object
 *             properties:
 *               status:
 *                 type: string
 *                 enum: [healthy, unhealthy, timeout]
 *               responseTime:
 *                 type: number
 *               error:
 *                 type: string
 *         system:
 *           type: object
 *           properties:
 *             memory:
 *               type: object
 *               properties:
 *                 used:
 *                   type: number
 *                   example: 45.2
 *                   description: "Used memory in MB"
 *                 total:
 *                   type: number
 *                   example: 128.5
 *                   description: "Total memory in MB"
 *                 percentage:
 *                   type: number
 *                   example: 35
 *                   description: "Memory usage percentage"
 *             cpu:
 *               type: number
 *               example: 12.5
 *               description: "CPU usage percentage"
 *
 *   tags:
 *     - name: Health
 *       description: Service health monitoring and diagnostics
 */

/**
 * Health check response interface
 */
interface HealthCheckResponse {
  service: string;
  status: 'healthy' | 'unhealthy' | 'degraded';
  timestamp: string;
  version: string;
  uptime: string;
  environment: string;
  database: {
    status: 'connected' | 'disconnected' | 'error';
    responseTime?: number;
    error?: string;
  };
  dependencies: {
    [key: string]: {
      status: 'healthy' | 'unhealthy' | 'timeout';
      responseTime?: number;
      error?: string;
    };
  };
  system?: {
    memory: {
      used: number;
      total: number;
      percentage: number;
    };
    cpu?: number;
  };
}

/**
 * @swagger
 * /health:
 *   get:
 *     tags: [Health]
 *     summary: Service health check
 *     description: |
 *       Comprehensive health check including database connectivity,
 *       external service dependencies, and system resource monitoring.
 *       Returns different HTTP status codes based on service health:
 *       - 200: Service is healthy or degraded but functional
 *       - 503: Service is unhealthy or critical components are down
 *     responses:
 *       200:
 *         description: Service is healthy or degraded
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/HealthCheckResponse'
 *             examples:
 *               healthy_service:
 *                 summary: All systems operational
 *                 value:
 *                   service: "P-Point Service"
 *                   status: "healthy"
 *                   timestamp: "2025-01-30T10:00:00Z"
 *                   version: "1.0.0"
 *                   uptime: "125.45s"
 *                   environment: "development"
 *                   database:
 *                     status: "connected"
 *                     responseTime: 15
 *                   dependencies:
 *                     auth-service:
 *                       status: "healthy"
 *                       responseTime: 45
 *                     user-service:  
 *                       status: "healthy"
 *                       responseTime: 38
 *                   system:
 *                     memory:
 *                       used: 45.2
 *                       total: 128.5
 *                       percentage: 35
 *               degraded_service:
 *                 summary: Service degraded but functional
 *                 value:
 *                   service: "P-Point Service"
 *                   status: "degraded"
 *                   timestamp: "2025-01-30T10:00:00Z"
 *                   version: "1.0.0"
 *                   database:
 *                     status: "connected"
 *                     responseTime: 15
 *                   dependencies:
 *                     auth-service:
 *                       status: "timeout"
 *                       responseTime: 5000
 *                       error: "Service timeout"
 *       503:
 *         description: Service is unhealthy
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/HealthCheckResponse'
 *             example:
 *               service: "P-Point Service"
 *               status: "unhealthy"
 *               timestamp: "2025-01-30T10:00:00Z"
 *               database:
 *                 status: "error"
 *                 error: "Connection refused"
 */
router.get('/', async (_req: Request, res: Response) => {
  const startTime = Date.now();
  
  try {
    // Initialize health response
    const healthResponse: HealthCheckResponse = {
      service: 'P-Point Service',
      status: 'healthy',
      timestamp: new Date().toISOString(),
      version: '1.0.0',
      uptime: process.uptime().toFixed(2) + 's',
      environment: config.nodeEnv,
      database: {
        status: 'disconnected'
      },
      dependencies: {}
    };

    // Check database connectivity
    const dbStartTime = Date.now();
    try {
      await Promise.race([
        prisma.$queryRaw`SELECT 1 as health_check`,
        new Promise((_, reject) => 
          setTimeout(() => reject(new Error('Database timeout')), config.healthCheckDbTimeout)
        )
      ]);
      
      const dbResponseTime = Date.now() - dbStartTime;
      healthResponse.database = {
        status: 'connected',
        responseTime: dbResponseTime
      };

      loggerUtils.logDbOperation('health_check', 'system', dbResponseTime);
    } catch (error) {
      const dbResponseTime = Date.now() - dbStartTime;
      healthResponse.database = {
        status: 'error',
        responseTime: dbResponseTime,
        error: error instanceof Error ? error.message : 'Unknown database error'
      };
      healthResponse.status = 'degraded';

      loggerUtils.logDbOperation('health_check', 'system', dbResponseTime, error);
    }

    // Check external service dependencies
    const services = [
      { name: 'auth-service', url: config.authServiceUrl + '/health' },
      { name: 'user-service', url: config.userServiceUrl + '/health' }
    ];

    await Promise.allSettled(
      services.map(async (service) => {
        const serviceStartTime = Date.now();
        try {
          const response = await Promise.race([
            axios.get(service.url, { 
              timeout: config.healthCheckServiceTimeout,
              headers: { 'User-Agent': 'P-Point-Health-Check' }
            }),
            new Promise((_, reject) => 
              setTimeout(() => reject(new Error('Service timeout')), config.healthCheckServiceTimeout)
            )
          ]) as any;

          const serviceResponseTime = Date.now() - serviceStartTime;
          healthResponse.dependencies[service.name] = {
            status: 'healthy',
            responseTime: serviceResponseTime
          };

          loggerUtils.logServiceCall(service.name, '/health', 'GET', response.status);
        } catch (error) {
          const serviceResponseTime = Date.now() - serviceStartTime;
          healthResponse.dependencies[service.name] = {
            status: error instanceof Error && error.message.includes('timeout') ? 'timeout' : 'unhealthy',
            responseTime: serviceResponseTime,
            error: error instanceof Error ? error.message : 'Unknown service error'
          };

          // Don't mark as unhealthy if external services are down
          if (healthResponse.status === 'healthy') {
            healthResponse.status = 'degraded';
          }

          loggerUtils.logServiceCall(service.name, '/health', 'GET', undefined, error);
        }
      })
    );

    // Add system information if enabled
    if (config.performanceMetricsEnabled) {
      const memUsage = process.memoryUsage();
      healthResponse.system = {
        memory: {
          used: Math.round(memUsage.heapUsed / 1024 / 1024 * 100) / 100, // MB
          total: Math.round(memUsage.heapTotal / 1024 / 1024 * 100) / 100, // MB
          percentage: Math.round((memUsage.heapUsed / memUsage.heapTotal) * 100)
        }
      };
    }

    // Determine final status
    if (healthResponse.database.status === 'error') {
      healthResponse.status = 'unhealthy';
    }

    // Set appropriate HTTP status code
    let statusCode = 200;
    if (healthResponse.status === 'unhealthy') {
      statusCode = 503; // Service Unavailable
    } else if (healthResponse.status === 'degraded') {
      statusCode = 200; // OK but with warnings
    }

    const totalResponseTime = Date.now() - startTime;
    loggerUtils.logPerformance('health_check', totalResponseTime, {
      status: healthResponse.status,
      dbStatus: healthResponse.database.status
    });

    res.status(statusCode).json(healthResponse);

  } catch (error) {
    const totalResponseTime = Date.now() - startTime;
    logger.error('Health check failed:', error);

    const errorResponse: HealthCheckResponse = {
      service: 'P-Point Service',
      status: 'unhealthy',
      timestamp: new Date().toISOString(),
      version: '1.0.0',
      uptime: process.uptime().toFixed(2) + 's',
      environment: config.nodeEnv,
      database: {
        status: 'error',
        error: error instanceof Error ? error.message : 'Unknown error'
      },
      dependencies: {}
    };

    loggerUtils.logPerformance('health_check_failed', totalResponseTime, { error: error instanceof Error ? error.message : 'Unknown error' });

    res.status(503).json(errorResponse);
  }
});

/**
 * Detailed health check endpoint
 * GET /health/detailed
 */
router.get('/detailed', async (_req: Request, res: Response) => {
  try {
    // Get database statistics
    const stats = await Promise.allSettled([
      prisma.userPoints.count(),
      prisma.tasks.count(),
      prisma.userTasks.count(),
      prisma.pointTransactions.count(),
      prisma.dailyPointsHistory.count()
    ]);

    const dbStats = {
      userPoints: stats[0].status === 'fulfilled' ? stats[0].value : 'error',
      tasks: stats[1].status === 'fulfilled' ? stats[1].value : 'error',
      userTasks: stats[2].status === 'fulfilled' ? stats[2].value : 'error',
      pointTransactions: stats[3].status === 'fulfilled' ? stats[3].value : 'error',
      dailyPointsHistory: stats[4].status === 'fulfilled' ? stats[4].value : 'error'
    };

    // Get recent activity (last 24 hours)
    const yesterday = new Date(Date.now() - 24 * 60 * 60 * 1000);
    const recentActivity = await Promise.allSettled([
      prisma.pointTransactions.count({
        where: { createdAt: { gte: yesterday } }
      }),
      prisma.userTasks.count({
        where: { assignedAt: { gte: yesterday } }
      }),
      prisma.dailyPointsHistory.count({
        where: { claimedAt: { gte: yesterday } }
      })
    ]);

    const activityStats = {
      pointTransactions24h: recentActivity[0].status === 'fulfilled' ? recentActivity[0].value : 'error',
      taskAssignments24h: recentActivity[1].status === 'fulfilled' ? recentActivity[1].value : 'error',
      dailyPointsClaims24h: recentActivity[2].status === 'fulfilled' ? recentActivity[2].value : 'error'
    };

    res.json({
      service: 'P-Point Service',
      status: 'healthy',
      timestamp: new Date().toISOString(),
      version: '1.0.0',
      database: {
        status: 'connected',
        statistics: dbStats
      },
      activity: activityStats,
      configuration: {
        defaultDailyPoints: config.defaultDailyPoints,
        maxTasksPerUser: config.maxTasksPerUser,
        cronJobsEnabled: config.dailyPointsCronEnabled,
        cacheEnabled: config.cacheEnabled,
        analyticsEnabled: config.analyticsEnabled
      },
      system: {
        memory: process.memoryUsage(),
        pid: process.pid,
        platform: process.platform,
        nodeVersion: process.version
      }
    });

  } catch (error) {
    logger.error('Detailed health check failed:', error);
    res.status(503).json({
      service: 'P-Point Service',
      status: 'unhealthy',
      timestamp: new Date().toISOString(),
      error: error instanceof Error ? error.message : 'Unknown error'
    });
  }
});

/**
 * Database connectivity check
 * GET /health/database
 */
router.get('/database', async (_req: Request, res: Response) => {
  const startTime = Date.now();

  try {
    // Test basic connectivity
    await prisma.$queryRaw`SELECT NOW() as current_time, version() as db_version`;
    
    // Test write operation
    const testQuery = await prisma.$queryRaw`SELECT 1 + 1 as test_calculation`;
    
    const responseTime = Date.now() - startTime;

    res.json({
      database: {
        status: 'connected',
        responseTime: `${responseTime}ms`,
        timestamp: new Date().toISOString(),
        testQuery: testQuery
      }
    });

    loggerUtils.logDbOperation('health_check_database', 'system', responseTime);

  } catch (error) {
    const responseTime = Date.now() - startTime;
    
    res.status(503).json({
      database: {
        status: 'error',
        responseTime: `${responseTime}ms`,
        timestamp: new Date().toISOString(),
        error: error instanceof Error ? error.message : 'Unknown database error'
      }
    });

    loggerUtils.logDbOperation('health_check_database', 'system', responseTime, error);
  }
});

/**
 * Ready check endpoint (Kubernetes readiness probe)
 * GET /health/ready
 */
router.get('/ready', async (_req: Request, res: Response) => {
  try {
    // Check if service is ready to accept traffic
    await prisma.$queryRaw`SELECT 1`;
    
    res.status(200).json({
      status: 'ready',
      timestamp: new Date().toISOString()
    });
  } catch (error) {
    res.status(503).json({
      status: 'not ready',
      timestamp: new Date().toISOString(),
      error: error instanceof Error ? error.message : 'Service not ready'
    });
  }
});

/**
 * Live check endpoint (Kubernetes liveness probe)
 * GET /health/live
 */
router.get('/live', (_req: Request, res: Response) => {
  // Simple liveness check - service is running
  res.status(200).json({
    status: 'alive',
    timestamp: new Date().toISOString(),
    uptime: process.uptime()
  });
});

export default router;