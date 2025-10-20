import dotenv from 'dotenv';
import path from 'path';

// Load environment variables
dotenv.config();

/**
 * Application Configuration
 * Centralized configuration management for Wallet Service
 */
export const config = {
  // ===========================================
  // SERVICE CONFIGURATION
  // ===========================================
  service: {
    name: process.env.SERVICE_NAME || 'wallet-service',
    version: process.env.SERVICE_VERSION || '1.0.0',
    port: parseInt(process.env.PORT || '7015', 10),
    env: process.env.NODE_ENV || 'development'
  },

  // ===========================================
  // DATABASE CONFIGURATION
  // ===========================================
  database: {
    url: process.env.DATABASE_URL!,
    directUrl: process.env.DIRECT_URL || process.env.DATABASE_URL!,
    poolSize: parseInt(process.env.DATABASE_POOL_SIZE || '20', 10),
    timeout: parseInt(process.env.DATABASE_TIMEOUT || '30000', 10)
  },

  // ===========================================
  // REDIS CONFIGURATION
  // ===========================================
  redis: {
    url: process.env.REDIS_URL || 'redis://localhost:6379',
    password: process.env.REDIS_PASSWORD || '',
    db: parseInt(process.env.REDIS_DB || '2', 10)
  },

  // ===========================================
  // JWT CONFIGURATION
  // ===========================================
  jwt: {
    secret: process.env.JWT_SECRET!,
    expiresIn: process.env.JWT_EXPIRES_IN || '1h',
    refreshExpiresIn: process.env.JWT_REFRESH_EXPIRES_IN || '7d'
  },

  // ===========================================
  // EXTERNAL SERVICES
  // ===========================================
  services: {
    auth: process.env.AUTH_SERVICE_URL || 'http://localhost:7001',
    user: process.env.USER_SERVICE_URL || 'http://localhost:7002',
    ppoint: process.env.PPOINT_SERVICE_URL || 'http://localhost:7009',
    nft: process.env.NFT_SERVICE_URL || 'http://localhost:7010',
    storage: process.env.STORAGE_SERVICE_URL || 'http://localhost:7003'
  },

  // ===========================================
  // PAYMENT GATEWAYS
  // ===========================================
  payments: {
    stripe: {
      secretKey: process.env.STRIPE_SECRET_KEY!,
      publishableKey: process.env.STRIPE_PUBLISHABLE_KEY!,
      webhookSecret: process.env.STRIPE_WEBHOOK_SECRET!
    },
    paypal: {
      clientId: process.env.PAYPAL_CLIENT_ID!,
      clientSecret: process.env.PAYPAL_CLIENT_SECRET!,
      sandbox: process.env.PAYPAL_SANDBOX === 'true'
    },
    vnpay: {
      tmnCode: process.env.VNPAY_TMN_CODE!,
      hashSecret: process.env.VNPAY_HASH_SECRET!,
      url: process.env.VNPAY_URL || 'https://sandbox.vnpayment.vn/paymentv2/vpcpay.html'
    }
  },

  // ===========================================
  // SECURITY CONFIGURATION
  // ===========================================
  security: {
    encryptionKey: process.env.ENCRYPTION_KEY!,
    encryptionIv: process.env.ENCRYPTION_IV!,
    rateLimitWindowMs: parseInt(process.env.RATE_LIMIT_WINDOW_MS || '3600000', 10),
    rateLimitMaxRequests: parseInt(process.env.RATE_LIMIT_MAX_REQUESTS || '1000', 10),
    corsOrigins: process.env.CORS_ORIGINS?.split(',') || ['http://localhost:3001']
  },

  // ===========================================
  // EXTERNAL APIS
  // ===========================================
  apis: {
    exchangeRate: {
      apiKey: process.env.EXCHANGE_RATE_API_KEY!,
      currencyLayerKey: process.env.CURRENCY_LAYER_API_KEY!
    },
    coinbase: {
      apiKey: process.env.COINBASE_API_KEY!,
      apiSecret: process.env.COINBASE_API_SECRET!
    }
  },

  // ===========================================
  // LOGGING CONFIGURATION
  // ===========================================
  logging: {
    level: process.env.LOG_LEVEL || 'info',
    file: process.env.LOG_FILE || 'logs/wallet-service.log',
    maxSize: process.env.LOG_MAX_SIZE || '20m',
    maxFiles: parseInt(process.env.LOG_MAX_FILES || '5', 10)
  },

  // ===========================================
  // CACHE CONFIGURATION
  // ===========================================
  cache: {
    ttl: parseInt(process.env.CACHE_TTL || '300', 10), // 5 minutes
    exchangeRateTtl: parseInt(process.env.EXCHANGE_RATE_CACHE_TTL || '900', 10) // 15 minutes
  },

  // ===========================================
  // MONITORING CONFIGURATION
  // ===========================================
  monitoring: {
    healthCheckInterval: parseInt(process.env.HEALTH_CHECK_INTERVAL || '30000', 10),
    metricsEnabled: process.env.METRICS_ENABLED === 'true',
    swaggerEnabled: process.env.SWAGGER_ENABLED === 'true'
  }
} as const;

