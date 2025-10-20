// Environment variables are loaded in src/index.ts before this config is imported

// Validate required environment variables
const requiredEnvVars = [
  'DATABASE_URL',
  'JWT_SECRET',
  'AUTH_SERVICE_URL',
  'USER_SERVICE_URL',
  'STORAGE_SERVICE_URL'
];

for (const envVar of requiredEnvVars) {
  if (!process.env[envVar]) {
    throw new Error(`Missing required environment variable: ${envVar}`);
  }
}

// Server configuration
export const serverConfig = {
  port: parseInt(process.env.PORT || '7004'),
  nodeEnv: process.env.NODE_ENV || 'development',
  apiVersion: process.env.API_VERSION || 'v1',
  requestTimeout: parseInt(process.env.REQUEST_TIMEOUT || '30000'),
  enableCompression: process.env.ENABLE_COMPRESSION === 'true',
} as const;

// Database configuration
export const databaseConfig = {
  url: process.env.DATABASE_URL!,
  poolSize: parseInt(process.env.DB_POOL_SIZE || '10'),
  connectionTimeout: parseInt(process.env.DB_CONNECTION_TIMEOUT || '60000'),
  queryTimeout: parseInt(process.env.DB_QUERY_TIMEOUT || '30000'),
} as const;

// Service URLs for inter-service communication
export const serviceConfig = {
  authService: process.env.AUTH_SERVICE_URL!,
  userService: process.env.USER_SERVICE_URL!,
  storageService: process.env.STORAGE_SERVICE_URL!,
} as const;

// JWT configuration
export const jwtConfig = {
  secret: process.env.JWT_SECRET!,
  expiresIn: process.env.JWT_EXPIRES_IN || '24h',
} as const;

// Redis configuration (optional)
export const redisConfig = {
  url: process.env.REDIS_URL,
  ttl: parseInt(process.env.REDIS_TTL || '3600'),
  enabled: Boolean(process.env.REDIS_URL),
} as const;

// Swagger/API Documentation configuration
export const swaggerConfig = {
  enabled: process.env.SWAGGER_ENABLED === 'true',
  path: process.env.SWAGGER_PATH || '/api-docs',
} as const;

// File upload configuration
export const uploadConfig = {
  maxFileSize: parseInt(process.env.MAX_FILE_SIZE || '10485760'), // 10MB
  allowedFileTypes: (process.env.ALLOWED_FILE_TYPES || 'jpg,jpeg,png,gif,webp,mp4,avi,mov,pdf,doc,docx').split(','),
} as const;

// SEO configuration
export const seoConfig = {
  frontendUrl: process.env.FRONTEND_URL || 'http://localhost:3001',
  cdnUrl: process.env.CDN_URL,
  sitemapEnabled: process.env.SITEMAP_ENABLED === 'true',
} as const;

// Analytics configuration
export const analyticsConfig = {
  enabled: process.env.ANALYTICS_ENABLED === 'true',
  batchSize: parseInt(process.env.ANALYTICS_BATCH_SIZE || '100'),
  flushInterval: parseInt(process.env.ANALYTICS_FLUSH_INTERVAL || '60000'),
} as const;

// Security configuration
export const securityConfig = {
  rateLimitWindow: parseInt(process.env.RATE_LIMIT_WINDOW || '15'), // minutes
  rateLimitMaxRequests: parseInt(process.env.RATE_LIMIT_MAX_REQUESTS || '1000'),
  corsOrigin: process.env.CORS_ORIGIN || ['https://app.nextvisions.ai'] || 'http://localhost:3001',
} as const;

// Logging configuration
export const loggingConfig = {
  level: process.env.LOG_LEVEL || 'info',
  format: process.env.LOG_FORMAT || 'combined',
} as const;

// Email configuration
export const emailConfig = {
  smtpHost: process.env.SMTP_HOST,
  smtpPort: parseInt(process.env.SMTP_PORT || '587'),
  smtpUser: process.env.SMTP_USER,
  smtpPass: process.env.SMTP_PASS,
  enabled: Boolean(process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS),
} as const;

// Feature flags
export const featureFlags = {
  enableComments: process.env.ENABLE_COMMENTS === 'true',
  enableAnalytics: process.env.ENABLE_ANALYTICS === 'true',
  enableSeoTools: process.env.ENABLE_SEO_TOOLS === 'true',
  enableMediaProcessing: process.env.ENABLE_MEDIA_PROCESSING === 'true',
  enableElasticsearch: process.env.ENABLE_ELASTICSEARCH === 'true',
} as const;

// Blog service specific configuration
export const blogConfig = {
  defaultPageSize: 10,
  maxPageSize: 50,
  maxTitleLength: 255,
  maxExcerptLength: 500,
  maxContentLength: 100000,
  minReadingTime: 1,
  maxReadingTime: 60,
  wordsPerMinute: 200,
  enableVersioning: true,
  enableScheduling: true,
  enableAutoSave: true,
  autoSaveInterval: 30000, // 30 seconds
} as const;

// Comment system configuration
export const commentConfig = {
  enabled: featureFlags.enableComments,
  moderationRequired: true,
  maxDepth: 3,
  maxLength: 1000,
  enableLikes: true,
  enableReplies: true,
} as const;

// Search configuration
export const searchConfig = {
  enabled: true,
  maxResults: 100,
  suggestionLimit: 10,
  enableAutoComplete: true,
  minQueryLength: 2,
  highlightResults: true,
} as const;

// Cache configuration
export const cacheConfig = {
  enabled: redisConfig.enabled,
  ttl: {
    blogs: 3600, // 1 hour
    categories: 7200, // 2 hours
    tags: 7200, // 2 hours
    analytics: 1800, // 30 minutes
    settings: 3600, // 1 hour
  },
  keyPrefix: 'blog-service:',
} as const;

// Export all configurations
export const config = {
  server: serverConfig,
  database: databaseConfig,
  services: serviceConfig,
  jwt: jwtConfig,
  redis: redisConfig,
  swagger: swaggerConfig,
  upload: uploadConfig,
  seo: seoConfig,
  analytics: analyticsConfig,
  security: securityConfig,
  logging: loggingConfig,
  email: emailConfig,
  features: featureFlags,
  blog: blogConfig,
  comment: commentConfig,
  search: searchConfig,
  cache: cacheConfig,
} as const;

export default config;