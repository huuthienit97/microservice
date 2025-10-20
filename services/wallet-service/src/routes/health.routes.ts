import { Router, Request, Response } from 'express';
import { config, WALLET_CONSTANTS } from '../config';
import { logger } from '../utils/logger';
import { rateLimitConfig } from '../middleware/rateLimit.middleware';

/**
 * Health Check Routes
 * Provides service health monitoring and basic information
 */

const router = Router();

// Apply relaxed rate limiting for health checks
router.use(rateLimitConfig.health);

/**
 * @swagger
 * /health:
 *   get:
 *     tags: [Health]
 *     summary: Service health check
 *     description: Returns the current health status of the Wallet Service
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
 *                 service:
 *                   type: string
 *                   example: wallet-service
 *                 version:
 *                   type: string
 *                   example: 1.0.0
 *                 environment:
 *                   type: string
 *                   example: development
 *                 uptime:
 *                   type: number
 *                   description: Uptime in seconds
 *                   example: 86400
 *                 database:
 *                   type: string
 *                   example: connected
 *                 redis:
 *                   type: string
 *                   example: connected
 *                 timestamp:
 *                   type: string
 *                   format: date-time
 *                   example: 2024-01-15T10:30:00Z
 *       503:
 *         description: Service is unhealthy
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 */
router.get('/health', async (req: Request, res: Response): Promise<void> => {
  try {
    const startTime = Date.now();
    
    // Check database connectivity
    let databaseStatus = 'connected';
    let databaseResponseTime = 0;
    
    try {
      const dbStart = Date.now();
      // TODO: Add actual database health check
      // await prisma.$queryRaw`SELECT 1`;
      databaseResponseTime = Date.now() - dbStart;
    } catch (error) {
      databaseStatus = 'disconnected';
      logger.error('Database health check failed:', error);
    }

    // Check Redis connectivity
    let redisStatus = 'connected';
    let redisResponseTime = 0;
    
    try {
      const redisStart = Date.now();
      // TODO: Add actual Redis health check
      // await redis.ping();
      redisResponseTime = Date.now() - redisStart;
    } catch (error) {
      redisStatus = 'disconnected';
      logger.warn('Redis health check failed:', error);
    }

    // Calculate overall health
    const isHealthy = databaseStatus === 'connected';
    const totalResponseTime = Date.now() - startTime;

    const healthData = {
      success: true,
      service: config.service.name,
      version: config.service.version,
      environment: config.service.env,
      port: config.service.port,
      uptime: Math.floor(process.uptime()),
      timestamp: new Date().toISOString(),
      
      // System status
      status: isHealthy ? 'healthy' : 'unhealthy',
      
      // Dependencies
      dependencies: {
        database: {
          status: databaseStatus,
          responseTime: databaseResponseTime
        },
        redis: {
          status: redisStatus,
          responseTime: redisResponseTime
        }
      },

      // Performance metrics
      performance: {
        responseTime: totalResponseTime,
        memoryUsage: {
          used: Math.round(process.memoryUsage().heapUsed / 1024 / 1024),
          total: Math.round(process.memoryUsage().heapTotal / 1024 / 1024),
          unit: 'MB'
        },
        cpuUsage: process.cpuUsage()
      },

      // Service features
      features: {
        multiCurrency: true,
        paymentGateways: ['Stripe', 'PayPal', 'VNPay'],
        supportedCurrencies: [
          ...WALLET_CONSTANTS.CURRENCIES.FIAT,
          ...WALLET_CONSTANTS.CURRENCIES.CRYPTO,
          ...WALLET_CONSTANTS.CURRENCIES.POINTS
        ],
        integrations: [
          'Auth Service',
          'User Service', 
          'PPoint Service',
          'NFT Service',
          'Storage Service'
        ]
      }
    };

    // Set appropriate status code
    const statusCode = isHealthy ? 200 : 503;
    
    // Log health check
    if (!isHealthy) {
      logger.warn('Health check failed', {
        databaseStatus,
        redisStatus,
        responseTime: totalResponseTime,
        category: 'HEALTH_CHECK'
      });
    }

    res.status(statusCode).json(healthData);
    
  } catch (error) {
    logger.error('Health check error:', error);
    
    res.status(503).json({
      success: false,
      service: config.service.name,
      status: 'error',
      error: {
        code: 'HEALTH_CHECK_ERROR',
        message: 'Health check failed',
        details: config.service.env === 'development' ? error : undefined
      },
      timestamp: new Date().toISOString()
    });
  }
});

