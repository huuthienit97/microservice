import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import compression from 'compression';
import morgan from 'morgan';
import swaggerUi from 'swagger-ui-express';
import { config, validateConfig, WALLET_CONSTANTS } from './config';
import { swaggerSpec, swaggerUiOptions } from './config/swagger';
import { logger } from './utils/logger';
import { errorHandler } from './middleware/error.middleware';
import { rateLimitMiddleware } from './middleware/rateLimit.middleware';

// Routes
import healthRoutes from './routes/health.routes';
import walletRoutes from './routes/wallet.routes'; // ENABLED AFTER FIXING PRISMA
import transactionRoutes from './routes/transaction.routes'; // ENABLED AFTER FIXING LINT ERRORS

/**
 * Wallet Service Application
 * Digital Wallet & Payment System - Port 7015
 */
class WalletServiceApp {
  private app: express.Application;
  private server: any;

  constructor() {
    this.app = express();
    this.initializeApp();
  }

  /**
   * Initialize the application
   */
  private async initializeApp(): Promise<void> {
    try {
      // Validate configuration
      validateConfig();
      logger.info('Configuration validated successfully');

      // Setup middleware
      this.setupMiddleware();

      // Setup routes
      this.setupRoutes();

      // Setup error handling
      this.setupErrorHandling();

      // Start server
      await this.startServer();

    } catch (error) {
      logger.error('Failed to initialize Wallet Service:', error);
      process.exit(1);
    }
  }

  /**
   * Setup Express middleware
   */
  private setupMiddleware(): void {
    // Security middleware
    this.app.use(helmet({
      contentSecurityPolicy: {
        directives: {
          defaultSrc: ["'self'"],
          styleSrc: ["'self'", "'unsafe-inline'"],
          scriptSrc: ["'self'"],
          imgSrc: ["'self'", "data:"],
        },
      },
    }));

    // CORS configuration
    this.app.use(cors({
      origin: config.security.corsOrigins,
      credentials: true,
      methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS'],
      allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With']
    }));

    // Compression and parsing
    this.app.use(compression());
    this.app.use(express.json({ limit: '10mb' }));
    this.app.use(express.urlencoded({ extended: true, limit: '10mb' }));

    // Logging
    if (config.service.env !== 'test') {
      this.app.use(morgan('combined', {
        stream: {
          write: (message: string) => logger.info(message.trim())
        }
      }));
    }

    // Rate limiting
    this.app.use(rateLimitMiddleware);

    logger.info('Middleware setup completed');
  }

  /**
   * Setup application routes
   */
  private setupRoutes(): void {
    // API Documentation
    if (config.monitoring.swaggerEnabled) {
      this.app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(swaggerSpec, swaggerUiOptions));
      logger.info('Swagger documentation enabled at /api-docs');
    }

    // Health check routes
    this.app.use('/health', healthRoutes);
    this.app.use('/', healthRoutes); // Root health check

    // API routes - BOTH ENABLED (FIXED LINT ERRORS)
    this.app.use('/api/wallets', walletRoutes);
    this.app.use('/api/transactions', transactionRoutes);

    // Service info endpoint
    this.app.get('/info', (req, res) => {
      res.json({
        service: config.service.name,
        version: config.service.version,
        environment: config.service.env,
        port: config.service.port,
        timestamp: new Date().toISOString(),
        documentation: config.monitoring.swaggerEnabled ? '/api-docs' : null,
        endpoints: {
          health: '/health',
          metrics: '/metrics',
          apiDocs: '/api-docs'
        },
        features: {
          multiCurrency: true,
          paymentGateways: ['Stripe', 'PayPal', 'VNPay'],
          supportedCurrencies: [
            ...WALLET_CONSTANTS.CURRENCIES.FIAT,
            ...WALLET_CONSTANTS.CURRENCIES.CRYPTO,
            ...WALLET_CONSTANTS.CURRENCIES.POINTS
          ],
          integrations: ['Auth Service', 'User Service', 'PPoint Service', 'NFT Service']
        }
      });
    });

