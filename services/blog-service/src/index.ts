// Load environment variables FIRST - before any imports that use config
import dotenv from 'dotenv';
import path from 'path';
dotenv.config({ path: path.join(__dirname, '..', '.env') });

// Now import other modules after environment is loaded
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import compression from 'compression';
import swaggerUi from 'swagger-ui-express';

import { swaggerSpec } from './config/swagger';
import { errorHandler } from './middleware/error.middleware';
import { notFoundHandler } from './middleware/notFound.middleware';
import { rateLimitMiddleware } from './middleware/rateLimit.middleware';

// Import routes
import blogRoutes from './routes/blog.routes';
import blogMediaRoutes from './routes/blog-media.routes';
import categoryRoutes from './routes/category.routes';
import tagRoutes from './routes/tag.routes';
import commentRoutes from './routes/comment.routes.complete';
import analyticsRoutes from './routes/analytics.routes';
import mediaRoutes from './routes/media.routes.simple';
import searchRoutes from './routes/search.routes';
import settingsRoutes from './routes/settings.routes';

console.log('🔍 Debug - __dirname:', __dirname);
console.log('🔍 Debug - .env path:', path.join(__dirname, '..', '.env'));
console.log('🔍 Debug - PORT from env:', process.env.PORT);

const app = express();
const PORT = process.env.PORT || 7004;
const NODE_ENV = process.env.NODE_ENV || 'development';

// Security middleware
app.use(helmet(
  NODE_ENV === 'production' 
    ? {} 
    : { contentSecurityPolicy: false }
));

// CORS configuration - Support multiple origins
const corsOrigins = (process.env.CORS_ORIGIN || 'http://localhost:3001')
  .split(',')
  .map(origin => origin.trim())
  .filter(origin => origin.length > 0);

console.log('🔒 CORS Origins allowed:', corsOrigins);

app.use(cors({
  origin: (origin, callback) => {
    // Allow requests with no origin (like mobile apps, Postman, or curl requests)
    if (!origin) {
      console.log('🔓 Allowing request with no origin (server-to-server or API client)');
      return callback(null, true);
    }

    // Check if the origin is allowed
    if (corsOrigins.includes(origin) || corsOrigins.includes('*')) {
      console.log(`✅ Allowing CORS for origin: ${origin}`);
      return callback(null, true);
    }

    // For wildcard patterns in development
    const allowed = corsOrigins.some(allowedOrigin => {
      if (allowedOrigin.includes('*')) {
        const regex = new RegExp(allowedOrigin.replace(/\*/g, '.*'));
        const isMatch = regex.test(origin);
        if (isMatch) {
          console.log(`✅ Allowing CORS for origin: ${origin} (matched pattern: ${allowedOrigin})`);
        }
        return isMatch;
      }
      return false;
    });

    if (allowed) {
      return callback(null, true);
    }

    // In development, be more permissive with localhost origins
    if (NODE_ENV === 'development' && (origin.includes('localhost') || origin.includes('127.0.0.1'))) {
      console.log(`🔧 Development mode: Allowing localhost origin: ${origin}`);
      return callback(null, true);
    }

    console.log(`❌ Blocking CORS for origin: ${origin}`);
    console.log(`📋 Allowed origins: ${corsOrigins.join(', ')}`);

    return callback(new Error('Not allowed by CORS'));
  },
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization', 'X-Organization-ID', 'Accept', 'Origin', 'X-Requested-With'],
}));

// Body parsing middleware
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Compression middleware
if (process.env.ENABLE_COMPRESSION === 'true') {
  app.use(compression());
}

// Logging middleware
if (NODE_ENV !== 'test') {
  app.use(morgan(process.env.LOG_FORMAT || 'combined'));
}

// Rate limiting
app.use(rateLimitMiddleware);

/**
 * @swagger
 * /health:
 *   get:
 *     tags: [Service Health]
 *     summary: Service health check
 *     description: Check the health and status of the Blog Service, including enabled features and configuration
 *     responses:
 *       200:
 *         description: Service is healthy and operational
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 service:
 *                   type: string
 *                   example: "blog-service"
 *                 status:
 *                   type: string
 *                   example: "healthy"
 *                 timestamp:
 *                   type: string
 *                   format: date-time
 *                   example: "2024-01-15T10:30:00.000Z"
 *                 version:
 *                   type: string
 *                   example: "1.0.0"
 *                 environment:
 *                   type: string
 *                   enum: [development, production, staging]
 *                   example: "development"
 *                 port:
 *                   type: integer
 *                   example: 7004
 *                 features:
 *                   type: object
 *                   properties:
 *                     comments:
 *                       type: boolean
 *                       example: true
 *                     analytics:
 *                       type: boolean
 *                       example: true
 *                     seoTools:
 *                       type: boolean
 *                       example: true
 *                     mediaProcessing:
 *                       type: boolean
 *                       example: true
 *       500:
 *         description: Service health check failed
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 */
// Health check endpoint
app.get('/health', (req, res) => {
  res.json({
    service: 'blog-service',
    status: 'healthy',
    timestamp: new Date().toISOString(),
    version: process.env.npm_package_version || '1.0.0',
    environment: NODE_ENV,
    port: PORT,
    features: {
      comments: process.env.ENABLE_COMMENTS === 'true',
      analytics: process.env.ENABLE_ANALYTICS === 'true',
      seoTools: process.env.ENABLE_SEO_TOOLS === 'true',
      mediaProcessing: process.env.ENABLE_MEDIA_PROCESSING === 'true',
    }
  });
});

