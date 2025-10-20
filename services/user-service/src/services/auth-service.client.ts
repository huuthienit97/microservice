// ============================================================================
// AUTH SERVICE CLIENT
// ============================================================================

import axios from 'axios';
import { config } from '../config';

interface AuthUser {
  id: string;
  email: string;
  username: string;
  organizationId?: string;
  isActive: boolean;
}

interface AuthVerifyResponse {
  success: boolean;
  data?: {
    user: AuthUser;
    tokens?: any;
  };
  error?: {
    code: string;
    message: string;
  };
}

export class AuthServiceClient {
  private baseURL: string;

  constructor() {
    this.baseURL = config.services.authService || 'http://localhost:7001';
  }

  /**
   * Verify JWT token with Auth Service
   */
  async verifyToken(token: string): Promise<AuthUser | null> {
    try {
      const response = await axios.get<AuthVerifyResponse>(`${this.baseURL}/api/auth/me`, {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        timeout: 5000 // 5 second timeout
      });

      if (response.data.success && response.data.data?.user) {
        return response.data.data.user;
      }

      return null;
    } catch (error) {
      if (axios.isAxiosError(error)) {
        // Log error but don't throw to allow graceful fallback
        console.warn('Auth Service verification failed:', {
          status: error.response?.status,
          message: error.response?.data?.error?.message || error.message
        });
      } else {
        console.warn('Auth Service verification error:', error);
      }
      return null;
    }
  }

  /**
   * Get user by ID from Auth Service (with inter-service authentication)
   */
  async getUserById(userId: string, token: string): Promise<AuthUser | null> {
    try {
      console.log('🔄 Auth Service Client: Fetching user data for ID:', userId);
      
      const response = await axios.get<AuthVerifyResponse>(`${this.baseURL}/api/auth/users/${userId}`, {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
          'X-Service-Name': 'user-service',  // Inter-service identifier
          'X-Request-Type': 'inter-service'  // Request type identifier
        },
        timeout: 5000
      });

      if (response.data.success && response.data.data?.user) {
        console.log('✅ Auth Service Client: Successfully fetched user data:', response.data.data.user.email);
        return response.data.data.user;
      }

      console.warn('⚠️ Auth Service Client: Response success but no user data');
      return null;
    } catch (error) {
      if (axios.isAxiosError(error)) {
        console.warn('❌ Auth Service Client: Get user by ID failed:', {
          status: error.response?.status,
          message: error.response?.data?.error?.message || error.message,
          userId,
          endpoint: `${this.baseURL}/api/auth/users/${userId}`
        });
        
        // Log more details for debugging
        if (error.response?.status === 403) {
          console.warn('🔒 Auth Service Client: Access denied - possible authorization issue');
        }
        if (error.response?.status === 404) {
          console.warn('❓ Auth Service Client: User not found in auth-service');
        }
      } else {
        console.warn('Auth Service get user by ID error:', error);
      }
      return null;
    }
  }

  /**
   * Register a new user in Auth Service
   */
  async registerUser(params: { email: string; password: string; firstName: string; lastName: string }): Promise<AuthUser> {
    const { email, password, firstName, lastName } = params;
    try {
      const response = await axios.post(
        `${this.baseURL}/api/auth/register`,
        { email, password, firstName, lastName },
        { headers: { 'Content-Type': 'application/json' }, timeout: 8000 }
      );

      if (response.data?.success && response.data?.data?.user) {
        return response.data.data.user as AuthUser;
      }

      throw new Error(response.data?.error?.message || 'Auth registration failed');
    } catch (error: any) {
      if (axios.isAxiosError(error)) {
        const code = error.response?.status;
        const msg = error.response?.data?.error?.message || error.message;
        throw new Error(`AUTH_REGISTER_ERROR [${code}]: ${msg}`);
      }
      throw error;
    }
  }
}

// Singleton instance
export const authServiceClient = new AuthServiceClient(); 