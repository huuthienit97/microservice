// ============================================================================
// USER SERVICE MAIN ENTRY POINT
// ============================================================================

// CRITICAL: Load .env BEFORE any other imports
import dotenv from 'dotenv';
import path from 'path';
const envPath = path.resolve(__dirname, '../.env');
console.log('🚀 STARTUP: Loading .env from:', envPath);
dotenv.config({ path: envPath });
console.log('🚀 STARTUP: DATABASE_URL:', process.env.DATABASE_URL?.substring(0, 80) + '...');

import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import compression from 'compression';
import rateLimit from 'express-rate-limit';
import { prisma } from './utils/prisma.client';
import { config, validateConfig } from './config';
import { setupSwagger } from './config/swagger';

// Import routes
import userRoutes from './routes/user.routes.simple';
import profileRoutes from './routes/modules/profile.routes';
import organizationRequestRoutes from './routes/modules/organization-request.routes';
import adminRoutes from './routes/modules/admin.routes';

// Extend Express Request interface
declare global {
  namespace Express {
    interface Request {
      id?: string;
    }
  }
}

// ============================================================================
// INITIALIZE APPLICATION
// ============================================================================

// Validate configuration
validateConfig();

const app = express();

// ============================================================================
// MIDDLEWARE SETUP
// ============================================================================

// Security middleware
app.use(helmet({
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      styleSrc: ["'self'", "'unsafe-inline'"],
      scriptSrc: ["'self'"],
      imgSrc: ["'self'", "data:", "https:"],
    },
  },
  crossOriginEmbedderPolicy: false
}));

// CORS configuration
app.use(cors({
  origin: config.cors.origin,
  credentials: config.cors.credentials,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With']
}));

// Rate limiting
const limiter = rateLimit({
  windowMs: config.rateLimit.windowMs,
  max: config.rateLimit.max,
  message: {
    success: false,
    error: {
      code: 'RATE_LIMITED',
      message: 'Too many requests from this IP, please try again later.'
    }
  },
  standardHeaders: true,
  legacyHeaders: false
});

app.use('/api/', limiter);

// Body parsing middleware
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Compression middleware
app.use(compression());

// Logging middleware
if (config.environment === 'development' || config.environment === 'staging' || config.environment === 'production') {
  app.use(morgan('combined'));
}

// Request ID middleware
app.use((req, res, next) => {
  req.id = Math.random().toString(36).substring(2, 15);
  res.setHeader('X-Request-ID', req.id);
  next();
});

// ============================================================================
// SWAGGER DOCUMENTATION SETUP
// ============================================================================

// Setup Swagger documentation
setupSwagger(app);

// ============================================================================
// HEALTH CHECK ROUTES
// ============================================================================

app.get('/health', async (_req, res) => {
  try {
    // Check database connection
    await prisma.$queryRaw`SELECT 1`;
    
    res.json({
      success: true,
      data: {
        service: config.name,
        status: 'healthy',
        timestamp: new Date().toISOString(),
        environment: config.environment,
        version: process.env.npm_package_version || '1.0.0'
      }
    });
  } catch (error) {
    res.status(503).json({
      success: false,
      error: {
        code: 'SERVICE_UNHEALTHY',
        message: 'Service is not healthy',
        details: error
      }
    });
  }
});

app.get('/health/detailed', async (_req, res) => {
  try {
    const startTime = Date.now();
    
    // Check database
    await prisma.$queryRaw`SELECT 1`;
    const dbResponseTime = Date.now() - startTime;
    
    // Check memory usage
    const memoryUsage = process.memoryUsage();
    
    res.json({
      success: true,
      data: {
        service: config.name,
        status: 'healthy',
        timestamp: new Date().toISOString(),
        environment: config.environment,
        version: process.env.npm_package_version || '1.0.0',
        uptime: process.uptime(),
        database: {
          status: 'connected',
          responseTime: `${dbResponseTime}ms`
        },
        memory: {
          used: `${Math.round(memoryUsage.heapUsed / 1024 / 1024)}MB`,
          total: `${Math.round(memoryUsage.heapTotal / 1024 / 1024)}MB`,
          external: `${Math.round(memoryUsage.external / 1024 / 1024)}MB`
        }
      }
    });
  } catch (error) {
    res.status(503).json({
      success: false,
      error: {
        code: 'SERVICE_UNHEALTHY',
        message: 'Service is not healthy',
        details: error
      }
    });
  }
});

