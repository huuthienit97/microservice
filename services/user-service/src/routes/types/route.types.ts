// ============================================================================
// ROUTE TYPES - TypeScript interfaces for routes
// ============================================================================

import { Request, Response, NextFunction } from 'express';

// ============================================================================
// REQUEST PARAMETER TYPES
// ============================================================================

export interface RouteParams {
  userId?: string;
  roleId?: string;
  permissionId?: string;
  organizationId?: string;
  teamId?: string;
}

export interface PaginationQuery {
  limit?: number;
  offset?: number;
  search?: string;
}

export interface RoleFilterQuery {
  organizationId?: string;
  teamId?: string;
}

export interface PermissionFilterQuery {
  category?: string;
  organizationId?: string;
}

// ============================================================================
// REQUEST BODY TYPES
// ============================================================================

export interface CreateUserProfileRequest {
  userId: string;
  firstName?: string;
  lastName?: string;
  displayName?: string;
  email?: string;
  phone?: string;
  dateOfBirth?: string;
  address?: string;
  city?: string;
  country?: string;
  timezone?: string;
  language?: string;
  preferences?: Record<string, any>;
  avatar?: string;
  bio?: string;
  organizationId?: string;
}

export interface UpdateUserProfileRequest {
  firstName?: string;
  lastName?: string;
  displayName?: string;
  bio?: string;
  phone?: string;
  dateOfBirth?: string;
  address?: string;
  city?: string;
  country?: string;
  timezone?: string;
  language?: string;
  preferences?: Record<string, any>;
  avatar?: string;
}

export interface AssignRoleRequest {
  userId: string;
  roleId: string;
  organizationId?: string;
  teamId?: string;
}

export interface SyncOrganizationRequest {
  organizationId: string;
  name: string;
  slug: string;
  description?: string;
  subscription?: 'free' | 'basic' | 'premium' | 'enterprise';
}

export interface CreateRoleRequest {
  name: string;
  description?: string;
  level: number;
  organizationId?: string;
  permissions?: string[];
}

export interface UpdateRoleRequest {
  name?: string;
  description?: string;
  level?: number;
  permissions?: string[];
}

export interface CreatePermissionRequest {
  name: string;
  resource: string;
  action: string;
  category: string;
  description?: string;
}

export interface UpdatePermissionRequest {
  name?: string;
  resource?: string;
  action?: string;
  category?: string;
  description?: string;
}

export interface UpdateUserStatusRequest {
  isActive: boolean;
}

// ============================================================================
// RESPONSE TYPES
// ============================================================================

export interface ApiResponse<T = any> {
  success: boolean;
  data?: T;
  message?: string;
  error?: {
    code: string;
    message: string;
    details?: any;
  };
}

export interface PaginationMeta {
  total: number;
  limit: number;
  offset: number;
  hasMore: boolean;
}

export interface PaginatedResponse<T = any> {
  success: boolean;
  data: {
    items: T[];
    pagination: PaginationMeta;
  };
}

export interface HealthResponse {
  status: 'healthy' | 'unhealthy';
  timestamp: string;
  uptime: number;
  version: string;
  environment: string;
}

export interface UserProfileResponse {
  id: string;
  userId: string;
  firstName?: string;
  lastName?: string;
  displayName?: string;
  email?: string;
  phone?: string;
  dateOfBirth?: string;
  address?: string;
  city?: string;
  country?: string;
  timezone?: string;
  language?: string;
  preferences?: Record<string, any>;
  avatar?: string;
  bio?: string;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface RoleResponse {
  id: string;
  name: string;
  description?: string;
  level: number;
  organizationId?: string;
  createdAt: string;
  updatedAt: string;
}

export interface PermissionResponse {
  id: string;
  name: string;
  resource: string;
  action: string;
  category: string;
  description?: string;
  createdAt: string;
  updatedAt: string;
}

export interface UserRoleResponse {
  role: RoleResponse;
  permissions: string[];
  context: {
    organizationId?: string;
    teamId?: string;
  };
}

export interface UserPermissionsResponse {
  permissions: string[];
  cached: boolean;
  lastUpdated: string;
}

export interface OrganizationResponse {
  id: string;
  organizationId: string;
  name: string;
  slug: string;
  description?: string;
  subscription: string;
  createdAt: string;
  updatedAt: string;
}

// ============================================================================
// MIDDLEWARE TYPES
// ============================================================================

export interface AuthenticatedRequest extends Request {
  user?: {
    id: string;
    email: string;
    username: string;
    organizationId?: string;
    roles: string[];
    permissions: string[];
  };
}

export type RouteHandler = (
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
) => Promise<void> | void;

export type ValidationMiddleware = (
  req: Request,
  res: Response,
  next: NextFunction
) => Promise<void> | void;

// ============================================================================
// VALIDATION SCHEMA TYPES
// ============================================================================

export interface ValidationSchema {
  params?: Record<string, any>;
  query?: Record<string, any>;
  body?: Record<string, any>;
}

export interface SwaggerPathConfig {
  method: 'get' | 'post' | 'put' | 'delete' | 'patch';
  path: string;
  summary: string;
  tags: string[];
  security?: string[];
  parameters?: SwaggerParameter[];
  requestBody?: SwaggerRequestBody;
  responses: Record<string, SwaggerResponse>;
}

export interface SwaggerParameter {
  in: 'path' | 'query' | 'header';
  name: string;
  required?: boolean;
  schema: any;
  description?: string;
  example?: any;
}

export interface SwaggerRequestBody {
  required?: boolean;
  content: {
    'application/json': {
      schema: any;
    };
  };
}

export interface SwaggerResponse {
  description: string;
  content?: {
    'application/json': {
      schema: any;
    };
  };
}

// ============================================================================
// ROUTE MODULE TYPES
// ============================================================================

export interface RouteModule {
  path: string;
  router: any;
  middleware?: ValidationMiddleware[];
}

export interface RouteModuleConfig {
  basePath?: string;
  middleware?: ValidationMiddleware[];
  enableSwagger?: boolean;
  enableAuth?: boolean;
} 