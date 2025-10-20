import { Request, Response } from 'express';
import { checkDatabaseHealth } from '@/config/database.config';
import { SERVER_CONFIG } from '@/config/server.config';

interface HealthCheckResponse {
  success: boolean;
  service: string;
  version: string;
  timestamp: string;
  uptime: number;
  status: 'healthy' | 'unhealthy';
  database: {
    status: 'connected' | 'disconnected';
    responseTime?: number;
  };
  system: {
    nodeVersion: string;
    platform: string;
    architecture: string;
    memoryUsage: NodeJS.MemoryUsage;
    loadAverage: number[];
  };
  environment: string;
  port: number;
}

/**
 * Health Check Endpoint
 * GET /health
 */
export const healthCheck = async (req: Request, res: Response): Promise<void> => {
  const startTime = Date.now();
  
  try {
    // Check database connection
    const isDatabaseHealthy = await checkDatabaseHealth();
    const dbResponseTime = Date.now() - startTime;
    
    const healthData: HealthCheckResponse = {
      success: true,
      service: 'eggymon-challenge-service',
      version: '1.0.0',
      timestamp: new Date().toISOString(),
      uptime: process.uptime(),
      status: isDatabaseHealthy ? 'healthy' : 'unhealthy',
      database: {
        status: isDatabaseHealthy ? 'connected' : 'disconnected',
        responseTime: dbResponseTime,
      },
      system: {
        nodeVersion: process.version,
        platform: process.platform,
        architecture: process.arch,
        memoryUsage: process.memoryUsage(),
        loadAverage: process.platform !== 'win32' ? require('os').loadavg() : [0, 0, 0],
      },
      environment: SERVER_CONFIG.NODE_ENV,
      port: SERVER_CONFIG.PORT,
    };

    // Set appropriate status code
    const statusCode = isDatabaseHealthy ? 200 : 503;
    
    res.status(statusCode).json(healthData);
  } catch (error) {
    console.error('Health check error:', error);
    
    const errorResponse: HealthCheckResponse = {
      success: false,
      service: 'eggymon-challenge-service',
      version: '1.0.0',
      timestamp: new Date().toISOString(),
      uptime: process.uptime(),
      status: 'unhealthy',
      database: {
        status: 'disconnected',
      },
      system: {
        nodeVersion: process.version,
        platform: process.platform,
        architecture: process.arch,
        memoryUsage: process.memoryUsage(),
        loadAverage: process.platform !== 'win32' ? require('os').loadavg() : [0, 0, 0],
      },
      environment: SERVER_CONFIG.NODE_ENV,
      port: SERVER_CONFIG.PORT,
    };

    res.status(503).json(errorResponse);
  }
};

/**
 * Detailed Health Check for Admin
 * GET /health/detailed
 */
export const detailedHealthCheck = async (req: Request, res: Response): Promise<void> => {
  try {
    const startTime = Date.now();
    const isDatabaseHealthy = await checkDatabaseHealth();
    const dbResponseTime = Date.now() - startTime;

    const detailedHealth = {
      success: true,
      service: 'eggymon-challenge-service',
      timestamp: new Date().toISOString(),
      status: isDatabaseHealthy ? 'healthy' : 'unhealthy',
      
      // Database Details
      database: {
        status: isDatabaseHealthy ? 'connected' : 'disconnected',
        responseTime: dbResponseTime,
        projectId: SERVER_CONFIG.DATABASE_PROJECT_ID,
        provider: 'NeonDB PostgreSQL',
      },

      // Service Dependencies
      dependencies: {
        authService: SERVER_CONFIG.AUTH_SERVICE_URL,
        userService: SERVER_CONFIG.USER_SERVICE_URL,
        storageService: SERVER_CONFIG.STORAGE_SERVICE_URL,
        nftService: SERVER_CONFIG.NFT_SERVICE_URL,
        ppointService: SERVER_CONFIG.PPOINT_SERVICE_URL,
      },

      // Configuration Status
      configuration: {
        environment: SERVER_CONFIG.NODE_ENV,
        port: SERVER_CONFIG.PORT,
        apiVersion: SERVER_CONFIG.API_VERSION,
        maintenanceMode: SERVER_CONFIG.MAINTENANCE_MODE,
        corsOrigins: SERVER_CONFIG.CORS_ORIGIN,
        maxFileSize: SERVER_CONFIG.MAX_FILE_SIZE,
        allowedFileTypes: SERVER_CONFIG.ALLOWED_FILE_TYPES,
      },

      // System Resources
      system: {
        nodeVersion: process.version,
        platform: process.platform,
        architecture: process.arch,
        cpuUsage: process.cpuUsage(),
        memoryUsage: process.memoryUsage(),
        uptime: {
          process: process.uptime(),
          system: require('os').uptime(),
        },
        loadAverage: process.platform !== 'win32' ? require('os').loadavg() : [0, 0, 0],
      },

      // Features Status
      features: {
        fileUpload: true,
        nftMinting: !!SERVER_CONFIG.BLOCKCHAIN.NFT_CONTRACT_ADDRESS,
        emailNotifications: !!SERVER_CONFIG.SMTP.USER,
        paymentGateway: !!SERVER_CONFIG.PAYMENT.SECRET_KEY,
        redis: !!SERVER_CONFIG.REDIS_URL,
        websocket: true,
      },
    };

    const statusCode = isDatabaseHealthy ? 200 : 503;
    res.status(statusCode).json(detailedHealth);
  } catch (error) {
    console.error('Detailed health check error:', error);
    res.status(503).json({
      success: false,
      service: 'eggymon-challenge-service',
      timestamp: new Date().toISOString(),
      status: 'unhealthy',
      error: 'Health check failed',
    });
  }
};