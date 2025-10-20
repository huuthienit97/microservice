import axios, { AxiosInstance, AxiosResponse } from 'axios';
import { AppError } from '../utils/AppError';

// User Service Response Types
export interface UserProfile {
  id: string;
  userId: string;
  firstName?: string | null;
  lastName?: string | null;
  displayName?: string | null;
  avatarUrl?: string | null;
  bio?: string | null;
  organizationId?: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface UserRole {
  id: string;
  name: string;
  level: number;
  organizationId?: string;
}

export interface UserPermissions {
  userId: string;
  roles: UserRole[];
  level: number;
  canCreate: boolean;
  canRead: boolean;
  canUpdate: boolean;
  canDelete: boolean;
  canPublish: boolean;
  canManageUsers: boolean;
  organizationId?: string;
}

export interface OrganizationInfo {
  id: string;
  name: string;
  slug: string;
  isActive: boolean;
}

export interface ServiceResponse<T> {
  success: boolean;
  message: string;
  data: T;
}

/**
 * User Service Client for Blog Service
 * Handles communication with User Service for authentication and authorization
 */
export class UserServiceClient {
  private client: AxiosInstance;
  private baseURL: string;

  constructor() {
    this.baseURL = process.env.USER_SERVICE_URL || 'http://localhost:7002';
    
    this.client = axios.create({
      baseURL: this.baseURL,
      timeout: 10000, // 10 seconds
      headers: {
        'Content-Type': 'application/json',
        'User-Agent': 'Blog-Service/1.0.0'
      }
    });

    // Request interceptor to add auth headers
    this.client.interceptors.request.use(
      (config) => {
        // Add any default headers or auth tokens if needed
        return config;
      },
      (error) => {
        return Promise.reject(error);
      }
    );

    // Response interceptor for error handling
    this.client.interceptors.response.use(
      (response) => response,
      (error) => {
        if (error.response) {
          // Server responded with error status
          const status = error.response.status;
          const message = error.response.data?.message || 'User service error';
          
          if (status === 401) {
            throw AppError.unauthorized(message);
          } else if (status === 403) {
            throw AppError.forbidden(message);
          } else if (status === 404) {
            throw AppError.notFound(message);
          } else if (status >= 500) {
            throw AppError.internal(`User service error: ${message}`);
          } else {
            throw new AppError(message, status);
          }
        } else if (error.request) {
          // Request made but no response received
          throw AppError.serviceUnavailable('User service is unavailable');
        } else {
          // Something else happened
          throw AppError.internal(`User service communication error: ${error.message}`);
        }
      }
    );
  }

  /**
   * Get user profile by user ID
   */
  async getUserProfile(userId: string, authToken?: string): Promise<UserProfile | null> {
    try {
      const headers = authToken ? { Authorization: `Bearer ${authToken}` } : {};
      
      const response: AxiosResponse<ServiceResponse<UserProfile>> = await this.client.get(
        `/profiles/${userId}`,
        { headers }
      );

      return response.data.success ? response.data.data : null;
    } catch (error) {
      if (error instanceof AppError && error.statusCode === 404) {
        return null; // User not found
      }
      throw error;
    }
  }

  /**
   * Get user permissions and roles
   */
  async getUserPermissions(userId: string, authToken?: string): Promise<UserPermissions | null> {
    try {
      const headers = authToken ? { Authorization: `Bearer ${authToken}` } : {};
      
      const response: AxiosResponse<ServiceResponse<UserPermissions>> = await this.client.get(
        `/${userId}/permissions`,
        { headers }
      );

      return response.data.success ? response.data.data : null;
    } catch (error) {
      if (error instanceof AppError && error.statusCode === 404) {
        return null; // User permissions not found
      }
      throw error;
    }
  }

