/**
 * User Service Client
 * 
 * Client for communicating with User Service (Port 7002)
 * Handles RBAC permissions and user profile data
 */

import axios, { AxiosInstance, AxiosResponse } from 'axios';
import { config } from '../config';
import { logger, loggerUtils } from '../utils/logger';

/**
 * User service response interfaces
 */
export interface UserProfile {
  id: string;
  userId: string;
  firstName: string;
  lastName: string;
  email: string;
  organizationId?: string;
  profilePicture?: string;
  bio?: string;
  location?: string;
  website?: string;
  dateOfBirth?: string;
  createdAt: string;
  updatedAt: string;
}

export interface UserRole {
  id: string;
  name: string;
  level: number;
  permissions: string[];
  organizationId?: string;
  isActive: boolean;
}

export interface UserPermissions {
  userId: string;
  organizationId?: string;
  roles: UserRole[];
  permissions: string[];
  level: number;
  isActive: boolean;
}

export interface UserServiceResponse<T> {
  success: boolean;
  data?: T;
  error?: {
    code: string;
    message: string;
  };
  timestamp: string;
}

/**
 * User Service Client class
 */
export class UserServiceClient {
  private client: AxiosInstance;
  private baseURL: string;
  private permissionCache: Map<string, { permissions: UserPermissions; expiry: number }>;
  private cacheTimeout: number;

  constructor() {
    this.baseURL = config.userServiceUrl;
    this.permissionCache = new Map();
    this.cacheTimeout = 5 * 60 * 1000; // 5 minutes

    this.client = axios.create({
      baseURL: this.baseURL,
      timeout: config.healthCheckServiceTimeout,
      headers: {
        'Content-Type': 'application/json',
        'User-Agent': 'P-Point-Service/1.0.0'
      }
    });

    // Request interceptor
    this.client.interceptors.request.use(
      (config) => {
        const startTime = Date.now();
        (config as any).metadata = { startTime };
        return config;
      },
      (error) => {
        loggerUtils.logServiceCall('user-service', 'unknown', 'unknown', undefined, error);
        return Promise.reject(error);
      }
    );

    // Response interceptor
    this.client.interceptors.response.use(
      (response) => {
        const duration = Date.now() - ((response.config as any).metadata?.startTime || 0);
        loggerUtils.logServiceCall(
          'user-service',
          response.config.url || 'unknown',
          response.config.method?.toUpperCase() || 'unknown',
          response.status
        );
        loggerUtils.logPerformance('user_service_call', duration, {
          endpoint: response.config.url,
          method: response.config.method,
          status: response.status
        });
        return response;
      },
      (error) => {
        const duration = Date.now() - (error.config?.metadata?.startTime || 0);
        const status = error.response?.status;
        loggerUtils.logServiceCall(
          'user-service',
          error.config?.url || 'unknown',
          error.config?.method?.toUpperCase() || 'unknown',
          status,
          error
        );
        loggerUtils.logPerformance('user_service_call_failed', duration, {
          endpoint: error.config?.url,
          method: error.config?.method,
          status,
          error: error.message
        });
        return Promise.reject(error);
      }
    );
  }

  /**
   * Get user permissions with caching
   */
  async getUserPermissions(userId: string): Promise<UserPermissions> {
    const cacheKey = `permissions:${userId}`;
    const cached = this.permissionCache.get(cacheKey);

    // Return cached permissions if still valid
    if (cached && cached.expiry > Date.now()) {
      logger.debug('Using cached permissions', { userId });
      return cached.permissions;
    }

    try {
      const response: AxiosResponse<UserServiceResponse<UserPermissions>> = await this.client.get(
        `/${userId}/permissions`
      );

      if (!response.data.success || !response.data.data) {
        throw new Error('Invalid permissions response from user service');
      }

      const permissions = response.data.data;

      // Cache the permissions
      this.permissionCache.set(cacheKey, {
        permissions,
        expiry: Date.now() + this.cacheTimeout
      });

      logger.info('User permissions retrieved', {
        userId,
        level: permissions.level,
        permissionCount: permissions.permissions.length
      });

      return permissions;

    } catch (error) {
      if (axios.isAxiosError(error)) {
        const status = error.response?.status;
        const errorData = error.response?.data;

        if (status === 404) {
          throw new Error('User not found');
        }

        if (status && status >= 500) {
          throw new Error('User service temporarily unavailable');
        }

        throw new Error(errorData?.error?.message || 'Failed to get user permissions');
      }

      throw new Error('Failed to communicate with user service');
    }
  }

