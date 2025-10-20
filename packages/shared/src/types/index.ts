// ============================================================================
// SHARED TYPES FOR MICROSERVICE SYSTEM
// ============================================================================

// Base Types
export interface BaseEntity {
  id: string;
  createdAt: Date;
  updatedAt: Date;
  deletedAt?: Date;
}

// User Types
export interface User extends BaseEntity {
  email: string;
  username: string;
  firstName: string;
  lastName: string;
  avatar?: string;
  isActive: boolean;
  isVerified: boolean;
  lastLoginAt?: Date;
  organizationId?: string;
  roles?: string[];
  permissions?: string[];
}

// Organization Types
export interface Organization extends BaseEntity {
  name: string;
  slug: string;
  description?: string;
  logo?: string;
  settings: OrganizationSettings;
  subscription: SubscriptionPlan;
  isActive: boolean;
}

export interface OrganizationSettings {
  allowInvitations: boolean;
  requireApproval: boolean;
  maxUsers: number;
  features: string[];
}

export enum SubscriptionPlan {
  FREE = 'free',
  BASIC = 'basic',
  PREMIUM = 'premium',
  ENTERPRISE = 'enterprise'
}

// Team Types
export interface Team extends BaseEntity {
  name: string;
  description?: string;
  organizationId: string;
  parentTeamId?: string;
  level: number;
  isActive: boolean;
}

// Role & Permission Types
export interface Role extends BaseEntity {
  name: string;
  description?: string;
  level: number; // 0-100 hierarchy
  organizationId?: string;
  isSystem: boolean;
  isCustom: boolean;
  permissions: Permission[];
}

export interface Permission extends BaseEntity {
  name: string;
  resource: string;
  action: string;
  conditions?: PermissionCondition[];
  category: PermissionCategory;
}

export interface PermissionCondition {
  type: 'owner' | 'team' | 'time' | 'location' | 'custom';
  value: any;
}

export enum PermissionCategory {
  USER_MANAGEMENT = 'user_management',
  ORGANIZATION = 'organization',
  TEAM = 'team',
  CONTENT = 'content',
  ANALYTICS = 'analytics',
  BILLING = 'billing',
  SYSTEM = 'system'
}

// User Role Assignment
export interface UserRole extends BaseEntity {
  userId: string;
  roleId: string;
  organizationId?: string;
  teamId?: string;
  assignedBy: string;
  expiresAt?: Date;
  isActive: boolean;
}

// Authentication Types
export interface AuthTokens {
  accessToken: string;
  refreshToken: string;
  expiresIn: number;
}

export interface JWTPayload {
  userId: string;
  email: string;
  organizationId?: string;
  roles: string[];
  permissions: string[];
  iat: number;
  exp: number;
}

// API Response Types
export interface ApiResponse<T = any> {
  success: boolean;
  data?: T;
  message?: string;
  error?: ApiError;
  meta?: ResponseMeta;
}

export interface ApiError {
  code: string;
  message: string;
  details?: any;
  stack?: string;
}

export interface ResponseMeta {
  page?: number;
  limit?: number;
  total?: number;
  totalPages?: number;
}

// Request Types
export interface PaginationQuery {
  page?: number;
  limit?: number;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
}

export interface FilterQuery {
  search?: string;
  status?: string;
  organizationId?: string;
  teamId?: string;
  [key: string]: any;
}

// Auth Request Types
export interface LoginRequest {
  email: string;
  password: string;
  organizationSlug?: string;
}

export interface RegisterRequest {
  email: string;
  password: string;
  firstName: string;
  lastName: string;
  username: string;
  organizationName?: string;
}

export interface RefreshTokenRequest {
  refreshToken: string;
}

// Organization Request Types
export interface CreateOrganizationRequest {
  name: string;
  description?: string;
  plan: SubscriptionPlan;
}

export interface InviteUserRequest {
  email: string;
  roleId: string;
  teamIds?: string[];
  message?: string;
}

// Permission Check Types
export interface PermissionCheckRequest {
  userId: string;
  resource: string;
  action: string;
  organizationId?: string;
  teamId?: string;
  resourceId?: string;
}

export interface BulkPermissionCheckRequest {
  userId: string;
  permissions: Array<{
    resource: string;
    action: string;
    resourceId?: string;
  }>;
  organizationId?: string;
  teamId?: string;
}

// System Role Levels
export enum SystemRoleLevel {
  SUPER_ADMIN = 100,
  SYSTEM_ADMIN = 95,
  ORG_ADMIN = 85,
  SALES_MANAGER = 75,
  BOOKING_MANAGER = 70,
  POST_MANAGER = 65,
  TEAM_LEAD = 55,
  PLATINUM_MEMBER = 40,
  VIP_MEMBER = 30,
  GOLD_MEMBER = 20,
  BASIC_MEMBER = 10,
  GUEST = 0
}

// Database Connection Types
export interface DatabaseConfig {
  host: string;
  port: number;
  database: string;
  username: string;
  password: string;
  ssl?: boolean;
  maxConnections?: number;
  connectionTimeout?: number;
}

// NeonDB Specific Types
export interface NeonDBConfig extends DatabaseConfig {
  endpoint: string;
  branch?: string;
  region?: string;
  autoScaling?: {
    minCU: number;
    maxCU: number;
  };
}

// Service Configuration
export interface ServiceConfig {
  name: string;
  port: number;
  host: string;
  environment: 'development' | 'staging' | 'production';
  database: NeonDBConfig;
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
}

// Event Types for Microservice Communication
export interface ServiceEvent {
  type: string;
  payload: any;
  timestamp: Date;
  source: string;
  correlationId: string;
}

export interface UserCreatedEvent extends ServiceEvent {
  type: 'user.created';
  payload: {
    userId: string;
    email: string;
    organizationId?: string;
  };
}

export interface RoleAssignedEvent extends ServiceEvent {
  type: 'role.assigned';
  payload: {
    userId: string;
    roleId: string;
    organizationId?: string;
    assignedBy: string;
  };
}

export interface OrganizationCreatedEvent extends ServiceEvent {
  type: 'organization.created';
  payload: {
    organizationId: string;
    name: string;
    ownerId: string;
  };
} 