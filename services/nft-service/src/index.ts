// NFT Service - Main Application Entry Point
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import compression from 'compression';
import rateLimit from 'express-rate-limit';

// Configuration imports
import config from './config';
import { nftLogger } from './config/logger';
import databaseService from './config/database';
import blockchainService from './config/blockchain';
import { setupSwagger } from './config/swagger';

// Middleware imports
import { errorHandler } from './middleware/error.middleware';
import { notFoundHandler } from './middleware/notFound.middleware';

// Route imports
import healthRoutes from './routes/health.routes';
import nftRoutes from './routes/nft.routes';
import collectionRoutes from './routes/collection.routes';
import marketplaceRoutes from './routes/marketplace.routes';
import auctionRoutes from './routes/auction.routes';
import mediaUploadRoutes from './routes/media-upload.routes';

class NFTServiceApp {
  private app: express.Application;
  private server: any;

  constructor() {
    this.app = express();
    this.initializeMiddleware();
    this.initializeRoutes();
    this.initializeErrorHandling();
  }

  private initializeMiddleware(): void {
    // Security middleware
    if (config.HELMET_ENABLED) {
      this.app.use(helmet({
        contentSecurityPolicy: {
          directives: {
            defaultSrc: ["'self'"],
            styleSrc: ["'self'", "'unsafe-inline'"],
            scriptSrc: ["'self'"],
            imgSrc: ["'self'", "data:", "https:"],
          },
        },
      }));
    }

    // CORS configuration
    this.app.use(cors({
      origin: config.CORS_ORIGINS.split(','),
      credentials: true,
      methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH'],
      allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With'],
    }));

    // Rate limiting
    if (config.RATE_LIMITING_ENABLED) {
      const limiter = rateLimit({
        windowMs: config.RATE_LIMIT_WINDOW_MS,
        max: config.RATE_LIMIT_MAX_REQUESTS,
        message: {
          success: false,
          error: {
            code: 'RATE_LIMIT_EXCEEDED',
            message: 'Too many requests from this IP, please try again later.'
          }
        },
        standardHeaders: true,
        legacyHeaders: false,
      });

      this.app.use('/api', limiter);
    }

    // General middleware
    this.app.use(compression());
    this.app.use(express.json({ limit: '50mb' }));
    this.app.use(express.urlencoded({ extended: true, limit: '50mb' }));

    // Logging middleware
    if (config.NODE_ENV === 'development') {
      this.app.use(morgan('combined'));
    } else {
      this.app.use(morgan('combined', {
        stream: {
          write: (message: string) => {
            nftLogger.info(message.trim());
          }
        }
      }));
    }

    // Request logging
    this.app.use((req, res, next) => {
      const start = Date.now();
      
      res.on('finish', () => {
        const duration = Date.now() - start;
        nftLogger.performanceLog(
          `${req.method} ${req.path}`,
          duration,
          {
            statusCode: res.statusCode,
            userAgent: req.get('User-Agent'),
            ip: req.ip
          }
        );
      });
      
      next();
    });
  }

  private initializeRoutes(): void {
    // Swagger API Documentation (Setup first)
    setupSwagger(this.app);
    
    // Health check routes
    this.app.use('/health', healthRoutes);
    
    // API versioning
    const apiRouter = express.Router();
    
    // Mount API routes
    apiRouter.use('/nfts', nftRoutes);
    apiRouter.use('/collections', collectionRoutes);
    apiRouter.use('/marketplace', marketplaceRoutes);
    apiRouter.use('/auctions', auctionRoutes);
    apiRouter.use('/media', mediaUploadRoutes);
    
    this.app.use(`/api/${config.API_VERSION}`, apiRouter);

    // Root route
    this.app.get('/', (req, res) => {
      res.json({
        success: true,
        message: '🎨 NFT Service API - Multi-Media NFT Marketplace & Auction System',
        version: config.API_VERSION,
        environment: config.NODE_ENV,
        blockchain: config.NODE_ENV === 'production' ? 'Polygon Mainnet' : 'Mumbai Testnet',
        timestamp: new Date().toISOString(),
        endpoints: {
          health: '/health',
          api: `/api/${config.API_VERSION}`,
          documentation: '/api-docs',
          apiSpec: '/api-docs.json',
          docsHealth: '/api-docs/health'
        },
        features: [
          '🎯 Multi-media NFT support (Image, Video, Audio, Document, 3D)',
          '🏪 Advanced marketplace with buy/sell operations',
          '⚡ Real-time auction system with bidding',
          '📁 Collection management with royalties',
          '💾 IPFS integration for decentralized storage',
          '🔗 Polygon blockchain integration',
          '📊 Comprehensive analytics and activity tracking'
        ]
      });
    });
  }

  private initializeErrorHandling(): void {
    // 404 handler
    this.app.use(notFoundHandler);
    
    // Global error handler
    this.app.use(errorHandler);
  }

  public async start(): Promise<void> {
    try {
      // Initialize database connection
      await databaseService.connect();
      
      // Check blockchain connection
      const blockchainHealthy = await blockchainService.healthCheck();
      if (!blockchainHealthy) {
        nftLogger.warn('⚠️ Blockchain connection not available - some features may be limited');
      }

      // Start server
      this.server = this.app.listen(config.PORT, () => {
        nftLogger.info(`🚀 NFT Service started successfully`);
        nftLogger.info(`📡 Server running on port ${config.PORT}`);
        nftLogger.info(`🌍 Environment: ${config.NODE_ENV}`);
        nftLogger.info(`🔗 API: http://localhost:${config.PORT}/api/${config.API_VERSION}`);
        nftLogger.info(`💚 Health: http://localhost:${config.PORT}/health`);
        
        if (blockchainHealthy) {
          nftLogger.info(`⛓️ Blockchain: Connected to ${config.NODE_ENV === 'production' ? 'Polygon' : 'Mumbai'}`);
        }
      });

      // Handle server errors
      this.server.on('error', (error: any) => {
        if (error.code === 'EADDRINUSE') {
          nftLogger.error(`❌ Port ${config.PORT} is already in use`);
        } else {
          nftLogger.error('❌ Server error:', error);
        }
        process.exit(1);
      });

    } catch (error) {
      nftLogger.error('❌ Failed to start NFT Service:', error);
      process.exit(1);
    }
  }

  public async stop(): Promise<void> {
    try {
      nftLogger.info('🛑 Shutting down NFT Service...');
      
      if (this.server) {
        this.server.close();
      }
      
      await databaseService.disconnect();
      
      nftLogger.info('✅ NFT Service shut down successfully');
      process.exit(0);
    } catch (error) {
      nftLogger.error('❌ Error during shutdown:', error);
      process.exit(1);
    }
  }

  public getApp(): express.Application {
    return this.app;
  }
}

// Create and start the application
const nftService = new NFTServiceApp();

// Graceful shutdown handlers
process.on('SIGTERM', () => {
  nftLogger.info('📨 SIGTERM received');
  nftService.stop();
});

process.on('SIGINT', () => {
  nftLogger.info('📨 SIGINT received (Ctrl+C)');
  nftService.stop();
});

process.on('unhandledRejection', (reason, promise) => {
  nftLogger.error('Unhandled Rejection at:', { promise, reason });
  nftService.stop();
});

process.on('uncaughtException', (error) => {
  nftLogger.error('Uncaught Exception:', error);
  nftService.stop();
});

// Start the service
if (require.main === module) {
  nftService.start();
}

export default nftService;