// ============================================================================
// API ROUTES
// ============================================================================

// User routes
app.use('/api/users', userRoutes);

// Profile routes
app.use('/api/profiles', profileRoutes);

// Admin routes
app.use('/api', adminRoutes);

// Organization request routes
app.use('/api/organization-requests', organizationRequestRoutes);
app.use('/api/admin/organization-requests', organizationRequestRoutes);
app.use('/api/business-types', organizationRequestRoutes);

// Default API info route
app.get('/api', (_req, res) => {
  res.json({
    success: true,
    data: {
      service: config.name,
      message: 'User Service API is running',
      version: process.env.npm_package_version || '1.0.0',
      endpoints: [
        'GET /api/users - Search users',
        'GET /api/users/me - Get current user profile',
        'GET /api/users/:userId - Get user by ID',
        'POST /api/users - Create user (Admin)',
        'PUT /api/users/me - Update current user profile',
        'PUT /api/users/:userId - Update user (Admin)',
        'PUT /api/users/me/password - Update current user password',
        'DELETE /api/users/:userId - Delete user (Admin)',
        'GET /api/users/:userId/permissions - Get user permissions',
        'PATCH /api/users/:userId/activate - Activate user (Admin)',
        'PATCH /api/users/:userId/deactivate - Deactivate user (Admin)'
      ]
    }
  });
});

// ============================================================================
// ERROR HANDLING MIDDLEWARE
// ============================================================================

// Handle 404 errors
app.use('*', (req, res) => {
  res.status(404).json({
    success: false,
    error: {
      code: 'NOT_FOUND',
      message: `Route ${req.method} ${req.originalUrl} not found`
    }
  });
});

// Global error handler
app.use((error: any, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
  console.error('Global error handler:', error);
  
  // Prisma errors
  if (error.code && error.code.startsWith('P')) {
    return res.status(500).json({
      success: false,
      error: {
        code: 'DATABASE_ERROR',
        message: 'Database operation failed',
        details: config.environment === 'development' ? error.message : undefined
      }
    });
  }
  
  // JWT errors
  if (error.name === 'JsonWebTokenError') {
    return res.status(401).json({
      success: false,
      error: {
        code: 'INVALID_TOKEN',
        message: 'Invalid authentication token'
      }
    });
  }
  
  if (error.name === 'TokenExpiredError') {
    return res.status(401).json({
      success: false,
      error: {
        code: 'TOKEN_EXPIRED',
        message: 'Authentication token has expired'
      }
    });
  }
  
  // Default error response
  return res.status(error.statusCode || 500).json({
    success: false,
    error: {
      code: error.code || 'INTERNAL_SERVER_ERROR',
      message: error.message || 'Internal server error',
      details: config.environment === 'development' ? error.stack : undefined
    }
  });
});

// ============================================================================
// GRACEFUL SHUTDOWN
// ============================================================================

const gracefulShutdown = async (signal: string) => {
  console.log(`\n${signal} received. Starting graceful shutdown...`);
  
  // Close Prisma connection
  await prisma.$disconnect();
  console.log('Database connections closed.');
  
  process.exit(0);
};

process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));
process.on('SIGINT', () => gracefulShutdown('SIGINT'));

// ============================================================================
// START SERVER
// ============================================================================

const server = app.listen(config.port, config.host, () => {
  console.log(`
🚀 User Service is running!

📍 Environment: ${config.environment}
🌐 Server: http://${config.host}:${config.port}
🔗 Health Check: http://${config.host}:${config.port}/health
📚 API Endpoints: http://${config.host}:${config.port}/api
💾 Database: Connected to NeonDB
🔐 Authentication: JWT-based

Ready to handle user management requests!
  `);
});

// Handle unhandled promise rejections
process.on('unhandledRejection', (reason, promise) => {
  console.error('Unhandled Rejection at:', promise, 'reason:', reason);
  server.close(() => {
    process.exit(1);
  });
});

// Handle uncaught exceptions
process.on('uncaughtException', (error) => {
  console.error('Uncaught Exception:', error);
  server.close(() => {
    process.exit(1);
  });
});

export default app; 