import dotenv from 'dotenv';

// Load environment variables
dotenv.config();

export const SERVER_CONFIG = {
  // Server Settings
  NODE_ENV: process.env.NODE_ENV || 'development',
  PORT: parseInt(process.env.PORT || '7011', 10),
  API_VERSION: process.env.API_VERSION || 'v1',

  // Database
  DATABASE_URL: process.env.DATABASE_URL!,
  DATABASE_PROJECT_ID: process.env.DATABASE_PROJECT_ID!,

  // JWT Configuration
  JWT_SECRET: process.env.JWT_SECRET || 'eggymon-challenge-service-jwt-secret',
  JWT_REFRESH_SECRET: process.env.JWT_REFRESH_SECRET || 'eggymon-challenge-service-refresh-secret',
  JWT_EXPIRES_IN: process.env.JWT_EXPIRES_IN || '24h',
  JWT_REFRESH_EXPIRES_IN: process.env.JWT_REFRESH_EXPIRES_IN || '7d',

  // Service URLs
  AUTH_SERVICE_URL: process.env.AUTH_SERVICE_URL || 'http://localhost:7001',
  USER_SERVICE_URL: process.env.USER_SERVICE_URL || 'http://localhost:7002',
  STORAGE_SERVICE_URL: process.env.STORAGE_SERVICE_URL || 'http://localhost:7003',
  NFT_SERVICE_URL: process.env.NFT_SERVICE_URL || 'http://localhost:7010',
  PPOINT_SERVICE_URL: process.env.PPOINT_SERVICE_URL || 'http://localhost:7009',

  // File Upload
  MAX_FILE_SIZE: process.env.MAX_FILE_SIZE || '50MB',
  UPLOAD_PATH: process.env.UPLOAD_PATH || './uploads',
  ALLOWED_FILE_TYPES: (process.env.ALLOWED_FILE_TYPES || 'jpg,jpeg,png,gif,pdf,doc,docx,mp4,mp3,zip').split(','),

  // Email Service
  SMTP: {
    HOST: process.env.SMTP_HOST || 'smtp.gmail.com',
    PORT: parseInt(process.env.SMTP_PORT || '587', 10),
    USER: process.env.SMTP_USER || '',
    PASS: process.env.SMTP_PASS || '',
    FROM_EMAIL: process.env.FROM_EMAIL || 'noreply@eggymon.com',
  },

  // Blockchain
  BLOCKCHAIN: {
    RPC_URL: process.env.BLOCKCHAIN_RPC_URL || '',
    NETWORK: process.env.BLOCKCHAIN_NETWORK || 'polygon',
    NFT_CONTRACT_ADDRESS: process.env.NFT_CONTRACT_ADDRESS || '',
  },

  // Payment Gateway
  PAYMENT: {
    GATEWAY_API: process.env.PAYMENT_GATEWAY_API || '',
    SECRET_KEY: process.env.PAYMENT_SECRET_KEY || '',
    WEBHOOK_SECRET: process.env.PAYMENT_WEBHOOK_SECRET || '',
  },

  // Redis (Optional)
  REDIS_URL: process.env.REDIS_URL || 'redis://localhost:6379',

  // Logging
  LOG_LEVEL: process.env.LOG_LEVEL || 'info',
  LOG_FILE: process.env.LOG_FILE || './logs/challenge-service.log',

  // Rate Limiting
  RATE_LIMIT: {
    WINDOW_MS: parseInt(process.env.RATE_LIMIT_WINDOW_MS || '900000', 10), // 15 minutes
    MAX_REQUESTS: parseInt(process.env.RATE_LIMIT_MAX_REQUESTS || '100', 10),
  },

  // CORS
  CORS_ORIGIN: (process.env.CORS_ORIGIN || 'http://localhost:3001,http://localhost:3000').split(','),

  // WebSocket
  WEBSOCKET_PORT: parseInt(process.env.WEBSOCKET_PORT || '7012', 10),

  // Admin
  ADMIN_SECRET_KEY: process.env.ADMIN_SECRET_KEY || 'eggymon-admin-secret',
  MAINTENANCE_MODE: process.env.MAINTENANCE_MODE === 'true',
} as const;

// Validation
const requiredEnvVars = [
  'DATABASE_URL',
  'DATABASE_PROJECT_ID',
];

export const validateEnvironment = (): void => {
  const missing = requiredEnvVars.filter(envVar => !process.env[envVar]);
  
  if (missing.length > 0) {
    console.error('❌ Missing required environment variables:');
    missing.forEach(envVar => console.error(`  - ${envVar}`));
    process.exit(1);
  }

  console.log('✅ Environment variables validated');
};

export default SERVER_CONFIG;