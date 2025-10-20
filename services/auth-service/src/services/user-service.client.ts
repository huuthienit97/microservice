// ============================================================================
// USER SERVICE CLIENT - Inter-Service Communication
// ============================================================================

import axios, { AxiosInstance } from 'axios';
import { authConfig } from '../config';

export interface UserProfile {
  id: string;
  userId: string;
  firstName?: string;
  lastName?: string;
  displayName?: string;
  organizationId?: string;
}

export interface Role {
  id: string;
  name: string;
  level: number;
  organizationId?: string;
}

export interface Permission {
  id: string;
  name: string;
  resource: string;
  action: string;
}

export interface CreateUserProfileRequest {
  userId: string;
  firstName?: string;
  lastName?: string;
  organizationId?: string;
}

export interface AssignRoleRequest {
  userId: string;
  roleId: string;
  organizationId?: string;
  assignedBy: string;
}

export class UserServiceClient {
  private client: AxiosInstance;

  constructor() {
    this.client = axios.create({
      baseURL: authConfig.userServiceUrl || 'http://localhost:7002',
      timeout: 30000,
      headers: {
        'Content-Type': 'application/json',
        'X-Service-Name': 'auth-service',
        'X-Service-Version': '1.0.0'
      }
    });

    // Request interceptor for service authentication
    this.client.interceptors.request.use((config) => {
      // Add service-to-service authentication token
      config.headers['X-Service-Token'] = authConfig.serviceToken;
      return config;
    });

    // Response interceptor for error handling
    this.client.interceptors.response.use(
      (response) => response,
      (error) => {
        console.error('User Service API Error:', {
          url: error.config?.url,
          method: error.config?.method,
          status: error.response?.status,
          message: error.response?.data?.message || error.message
        });
        throw error;
      }
    );
  }

  // ============================================================================
  // USER PROFILE MANAGEMENT
  // ============================================================================

  async createUserProfile(data: CreateUserProfileRequest): Promise<UserProfile> {
    try {
      const response = await this.client.post('/api/users/profiles', data);
      return response.data.data;
    } catch (error: any) {
      throw new Error(`Failed to create user profile: ${error.response?.data?.message || error.message}`);
    }
  }

  async getUserProfile(userId: string): Promise<UserProfile | null> {
    try {
      const response = await this.client.get(`/api/users/profiles/${userId}`);
      return response.data.data;
    } catch (error: any) {
      if (error.response?.status === 404) {
        return null;
      }
      throw new Error(`Failed to get user profile: ${error.response?.data?.message || error.message}`);
    }
  }

  // ============================================================================
  // ROLE MANAGEMENT
  // ============================================================================

  async getDefaultRole(organizationId?: string): Promise<Role | null> {
    try {
      const params = organizationId ? { organizationId } : {};
      const response = await this.client.get('/api/roles/default', { params });
      return response.data.data;
    } catch (error: any) {
      if (error.response?.status === 404) {
        return null;
      }
      throw new Error(`Failed to get default role: ${error.response?.data?.message || error.message}`);
    }
  }

  async assignRole(data: AssignRoleRequest): Promise<void> {
    try {
      await this.client.post('/api/users/roles/assign', data);
    } catch (error: any) {
      throw new Error(`Failed to assign role: ${error.response?.data?.message || error.message}`);
    }
  }

  async getUserRoles(userId: string, organizationId?: string): Promise<Role[]> {
    try {
      const params = organizationId ? { organizationId } : {};
      const response = await this.client.get(`/api/users/${userId}/roles`, { params });
      return response.data.data;
    } catch (error: any) {
      throw new Error(`Failed to get user roles: ${error.response?.data?.message || error.message}`);
    }
  }

  // ============================================================================
  // PERMISSION MANAGEMENT
  // ============================================================================

  async getUserPermissions(userId: string, organizationId?: string): Promise<Permission[]> {
    try {
      const params = organizationId ? { organizationId } : {};
      const response = await this.client.get(`/api/users/${userId}/permissions`, { params });
      return response.data.data;
    } catch (error: any) {
      throw new Error(`Failed to get user permissions: ${error.response?.data?.message || error.message}`);
    }
  }

  // ============================================================================
  // ORGANIZATION SYNC
  // ============================================================================

  async syncOrganization(organizationData: any): Promise<void> {
    try {
      await this.client.post('/api/organizations/sync', organizationData);
    } catch (error: any) {
      console.error('Failed to sync organization to User Service:', error.response?.data || error.message);
      // Don't throw error for sync failures to avoid blocking auth operations
    }
  }

  // ============================================================================
  // HEALTH CHECK
  // ============================================================================

  async healthCheck(): Promise<boolean> {
    try {
      const response = await this.client.get('/api/users/health');
      return response.status === 200;
    } catch (error) {
      return false;
    }
  }
} 