  /**
   * Get user profile
   */
  async getUserProfile(userId: string): Promise<UserProfile> {
    try {
      const response: AxiosResponse<UserServiceResponse<UserProfile>> = await this.client.get(
        `/profiles/${userId}`
      );

      if (!response.data.success || !response.data.data) {
        throw new Error('Invalid profile response from user service');
      }

      return response.data.data;

    } catch (error) {
      if (axios.isAxiosError(error)) {
        const status = error.response?.status;
        const errorData = error.response?.data;

        if (status === 404) {
          throw new Error('User profile not found');
        }

        if (status && status >= 500) {
          throw new Error('User service temporarily unavailable');
        }

        throw new Error(errorData?.error?.message || 'Failed to get user profile');
      }

      throw new Error('Failed to communicate with user service');
    }
  }

  /**
   * Update user profile metadata with PPoint summary (non-destructive merge)
   */
  async updateUserPointsSummary(userId: string, summary: {
    totalPoints: number;
    availablePoints: number;
    spentPoints: number;
    pendingPoints: number;
    dailyStreak: number;
  }): Promise<void> {
    try {
      const existing = await this.getUserProfile(userId);
      const existingMetadata = (existing && (existing as any).metadata) || {};

      const mergedMetadata = {
        ...existingMetadata,
        ppointSummary: {
          totalPoints: summary.totalPoints,
          availablePoints: summary.availablePoints,
          spentPoints: summary.spentPoints,
          pendingPoints: summary.pendingPoints,
          dailyStreak: summary.dailyStreak,
          updatedAt: new Date().toISOString()
        }
      };

      await this.client.put(`/profiles/${userId}`, {
        metadata: mergedMetadata
      });
    } catch (error) {
      // Do not block PPoint flow if sync fails
      const message = (error as any)?.response?.data?.error?.message || (error as Error).message;
      logger.warn('Failed to sync PPoint summary to user-service', { userId, error: message });
    }
  }

  /**
   * Check if user has specific permission
   */
  async hasPermission(userId: string, permission: string): Promise<boolean> {
    try {
      const permissions = await this.getUserPermissions(userId);
      return permissions.permissions.includes(permission);
    } catch (error) {
      logger.error('Permission check failed', { userId, permission, error: error instanceof Error ? error.message : 'Unknown error' });
      return false;
    }
  }

  /**
   * Check if user has minimum permission level
   */
  async hasMinimumLevel(userId: string, minimumLevel: number): Promise<boolean> {
    try {
      const permissions = await this.getUserPermissions(userId);
      return permissions.level >= minimumLevel;
    } catch (error) {
      logger.error('Permission level check failed', { userId, minimumLevel, error: error instanceof Error ? error.message : 'Unknown error' });
      return false;
    }
  }

  /**
   * Clear permissions cache for a user
   */
  clearUserCache(userId: string): void {
    const cacheKey = `permissions:${userId}`;
    this.permissionCache.delete(cacheKey);
    logger.debug('User permissions cache cleared', { userId });
  }

  /**
   * Clear all permissions cache
   */
  clearAllCache(): void {
    this.permissionCache.clear();
    logger.info('All permissions cache cleared');
  }

  /**
   * Check if user service is healthy
   */
  async healthCheck(): Promise<boolean> {
    try {
      const response = await this.client.get('/health', {
        timeout: 5000
      });
      
      return response.status === 200 && response.data?.status === 'healthy';
    } catch (error) {
      logger.warn('User service health check failed', { error: error instanceof Error ? error.message : 'Unknown error' });
      return false;
    }
  }

  /**
   * Get service info
   */
  getServiceInfo() {
    return {
      baseURL: this.baseURL,
      name: 'User Service',
      timeout: config.healthCheckServiceTimeout,
      cacheSize: this.permissionCache.size,
      cacheTimeout: this.cacheTimeout
    };
  }
}

// Export singleton instance
export const userServiceClient = new UserServiceClient();
export default userServiceClient;