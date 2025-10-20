/**
 * Logger Configuration for P-Point Service
 * 
 * Winston-based logging with file and console outputs.
 * Supports different log levels and structured logging.
 */

import winston from 'winston';
import { config } from '../config';
import path from 'path';
import fs from 'fs';

// Ensure logs directory exists
const logsDir = path.dirname(config.logFilePath);
if (!fs.existsSync(logsDir)) {
  fs.mkdirSync(logsDir, { recursive: true });
}

/**
 * Custom log format
 */
const logFormat = winston.format.combine(
  winston.format.timestamp({
    format: 'YYYY-MM-DD HH:mm:ss'
  }),
  winston.format.errors({ stack: true }),
  winston.format.json(),
  winston.format.prettyPrint()
);

/**
 * Console format for development
 */
const consoleFormat = winston.format.combine(
  winston.format.colorize(),
  winston.format.timestamp({
    format: 'YYYY-MM-DD HH:mm:ss'
  }),
  winston.format.printf(({ timestamp, level, message, service, ...meta }) => {
    let metaStr = '';
    if (Object.keys(meta).length > 0) {
      metaStr = '\n' + JSON.stringify(meta, null, 2);
    }
    return `${timestamp} [${service || 'P-Point'}] ${level}: ${message}${metaStr}`;
  })
);

/**
 * Winston logger configuration
 */
const logger = winston.createLogger({
  level: config.logLevel,
  format: logFormat,
  defaultMeta: { 
    service: config.serviceName,
    version: '1.0.0'
  },
  transports: [
    // Console transport (always enabled)
    new winston.transports.Console({
      format: consoleFormat,
      handleExceptions: true,
      handleRejections: true
    })
  ],
  exitOnError: false
});

// Add file transport if enabled
if (config.logFileEnabled) {
  // Error log file
  logger.add(new winston.transports.File({
    filename: config.logFilePath.replace('.log', '-error.log'),
    level: 'error',
    format: logFormat,
    maxsize: 5242880, // 5MB
    maxFiles: 5,
    handleExceptions: true,
    handleRejections: true
  }));

  // Combined log file
  logger.add(new winston.transports.File({
    filename: config.logFilePath,
    format: logFormat,
    maxsize: 5242880, // 5MB
    maxFiles: 5,
    handleExceptions: true,
    handleRejections: true
  }));
}

/**
 * Logger utility functions
 */
export const loggerUtils = {
  /**
   * Log API request
   */
  logRequest: (req: any, res: any, responseTime?: number) => {
    const logData = {
      method: req.method,
      url: req.originalUrl,
      ip: req.ip,
      userAgent: req.get('User-Agent'),
      userId: req.user?.id,
      statusCode: res.statusCode,
      responseTime: responseTime ? `${responseTime}ms` : undefined
    };

    if (res.statusCode >= 400) {
      logger.warn('API Request Failed', logData);
    } else {
      logger.info('API Request', logData);
    }
  },

  /**
   * Log database operation
   */
  logDbOperation: (operation: string, table: string, duration?: number, error?: any) => {
    const logData = {
      operation,
      table,
      duration: duration ? `${duration}ms` : undefined,
      error: error?.message
    };

    if (error) {
      logger.error('Database Operation Failed', logData);
    } else {
      logger.debug('Database Operation', logData);
    }
  },

  /**
   * Log service communication
   */
  logServiceCall: (service: string, endpoint: string, method: string, statusCode?: number, error?: any) => {
    const logData = {
      service,
      endpoint,
      method,
      statusCode,
      error: error?.message
    };

    if (error || (statusCode && statusCode >= 400)) {
      logger.error('Service Call Failed', logData);
    } else {
      logger.info('Service Call', logData);
    }
  },

  /**
   * Log points transaction
   */
  logPointsTransaction: (userId: string, transactionType: string, amount: number, sourceType: string, success: boolean = true) => {
    const logData = {
      userId,
      transactionType,
      amount,
      sourceType,
      success
    };

    if (success) {
      logger.info('Points Transaction', logData);
    } else {
      logger.error('Points Transaction Failed', logData);
    }
  },

  /**
   * Log task operation
   */
  logTaskOperation: (operation: string, taskId: string, userId?: string, success: boolean = true, error?: any) => {
    const logData = {
      operation,
      taskId,
      userId,
      success,
      error: error?.message
    };

    if (success) {
      logger.info('Task Operation', logData);
    } else {
      logger.error('Task Operation Failed', logData);
    }
  },

  /**
   * Log cron job execution
   */
  logCronJob: (jobName: string, success: boolean, duration?: number, processedItems?: number, error?: any) => {
    const logData = {
      jobName,
      success,
      duration: duration ? `${duration}ms` : undefined,
      processedItems,
      error: error?.message
    };

    if (success) {
      logger.info('Cron Job Completed', logData);
    } else {
      logger.error('Cron Job Failed', logData);
    }
  },

  /**
   * Log security event
   */
  logSecurityEvent: (event: string, userId?: string, ip?: string, details?: any) => {
    const logData = {
      event,
      userId,
      ip,
      details,
      timestamp: new Date().toISOString()
    };

    logger.warn('Security Event', logData);
  },

  /**
   * Log performance metric
   */
  logPerformance: (operation: string, duration: number, metadata?: any) => {
    const logData = {
      operation,
      duration: `${duration}ms`,
      ...metadata
    };

    if (duration > 1000) { // Log slow operations
      logger.warn('Slow Operation', logData);
    } else {
      logger.debug('Performance Metric', logData);
    }
  }
};

/**
 * Performance monitoring wrapper
 */
export const withPerformanceLogging = async <T>(
  operation: string,
  fn: () => Promise<T>,
  metadata?: any
): Promise<T> => {
  const startTime = Date.now();
  try {
    const result = await fn();
    const duration = Date.now() - startTime;
    loggerUtils.logPerformance(operation, duration, metadata);
    return result;
  } catch (error) {
    const duration = Date.now() - startTime;
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    loggerUtils.logPerformance(`${operation} (FAILED)`, duration, { ...metadata, error: errorMessage });
    throw error;
  }
};

/**
 * Request timing middleware helper
 */
export const createRequestTimer = () => {
  const startTime = Date.now();
  return () => Date.now() - startTime;
};

export { logger };
export default logger;