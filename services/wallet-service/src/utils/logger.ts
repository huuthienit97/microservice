import winston from 'winston';
import path from 'path';
import { config } from '../config';

/**
 * Winston Logger Configuration
 * Comprehensive logging system for Wallet Service
 */

// Create logs directory if it doesn't exist
const logsDir = path.dirname(config.logging.file);

// Custom log format
const logFormat = winston.format.combine(
  winston.format.timestamp({
    format: 'YYYY-MM-DD HH:mm:ss'
  }),
  winston.format.errors({ stack: true }),
  winston.format.json(),
  winston.format.prettyPrint()
);

// Console format for development
const consoleFormat = winston.format.combine(
  winston.format.colorize(),
  winston.format.timestamp({
    format: 'HH:mm:ss'
  }),
  winston.format.printf(({ timestamp, level, message, service, ...meta }) => {
    let msg = `${timestamp} [${service || 'WALLET'}] ${level}: ${message}`;
    
    // Add metadata if present
    if (Object.keys(meta).length > 0) {
      msg += `\n${JSON.stringify(meta, null, 2)}`;
    }
    
    return msg;
  })
);

/**
 * Winston logger instance
 */
export const logger = winston.createLogger({
  level: config.logging.level,
  format: logFormat,
  defaultMeta: {
    service: config.service.name,
    version: config.service.version
  },
  transports: [
    // File transport for all logs
    new winston.transports.File({
      filename: config.logging.file,
      maxsize: parseInt(config.logging.maxSize.replace('m', '')) * 1024 * 1024,
      maxFiles: config.logging.maxFiles,
      tailable: true
    }),

    // Separate file for errors
    new winston.transports.File({
      filename: path.join(logsDir, 'error.log'),
      level: 'error',
      maxsize: 20 * 1024 * 1024, // 20MB
      maxFiles: 5,
      tailable: true
    }),

    // Console transport for development
    ...(config.service.env !== 'production' ? [
      new winston.transports.Console({
        format: consoleFormat
      })
    ] : [])
  ],

  // Handle exceptions and rejections
  exceptionHandlers: [
    new winston.transports.File({
      filename: path.join(logsDir, 'exceptions.log'),
      maxsize: 20 * 1024 * 1024,
      maxFiles: 3
    })
  ],

  rejectionHandlers: [
    new winston.transports.File({
      filename: path.join(logsDir, 'rejections.log'),
      maxsize: 20 * 1024 * 1024,
      maxFiles: 3
    })
  ]
});

/**
 * Specialized logging functions for different contexts
 */
export const loggerUtils = {
  /**
   * Log transaction events
   */
  logTransaction: (
    transactionId: string,
    type: string,
    amount: number,
    currency: string,
    status: string,
    userId?: string,
    metadata?: any
  ) => {
    logger.info('Transaction Event', {
      transactionId,
      type,
      amount,
      currency,
      status,
      userId,
      metadata,
      category: 'TRANSACTION'
    });
  },

  /**
   * Log payment events
   */
  logPayment: (
    paymentId: string,
    provider: string,
    amount: number,
    currency: string,
    status: string,
    userId?: string,
    metadata?: any
  ) => {
    logger.info('Payment Event', {
      paymentId,
      provider,
      amount,
      currency,
      status,
      userId,
      metadata,
      category: 'PAYMENT'
    });
  },

  /**
   * Log security events
   */
  logSecurity: (
    event: string,
    userId: string,
    ipAddress?: string,
    userAgent?: string,
    riskScore?: number,
    metadata?: any
  ) => {
    logger.warn('Security Event', {
      event,
      userId,
      ipAddress,
      userAgent,
      riskScore,
      metadata,
      category: 'SECURITY'
    });
  },

  /**
   * Log fraud detection events
   */
  logFraud: (
    userId: string,
    transactionId: string,
    riskScore: number,
    riskFactors: string[],
    actionTaken: string,
    metadata?: any
  ) => {
    logger.error('Fraud Detection Event', {
      userId,
      transactionId,
      riskScore,
      riskFactors,
      actionTaken,
      metadata,
      category: 'FRAUD'
    });
  },

  /**
   * Log API performance
   */
  logPerformance: (
    endpoint: string,
    method: string,
    responseTime: number,
    statusCode: number,
    userId?: string,
    metadata?: any
  ) => {
    const level = responseTime > 1000 ? 'warn' : 'info';
    logger.log(level, 'API Performance', {
      endpoint,
      method,
      responseTime,
      statusCode,
      userId,
      metadata,
      category: 'PERFORMANCE'
    });
  },

  /**
   * Log external service calls
   */
  logExternalService: (
    service: string,
    endpoint: string,
    method: string,
    responseTime: number,
    statusCode: number,
    success: boolean,
    metadata?: any
  ) => {
    const level = success ? 'info' : 'error';
    logger.log(level, 'External Service Call', {
      service,
      endpoint,
      method,
      responseTime,
      statusCode,
      success,
      metadata,
      category: 'EXTERNAL_SERVICE'
    });
  },

  /**
   * Log database operations
   */
  logDatabase: (
    operation: string,
    table: string,
    duration: number,
    affected?: number,
    metadata?: any
  ) => {
    const level = duration > 1000 ? 'warn' : 'debug';
    logger.log(level, 'Database Operation', {
      operation,
      table,
      duration,
      affected,
      metadata,
      category: 'DATABASE'
    });
  },

  /**
   * Log integration events
   */
  logIntegration: (
    service: string,
    operation: string,
    success: boolean,
    responseTime?: number,
    metadata?: any
  ) => {
    const level = success ? 'info' : 'error';
    logger.log(level, 'Service Integration', {
      service,
      operation,
      success,
      responseTime,
      metadata,
      category: 'INTEGRATION'
    });
  },

  /**
   * Log wallet operations
   */
  logWallet: (
    walletId: string,
    operation: string,
    userId: string,
    currency: string,
    amount?: number,
    balanceBefore?: number,
    balanceAfter?: number,
    metadata?: any
  ) => {
    logger.info('Wallet Operation', {
      walletId,
      operation,
      userId,
      currency,
      amount,
      balanceBefore,
      balanceAfter,
      metadata,
      category: 'WALLET'
    });
  }
};

/**
 * Request logging middleware helper
 */
export const createRequestLogger = () => {
  return (req: any, res: any, next: any) => {
    const startTime = Date.now();
    const userId = req.user?.userId || req.user?.id;
    
    // Log request
    logger.debug('Incoming Request', {
      method: req.method,
      url: req.originalUrl,
      userAgent: req.get('User-Agent'),
      ip: req.ip,
      userId,
      category: 'REQUEST'
    });

    // Override res.json to log response
    const originalJson = res.json;
    res.json = function(data: any) {
      const responseTime = Date.now() - startTime;
      
      loggerUtils.logPerformance(
        req.originalUrl,
        req.method,
        responseTime,
        res.statusCode,
        userId,
        {
          requestSize: req.get('Content-Length'),
          responseSize: JSON.stringify(data).length
        }
      );

      return originalJson.call(this, data);
    };

    next();
  };
};