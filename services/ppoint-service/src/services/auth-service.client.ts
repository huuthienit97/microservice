/**
 * Auth Service Client
 * 
 * Client for communicating with Auth Service (Port 7001)
 * Handles JWT token validation and user authentication
 */

import axios, { AxiosInstance, AxiosResponse } from 'axios';
import { config } from '../config';
import { logger, loggerUtils } from '../utils/logger';

/**
 * Auth service response interfaces
 */
export interface AuthServiceUser {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  username: string;
  organizationId?: string;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface TokenValidationResponse {
  success: boolean;
  data?: {
    user: AuthServiceUser;
    isValid: boolean;
  };
  error?: {
    code: string;
    message: string;
  };
}

export interface AuthServiceResponse<T> {
  success: boolean;
  data?: T;
  error?: {
    code: string;
    message: string;
  };
  timestamp: string;
}

/**
 * Auth Service Client class
 */
export class AuthServiceClient {
  private client: AxiosInstance;
  private baseURL: string;

  constructor() {
    this.baseURL = config.authServiceUrl;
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
        loggerUtils.logServiceCall('auth-service', 'unknown', 'unknown', undefined, error);
        return Promise.reject(error);
      }
    );

    // Response interceptor
    this.client.interceptors.response.use(
      (response) => {
        const duration = Date.now() - ((response.config as any).metadata?.startTime || 0);
        loggerUtils.logServiceCall(
          'auth-service',
          response.config.url || 'unknown',
          response.config.method?.toUpperCase() || 'unknown',
          response.status
        );
        loggerUtils.logPerformance('auth_service_call', duration, {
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
          'auth-service',
          error.config?.url || 'unknown',
          error.config?.method?.toUpperCase() || 'unknown',
          status,
          error
        );
        loggerUtils.logPerformance('auth_service_call_failed', duration, {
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
   * Validate JWT token and get user information
   */
  async verifyToken(token: string): Promise<AuthServiceUser> {
    try {
      const response: AxiosResponse<TokenValidationResponse> = await this.client.get('/api/auth/me', {
        headers: {
          Authorization: `Bearer ${token}`
        }
      });

      if (!response.data.success || !response.data.data?.user) {
        throw new Error('Invalid token response from auth service');
      }

      if (!response.data.data.isValid) {
        throw new Error('Token is not valid');
      }

      logger.info('Token validated successfully', {
        userId: response.data.data.user.id,
        email: response.data.data.user.email
      });

      return response.data.data.user;

    } catch (error) {
      if (axios.isAxiosError(error)) {
        const status = error.response?.status;
        const errorData = error.response?.data;

        if (status === 401) {
          throw new Error('Token expired or invalid');
        }

        if (status === 403) {
          throw new Error('Token access forbidden');
        }

        if (status && status >= 500) {
          throw new Error('Auth service temporarily unavailable');
        }

        throw new Error(errorData?.error?.message || 'Token validation failed');
      }

      throw new Error('Failed to communicate with auth service');
    }
  }

  /**
   * Check if auth service is healthy
   */
  async healthCheck(): Promise<boolean> {
    try {
      const response = await this.client.get('/health', {
        timeout: 5000
      });
      
      return response.status === 200 && response.data?.status === 'healthy';
    } catch (error) {
      logger.warn('Auth service health check failed', { error: error instanceof Error ? error.message : 'Unknown error' });
      return false;
    }
  }

  /**
   * Get service info
   */
  getServiceInfo() {
    return {
      baseURL: this.baseURL,
      name: 'Auth Service',
      timeout: config.healthCheckServiceTimeout
    };
  }
}

// Export singleton instance
export const authServiceClient = new AuthServiceClient();
export default authServiceClient;