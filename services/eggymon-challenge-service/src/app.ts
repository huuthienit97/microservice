import express, { Application, Request, Response, NextFunction } from 'express';
import cors from 'cors';
import helmet from 'helmet';
import compression from 'compression';
import morgan from 'morgan';
import { SERVER_CONFIG } from '@/config/server.config';
import { setupSwagger } from '@/config/swagger.config';
import routes from '@/routes';

// Import types for error handling
interface CustomError extends Error {
  statusCode?: number;
  status?: string;
}

/**
 * Create Express Application
 */
const createApp = (): Application => {
  const app = express();

  // ======================
  // MIDDLEWARE SETUP
  // ======================

  // Security middleware
  app.use(helmet({
    contentSecurityPolicy: process.env.NODE_ENV === 'production' ? undefined : false,
  }));

  // CORS configuration
  const corsOptions: import('cors').CorsOptions = {
    origin: SERVER_CONFIG.CORS_ORIGIN,
    credentials: true,
    // Use mutable string[] to satisfy type definitions
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS'] as string[],
    allowedHeaders: ['Content-Type', 'Authorization', 'X-User-ID', 'X-User-Role'],
  };
  app.use(cors(corsOptions));
  // Handle preflight for all routes (avoids 404 on OPTIONS)
  app.options('*', cors(corsOptions));

  // Body parsing middleware
  app.use(express.json({ limit: '10mb' }));
  app.use(express.urlencoded({ extended: true, limit: '10mb' }));

  // Compression middleware
  app.use(compression());

  // Logging middleware
  if (SERVER_CONFIG.NODE_ENV === 'development') {
    app.use(morgan('combined'));
  } else {
    app.use(morgan('combined', {
      skip: (req: Request) => req.url === '/health'
    }));
  }

  // Request timestamp middleware
  app.use((req: Request, res: Response, next: NextFunction) => {
    req.requestTime = new Date().toISOString();
    next();
  });

  // Maintenance mode check
  app.use((req: Request, res: Response, next: NextFunction) => {
    if (SERVER_CONFIG.MAINTENANCE_MODE && !req.url.startsWith('/health')) {
      return res.status(503).json({
        success: false,
        error: {
          code: 'SERVICE_MAINTENANCE',
          message: 'Service is currently under maintenance. Please try again later.',
        },
        maintenanceMode: true,
        timestamp: new Date().toISOString(),
      });
    }
    next();
  });

  // ======================
  // SWAGGER DOCUMENTATION
  // ======================
  
  // Setup Swagger UI
  setupSwagger(app);

  // ======================
  // ROUTES SETUP
  // ======================

  // API routes
  app.use(`/api/${SERVER_CONFIG.API_VERSION}`, routes);

  // Root endpoint
  app.get('/', (req: Request, res: Response) => {
    res.json({
      success: true,
      service: 'Eggymon Challenge Service',
      version: '1.0.0',
      description: 'NFT Contest Management Platform',
      port: SERVER_CONFIG.PORT,
      apiVersion: SERVER_CONFIG.API_VERSION,
      environment: SERVER_CONFIG.NODE_ENV,
      endpoints: {
        api: `/api/${SERVER_CONFIG.API_VERSION}`,
        health: `/api/${SERVER_CONFIG.API_VERSION}/health`,
        docs: '/api-docs',
      },
      workflow: 'Users → Submit → Pay (Optional) → Round 1,2,3,4 → Reward → Result → Mint NFT',
      timestamp: new Date().toISOString(),
    });
  });

  // ======================
  // ERROR HANDLING
  // ======================

  // 404 Handler
  app.use('*', (req: Request, res: Response) => {
    res.status(404).json({
      success: false,
      error: {
        code: 'ENDPOINT_NOT_FOUND',
        message: `Endpoint ${req.method} ${req.originalUrl} not found`,
      },
      availableEndpoints: {
        api: `/api/${SERVER_CONFIG.API_VERSION}`,
        health: `/api/${SERVER_CONFIG.API_VERSION}/health`,
        docs: '/api-docs',
      },
      timestamp: new Date().toISOString(),
    });
  });

  // Global Error Handler
  app.use((error: CustomError, req: Request, res: Response, next: NextFunction) => {
    console.error('❌ Global Error Handler:', {
      error: error.message,
      stack: error.stack,
      url: req.originalUrl,
      method: req.method,
      timestamp: new Date().toISOString(),
    });

    // Default error response
    const statusCode = error.statusCode || 500;
    const errorResponse = {
      success: false,
      error: {
        code: error.status || 'INTERNAL_SERVER_ERROR',
        message: SERVER_CONFIG.NODE_ENV === 'production' 
          ? 'An internal server error occurred' 
          : error.message,
      },
      timestamp: new Date().toISOString(),
      ...(SERVER_CONFIG.NODE_ENV === 'development' && {
        stack: error.stack,
        details: {
          url: req.originalUrl,
          method: req.method,
          body: req.body,
        },
      }),
    };

    res.status(statusCode).json(errorResponse);
  });

  return app;
};

// Extend Express Request interface
declare global {
  namespace Express {
    interface Request {
      requestTime?: string;
      user?: {
        id: string;
        userId?: string;
        role: string;
        permissions?: string[];
      };
    }
  }
}

export { createApp };
export default createApp;