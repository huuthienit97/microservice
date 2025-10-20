// ============================================================================
// AUTH SERVICE MAIN ENTRY POINT
// ============================================================================

import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import compression from 'compression';
import rateLimit from 'express-rate-limit';
import { PrismaClient } from '../prisma/generated/client';
import { config, validateConfig } from './config';
import { setupSwagger } from './config/swagger';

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
const prisma = new PrismaClient();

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

app.get('/health', async (req, res) => {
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

app.get('/health/detailed', async (req, res) => {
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

// Import routes
import authRoutes from './routes/auth.routes.simple';

// API routes
app.use('/api/auth', authRoutes);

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
app.use((error: any, req: any, res: any, next: any) => {
  console.error('Global error handler:', error);

  // Prisma errors
  if (error.code && error.code.startsWith('P')) {
    return res.status(400).json({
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
        message: 'Invalid or malformed token'
      }
    });
  }

  if (error.name === 'TokenExpiredError') {
    return res.status(401).json({
      success: false,
      error: {
        code: 'TOKEN_EXPIRED',
        message: 'Token has expired'
      }
    });
  }

  // Validation errors
  if (error.name === 'ValidationError') {
    return res.status(400).json({
      success: false,
      error: {
        code: 'VALIDATION_ERROR',
        message: 'Validation failed',
        details: error.details
      }
    });
  }

  // Default error response
  res.status(error.status || 500).json({
    success: false,
    error: {
      code: error.code || 'INTERNAL_ERROR',
      message: error.message || 'Internal server error',
      details: config.environment === 'development' ? error.stack : undefined
    }
  });
});

// ============================================================================
// GRACEFUL SHUTDOWN
// ============================================================================

process.on('SIGINT', async () => {
  console.log('Received SIGINT, shutting down gracefully...');
  
  try {
    if (server) {
      server.close(() => {
        console.log('Server closed');
      });
    }
    await prisma.$disconnect();
    console.log('Database connection closed');
    process.exit(0);
  } catch (error) {
    console.error('Error during shutdown:', error);
    process.exit(1);
  }
});

process.on('SIGTERM', async () => {
  console.log('Received SIGTERM, shutting down gracefully...');
  
  try {
    if (server) {
      server.close(() => {
        console.log('Server closed');
      });
    }
    await prisma.$disconnect();
    console.log('Database connection closed');
    process.exit(0);
  } catch (error) {
    console.error('Error during shutdown:', error);
    process.exit(1);
  }
});

// ============================================================================
// START SERVER (Only if not in test environment)
// ============================================================================

let server: any = null;

if (process.env.NODE_ENV !== 'test') {
  server = app.listen(config.port, config.host, () => {
  console.log(`
🚀 Auth Service is running!
   
📍 Environment: ${config.environment}
🌐 Server: http://${config.host}:${config.port}
🏥 Health Check: http://${config.host}:${config.port}/health
📊 Detailed Health: http://${config.host}:${config.port}/health/detailed
🔐 API Endpoint: http://${config.host}:${config.port}/api/auth

🗄️  Database: NeonDB PostgreSQL
🔄 Redis Cache: ${config.redis.host}:${config.redis.port}
📧 Email Service: ${config.environment === 'development' ? 'Development Mode' : 'Production Mode'}

⚡ Ready to handle authentication requests!
  `);
});

// Handle server errors
server.on('error', (error: any) => {
  if (error.code === 'EADDRINUSE') {
    console.error(`❌ Port ${config.port} is already in use`);
  } else {
    console.error('❌ Server error:', error);
  }
  process.exit(1);
});
}

export default app; 
export { server }; 