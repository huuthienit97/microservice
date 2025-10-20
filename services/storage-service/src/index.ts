import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import compression from 'compression';
import morgan from 'morgan';
import rateLimit from 'express-rate-limit';
import config from './config';
import { setupSwagger } from './config/swagger';
import { prisma } from './utils/prisma';

// Create Express app
const app = express();

// Trust proxy configuration for proper IP detection with rate limiting
app.set('trust proxy', 1); // Trust first proxy (load balancer/reverse proxy)

// Security middleware
app.use(helmet({
  crossOriginEmbedderPolicy: false, // Allow file uploads
  contentSecurityPolicy: false, // Disable CSP for file operations
  crossOriginResourcePolicy: false // Allow CORS for preview content
}));

// CORS configuration
app.use(cors({
  origin: function (origin, callback) {
    // Allow requests with no origin (like mobile apps or curl requests)
    if (!origin) return callback(null, true);

    const allowedOrigins = [
      'http://localhost:3001', // Client frontend
      'http://localhost:7001', // Auth service
      'http://localhost:7002', // User service
      'http://localhost:3000', // Alternative client port
      'https://app.nextvisions.ai', // Production frontend
      'https://storage.app.nextvisions.ai', // Storage service domain
      'http://127.0.0.1:3001', // IPv4 localhost
      'http://127.0.0.1:3000', // IPv4 alternative
      'http://127.0.0.1:7001', // IPv4 auth service
      'http://127.0.0.1:7002', // IPv4 user service
    ];

    // Check if the origin is in the allowed list or matches nextvisions.ai domain
    if (allowedOrigins.includes(origin) || origin.endsWith('.nextvisions.ai')) {
      return callback(null, true);
    }

    // In development, allow all localhost origins
    if (process.env.NODE_ENV !== 'production' && (
      origin.startsWith('http://localhost:') ||
      origin.startsWith('http://127.0.0.1:')
    )) {
      return callback(null, true);
    }

    return callback(new Error('Not allowed by CORS'));
  },
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization', 'x-user-id', 'x-user-role', 'x-forwarded-for']
}));

// Rate limiting
const limiter = rateLimit({
  windowMs: config.rateLimitWindowMs,
  max: config.rateLimitMaxRequests,
  message: {
    success: false,
    error: {
      code: 'RATE_LIMIT_EXCEEDED',
      message: 'Too many requests from this IP, please try again later'
    }
  },
  standardHeaders: true,
  legacyHeaders: false
});
app.use(limiter);

// Body parsing middleware
app.use(compression());
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Logging middleware
if (config.enableAccessLogs) {
  app.use(morgan(config.logFormat));
}

// Setup Swagger documentation
setupSwagger(app);

/**
 * @swagger
 * /health:
 *   get:
 *     summary: Service health check
 *     description: |
 *       Check the health status of Storage Service:
 *       - **Database connectivity**: Verify Prisma connection to NeonDB
 *       - **Storage accessibility**: Check Alibaba Cloud OSS connectivity
 *       - **Service uptime**: Monitor service running duration
 *       - **System status**: Overall service health indicator
 *     tags: [Health]
 *     responses:
 *       200:
 *         description: Service is healthy và operating normally
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/HealthResponse'
 *             example:
 *               success: true
 *               service: "storage-service"
 *               version: "1.0.0"
 *               timestamp: "2024-01-15T10:30:00.000Z"
 *               status:
 *                 database: "connected"
 *                 storage: "accessible"
 *                 uptime: 3600.5
 *       503:
 *         description: Service is unhealthy
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *             example:
 *               success: false
 *               service: "storage-service"
 *               status: "unhealthy"
 *               timestamp: "2024-01-15T10:30:00.000Z"
 *               error:
 *                 code: "SERVICE_UNHEALTHY"
 *                 message: "Database connection failed"
 */
// Health check endpoint
app.get('/health', async (req, res) => {
  try {
    // Check database connection
    await prisma.$queryRaw`SELECT 1`;

    // Check OSS connectivity by testing bucket access
    let storageStatus = 'inaccessible';
    try {
      const { AlibabaOSSProvider } = await import('./services/alibaba-oss.provider');
      const ossProvider = new AlibabaOSSProvider();
      await ossProvider.getStorageInfo(); // Test OSS connection
      storageStatus = 'accessible';
    } catch (ossError) {
      console.error('OSS connectivity test failed:', ossError);
      storageStatus = 'inaccessible';
    }

    res.status(storageStatus === 'accessible' ? 200 : 503).json({
      success: storageStatus === 'accessible',
      service: config.serviceName,
      version: '1.0.0',
      timestamp: new Date().toISOString(),
      status: {
        database: 'connected',
        storage: storageStatus,
        uptime: process.uptime()
      }
    });
  } catch (error) {
    console.error('Health check failed:', error);
    res.status(503).json({
      success: false,
      service: config.serviceName,
      status: 'unhealthy',
      timestamp: new Date().toISOString(),
      error: {
        code: 'SERVICE_UNHEALTHY',
        message: 'Service health check failed'
      }
    });
  }
});

