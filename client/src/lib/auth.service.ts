// ============================================================================
// AUTHENTICATION SERVICE
// ============================================================================

import {
  AuthResponse,
  LoginRequest,
  RegisterRequest,
  RefreshTokenResponse,
  User
} from '@/types/auth';

// Create AuthError class
class AuthError extends Error {
  code?: string;
  details?: Record<string, any>;
  
  constructor(message: string, code?: string, details?: Record<string, any>) {
    super(message);
    this.name = 'AuthError';
    this.code = code;
    this.details = details;
  }
}

// Local interface for API responses
interface ApiResponse<T = any> {
  success: boolean;
  data?: T;
  message?: string;
  error?: {
    code: string;
    message: string;
    details?: any;
  };
}

class AuthService {
  private readonly baseURL: string;
  private readonly tokenKey: string;
  private readonly refreshTokenKey: string;
  private tokenExpiredCallback?: (message?: string) => void;

  constructor() {
    // Development: http://localhost:7001, Production: https://auth.app.nextvisions.ai
    this.baseURL = process.env.NEXT_PUBLIC_AUTH_SERVICE_URL || 'http://localhost:7001';
    this.tokenKey = process.env.NEXT_PUBLIC_JWT_STORAGE_KEY || 'auth_token';
    this.refreshTokenKey = process.env.NEXT_PUBLIC_REFRESH_TOKEN_KEY || 'refresh_token';
  }

  // ============================================================================
  // CALLBACK MANAGEMENT
  // ============================================================================

  /**
   * Set callback function to execute when token expires
   */
  setTokenExpiredCallback(callback: (message?: string) => void): void {
    this.tokenExpiredCallback = callback;
  }

  /**
   * Clear token expired callback
   */
  clearTokenExpiredCallback(): void {
    this.tokenExpiredCallback = undefined;
  }

  // ============================================================================
  // GOOGLE OAUTH METHODS
  // ============================================================================

  /**
   * Get Google OAuth URL
   */
  async getGoogleAuthUrl(): Promise<ApiResponse<{ authUrl: string; state: string }>> {
    try {
      const response = await fetch(`${this.baseURL}/api/auth/google`, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json'
        }
      });

