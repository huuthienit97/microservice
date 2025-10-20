/**
 * P-Point Service Configuration
 * 
 * Centralized configuration management for the P-Point Service.
 * All environment variables are parsed and validated here.
 */

import dotenv from 'dotenv';

// Load environment variables
dotenv.config();

/**
 * Configuration interface for type safety
 */
interface Config {
  // Server Configuration
  nodeEnv: string;
  port: number;
  serviceName: string;

  // Database Configuration
  databaseUrl: string;

  // JWT Configuration
  jwtSecret: string;
  jwtExpiresIn: string;
  jwtRefreshSecret: string;
  jwtRefreshExpiresIn: string;

  // Inter-Service Communication
  authServiceUrl: string;
  userServiceUrl: string;
  storageServiceUrl: string;

  // API Configuration
  apiVersion: string;
  apiPrefix: string;
  swaggerEnabled: boolean;

  // Rate Limiting
  rateLimitWindowMs: number;
  rateLimitMaxRequests: number;
  rateLimitDailyPointsMax: number;

  // Points System Configuration
  defaultDailyPoints: number;
  maxDailyStreakBonus: number;
  streakMultiplier: number;
  pointTransactionBatchSize: number;

  // Task System Configuration
  maxTasksPerUser: number;
  taskDeadlineDays: number;
  autoAssignGlobalTasks: boolean;

  // Cron Jobs Configuration
  dailyPointsCronEnabled: boolean;
  dailyPointsCronSchedule: string;
  taskNotificationEnabled: boolean;
  cleanupOldDataEnabled: boolean;

  // Logging Configuration
  logLevel: string;
  logFileEnabled: boolean;
  logFilePath: string;

  // Cache Configuration
  cacheEnabled: boolean;
  cacheTtlSeconds: number;
  redisUrl: string;

  // Email Configuration
  emailEnabled: boolean;
  smtpHost: string;
  smtpPort: number;
  smtpUser: string;
  smtpPass: string;

  // Security Configuration
  bcryptRounds: number;
  corsOrigin: string;
  helmetEnabled: boolean;
  compressionEnabled: boolean;

  // Development Configuration
  debugMode: boolean;
  mockExternalServices: boolean;
  seedDatabase: boolean;

  // Health Check Configuration
  healthCheckEnabled: boolean;
  healthCheckDbTimeout: number;
  healthCheckServiceTimeout: number;

  // Analytics Configuration
  analyticsEnabled: boolean;
  leaderboardCacheTtl: number;
  performanceMetricsEnabled: boolean;
}

/**
 * Parse environment variables with defaults and validation
 */
function parseEnvVar(key: string, defaultValue: string): string {
  const value = process.env[key];
  if (value === undefined) {
    if (defaultValue === '') {
      throw new Error(`Required environment variable ${key} is not set`);
    }
    return defaultValue;
  }
  return value;
}

function parseEnvInt(key: string, defaultValue: number): number {
  const value = process.env[key];
  if (value === undefined) {
    return defaultValue;
  }
  const parsed = parseInt(value, 10);
  if (isNaN(parsed)) {
    throw new Error(`Environment variable ${key} must be a number, got: ${value}`);
  }
  return parsed;
}

function parseEnvFloat(key: string, defaultValue: number): number {
  const value = process.env[key];
  if (value === undefined) {
    return defaultValue;
  }
  const parsed = parseFloat(value);
  if (isNaN(parsed)) {
    throw new Error(`Environment variable ${key} must be a number, got: ${value}`);
  }
  return parsed;
}

function parseEnvBool(key: string, defaultValue: boolean): boolean {
  const value = process.env[key];
  if (value === undefined) {
    return defaultValue;
  }
  return value.toLowerCase() === 'true';
}

/**
 * Main configuration object
 */
