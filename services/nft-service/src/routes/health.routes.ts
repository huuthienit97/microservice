/**
 * @swagger
 * tags:
 *   name: 💚 Health
 *   description: Service health monitoring and status endpoints
 */

/**
 * @swagger
 * tags:
 *   name: 💚 Health
 *   description: Service health monitoring and status endpoints
 */

// Health Check Routes
import { Router, Request, Response } from 'express';
import { catchAsync } from '../middleware/error.middleware';
import databaseService from '../config/database';
import blockchainService from '../config/blockchain';
import config from '../config';

const router = Router();

/**
 * @swagger
 * /health:
 *   get:
 *     summary: 💚 Basic Health Check
 *     description: Quick health check returning service status, uptime, and basic information
 *     tags: [💚 Health]
 *     responses:
 *       200:
 *         description: Service is healthy and operational
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 timestamp:
 *                   type: string
 *                   format: date-time
 *                 uptime:
 *                   type: number
 *                   example: 3600.123
 *                 service:
 *                   type: string
 *                   example: "nft-service"
 *                 version:
 *                   type: string
 *                   example: "1.0.0"
 *                 environment:
 *                   type: string
 *                   example: "development"
 *                 port:
 *                   type: number
 *                   example: 7010
 */
// Basic health check
router.get('/', catchAsync(async (req: Request, res: Response) => {
  const healthCheck = {
    success: true,
    timestamp: new Date().toISOString(),
    uptime: process.uptime(),
    service: 'nft-service',
    version: '1.0.0',
    environment: config.NODE_ENV,
    port: config.PORT
  };

  res.status(200).json(healthCheck);
}));

/**
 * @swagger
 * /health/detailed:
 *   get:
 *     summary: 🔍 Detailed Health Check
 *     description: |
 *       Comprehensive health check including:
 *       - Database connectivity and statistics
 *       - Blockchain network information  
 *       - System resource usage
 *       - Service performance metrics
 *     tags: [💚 Health]
 *     responses:
 *       200:
 *         description: Detailed health information retrieved successfully
 *       503:
 *         description: One or more services are unhealthy
 */
// Detailed health check
router.get('/detailed', catchAsync(async (req: Request, res: Response) => {
  const startTime = Date.now();

  // Check database health
  const dbHealthy = await databaseService.healthCheck();
  const dbStats = dbHealthy ? await databaseService.getStats() : null;

  // Check blockchain health
  const blockchainHealthy = await blockchainService.healthCheck();
  const networkInfo = blockchainHealthy ? await blockchainService.getNetworkInfo() : null;

  // Memory usage
  const memoryUsage = process.memoryUsage();

  // System health
  const healthStatus = {
    success: true,
    timestamp: new Date().toISOString(),
    responseTime: Date.now() - startTime,
    
    // Service info
    service: {
      name: 'nft-service',
      version: '1.0.0',
      environment: config.NODE_ENV,
      port: config.PORT,
      uptime: process.uptime(),
      pid: process.pid
    },

    // Database health
    database: {
      status: dbHealthy ? 'healthy' : 'unhealthy',
      connected: dbHealthy,
      ...(dbStats && {
        stats: {
          nftsCount: dbStats.nftsCount,
          collectionsCount: dbStats.collectionsCount,
          transactionsCount: dbStats.transactionsCount,
          activeListingsCount: dbStats.activeListingsCount
        }
      })
    },

    // Blockchain health
    blockchain: {
      status: blockchainHealthy ? 'healthy' : 'unhealthy',
      connected: blockchainHealthy,
      ...(networkInfo && {
        network: {
          chainId: networkInfo.chainId,
          name: networkInfo.name,
          blockNumber: networkInfo.blockNumber,
          gasPrice: networkInfo.gasPrice
        }
      })
    },

    // System resources
    system: {
      memory: {
        rss: Math.round(memoryUsage.rss / 1024 / 1024),
        heapTotal: Math.round(memoryUsage.heapTotal / 1024 / 1024),
        heapUsed: Math.round(memoryUsage.heapUsed / 1024 / 1024),
        external: Math.round(memoryUsage.external / 1024 / 1024),
        unit: 'MB'
      },
      cpu: {
        loadavg: process.platform !== 'win32' ? require('os').loadavg() : 'N/A (Windows)',
        uptime: require('os').uptime()
      }
    },

    // Configuration status
    configuration: {
      ipfsConfigured: !!(config.PINATA_API_KEY && config.PINATA_SECRET_API_KEY),
      blockchainConfigured: !!(config.POLYGON_RPC_URL && config.POLYGON_TESTNET_RPC_URL),
      servicesConfigured: {
        authService: !!config.AUTH_SERVICE_URL,
        userService: !!config.USER_SERVICE_URL,
        storageService: !!config.STORAGE_SERVICE_URL,
        blogService: !!config.BLOG_SERVICE_URL,
        ppointService: !!config.PPOINT_SERVICE_URL
      }
    }
  };

  // Overall health status
  const overallHealthy = dbHealthy && blockchainHealthy;
  const statusCode = overallHealthy ? 200 : 503;

  res.status(statusCode).json({
    ...healthStatus,
    success: overallHealthy
  });
}));