      const data = await response.json();
      return data;
    } catch (error) {
      console.error('Failed to get Google auth URL:', error);
      throw new AuthError('Failed to initiate Google authentication');
    }
  }

  /**
   * Handle Google OAuth callback
   */
  async handleGoogleCallback(code: string, state: string): Promise<AuthResponse> {
    try {
      const response = await fetch(`${this.baseURL}/api/auth/google/callback`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ code, state })
      });

      const data: ApiResponse<{ user: User; tokens: { accessToken: string; refreshToken: string }; isNewUser: boolean }> = await response.json();

      if (!response.ok || !data.success) {
        throw new AuthError(data.error?.message || 'Google authentication failed');
      }

      // Store tokens
      if (data.data?.tokens) {
        this.setTokens(data.data.tokens.accessToken, data.data.tokens.refreshToken);
      }

      // Return standard AuthResponse format
      return {
        user: data.data!.user,
        token: data.data!.tokens.accessToken,
        refreshToken: data.data!.tokens.refreshToken
      } as AuthResponse;
    } catch (error) {
      console.error('Google callback error:', error);
      throw error instanceof AuthError ? error : new AuthError('Failed to complete Google authentication');
    }
  }

  /**
   * Unlink Google account
   */
  async unlinkGoogleAccount(): Promise<ApiResponse<{ message: string }>> {
    try {
      const token = this.getAuthToken();
      if (!token) {
        throw new AuthError('Not authenticated');
      }

      const response = await fetch(`${this.baseURL}/api/auth/google/unlink`, {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });

      const data = await response.json();
      
      if (!response.ok || !data.success) {
        throw new AuthError(data.error?.message || 'Failed to unlink Google account');
      }

      return data;
    } catch (error) {
      console.error('Failed to unlink Google account:', error);
      throw error instanceof AuthError ? error : new AuthError('Failed to unlink Google account');
    }
  }

  /**
   * Execute token expired callback if set
   */
  private handleTokenExpired(message?: string): void {
    if (this.tokenExpiredCallback) {
      this.tokenExpiredCallback(message);
    }
  }

  // ============================================================================
  // TOKEN MANAGEMENT
  // ============================================================================

  private getStoredToken(): string | null {
    if (typeof window === 'undefined') return null;
    return localStorage.getItem(this.tokenKey) || sessionStorage.getItem(this.tokenKey);
  }

  private getStoredRefreshToken(): string | null {
    if (typeof window === 'undefined') return null;
    return localStorage.getItem(this.refreshTokenKey) || sessionStorage.getItem(this.refreshTokenKey);
  }

  private setTokens(accessToken: string, refreshToken: string, rememberMe: boolean = true): void {
    if (typeof window === 'undefined') return;
    
    const storage = rememberMe ? localStorage : sessionStorage;
    storage.setItem(this.tokenKey, accessToken);
    storage.setItem(this.refreshTokenKey, refreshToken);
    
    // Clear tokens from the other storage to avoid conflicts
    const otherStorage = rememberMe ? sessionStorage : localStorage;
    otherStorage.removeItem(this.tokenKey);
    otherStorage.removeItem(this.refreshTokenKey);
  }

  private removeTokens(): void {
    if (typeof window === 'undefined') return;
    localStorage.removeItem(this.tokenKey);
    localStorage.removeItem(this.refreshTokenKey);
    sessionStorage.removeItem(this.tokenKey);
    sessionStorage.removeItem(this.refreshTokenKey);
  }

  // ============================================================================
  // HTTP CLIENT
  // ============================================================================

  private async request<T>(
    endpoint: string,
    options: RequestInit = {}
  ): Promise<T> {
    const url = `${this.baseURL}${endpoint}`;
    const token = this.getStoredToken();

    const config: RequestInit = {
      headers: {
        'Content-Type': 'application/json',
        ...(token && { Authorization: `Bearer ${token}` }),
        ...options.headers,
      },
      ...options,
    };

    try {
      const response = await fetch(url, config);
      
      // Handle HTTP errors
      if (!response.ok) {
        let errorData: AuthError;
        try {
          errorData = await response.json();
        } catch {
          errorData = {
            code: 'HTTP_ERROR',
            message: `HTTP ${response.status}: ${response.statusText}`,
            name: 'AuthError'
          };
        }

        // Handle 401 Unauthorized - Token expired
        if (response.status === 401) {
          this.removeTokens();
          this.handleTokenExpired(errorData.message || 'Phiên đăng nhập đã hết hạn');
        }

        throw new Error(errorData.message || 'Network error occurred');
      }

      // Parse JSON response
      const data = await response.json();
      return data;
    } catch (error) {
      console.error('Auth Service Request Error:', error);
      throw error;
    }
  }

  // ============================================================================
  // AUTHENTICATION METHODS
  // ============================================================================

  /**
   * Đăng nhập người dùng
   */
  async login(credentials: LoginRequest): Promise<AuthResponse> {
    try {
      const response = await this.request<ApiResponse<{user: User; tokens: {accessToken: string; refreshToken: string}}>>('/api/auth/login', {
        method: 'POST',
        body: JSON.stringify(credentials),
      });

      if (response.success && response.data && response.data.tokens) {
        // Use rememberMe to determine storage type
        const rememberMe = credentials.rememberMe ?? true; // Default to true for backward compatibility
        this.setTokens(response.data.tokens.accessToken, response.data.tokens.refreshToken, rememberMe);
        
        // Return standard AuthResponse format
        return {
          user: response.data.user,
          token: response.data.tokens.accessToken,
          refreshToken: response.data.tokens.refreshToken
        };
      }

      throw new Error('Login failed');
    } catch (error) {
      throw new Error(error instanceof Error ? error.message : 'Đăng nhập thất bại');
    }
  }

  /**
   * Đăng ký người dùng mới
   */
  async register(data: RegisterRequest): Promise<AuthResponse> {
    try {
      const response = await this.request<ApiResponse<{user: User; tokens: {accessToken: string; refreshToken: string}}>>('/api/auth/register', {
        method: 'POST',
        body: JSON.stringify(data),
      });

      if (response.success && response.data && response.data.tokens) {
        this.setTokens(response.data.tokens.accessToken, response.data.tokens.refreshToken);
        
        // Return standard AuthResponse format
        return {
          user: response.data.user,
          token: response.data.tokens.accessToken,
          refreshToken: response.data.tokens.refreshToken
        };
      }

      throw new Error('Registration failed');
    } catch (error) {
      throw new Error(error instanceof Error ? error.message : 'Đăng ký thất bại');
    }
  }

  /**
   * Đăng xuất người dùng
   */
  async logout(): Promise<void> {
    try {
      await this.request('/api/auth/logout', {
        method: 'POST',
      });
    } catch (error) {
      console.error('Logout error:', error);
    } finally {
      this.removeTokens();
    }
  }

  /**
   * Refresh access token
   */
  async refreshToken(): Promise<string | null> {
    const refreshToken = this.getStoredRefreshToken();
    if (!refreshToken) {
      throw new Error('No refresh token available');
    }

    try {
      const response = await this.request<RefreshTokenResponse>('/api/auth/refresh', {
        method: 'POST',
        body: JSON.stringify({ refreshToken }),
      });

      if (response.success && response.data) {
        // Update both access token and refresh token
        this.setTokens(response.data.accessToken, response.data.refreshToken);
        return response.data.accessToken;
      }

      throw new Error('Failed to refresh token');
    } catch (error) {
      this.removeTokens();
      throw error;
    }
  }

  /**
   * Lấy thông tin người dùng hiện tại
   */
  async getCurrentUser(): Promise<User | null> {
    try {
      const response = await this.request<{ success: boolean; data: { user: any } }>('/api/auth/me');
      
      if (response.success && response.data && response.data.user) {
        const userData = response.data.user;
        
        // Map server response to our User type
        const user: User = {
          id: userData.id,
          email: userData.email,
          firstName: userData.firstName,
          lastName: userData.lastName,
          avatar: userData.avatar,
          status: userData.isActive ? 'ACTIVE' : 'INACTIVE',
          emailVerified: userData.isVerified || false,
          lastLoginAt: userData.lastLoginAt ? new Date(userData.lastLoginAt) : undefined,
          createdAt: new Date(userData.createdAt),
          updatedAt: new Date(userData.updatedAt),
          organizationId: userData.organizationId,
          organization: userData.organization,
          teams: userData.teams,
          roles: userData.roles,
        };
        
        return user;
      }
      
      return null;
    } catch (error) {
      console.error('Get current user error:', error);
      
      // Check if it's a token expiry error
      if (error instanceof Error && error.message.includes('hết hạn')) {
        // Don't return null immediately, let the callback handle redirect
        throw error;
      }
      
      return null;
    }
  }

  /**
   * Kiểm tra token có hợp lệ không
   */
  async validateToken(): Promise<boolean> {
    const token = this.getStoredToken();
    if (!token) return false;

    try {
      const user = await this.getCurrentUser();
      return user !== null;
    } catch {
      return false;
    }
  }

  /**
   * Cập nhật thông tin người dùng
   */
  async updateProfile(data: Partial<User>): Promise<User> {
    try {
      const response = await this.request<{ success: boolean; data: User }>('/api/auth/profile', {
        method: 'PUT',
        body: JSON.stringify(data),
      });

      if (!response.success) {
        throw new Error('Failed to update profile');
      }

      return response.data;
    } catch (error) {
      throw new Error(error instanceof Error ? error.message : 'Cập nhật profile thất bại');
    }
  }

  /**
   * Đổi email
   */
  async changeEmail(newEmail: string, password: string): Promise<User> {
    try {
      const response = await this.request<{ success: boolean; data: { user: User }; message: string }>('/api/auth/email', {
        method: 'PUT',
        body: JSON.stringify({
          newEmail,
          password,
        }),
      });

      if (!response.success) {
        throw new Error(response.message || 'Đổi email thất bại');
      }

      return response.data.user;
    } catch (error) {
      throw new Error(error instanceof Error ? error.message : 'Đổi email thất bại');
    }
  }

  /**
   * Đổi mật khẩu
   */
  async changePassword(currentPassword: string, newPassword: string, confirmPassword: string): Promise<void> {
    try {
      const response = await this.request<{ success: boolean; message: string }>('/api/auth/password', {
        method: 'PUT',
        body: JSON.stringify({
          currentPassword,
          newPassword,
          confirmPassword,
        }),
      });

      if (!response.success) {
        throw new Error(response.message || 'Đổi mật khẩu thất bại');
      }

      // Clear tokens since all refresh tokens are invalidated
      this.removeTokens();
    } catch (error) {
      throw new Error(error instanceof Error ? error.message : 'Đổi mật khẩu thất bại');
    }
  }



  // ============================================================================
  // UTILITY METHODS
  // ============================================================================

  /**
   * Kiểm tra người dùng đã đăng nhập chưa
   */
  isAuthenticated(): boolean {
    return this.getStoredToken() !== null;
  }

  /**
   * Clear authentication data
   */
  clearAuth(): void {
    this.removeTokens();
  }

  /**
   * Lấy token để sử dụng trong requests khác
   */
  getAuthToken(): string | null {
    return this.getStoredToken();
  }

  // ============================================================================
  // EMAIL VERIFICATION METHODS
  // ============================================================================

  async sendEmailVerification(): Promise<ApiResponse<{ message: string }>> {
    try {
      const token = this.getStoredToken();
      if (!token) {
        throw new Error('No authentication token found');
      }

      const response = await fetch(`${this.baseURL}/api/auth/send-verification`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        }
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error?.message || 'Failed to send email verification');
      }

      return data;
    } catch (error: any) {
      console.error('Send email verification error:', error);
      throw error;
    }
  }

  async verifyEmail(token: string): Promise<ApiResponse<{ user: User }>> {
    try {
      const response = await fetch(`${this.baseURL}/api/auth/verify-email`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ token })
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error?.message || 'Failed to verify email');
      }

      return data;
    } catch (error: any) {
      console.error('Email verification error:', error);
      throw error;
    }
  }

  async resendEmailVerification(email: string): Promise<ApiResponse<{ message: string }>> {
    try {
      const response = await fetch(`${this.baseURL}/api/auth/resend-verification`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ email })
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error?.message || 'Failed to resend email verification');
      }

      return data;
    } catch (error: any) {
      console.error('Resend email verification error:', error);
      throw error;
    }
  }

  // ============================================================================
  // PASSWORD RESET METHODS
  // ============================================================================

  async forgotPassword(email: string): Promise<ApiResponse<{ message: string }>> {
    try {
      const response = await fetch(`${this.baseURL}/api/auth/forgot-password`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ email })
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error?.message || 'Failed to send password reset email');
      }

      return data;
    } catch (error: any) {
      console.error('Forgot password error:', error);
      throw error;
    }
  }

  async resetPassword(token: string, newPassword: string): Promise<ApiResponse<{ message: string }>> {
    try {
      const response = await fetch(`${this.baseURL}/api/auth/reset-password`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ token, newPassword })
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error?.message || 'Failed to reset password');
      }

      return data;
    } catch (error: any) {
      console.error('Reset password error:', error);
      throw error;
    }
  }

  async verifyResetToken(token: string): Promise<ApiResponse<{ isValid: boolean; email?: string }>> {
    try {
      const response = await fetch(`${this.baseURL}/api/auth/verify-reset-token/${token}`, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json'
        }
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error?.message || 'Failed to verify reset token');
      }

      return data;
    } catch (error: any) {
      console.error('Verify reset token error:', error);
      throw error;
    }
  }

  // ============================================================================
  // SESSION MANAGEMENT METHODS
  // ============================================================================

  async getUserSessions(): Promise<ApiResponse<{ sessions: any[] }>> {
    try {
      const token = this.getStoredToken();
      if (!token) {
        throw new Error('No authentication token found');
      }

      const response = await fetch(`${this.baseURL}/api/auth/sessions`, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        }
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error?.message || 'Failed to get user sessions');
      }

      return data;
    } catch (error: any) {
      console.error('Get user sessions error:', error);
      throw error;
    }
  }

  async revokeSession(sessionId: string): Promise<ApiResponse<{ message: string }>> {
    try {
      const token = this.getStoredToken();
      if (!token) {
        throw new Error('No authentication token found');
      }

      const response = await fetch(`${this.baseURL}/api/auth/sessions/${sessionId}`, {
        method: 'DELETE',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        }
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error?.message || 'Failed to revoke session');
      }

      return data;
    } catch (error: any) {
      console.error('Revoke session error:', error);
      throw error;
    }
  }

  async revokeAllSessions(exceptCurrent: boolean = true): Promise<ApiResponse<{ message: string; revokedCount: number }>> {
    try {
      const token = this.getStoredToken();
      const refreshToken = this.getStoredRefreshToken();
      
      if (!token) {
        throw new Error('No authentication token found');
      }

      const body = exceptCurrent && refreshToken ? { refreshToken } : {};

      const response = await fetch(`${this.baseURL}/api/auth/sessions/revoke-all`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(body)
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error?.message || 'Failed to revoke all sessions');
      }

      return data;
    } catch (error: any) {
      console.error('Revoke all sessions error:', error);
      throw error;
    }
  }
}

// Export singleton instance
export const authService = new AuthService();
export default authService; 