  /**
   * Get user roles
   */
  async getUserRoles(userId: string, authToken?: string): Promise<UserRole[]> {
    try {
      const headers = authToken ? { Authorization: `Bearer ${authToken}` } : {};
      
      const response: AxiosResponse<ServiceResponse<UserRole[]>> = await this.client.get(
        `/${userId}/roles`,
        { headers }
      );

      return response.data.success ? response.data.data : [];
    } catch (error) {
      if (error instanceof AppError && error.statusCode === 404) {
        return []; // No roles found
      }
      throw error;
    }
  }

  /**
   * Check if user is member of organization
   */
  async isOrganizationMember(userId: string, organizationId: string, authToken?: string): Promise<boolean> {
    try {
      const profile = await this.getUserProfile(userId, authToken);
      return profile?.organizationId === organizationId;
    } catch (error) {
      console.warn(`Failed to check organization membership: ${error instanceof Error ? error.message : 'Unknown error'}`);
      return false;
    }
  }

  /**
   * Get organization information
   */
  async getOrganization(organizationId: string, authToken?: string): Promise<OrganizationInfo | null> {
    try {
      const headers = authToken ? { Authorization: `Bearer ${authToken}` } : {};
      
      const response: AxiosResponse<ServiceResponse<OrganizationInfo>> = await this.client.get(
        `/organizations/${organizationId}`,
        { headers }
      );

      return response.data.success ? response.data.data : null;
    } catch (error) {
      if (error instanceof AppError && error.statusCode === 404) {
        return null; // Organization not found
      }
      throw error;
    }
  }

  /**
   * Validate user has minimum permission level
   */
  async validateUserPermissionLevel(
    userId: string, 
    requiredLevel: number, 
    authToken?: string
  ): Promise<boolean> {
    try {
      const permissions = await this.getUserPermissions(userId, authToken);
      return permissions ? permissions.level >= requiredLevel : false;
    } catch (error) {
      console.warn(`Failed to validate permission level: ${error instanceof Error ? error.message : 'Unknown error'}`);
      return false;
    }
  }

  /**
   * Check if user has specific role
   */
  async userHasRole(userId: string, roleName: string, authToken?: string): Promise<boolean> {
    try {
      const roles = await this.getUserRoles(userId, authToken);
      return roles.some(role => role.name === roleName);
    } catch (error) {
      console.warn(`Failed to check user role: ${error instanceof Error ? error.message : 'Unknown error'}`);
      return false;
    }
  }

  /**
   * Get multiple user profiles (batch operation)
   */
  async getUserProfiles(userIds: string[], authToken?: string): Promise<UserProfile[]> {
    try {
      const headers = authToken ? { Authorization: `Bearer ${authToken}` } : {};

      const response: AxiosResponse<ServiceResponse<UserProfile[]>> = await axios.post(
        `${this.baseURL}/api/profiles/batch`,
        { userIds },
        { headers, timeout: 10000 }
      );

      return response.data.success ? response.data.data : [];
    } catch (error) {
      console.error('❌ UserServiceClient.getUserProfiles: Failed to get user profiles batch:', error);
      return [];
    }
  }

  /**
   * Health check for User Service
   */
  async healthCheck(): Promise<boolean> {
    try {
      const response = await this.client.get('/health', { timeout: 5000 });
      return response.status === 200;
    } catch (error) {
      return false;
    }
  }

  /**
   * Get service information
   */
  getServiceInfo(): { baseURL: string; timeout: number } {
    return {
      baseURL: this.baseURL,
      timeout: this.client.defaults.timeout || 10000
    };
  }
}

// Singleton instance
let userServiceClient: UserServiceClient | null = null;

/**
 * Get User Service Client instance (singleton)
 */
export function getUserServiceClient(): UserServiceClient {
  if (!userServiceClient) {
    userServiceClient = new UserServiceClient();
  }
  return userServiceClient;
}

/**
 * Helper function to extract auth token from request
 */
export function extractAuthToken(authHeader?: string): string | undefined {
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return undefined;
  }
  return authHeader.substring(7);
}

export default {
  UserServiceClient,
  getUserServiceClient,
  extractAuthToken
};