export const config: Config = {
  // Server Configuration
  nodeEnv: parseEnvVar('NODE_ENV', 'development'),
  port: parseEnvInt('PORT', 7009),
  serviceName: parseEnvVar('SERVICE_NAME', 'ppoint-service'),

  // Database Configuration
  databaseUrl: parseEnvVar('DATABASE_URL', ''),

  // JWT Configuration
  jwtSecret: parseEnvVar('JWT_SECRET', ''),
  jwtExpiresIn: parseEnvVar('JWT_EXPIRES_IN', '24h'),
  jwtRefreshSecret: parseEnvVar('JWT_REFRESH_SECRET', ''),
  jwtRefreshExpiresIn: parseEnvVar('JWT_REFRESH_EXPIRES_IN', '7d'),

  // Inter-Service Communication
  authServiceUrl: parseEnvVar('AUTH_SERVICE_URL', 'http://localhost:7001'),
  userServiceUrl: parseEnvVar('USER_SERVICE_URL', 'http://localhost:7002'),
  storageServiceUrl: parseEnvVar('STORAGE_SERVICE_URL', 'http://localhost:7003'),

  // API Configuration
  apiVersion: parseEnvVar('API_VERSION', 'v1'),
  apiPrefix: parseEnvVar('API_PREFIX', '/api'),
  swaggerEnabled: parseEnvBool('SWAGGER_ENABLED', true),

  // Rate Limiting
  rateLimitWindowMs: parseEnvInt('RATE_LIMIT_WINDOW_MS', 900000), // 15 minutes
  rateLimitMaxRequests: parseEnvInt('RATE_LIMIT_MAX_REQUESTS', 100),
  rateLimitDailyPointsMax: parseEnvInt('RATE_LIMIT_DAILY_POINTS_MAX', 5),

  // Points System Configuration
  defaultDailyPoints: parseEnvInt('DEFAULT_DAILY_POINTS', 10),
  maxDailyStreakBonus: parseEnvInt('MAX_DAILY_STREAK_BONUS', 50),
  streakMultiplier: parseEnvFloat('STREAK_MULTIPLIER', 1.2),
  pointTransactionBatchSize: parseEnvInt('POINT_TRANSACTION_BATCH_SIZE', 100),

  // Task System Configuration
  maxTasksPerUser: parseEnvInt('MAX_TASKS_PER_USER', 50),
  taskDeadlineDays: parseEnvInt('TASK_DEADLINE_DAYS', 30),
  autoAssignGlobalTasks: parseEnvBool('AUTO_ASSIGN_GLOBAL_TASKS', true),

  // Cron Jobs Configuration
  dailyPointsCronEnabled: parseEnvBool('DAILY_POINTS_CRON_ENABLED', true),
  dailyPointsCronSchedule: parseEnvVar('DAILY_POINTS_CRON_SCHEDULE', '0 0 * * *'), // Daily at midnight
  taskNotificationEnabled: parseEnvBool('TASK_NOTIFICATION_ENABLED', true),
  cleanupOldDataEnabled: parseEnvBool('CLEANUP_OLD_DATA_ENABLED', true),

  // Logging Configuration
  logLevel: parseEnvVar('LOG_LEVEL', 'info'),
  logFileEnabled: parseEnvBool('LOG_FILE_ENABLED', true),
  logFilePath: parseEnvVar('LOG_FILE_PATH', './logs/ppoint-service.log'),

  // Cache Configuration
  cacheEnabled: parseEnvBool('CACHE_ENABLED', false),
  cacheTtlSeconds: parseEnvInt('CACHE_TTL_SECONDS', 300), // 5 minutes
  redisUrl: parseEnvVar('REDIS_URL', 'redis://localhost:6379'),

  // Email Configuration
  emailEnabled: parseEnvBool('EMAIL_ENABLED', false),
  smtpHost: parseEnvVar('SMTP_HOST', 'smtp.gmail.com'),
  smtpPort: parseEnvInt('SMTP_PORT', 587),
  smtpUser: parseEnvVar('SMTP_USER', ''),
  smtpPass: parseEnvVar('SMTP_PASS', ''),

  // Security Configuration
  bcryptRounds: parseEnvInt('BCRYPT_ROUNDS', 12),
  corsOrigin: parseEnvVar('CORS_ORIGIN', 'http://localhost:3001'),
  helmetEnabled: parseEnvBool('HELMET_ENABLED', true),
  compressionEnabled: parseEnvBool('COMPRESSION_ENABLED', true),

  // Development Configuration
  debugMode: parseEnvBool('DEBUG_MODE', true),
  mockExternalServices: parseEnvBool('MOCK_EXTERNAL_SERVICES', false),
  seedDatabase: parseEnvBool('SEED_DATABASE', true),

  // Health Check Configuration
  healthCheckEnabled: parseEnvBool('HEALTH_CHECK_ENABLED', true),
  healthCheckDbTimeout: parseEnvInt('HEALTH_CHECK_DB_TIMEOUT', 5000),
  healthCheckServiceTimeout: parseEnvInt('HEALTH_CHECK_SERVICE_TIMEOUT', 3000),

  // Analytics Configuration
  analyticsEnabled: parseEnvBool('ANALYTICS_ENABLED', true),
  leaderboardCacheTtl: parseEnvInt('LEADERBOARD_CACHE_TTL', 3600), // 1 hour
  performanceMetricsEnabled: parseEnvBool('PERFORMANCE_METRICS_ENABLED', true),
};