/**
 * @swagger
 * /api-docs:
 *   get:
 *     tags: [API Documentation]
 *     summary: Interactive API Documentation (Swagger UI)
 *     description: |
 *       Access the interactive Swagger UI interface for exploring and testing all Blog Service API endpoints.
 *       
 *       **Features:**
 *       - Interactive endpoint testing with "Try it out" buttons
 *       - Complete request/response examples
 *       - Authentication support (Bearer tokens)
 *       - RBAC permission documentation
 *       - Real-time API exploration
 *       
 *       **Available Endpoint Categories:**
 *       - **Service Health** - Health checks and service status
 *       - **Blog Management** - CRUD operations for blog posts (15+ endpoints)
 *       - **Category Management** - Hierarchical category system (8+ endpoints)
 *       - **Tag Management** - Tag creation, assignment, and suggestions (12+ endpoints)
 *       - **Media Management** - File upload, storage, and sharing (6+ endpoints)
 *       - **Comment System** - Comment moderation and engagement (8+ endpoints)
 *       - **Search & Discovery** - Full-text search and suggestions (2+ endpoints)
 *       - **Analytics** - Blog and user analytics (2+ endpoints)
 *       - **Settings** - Service configuration management (2+ endpoints)
 *       
 *       **Authentication:**
 *       Use the "Authorize" button in Swagger UI to add your Bearer token for protected endpoints.
 *     produces:
 *       - text/html
 *     responses:
 *       200:
 *         description: Swagger UI interface rendered successfully
 *         content:
 *           text/html:
 *             schema:
 *               type: string
 *               example: "<!DOCTYPE html><html>...</html>"
 *       404:
 *         description: API documentation not enabled or not found
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 *
 * /api-docs/swagger.json:
 *   get:
 *     tags: [API Documentation]
 *     summary: OpenAPI 3.0 JSON Specification
 *     description: |
 *       Get the complete OpenAPI 3.0 specification in JSON format for the Blog Service API.
 *       
 *       This endpoint provides the raw OpenAPI specification that powers the Swagger UI.
 *       It can be used for:
 *       - Generating client SDKs
 *       - API documentation integration
 *       - Automated testing tools
 *       - Third-party API tools integration
 *       
 *       **Specification Includes:**
 *       - 60+ documented endpoints across 9 categories
 *       - Complete request/response schemas
 *       - Authentication and authorization details
 *       - Error response formats
 *       - Example requests and responses
 *     produces:
 *       - application/json
 *     responses:
 *       200:
 *         description: OpenAPI specification retrieved successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 openapi:
 *                   type: string
 *                   example: "3.0.0"
 *                 info:
 *                   type: object
 *                   properties:
 *                     title:
 *                       type: string
 *                       example: "Blog Service API"
 *                     version:
 *                       type: string
 *                       example: "1.0.0"
 *                     description:
 *                       type: string
 *                       example: "Comprehensive blog management service with advanced features"
 *                 servers:
 *                   type: array
 *                   items:
 *                     type: object
 *                     properties:
 *                       url:
 *                         type: string
 *                         example: "http://localhost:7004"
 *                 paths:
 *                   type: object
 *                   description: "60+ API endpoints with complete documentation"
 *                 components:
 *                   type: object
 *                   description: "Reusable schemas, parameters, and security definitions"
 *       404:
 *         description: API documentation not enabled
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 *       500:
 *         description: Error generating OpenAPI specification
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 */

// API Documentation
if (process.env.SWAGGER_ENABLED === 'true') {
  // Serve Swagger JSON spec
  app.get('/api-docs/swagger.json', (req, res) => {
    res.setHeader('Content-Type', 'application/json');
    res.send(swaggerSpec);
  });

  // Serve Swagger UI
  app.use(
    process.env.SWAGGER_PATH || '/api-docs',
    swaggerUi.serve,
    swaggerUi.setup(swaggerSpec, {
      explorer: true,
      customCss: '.swagger-ui .topbar { display: none }',
      customSiteTitle: 'Blog Service API Documentation',
      swaggerOptions: {
        url: '/api-docs/swagger.json'
      }
    })
  );
}

// API Routes
const apiRouter = express.Router();

// Mount route modules
apiRouter.use('/blogs', blogRoutes);
apiRouter.use('/blogs', blogMediaRoutes); // Blog media routes
apiRouter.use('/', blogMediaRoutes); // Media routes (for /api/media/:mediaId)
apiRouter.use('/categories', categoryRoutes);
apiRouter.use('/tags', tagRoutes);
apiRouter.use('/comments', commentRoutes);
apiRouter.use('/analytics', analyticsRoutes);
apiRouter.use('/media', mediaRoutes);
apiRouter.use('/search', searchRoutes);
apiRouter.use('/settings', settingsRoutes);

// Mount API router
app.use('/api', apiRouter);

// Handle 404 errors
app.use(notFoundHandler);

// Global error handler
app.use(errorHandler);

// Graceful shutdown handling
process.on('SIGTERM', () => {
  console.log('SIGTERM received, shutting down gracefully');
  process.exit(0);
});

process.on('SIGINT', () => {
  console.log('SIGINT received, shutting down gracefully');
  process.exit(0);
});

// Start server
if (NODE_ENV !== 'test') {
  app.listen(PORT, () => {
    console.log(`🚀 Blog Service running on port ${PORT}`);
    console.log(`📚 Environment: ${NODE_ENV}`);
    console.log(`🔗 Health check: http://localhost:${PORT}/health`);
    
    if (process.env.SWAGGER_ENABLED === 'true') {
      console.log(`📖 API Documentation: http://localhost:${PORT}${process.env.SWAGGER_PATH || '/api-docs'}`);
    }
    
    console.log('🔥 Blog Service is ready to serve requests!');
  });
}

export default app;