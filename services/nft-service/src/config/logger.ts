// Logger Configuration using Winston
import winston from 'winston';
import config from './index';
import path from 'path';

// Custom log format
const logFormat = winston.format.combine(
  winston.format.timestamp({ format: 'YYYY-MM-DD HH:mm:ss' }),
  winston.format.errors({ stack: true }),
  winston.format.json(),
  winston.format.prettyPrint()
);

// Console format for development
const consoleFormat = winston.format.combine(
  winston.format.colorize(),
  winston.format.timestamp({ format: 'HH:mm:ss' }),
  winston.format.printf(({ level, message, timestamp, ...meta }) => {
    const metaStr = Object.keys(meta).length ? JSON.stringify(meta, null, 2) : '';
    return `${timestamp} [${level}]: ${message} ${metaStr}`;
  })
);

// Create logger instance
const logger = winston.createLogger({
  level: config.LOG_LEVEL,
  format: logFormat,
  defaultMeta: { service: 'nft-service' },
  transports: [
    // File transport for errors
    new winston.transports.File({
      filename: path.join(process.cwd(), 'logs', 'error.log'),
      level: 'error',
      maxsize: 5242880, // 5MB
      maxFiles: 5,
    }),

    // File transport for all logs
    new winston.transports.File({
      filename: path.join(process.cwd(), config.LOG_FILE),
      maxsize: 5242880, // 5MB
      maxFiles: 5,
    }),
  ],
});

// Add console transport in development
if (config.NODE_ENV === 'development') {
  logger.add(new winston.transports.Console({
    format: consoleFormat
  }));
}

// NFT Service specific logging methods
export const nftLogger = {
  // General logging
  info: (message: string, meta?: any) => logger.info(message, meta),
  error: (message: string, error?: Error | any) => {
    logger.error(message, { error: error?.message || error, stack: error?.stack });
  },
  warn: (message: string, meta?: any) => logger.warn(message, meta),
  debug: (message: string, meta?: any) => logger.debug(message, meta),

  // NFT specific logging
  nftCreated: (nftId: string, creatorId: string, collectionId?: string) => {
    logger.info('NFT Created', {
      event: 'nft_created',
      nftId,
      creatorId,
      collectionId,
      timestamp: new Date().toISOString()
    });
  },

  nftSold: (nftId: string, sellerId: string, buyerId: string, price: string) => {
    logger.info('NFT Sold', {
      event: 'nft_sold',
      nftId,
      sellerId,
      buyerId,
      price,
      timestamp: new Date().toISOString()
    });
  },

  auctionCreated: (auctionId: string, nftId: string, sellerId: string, startPrice: string) => {
    logger.info('Auction Created', {
      event: 'auction_created',
      auctionId,
      nftId,
      sellerId,
      startPrice,
      timestamp: new Date().toISOString()
    });
  },

  bidPlaced: (bidId: string, auctionId: string, bidderId: string, amount: string) => {
    logger.info('Bid Placed', {
      event: 'bid_placed',
      bidId,
      auctionId,
      bidderId,
      amount,
      timestamp: new Date().toISOString()
    });
  },

  // Blockchain logging
  blockchainTransaction: (
    transactionHash: string,
    type: string,
    from: string,
    to: string,
    value?: string
  ) => {
    logger.info('Blockchain Transaction', {
      event: 'blockchain_transaction',
      transactionHash,
      type,
      from,
      to,
      value,
      timestamp: new Date().toISOString()
    });
  },

  // IPFS logging
  ipfsUpload: (ipfsHash: string, fileName: string, fileSize: number) => {
    logger.info('IPFS Upload', {
      event: 'ipfs_upload',
      ipfsHash,
      fileName,
      fileSize,
      timestamp: new Date().toISOString()
    });
  },

  // Error logging
  apiError: (method: string, path: string, error: Error, userId?: string) => {
    logger.error('API Error', {
      event: 'api_error',
      method,
      path,
      error: error.message,
      stack: error.stack,
      userId,
      timestamp: new Date().toISOString()
    });
  },

  validationError: (field: string, value: any, rule: string) => {
    logger.warn('Validation Error', {
      event: 'validation_error',
      field,
      value,
      rule,
      timestamp: new Date().toISOString()
    });
  },

  // Performance logging
  performanceLog: (operation: string, duration: number, metadata?: any) => {
    logger.info('Performance Log', {
      event: 'performance',
      operation,
      duration,
      metadata,
      timestamp: new Date().toISOString()
    });
  },

  // Security logging
  securityEvent: (event: string, userId?: string, ipAddress?: string, details?: any) => {
    logger.warn('Security Event', {
      event: 'security',
      securityEvent: event,
      userId,
      ipAddress,
      details,
      timestamp: new Date().toISOString()
    });
  }
};

// Export default logger for general use
export default logger;