/**
 * Wallet Service Constants
 */
export const WALLET_CONSTANTS = {
  // Currency types
  CURRENCIES: {
    FIAT: ['USD', 'VND', 'EUR', 'GBP', 'JPY'],
    CRYPTO: ['BTC', 'ETH', 'USDC', 'USDT'],
    POINTS: ['POINTS', 'REWARDS']
  },

  // Wallet types
  WALLET_TYPES: {
    PERSONAL: 'personal',
    ORGANIZATION: 'organization',
    SYSTEM: 'system'
  },

  // Transaction types
  TRANSACTION_TYPES: {
    DEPOSIT: 'DEPOSIT',
    WITHDRAWAL: 'WITHDRAWAL',
    TRANSFER_OUT: 'TRANSFER_OUT',
    TRANSFER_IN: 'TRANSFER_IN',
    PURCHASE: 'PURCHASE',
    REFUND: 'REFUND',
    POINTS_CONVERSION: 'POINTS_CONVERSION',
    FEE: 'FEE',
    ADJUSTMENT: 'ADJUSTMENT'
  },

  // Transaction status
  TRANSACTION_STATUS: {
    PENDING: 'pending',
    VALIDATING: 'validating',
    MFA_REQUIRED: 'mfa_required',
    PROCESSING: 'processing',
    COMPLETED: 'completed',
    FAILED: 'failed',
    CANCELLED: 'cancelled',
    BLOCKED: 'blocked',
    UNDER_REVIEW: 'under_review'
  },

  // Source types
  SOURCE_TYPES: {
    STRIPE: 'STRIPE',
    PAYPAL: 'PAYPAL',
    VNPAY: 'VNPAY',
    BANK_TRANSFER: 'BANK_TRANSFER',
    WALLET_TRANSFER: 'WALLET_TRANSFER',
    PPOINT_SERVICE: 'PPOINT_SERVICE',
    NFT_SERVICE: 'NFT_SERVICE',
    ADMIN: 'ADMIN',
    SYSTEM: 'SYSTEM'
  },

  // Payment method types
  PAYMENT_METHOD_TYPES: {
    CREDIT_CARD: 'CREDIT_CARD',
    DEBIT_CARD: 'DEBIT_CARD',
    PAYPAL: 'PAYPAL',
    BANK_ACCOUNT: 'BANK_ACCOUNT',
    CRYPTO_WALLET: 'CRYPTO_WALLET'
  },

  // User limit types
  LIMIT_TYPES: {
    BASIC: 'BASIC',
    VERIFIED: 'VERIFIED',
    PREMIUM: 'PREMIUM',
    ORGANIZATION: 'ORGANIZATION'
  },

  // Default limits (in USD)
  DEFAULT_LIMITS: {
    BASIC: {
      daily: 1000,
      monthly: 30000,
      perTransaction: 1000
    },
    VERIFIED: {
      daily: 10000,
      monthly: 100000,
      perTransaction: 5000
    },
    PREMIUM: {
      daily: 50000,
      monthly: 500000,
      perTransaction: 25000
    },
    ORGANIZATION: {
      daily: 200000,
      monthly: 2000000,
      perTransaction: 100000
    }
  },

  // Risk thresholds
  RISK_THRESHOLDS: {
    LOW: 30,
    MEDIUM: 50,
    HIGH: 70,
    CRITICAL: 90
  }
} as const;

/**
 * Validation functions
 */
export const validateConfig = (): void => {
  const requiredEnvVars = [
    'DATABASE_URL',
    'JWT_SECRET',
    'STRIPE_SECRET_KEY',
    'PAYPAL_CLIENT_ID',
    'ENCRYPTION_KEY'
  ];

  const missingVars = requiredEnvVars.filter(varName => !process.env[varName]);

  if (missingVars.length > 0) {
    throw new Error(`Missing required environment variables: ${missingVars.join(', ')}`);
  }

  // Validate encryption key length
  if (process.env.ENCRYPTION_KEY && process.env.ENCRYPTION_KEY.length !== 32) {
    throw new Error('ENCRYPTION_KEY must be exactly 32 characters long');
  }

  // Validate encryption IV length
  if (process.env.ENCRYPTION_IV && process.env.ENCRYPTION_IV.length !== 16) {
    throw new Error('ENCRYPTION_IV must be exactly 16 characters long');
  }
};

/**
 * Get environment-specific configuration
 */
export const isDevelopment = (): boolean => config.service.env === 'development';
export const isProduction = (): boolean => config.service.env === 'production';
export const isTest = (): boolean => config.service.env === 'test';