    // 404 handler
    this.app.use('*', (req, res) => {
      res.status(404).json({
        success: false,
        error: {
          code: 'ROUTE_NOT_FOUND',
          message: `Route ${req.method} ${req.originalUrl} not found`,
          suggestion: 'Check /api-docs for available endpoints'
        },
        timestamp: new Date().toISOString()
      });
    });

    logger.info('Routes setup completed');
  }

  /**
   * Setup error handling
   */
  private setupErrorHandling(): void {
    // Global error handler
    this.app.use(errorHandler);

    // Unhandled promise rejections
    process.on('unhandledRejection', (reason: any, promise: Promise<any>) => {
      logger.error('Unhandled Rejection at:', promise, 'reason:', reason);
      this.gracefulShutdown('UNHANDLED_REJECTION');
    });

    // Uncaught exceptions
    process.on('uncaughtException', (error: Error) => {
      logger.error('Uncaught Exception:', error);
      this.gracefulShutdown('UNCAUGHT_EXCEPTION');
    });

    // Graceful shutdown signals
    process.on('SIGTERM', () => this.gracefulShutdown('SIGTERM'));
    process.on('SIGINT', () => this.gracefulShutdown('SIGINT'));

    logger.info('Error handling setup completed');
  }

  /**
   * Start the server
   */
  private async startServer(): Promise<void> {
    return new Promise((resolve, reject) => {
      this.server = this.app.listen(config.service.port, () => {
        logger.info(`
🚀 ===================================
🏦 WALLET SERVICE STARTED SUCCESSFULLY
🚀 ===================================

📊 Service Info:
   Name: ${config.service.name}
   Version: ${config.service.version}
   Environment: ${config.service.env}
   Port: ${config.service.port}

🌐 Endpoints:
   Health: http://localhost:${config.service.port}/health
   Info: http://localhost:${config.service.port}/info
   API Docs: http://localhost:${config.service.port}/api-docs

💰 Features:
   Multi-Currency: ${WALLET_CONSTANTS.CURRENCIES.FIAT.length} Fiat + ${WALLET_CONSTANTS.CURRENCIES.CRYPTO.length} Crypto
   Payment Gateways: Stripe, PayPal, VNPay
   Service Integrations: Auth, User, PPoint, NFT

🛡️ Security:
   Rate Limiting: ${config.security.rateLimitMaxRequests} req/hour
   CORS Origins: ${config.security.corsOrigins.join(', ')}
   JWT Authentication: Enabled

📈 Performance:
   Target Response Time: < 100ms
   Target Uptime: 99.99%
   Database Pool: ${config.database.poolSize} connections

🚀 ===================================
        `);
        resolve();
      }).on('error', (error: Error) => {
        logger.error('Failed to start server:', error);
        reject(error);
      });
    });
  }

  /**
   * Graceful shutdown
   */
  private gracefulShutdown(signal: string): void {
    logger.info(`Received ${signal}. Starting graceful shutdown...`);

    if (this.server) {
      this.server.close((error: Error) => {
        if (error) {
          logger.error('Error during server shutdown:', error);
          process.exit(1);
        }

        logger.info('Server closed successfully');
        
        // Close database connections
        // Additional cleanup here if needed
        
        logger.info('Graceful shutdown completed');
        process.exit(0);
      });

      // Force shutdown after 30 seconds
      setTimeout(() => {
        logger.error('Could not close connections in time, forcefully shutting down');
        process.exit(1);
      }, 30000);
    } else {
      process.exit(0);
    }
  }

  /**
   * Get Express app instance
   */
  public getApp(): express.Application {
    return this.app;
  }
}

// Initialize and start the application
const walletService = new WalletServiceApp();

// Export for testing
export default walletService;