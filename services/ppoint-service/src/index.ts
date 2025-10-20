/**
 * P-Point Service Main Application
 * 
 * This is the main entry point for the P-Point Service, which handles:
 * - Points management and tracking
 * - Task assignment and completion
 * - Daily points distribution
 * - Analytics and reporting
 * - Admin configuration
 */

import express, { Express, Request, Response } from 'express';
import cors from 'cors';
import helmet from 'helmet';
import compression from 'compression';
import morgan from 'morgan';
import swaggerUi from 'swagger-ui-express';
import { PrismaClient } from '../prisma/generated/client';
import dotenv from 'dotenv';
import cron from 'node-cron';

// Import configurations
import { config } from './config';
import { swaggerSpec } from './config/swagger';
import { logger } from './utils/logger';

// Import middleware
import { errorHandler } from './middleware/error.middleware';
import { rateLimitMiddleware } from './middleware/rateLimit.middleware';

// Import routes
import healthRoutes from './routes/health.routes';
import pointsRoutes from './routes/points.routes';
import tasksRoutes from './routes/tasks.routes';
import dailyPointsRoutes from './routes/daily-points.routes';
import analyticsRoutes from './routes/analytics.routes';
import adminRoutes from './routes/admin.routes';

// Import services for cron jobs
// Daily points service imports will be added when cron jobs are implemented

// Load environment variables
dotenv.config();

// Initialize Prisma client
export const prisma = new PrismaClient({
  log: ['query', 'error', 'warn'],
  errorFormat: 'pretty'
});

// Initialize Express app
const app: Express = express();
const PORT = config.port || 7009;
const API_PREFIX = config.apiPrefix || '/api';

/**
 * Middleware Setup
 */

// Basic middleware
app.use(helmet({
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      styleSrc: ["'self'", "'unsafe-inline'"],
      scriptSrc: ["'self'"],
      imgSrc: ["'self'", "data:", "https:"],
    },
  },
}));

app.use(compression());

// CORS configuration
app.use(cors({
  origin: config.corsOrigin,
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With']
}));

// Body parsing middleware
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Logging middleware
app.use(morgan('combined', { 
  stream: { write: (message: string) => logger.info(message.trim()) }
}));

// Rate limiting
app.use(rateLimitMiddleware);

/**
 * Health Check - Must be before API prefix
 */
app.use('/health', healthRoutes);

/**
 * API Documentation
 */
if (config.swaggerEnabled) {
  app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(swaggerSpec, {
    explorer: true,
    customSiteTitle: 'P-Point Service API Documentation',
    customfavIcon: '/favicon.ico',
    customCss: '.swagger-ui .topbar { display: none }',
    swaggerOptions: {
      persistAuthorization: true,
      displayRequestDuration: true,
      filter: true,
      showExtensions: true,
      showCommonExtensions: true
    }
  }));
  
  // Serve swagger spec as JSON
  app.get('/api-docs.json', (_req: Request, res: Response) => {
    res.setHeader('Content-Type', 'application/json');
    res.send(swaggerSpec);
  });
}

/**
 * API Routes
 */
app.use(`${API_PREFIX}/points`, pointsRoutes);
app.use(`${API_PREFIX}/tasks`, tasksRoutes);
app.use(`${API_PREFIX}/daily-points`, dailyPointsRoutes);
app.use(`${API_PREFIX}/analytics`, analyticsRoutes);
app.use(`${API_PREFIX}/admin`, adminRoutes);

/**
 * Root endpoint
 */
app.get('/', (_req: Request, res: Response) => {
  res.json({
    service: 'P-Point Service',
    version: '1.0.0',
    status: 'operational',
    documentation: config.swaggerEnabled ? '/api-docs' : 'disabled',
    health: '/health',
    endpoints: {
      points: `${API_PREFIX}/points`,
      tasks: `${API_PREFIX}/tasks`,
      dailyPoints: `${API_PREFIX}/daily-points`,
      analytics: `${API_PREFIX}/analytics`,
      admin: `${API_PREFIX}/admin`
    },
    timestamp: new Date().toISOString()
  });
});

/**
 * 404 handler
 */
