// ============================================================================
// AUTH SERVICE CONFIGURATION
// ============================================================================

import dotenv from 'dotenv';
import { ServiceConfig, NeonDBConfig } from '@microservice/shared';

// Load environment variables
dotenv.config();

// ============================================================================
// ENVIRONMENT VALIDATION
// ============================================================================

const requiredEnvVars = [
  'DATABASE_URL',
  'JWT_SECRET',
  'JWT_REFRESH_SECRET'
];

for (const envVar of requiredEnvVars) {
  if (!process.env[envVar]) {
    throw new Error(`Missing required environment variable: ${envVar}`);
  }
}

// ============================================================================
// SERVICE CONFIGURATION
// ============================================================================

export const config: ServiceConfig = {
  name: 'auth-service', // Force Auth Service name
  port: 7001, // Force Auth Service to port 7001
  host: process.env.HOST || 'localhost',
  environment: (process.env.NODE_ENV as 'development' | 'staging' | 'production') || 'development',
  
  database: {
    host: process.env.DB_HOST || 'localhost',
    port: parseInt(process.env.DB_PORT || '5432', 10),
    database: process.env.DB_NAME || 'auth_db',
    username: process.env.DB_USER || 'postgres',
    password: process.env.DB_PASSWORD || 'password',
    endpoint: process.env.DATABASE_URL!,
    branch: process.env.NEON_BRANCH || 'main',
    region: process.env.NEON_REGION || 'us-east-1',
    ssl: true,
    maxConnections: parseInt(process.env.MAX_DB_CONNECTIONS || '20', 10),
    connectionTimeout: parseInt(process.env.DB_CONNECTION_TIMEOUT || '30000', 10),
    autoScaling: {
      minCU: 0.25,
      maxCU: 4
    }
  },

  redis: {
    host: process.env.REDIS_HOST || 'localhost',
    port: parseInt(process.env.REDIS_PORT || '6379', 10),
    password: process.env.REDIS_PASSWORD || undefined,
    db: parseInt(process.env.REDIS_DB || '0', 10)
  },

  jwt: {
    secret: process.env.JWT_SECRET!,
    expiresIn: process.env.JWT_EXPIRES_IN || '15m',
    refreshExpiresIn: process.env.JWT_REFRESH_EXPIRES_IN || '7d'
  },

  cors: {
    origin: process.env.CORS_ORIGIN?.split(',') || ['https://app.nextvisions.ai'] || ['http://localhost:3001'],
    credentials: process.env.CORS_CREDENTIALS === 'true'
  },

  rateLimit: {
    windowMs: parseInt(process.env.RATE_LIMIT_WINDOW_MS || '900', 10), // 15 minutes
    max: parseInt(process.env.RATE_LIMIT_MAX_REQUESTS || '1000000', 10)
  }
};

// ============================================================================
// ADDITIONAL CONFIGURATIONS
// ============================================================================

export const authConfig = {
  bcryptSaltRounds: parseInt(process.env.BCRYPT_SALT_ROUNDS || '12', 10),
  passwordResetExpiresHours: parseInt(process.env.PASSWORD_RESET_EXPIRES_HOURS || '1', 10),
  emailVerificationExpiresHours: parseInt(process.env.EMAIL_VERIFICATION_EXPIRES_HOURS || '24', 10),
  jwtRefreshSecret: process.env.JWT_REFRESH_SECRET!,
  maxLoginAttempts: parseInt(process.env.MAX_LOGIN_ATTEMPTS || '5', 10),
  lockoutDurationMinutes: parseInt(process.env.LOCKOUT_DURATION_MINUTES || '15', 10),
  // Inter-service communication
  userServiceUrl: process.env.USER_SERVICE_URL || 'https://users.app.nextvisions.ai' || 'http://localhost:7002',
  serviceToken: process.env.SERVICE_TOKEN || 'default-service-token-change-in-production',
  ppointServiceUrl: process.env.PPOINT_SERVICE_URL || 'http://localhost:7009'
};

export const emailConfig = {
  smtp: {
    host: process.env.SMTP_HOST || 'smtp.gmail.com',
    port: parseInt(process.env.SMTP_PORT || '587', 10),
    secure: process.env.SMTP_SECURE === 'true',
    auth: {
      user: process.env.SMTP_USER || '',
      pass: process.env.SMTP_PASS || ''
    }
  },
  from: {
    email: process.env.FROM_EMAIL || 'noreply@company.com',
    name: process.env.FROM_NAME || 'Company'
  }
};