/**
 * @swagger
 * /:
 *   get:
 *     tags: [Health]
 *     summary: Root endpoint
 *     description: Basic service information and welcome message
 *     responses:
 *       200:
 *         description: Service information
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
 *                   example: Welcome to Wallet Service
 *                 service:
 *                   type: string
 *                   example: wallet-service
 *                 version:
 *                   type: string
 *                   example: 1.0.0
 *                 documentation:
 *                   type: string
 *                   example: /api-docs
 *                 health:
 *                   type: string
 *                   example: /health
 */
router.get('/', (req: Request, res: Response): void => {
  res.json({
    success: true,
    message: '🏦 Welcome to Wallet Service - Digital Wallet & Payment System',
    service: config.service.name,
    version: config.service.version,
    environment: config.service.env,
    description: 'Microservice thứ 7 trong ecosystem, cung cấp comprehensive digital wallet solution',
    
    features: [
      '💰 Multi-Currency Support (USD, VND, EUR, BTC, ETH, Points)',
      '🔒 PCI DSS Compliant Security',
      '⚡ Real-time Transaction Processing',
      '🔗 Seamless Service Integration',
      '🌍 Global Payment Gateway Support'
    ],
    
    endpoints: {
      health: '/health',
      documentation: config.monitoring.swaggerEnabled ? '/api-docs' : null,
      info: '/info'
    },
    
    timestamp: new Date().toISOString()
  });
});

/**
 * @swagger
 * /metrics:
 *   get:
 *     tags: [Health]
 *     summary: Service metrics
 *     description: Returns performance metrics and statistics
 *     security:
 *       - BearerAuth: []
 *     responses:
 *       200:
 *         description: Service metrics
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 metrics:
 *                   type: object
 *                   properties:
 *                     uptime:
 *                       type: number
 *                     memoryUsage:
 *                       type: object
 *                     requestCount:
 *                       type: number
 *                     errorCount:
 *                       type: number
 */
router.get('/metrics', (req: Request, res: Response): void => {
  try {
    const memUsage = process.memoryUsage();
    const cpuUsage = process.cpuUsage();
    
    const metrics = {
      success: true,
      metrics: {
        service: {
          name: config.service.name,
          version: config.service.version,
          environment: config.service.env,
          uptime: Math.floor(process.uptime()),
          startTime: new Date(Date.now() - process.uptime() * 1000).toISOString()
        },
        
        system: {
          memory: {
            used: Math.round(memUsage.heapUsed / 1024 / 1024),
            total: Math.round(memUsage.heapTotal / 1024 / 1024),
            external: Math.round(memUsage.external / 1024 / 1024),
            unit: 'MB'
          },
          cpu: {
            user: cpuUsage.user,
            system: cpuUsage.system
          },
          platform: process.platform,
          nodeVersion: process.version
        },

        // TODO: Add actual application metrics
        application: {
          totalWallets: 0,
          totalTransactions: 0,
          dailyVolume: 0,
          averageResponseTime: 0,
          successRate: 100
        },

        configuration: {
          rateLimitEnabled: true,
          swaggerEnabled: config.monitoring.swaggerEnabled,
          metricsEnabled: config.monitoring.metricsEnabled,
          logLevel: config.logging.level
        }
      },
      timestamp: new Date().toISOString()
    };

    res.json(metrics);
    
  } catch (error) {
    logger.error('Metrics endpoint error:', error);
    
    res.status(500).json({
      success: false,
      error: {
        code: 'METRICS_ERROR',
        message: 'Failed to retrieve metrics'
      },
      timestamp: new Date().toISOString()
    });
  }
});

/**
 * @swagger
 * /ready:
 *   get:
 *     tags: [Health]
 *     summary: Readiness probe
 *     description: Kubernetes/Docker readiness probe endpoint
 *     responses:
 *       200:
 *         description: Service is ready
 *       503:
 *         description: Service is not ready
 */
router.get('/ready', async (req: Request, res: Response): Promise<void> => {
  try {
    // Check if all critical dependencies are ready
    let isReady = true;
    const checks = [];

    // Database readiness check
    try {
      // TODO: Add actual database readiness check
      // await prisma.$queryRaw`SELECT 1`;
      checks.push({ name: 'database', status: 'ready' });
    } catch (error) {
      checks.push({ name: 'database', status: 'not_ready', error: error.message });
      isReady = false;
    }

    const response = {
      success: isReady,
      status: isReady ? 'ready' : 'not_ready',
      checks,
      timestamp: new Date().toISOString()
    };

    res.status(isReady ? 200 : 503).json(response);
    
  } catch (error) {
    res.status(503).json({
      success: false,
      status: 'error',
      error: {
        code: 'READINESS_CHECK_ERROR',
        message: 'Readiness check failed'
      },
      timestamp: new Date().toISOString()
    });
  }
});

export default router;