app.use('*', (req: Request, res: Response) => {
  res.status(404).json({
    success: false,
    error: {
      code: 'ROUTE_NOT_FOUND',
      message: `Route ${req.originalUrl} not found`,
      method: req.method,
      path: req.originalUrl
    },
    timestamp: new Date().toISOString()
  });
});

/**
 * Error handling middleware
 */
app.use(errorHandler);

/**
 * Database connection and server startup
 */
async function startServer() {
  try {
    // Test database connection
    await prisma.$connect();
    logger.info('✅ Database connected successfully');

    // Test database query
    await prisma.$queryRaw`SELECT 1`;
    logger.info('✅ Database query test successful');

    // Start server
    const server = app.listen(PORT, () => {
      logger.info(`🚀 P-Point Service started successfully`);
      logger.info(`📍 Server running on port ${PORT}`);
      logger.info(`🌍 Environment: ${config.nodeEnv}`);
      logger.info(`📚 API Documentation: http://localhost:${PORT}/api-docs`);
      logger.info(`🏥 Health Check: http://localhost:${PORT}/health`);
      logger.info(`⚡ API Base URL: http://localhost:${PORT}${API_PREFIX}`);
    });

    // Graceful shutdown
    process.on('SIGTERM', () => {
      logger.info('SIGTERM received, shutting down gracefully');
      server.close(() => {
        logger.info('Process terminated');
        process.exit(0);
      });
    });

    process.on('SIGINT', () => {
      logger.info('SIGINT received, shutting down gracefully');
      server.close(() => {
        logger.info('Process terminated');
        process.exit(0);
      });
    });

  } catch (error) {
    logger.error('❌ Failed to start server:', error);
    process.exit(1);
  }
}

/**
 * Setup Cron Jobs
 */
function setupCronJobs() {
  if (config.dailyPointsCronEnabled) {
    // Daily points processing cron job
    cron.schedule(config.dailyPointsCronSchedule, async () => {
      logger.info('🕐 Starting daily points processing cron job');
      try {
        // For now, just log that cron job is running
        // Daily points processing would be implemented in Phase 3
        logger.info('Daily points cron job executed - processing logic to be implemented');
        logger.info('✅ Daily points processing completed - placeholder implementation');
      } catch (error) {
        logger.error('❌ Daily points processing failed:', error);
      }
    }, {
      scheduled: true,
      timezone: 'UTC'
    });

    logger.info(`⏰ Daily points cron job scheduled: ${config.dailyPointsCronSchedule}`);
  }

  // Cleanup old data cron job (weekly)
  if (config.cleanupOldDataEnabled) {
    cron.schedule('0 0 * * 0', async () => {
      logger.info('🧹 Starting weekly data cleanup');
      try {
        // Cleanup old transactions (older than 2 years)
        const cutoffDate = new Date();
        cutoffDate.setFullYear(cutoffDate.getFullYear() - 2);
        
        const deletedTransactions = await prisma.pointTransactions.deleteMany({
          where: {
            createdAt: {
              lt: cutoffDate
            },
            isReversible: false
          }
        });

        logger.info(`✅ Cleanup completed: ${deletedTransactions.count} old transactions removed`);
      } catch (error) {
        logger.error('❌ Data cleanup failed:', error);
      }
    }, {
      scheduled: true,
      timezone: 'UTC'
    });

    logger.info('🧹 Weekly cleanup cron job scheduled');
  }
}

/**
 * Application startup
 */
async function main() {
  try {
    logger.info('🚀 Starting P-Point Service...');
    
    // Setup cron jobs
    setupCronJobs();
    
    // Start server
    await startServer();
    
  } catch (error) {
    logger.error('❌ Application startup failed:', error);
    process.exit(1);
  }
}

// Handle uncaught exceptions
process.on('uncaughtException', (error) => {
  logger.error('Uncaught Exception:', error);
  process.exit(1);
});

// Handle unhandled promise rejections
process.on('unhandledRejection', (reason, promise) => {
  logger.error('Unhandled Rejection at:', promise, 'reason:', reason);
  process.exit(1);
});

// Start the application
if (require.main === module) {
  main();
}

export default app;