export const cacheConfig = {
  ttl: parseInt(process.env.CACHE_TTL_SECONDS || '3600', 10), // 1 hour
  permissionCacheTtl: parseInt(process.env.PERMISSION_CACHE_TTL || '300', 10), // 5 minutes
  roleCacheTtl: parseInt(process.env.ROLE_CACHE_TTL || '600', 10), // 10 minutes
  sessionCacheTtl: parseInt(process.env.SESSION_CACHE_TTL || '1800', 10) // 30 minutes
};

export const logConfig = {
  level: process.env.LOG_LEVEL || 'info',
  file: process.env.LOG_FILE || 'logs/auth-service.log',
  maxFiles: parseInt(process.env.LOG_MAX_FILES || '5', 10),
  maxSize: process.env.LOG_MAX_SIZE || '10m'
};

// ============================================================================
// NEONDB SPECIFIC CONFIGURATION
// ============================================================================

export const neonConfig = {
  databaseUrl: process.env.DATABASE_URL!,
  directUrl: process.env.DIRECT_URL || process.env.DATABASE_URL!,
  branch: process.env.NEON_BRANCH || 'main',
  region: process.env.NEON_REGION || 'us-east-1',
  pooling: {
    enabled: true,
    maxConnections: parseInt(process.env.NEON_MAX_CONNECTIONS || '20', 10),
    connectionTimeout: parseInt(process.env.NEON_CONNECTION_TIMEOUT || '30000', 10),
    idleTimeout: parseInt(process.env.NEON_IDLE_TIMEOUT || '600000', 10) // 10 minutes
  },
  ssl: {
    rejectUnauthorized: process.env.NODE_ENV === 'production'
  }
};

// ============================================================================
// RBAC CONFIGURATION
// ============================================================================

export const rbacConfig = {
  permissionCacheEnabled: process.env.PERMISSION_CACHE_ENABLED !== 'false',
  permissionCacheTtl: parseInt(process.env.PERMISSION_CACHE_TTL || '300', 10), // 5 minutes
  roleCacheEnabled: process.env.ROLE_CACHE_ENABLED !== 'false',
  roleCacheTtl: parseInt(process.env.ROLE_CACHE_TTL || '600', 10), // 10 minutes
  maxRoleHierarchyDepth: parseInt(process.env.MAX_ROLE_HIERARCHY_DEPTH || '10', 10),
  defaultRoleLevel: parseInt(process.env.DEFAULT_ROLE_LEVEL || '10', 10), // Basic member
  systemRoleMinLevel: parseInt(process.env.SYSTEM_ROLE_MIN_LEVEL || '90', 10),
  adminRoleMinLevel: parseInt(process.env.ADMIN_ROLE_MIN_LEVEL || '80', 10),
  managerRoleMinLevel: parseInt(process.env.MANAGER_ROLE_MIN_LEVEL || '60', 10)
};

// ============================================================================
// PERFORMANCE CONFIGURATION
// ============================================================================

export const performanceConfig = {
  enableQueryLogging: process.env.ENABLE_QUERY_LOGGING === 'true',
  slowQueryThreshold: parseInt(process.env.SLOW_QUERY_THRESHOLD || '1000', 10), // 1 second
  enableMetrics: process.env.ENABLE_METRICS !== 'false',
  metricsPort: parseInt(process.env.METRICS_PORT || '9090', 10),
  enableHealthCheck: process.env.ENABLE_HEALTH_CHECK !== 'false',
  healthCheckInterval: parseInt(process.env.HEALTH_CHECK_INTERVAL || '30000', 10) // 30 seconds
};

// ============================================================================
// VALIDATION FUNCTIONS
// ============================================================================

export function validateConfig(): void {
  const errors: string[] = [];

  // Validate JWT secrets
  if (config.jwt.secret.length < 32) {
    errors.push('JWT_SECRET must be at least 32 characters long');
  }

  if (authConfig.jwtRefreshSecret.length < 32) {
    errors.push('JWT_REFRESH_SECRET must be at least 32 characters long');
  }

  // Validate database URL
  if (!config.database.endpoint.startsWith('postgresql://')) {
    errors.push('DATABASE_URL must be a valid PostgreSQL connection string');
  }

  // Validate port ranges
  if (config.port < 1024 || config.port > 65535) {
    errors.push('PORT must be between 1024 and 65535');
  }

  // Validate bcrypt salt rounds
  if (authConfig.bcryptSaltRounds < 10 || authConfig.bcryptSaltRounds > 15) {
    errors.push('BCRYPT_SALT_ROUNDS must be between 10 and 15');
  }

  if (errors.length > 0) {
    throw new Error(`Configuration validation failed:\n${errors.join('\n')}`);
  }
}

// ============================================================================
// EXPORT CONFIGURATION
// ============================================================================

export default {
  config,
  authConfig,
  emailConfig,
  cacheConfig,
  logConfig,
  neonConfig,
  rbacConfig,
  performanceConfig,
  validateConfig
}; 