// Import routes (services will be initialized after DB connection)
import filesRoutes from './routes/files.routes';
import foldersRoutes from './routes/folders.routes';
import sharingRoutes from './routes/sharing.routes';
import previewRoutes from './routes/preview.routes';
import avatarRoutes from './routes/avatar.routes';
import analyticsRoutes from './routes/analytics.routes';

// API routes will be set up after database connection and service initialization
let routesInitialized = false;

app.get('/api', (req, res) => {
  res.json({
    success: true,
    message: 'Storage Service API v1.0.0',
    timestamp: new Date().toISOString(),
    endpoints: {
      health: '/health',
      files: '/api/files',
      folders: '/api/folders',
      shares: '/api/shares',
      previews: '/api/previews',
      avatars: '/api/avatars',
      admin: {
        analytics: '/api/admin/storage/analytics',
        overview: '/api/admin/storage/overview',
        usage: '/api/admin/storage/usage',
        fileTypes: '/api/admin/storage/file-types',
        users: '/api/admin/storage/users',
        trends: '/api/admin/storage/trends',
        health: '/api/admin/storage/health',
        performance: '/api/admin/storage/performance',
        stats: '/api/admin/storage/stats'
      }
    }
  });
});

async function setupRoutes() {
  if (routesInitialized) return;

  // Ensure Prisma is connected before setting up routes
  await prisma.$connect();

  // API routes
  app.use('/api/files', filesRoutes);
  app.use('/api/folders', foldersRoutes);
  app.use('/api/shares', sharingRoutes);
  app.use('/api/previews', previewRoutes);
  app.use('/api/avatars', avatarRoutes);
  app.use('/api/admin/storage', analyticsRoutes);

  // Error handling middleware
  app.use((err: any, req: express.Request, res: express.Response, next: express.NextFunction) => {
    console.error('Unhandled error:', err);

    res.status(err.status || 500).json({
      success: false,
      error: {
        code: err.code || 'INTERNAL_SERVER_ERROR',
        message: config.nodeEnv === 'production'
          ? 'An internal server error occurred'
          : err.message || 'Internal server error'
      },
      timestamp: new Date().toISOString(),
      ...(config.nodeEnv !== 'production' && { stack: err.stack })
    });
  });

  // 404 handler - must be last
  app.use('*', (req, res) => {
    res.status(404).json({
      success: false,
      error: {
        code: 'ENDPOINT_NOT_FOUND',
        message: `Endpoint ${req.method} ${req.originalUrl} not found`
      },
      timestamp: new Date().toISOString()
    });
  });

  routesInitialized = true;
  console.log('✅ API routes initialized successfully');
}

// Graceful shutdown
process.on('SIGINT', async () => {
  console.log('\n🛑 Received SIGINT. Graceful shutdown...');
  
  try {
    await prisma.$disconnect();
    console.log('✅ Database connection closed.');
    
    process.exit(0);
  } catch (error) {
    console.error('❌ Error during shutdown:', error);
    process.exit(1);
  }
});

process.on('SIGTERM', async () => {
  console.log('\n🛑 Received SIGTERM. Graceful shutdown...');
  
  try {
    await prisma.$disconnect();
    console.log('✅ Database connection closed.');
    
    process.exit(0);
  } catch (error) {
    console.error('❌ Error during shutdown:', error);
    process.exit(1);
  }
});

// Start server
const startServer = async () => {
  try {
    // Test database connection
    await prisma.$connect();
    console.log('✅ Database connected successfully');

    // OSS storage doesn't require local directory setup
    console.log(`✅ OSS storage configured and ready`);

    // Setup routes after database connection
    await setupRoutes();

    // Start server
    app.listen(config.port, () => {
      console.log(`
🚀 Storage Service started successfully!

📊 Service Info:
   Name: ${config.serviceName}
   Port: ${config.port}
   Environment: ${config.nodeEnv}
   Storage: ${config.storageProvider} (Alibaba Cloud OSS)

🔗 Endpoints:
   Health: http://localhost:${config.port}/health
   API: http://localhost:${config.port}/api
   Swagger Docs: http://localhost:${config.port}/api-docs
   API Spec: http://localhost:${config.port}/api-docs.json

⚡ Ready to handle file storage operations với comprehensive documentation!
      `);
    });
    
  } catch (error) {
    console.error('❌ Failed to start server:', error);
    process.exit(1);
  }
};

// Start the server
startServer(); 