import dotenv from 'dotenv';
import path from 'path';

// Load environment variables
dotenv.config();

interface Config {
  // Server configuration
  port: number;
  nodeEnv: string;
  serviceName: string;

  // Database configuration
  databaseUrl: string;
  databasePoolSize: number;

  // Storage configuration
  storageProvider: string;
  storageBaseUrl: string;

  // Alibaba Cloud OSS configuration
  ossRegion: string;
  ossAccessKeyId: string;
  ossAccessKeySecret: string;
  ossBucket: string;
  ossEndpoint: string;
  ossInternal: boolean;
  ossTimeout: number;
  ossSecure: boolean;
  ossTestConnection: boolean;

  // Redis configuration
  redisUrl: string;
  redisPassword?: string;
  redisDb: number;

  // Authentication & service integration
  jwtSecret: string;
  authServiceUrl: string;
  userServiceUrl: string;

  // File upload configuration
  maxFileSize: number;
  maxFilesPerUpload: number;
  allowedFileTypes: string[];

  // Storage quotas
  defaultUserQuota: number;
  quotaWarningThreshold: number;

  // Preview generation
  thumbnailSizes: number[];
  previewQuality: number;
  videoPreviewDuration: number;
  pdfPreviewPages: number;

  // Background jobs
  enableBackgroundJobs: boolean;
  jobConcurrency: number;
  cleanupSchedule: string;

  // Security
  enableVirusScan: boolean;
  virusScanApiKey?: string;
  rateLimitWindowMs: number;
  rateLimitMaxRequests: number;

  // Logging
  logLevel: string;
  logFormat: string;
  enableAccessLogs: boolean;
}

const config: Config = {
  // Server configuration
  port: parseInt(process.env.PORT || '7003', 10),
  nodeEnv: process.env.NODE_ENV || 'development',
  serviceName: process.env.SERVICE_NAME || 'storage-service',

  // Database configuration
  databaseUrl: process.env.DATABASE_URL || '',
  databasePoolSize: parseInt(process.env.DATABASE_POOL_SIZE || '20', 10),

  // Storage configuration
  storageProvider: 'oss', // Alibaba Cloud OSS only
  storageBaseUrl: process.env.STORAGE_BASE_URL || `http://localhost:${process.env.PORT || 7003}`,

  // Alibaba Cloud OSS configuration
  ossRegion: process.env.OSS_REGION || 'ap-southeast-1',
  ossAccessKeyId: process.env.OSS_ACCESS_KEY_ID || '',
  ossAccessKeySecret: process.env.OSS_ACCESS_KEY_SECRET || '',
  ossBucket: process.env.OSS_BUCKET || '',
  ossEndpoint: process.env.OSS_ENDPOINT || 'https://oss-ap-southeast-1.aliyuncs.com',
  ossInternal: process.env.OSS_INTERNAL === 'true',
  ossTimeout: parseInt(process.env.OSS_TIMEOUT || '60000', 10),
  ossSecure: process.env.OSS_SECURE !== 'false',
  ossTestConnection: process.env.OSS_TEST_CONNECTION !== 'false',

  // Redis configuration
  redisUrl: process.env.REDIS_URL || 'redis://localhost:6379',
  redisPassword: process.env.REDIS_PASSWORD,
  redisDb: parseInt(process.env.REDIS_DB || '0', 10),

  // Authentication & service integration
  jwtSecret: process.env.JWT_SECRET || 'your-jwt-secret-key-change-in-production',
  authServiceUrl: process.env.AUTH_SERVICE_URL || 'http://localhost:7001',
  userServiceUrl: process.env.USER_SERVICE_URL || 'http://localhost:7002',

  // File upload configuration
  maxFileSize: parseInt(process.env.MAX_FILE_SIZE || '104857600', 10), // 100MB
  maxFilesPerUpload: parseInt(process.env.MAX_FILES_PER_UPLOAD || '10', 10),
  allowedFileTypes: (process.env.ALLOWED_FILE_TYPES || 'image/*,video/*,audio/*,application/pdf,text/*,.docx,.xlsx,.pptx').split(','),

  // Storage quotas
  defaultUserQuota: parseInt(process.env.DEFAULT_USER_QUOTA || '10737418240', 10), // 10GB
  quotaWarningThreshold: parseFloat(process.env.QUOTA_WARNING_THRESHOLD || '0.8'),

  // Preview generation
  thumbnailSizes: (process.env.THUMBNAIL_SIZES || '150,300,600').split(',').map(size => parseInt(size, 10)),
  previewQuality: parseInt(process.env.PREVIEW_QUALITY || '85', 10),
  videoPreviewDuration: parseInt(process.env.VIDEO_PREVIEW_DURATION || '10', 10),
  pdfPreviewPages: parseInt(process.env.PDF_PREVIEW_PAGES || '3', 10),

  // Background jobs
  enableBackgroundJobs: process.env.ENABLE_BACKGROUND_JOBS === 'true',
  jobConcurrency: parseInt(process.env.JOB_CONCURRENCY || '5', 10),
  cleanupSchedule: process.env.CLEANUP_SCHEDULE || '0 2 * * *',

  // Security
  enableVirusScan: process.env.ENABLE_VIRUS_SCAN === 'true',
  virusScanApiKey: process.env.VIRUS_SCAN_API_KEY,
  rateLimitWindowMs: parseInt(process.env.RATE_LIMIT_WINDOW_MS || '900000', 10), // 15 minutes
  rateLimitMaxRequests: parseInt(process.env.RATE_LIMIT_MAX_REQUESTS || '1000', 10),

  // Logging
  logLevel: process.env.LOG_LEVEL || 'info',
  logFormat: process.env.LOG_FORMAT || 'combined',
  enableAccessLogs: process.env.ENABLE_ACCESS_LOGS === 'true'
};

// Validation
if (!config.databaseUrl) {
  throw new Error('DATABASE_URL is required');
}

if (!config.jwtSecret || config.jwtSecret === 'your-jwt-secret-key-change-in-production') {
  console.warn('⚠️  WARNING: Using default JWT secret. Please set JWT_SECRET in production!');
}

// OSS Provider validation (always required now)
if (!config.ossAccessKeyId || !config.ossAccessKeySecret) {
  throw new Error('OSS_ACCESS_KEY_ID and OSS_ACCESS_KEY_SECRET are required');
}
if (!config.ossBucket) {
  throw new Error('OSS_BUCKET is required');
}
if (!config.ossRegion) {
  throw new Error('OSS_REGION is required');
}

export default config; 