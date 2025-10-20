// ============================================================================
// USER SERVICE CONFIGURATION
// ============================================================================

import dotenv from 'dotenv';
import path from 'path';

// Load environment variables from specific .env file
// When running from npm workspace, we need absolute path to user-service .env
const envPath = path.resolve(__dirname, '../../.env');
console.log('🔍 Loading .env from:', envPath);
const result = dotenv.config({ path: envPath });
if (result.error) {
  console.error('❌ Failed to load .env:', result.error);
} else {
  console.log('✅ Loaded .env successfully');
  console.log('🔍 DATABASE_URL preview:', process.env.DATABASE_URL?.substring(0, 50) + '...');
}

// ============================================================================
// TYPE DEFINITIONS
// ============================================================================

interface ServiceConfig {
  name: string;
  port: number;
  host: string;
  environment: 'development' | 'staging' | 'production';
  database: {
    host: string;
    port: number;
    database: string;
    username: string;
    password: string;
    endpoint: string;
    branch: string;
    region: string;
    ssl: boolean;
    maxConnections: number;
    connectionTimeout: number;
    autoScaling: {
      minCU: number;
      maxCU: number;
    };
  };
  redis: {
    host: string;
    port: number;
    password?: string;
    db: number;
  };
  jwt: {
    secret: string;
    expiresIn: string;
    refreshExpiresIn: string;
  };
  cors: {
    origin: string[];
    credentials: boolean;
  };
  rateLimit: {
    windowMs: number;
    max: number;
  };
  services: {
    authService: string;
    storageService: string;
  };
}

// ============================================================================
// ENVIRONMENT VALIDATION
// ============================================================================

const requiredEnvVars = [
  'DATABASE_URL',
  'JWT_SECRET'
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
  name: 'user-service', // Force User Service name
  port: 7002, // Force User Service to port 7002
  host: process.env.HOST || 'localhost',
  environment: (process.env.NODE_ENV as 'development' | 'staging' | 'production') || 'development',
  
  database: {
    host: process.env.DB_HOST || 'localhost',
    port: parseInt(process.env.DB_PORT || '5432', 10),
    database: process.env.DB_NAME || 'usersdb',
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
    db: parseInt(process.env.REDIS_DB || '1', 10)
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
  },

  services: {
    authService: process.env.AUTH_SERVICE_URL || 'https://auth.app.nextvisions.ai' || 'http://localhost:7001',
    storageService: process.env.STORAGE_SERVICE_URL || 'https://storage.app.nextvisions.ai' || 'http://localhost:7003'
  }
};

// ============================================================================
// USER SERVICE SPECIFIC CONFIGURATIONS
// ============================================================================

export const userConfig = {
  bcryptSaltRounds: parseInt(process.env.BCRYPT_SALT_ROUNDS || '12', 10),
  maxUsersPerPage: parseInt(process.env.MAX_USERS_PER_PAGE || '50', 10),
  userProfileCacheTtl: parseInt(process.env.USER_PROFILE_CACHE_TTL || '300', 10), // 5 minutes
  userSearchCacheTtl: parseInt(process.env.USER_SEARCH_CACHE_TTL || '180', 10), // 3 minutes
  allowedAvatarTypes: (process.env.UPLOAD_ALLOWED_TYPES || 'image/jpeg,image/png,image/gif,image/webp').split(','),
  maxAvatarSize: parseInt(process.env.AVATAR_MAX_SIZE || '2097152', 10), // 2MB
  maxUploadSize: parseInt(process.env.UPLOAD_MAX_SIZE || '5242880', 10), // 5MB
  // Inter-service communication
  serviceToken: process.env.SERVICE_TOKEN || 'default-service-token-change-in-production'
};

// ============================================================================
// VALIDATION FUNCTIONS
// ============================================================================

export function validateConfig(): void {
  const errors: string[] = [];

  // Validate JWT secret
  if (config.jwt.secret.length < 32) {
    errors.push('JWT_SECRET must be at least 32 characters long');
  }

  // Validate database URL
  if (!config.database.endpoint.startsWith('postgresql://')) {
    errors.push('DATABASE_URL must be a valid PostgreSQL connection string');
  }

  // Validate port ranges
  if (config.port < 1024 || config.port > 65535) {
    errors.push('PORT must be between 1024 and 65535');
  }

  if (errors.length > 0) {
    throw new Error(`Configuration validation failed:\n${errors.join('\n')}`);
  }
}

export function getServiceInfo() {
  return {
    name: config.name,
    version: process.env.npm_package_version || '1.0.0',
    environment: config.environment,
    port: config.port,
    host: config.host
  };
}

// Export service URLs for convenience
export const storageServiceUrl = config.services.storageService;
export const authServiceUrl = config.services.authService; 