// Database-specific health check
router.get('/database', catchAsync(async (req: Request, res: Response) => {
  const dbHealthy = await databaseService.healthCheck();
  
  if (dbHealthy) {
    const stats = await databaseService.getStats();
    res.status(200).json({
      success: true,
      database: {
        status: 'healthy',
        connected: true,
        stats
      }
    });
  } else {
    res.status(503).json({
      success: false,
      database: {
        status: 'unhealthy',
        connected: false
      }
    });
  }
}));

// Blockchain-specific health check
router.get('/blockchain', catchAsync(async (req: Request, res: Response) => {
  const blockchainHealthy = await blockchainService.healthCheck();
  
  if (blockchainHealthy) {
    const networkInfo = await blockchainService.getNetworkInfo();
    res.status(200).json({
      success: true,
      blockchain: {
        status: 'healthy',
        connected: true,
        network: networkInfo
      }
    });
  } else {
    res.status(503).json({
      success: false,
      blockchain: {
        status: 'unhealthy',
        connected: false
      }
    });
  }
}));

// Service readiness check (for Kubernetes/Docker)
router.get('/ready', catchAsync(async (req: Request, res: Response) => {
  const dbHealthy = await databaseService.healthCheck();
  
  if (dbHealthy) {
    res.status(200).json({
      success: true,
      status: 'ready',
      timestamp: new Date().toISOString()
    });
  } else {
    res.status(503).json({
      success: false,
      status: 'not ready',
      reason: 'Database connection failed',
      timestamp: new Date().toISOString()
    });
  }
}));

// Service liveness check (for Kubernetes/Docker)
router.get('/live', (req: Request, res: Response) => {
  res.status(200).json({
    success: true,
    status: 'alive',
    timestamp: new Date().toISOString(),
    uptime: process.uptime()
  });
});

/**
 * @swagger
 * /health/swagger-test:
 *   get:
 *     summary: 📚 Swagger Documentation Test
 *     description: Test endpoint to verify Swagger documentation is working correctly
 *     tags: [💚 Health]
 *     responses:
 *       200:
 *         description: Swagger test successful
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
 *                   example: "Swagger documentation is working!"
 */
// Swagger test endpoint
router.get('/swagger-test', catchAsync(async (req: Request, res: Response) => {
  res.json({
    success: true,
    message: '📚 Swagger documentation is working perfectly!',
    swagger: {
      status: 'active',
      docsUrl: '/api-docs',
      jsonUrl: '/api-docs.json',
      healthUrl: '/api-docs/health'
    },
    timestamp: new Date().toISOString()
  });
}));

export default router;