/**
 * Configuration validation
 */
function validateConfig() {
  const requiredVars = [
    'DATABASE_URL',
    'JWT_SECRET',
    'JWT_REFRESH_SECRET'
  ];

  const missingVars = requiredVars.filter(varName => {
    const value = process.env[varName];
    return !value || value.trim() === '';
  });

  if (missingVars.length > 0) {
    throw new Error(`Missing required environment variables: ${missingVars.join(', ')}`);
  }

  // Validate port range
  if (config.port < 1 || config.port > 65535) {
    throw new Error(`Invalid port number: ${config.port}. Must be between 1 and 65535.`);
  }

  // Validate points system configuration
  if (config.defaultDailyPoints < 0) {
    throw new Error('DEFAULT_DAILY_POINTS must be non-negative');
  }

  if (config.streakMultiplier < 1) {
    throw new Error('STREAK_MULTIPLIER must be >= 1.0');
  }

  // Validate cron schedule format (basic check)
  const cronParts = config.dailyPointsCronSchedule.split(' ');
  if (cronParts.length !== 5) {
    throw new Error('DAILY_POINTS_CRON_SCHEDULE must be a valid cron expression (5 parts)');
  }

  // Validate database URL format (basic check)
  if (!config.databaseUrl.startsWith('postgresql://')) {
    throw new Error('DATABASE_URL must be a valid PostgreSQL connection string');
  }
}

/**
 * Environment-specific configuration
 */
export const isDevelopment = config.nodeEnv === 'development';
export const isProduction = config.nodeEnv === 'production';
export const isTest = config.nodeEnv === 'test';

/**
 * Points system constants
 */
export const POINTS_CONSTANTS = {
  BASE_DAILY_POINTS: 50,
  MIN_DAILY_POINTS: 1,
  MAX_DAILY_POINTS: 1000,
  MIN_TASK_POINTS: 1,
  MAX_TASK_POINTS: 10000,
  DEFAULT_STREAK_MULTIPLIER: 1.2,
  MAX_STREAK_DAYS: 365,
  TRANSACTION_TYPES: {
    EARNED: 'earned',
    SPENT: 'spent',
    BONUS: 'bonus',
    PENALTY: 'penalty',
    DAILY: 'daily',
    ADMIN_ADJUSTMENT: 'admin_adjustment'
  },
  SOURCE_TYPES: {
    TASK: 'task',
    DAILY: 'daily',
    BONUS: 'bonus',
    ADMIN: 'admin',
    EXCHANGE: 'exchange',
    SYSTEM: 'system'
  }
} as const;

/**
 * Task system constants
 */
export const TASK_CONSTANTS = {
  TYPES: {
    GLOBAL: 'global',
    ORGANIZATION: 'organization',
    PERSONAL: 'personal'
  },
  STATUSES: {
    ACTIVE: 'active',
    PAUSED: 'paused',
    COMPLETED: 'completed',
    CANCELLED: 'cancelled'
  },
  USER_TASK_STATUSES: {
    ASSIGNED: 'assigned',
    IN_PROGRESS: 'in_progress',
    COMPLETED: 'completed',
    APPROVED: 'approved',
    REJECTED: 'rejected'
  },
  PRIORITIES: {
    LOW: 1,
    MEDIUM: 2,
    HIGH: 3,
    CRITICAL: 4
  }
} as const;

/**
 * HTTP Status codes
 */
export const HTTP_STATUS = {
  OK: 200,
  CREATED: 201,
  BAD_REQUEST: 400,
  UNAUTHORIZED: 401,
  FORBIDDEN: 403,
  NOT_FOUND: 404,
  CONFLICT: 409,
  UNPROCESSABLE_ENTITY: 422,
  TOO_MANY_REQUESTS: 429,
  INTERNAL_SERVER_ERROR: 500,
  SERVICE_UNAVAILABLE: 503
} as const;

// Validate configuration on module load
try {
  validateConfig();
} catch (error) {
  console.error('❌ Configuration validation failed:', error);
  process.exit(1);
}

export default config;