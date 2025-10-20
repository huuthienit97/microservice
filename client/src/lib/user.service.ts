// ============================================================================
// USER SERVICE CLIENT
// ============================================================================

import { User } from '@/types/auth';

// Import Auth Service để lấy current user
import { authService } from './auth.service';

export interface UserProfile {
  id: string;              // Primary key của UserProfile table
  userId: string;          // Foreign key từ Auth service - sử dụng cho API endpoints
  email: string;
  firstName: string;
  lastName: string;
  displayName?: string;
  bio?: string;
  status: 'ACTIVE' | 'INACTIVE' | 'SUSPENDED';
  emailVerified: boolean;
  avatarUrl?: string;
  avatarUrls?: {
    small: string;
    medium: string;
    large: string;
    original: string;
  };
  phone?: string;
  dateOfBirth?: string;
  address?: string;
  city?: string;
  country?: string;
  timezone?: string;
  language?: string;
  preferences?: Record<string, any>;
  createdAt: string;
  updatedAt: string;
  lastLoginAt?: string;
  profileCompleteness: number;
}

export interface UserRole {
  id: string;
  name: string;
  description: string;
  level: number;
  permissions: string[];
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface UserPermission {
  id: string;
  name: string;
  description: string;
  resource: string;
  action: string;
  createdAt: string;
  updatedAt: string;
}

export interface UserOrganization {
  id: string;
  name: string;
  description: string;
  type: string;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface UserStats {
  totalUsers: number;
  activeUsers: number;
  newUsersToday: number;
  newUsersThisWeek: number;
  newUsersThisMonth: number;
  usersByRole: Record<string, number>;
  usersByStatus: Record<string, number>;
}

export interface ApiResponse<T> {
  success: boolean;
  data?: T;
  message?: string;
  error?: string;
}

export interface PaginatedResponse<T> {
  success: boolean;
  data: {
    items: T[];
    total: number;
    page: number;
    limit: number;
    pages: number;
  };
  message?: string;
}

class UserService {
  private readonly baseURL: string;
  private readonly timeout: number;

  constructor() {
    this.baseURL = process.env.NEXT_PUBLIC_USER_SERVICE_URL || 'https://users.app.nextvisions.ai' || 'http://localhost:7002';
    this.timeout = parseInt(process.env.NEXT_PUBLIC_API_TIMEOUT || '30000');
  }

  // ============================================================================
  // HTTP CLIENT
  // ============================================================================

  private getAuthToken(): string | null {
    if (typeof window === 'undefined') return null;
    const tokenKey = process.env.NEXT_PUBLIC_JWT_STORAGE_KEY || 'auth_token';
    return localStorage.getItem(tokenKey) || sessionStorage.getItem(tokenKey);
  }

  private async request<T>(
    endpoint: string,
    options: RequestInit = {}
  ): Promise<T> {
    const url = `${this.baseURL}${endpoint}`;
    const token = this.getAuthToken();

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), this.timeout);

    const config: RequestInit = {
      headers: {
        'Content-Type': 'application/json',
        ...(token && { Authorization: `Bearer ${token}` }),
        ...options.headers,
      },
      signal: controller.signal,
      ...options,
    };

    try {
      const response = await fetch(url, config);
      clearTimeout(timeoutId);
      
      if (!response.ok) {
        let errorData: any;
        try {
          errorData = await response.json();
        } catch {
          errorData = {
            message: `HTTP ${response.status}: ${response.statusText}`,
          };
        }
        throw new Error(errorData.message || 'Network error occurred');
      }

      const data = await response.json();
      return data;
    } catch (error) {
      console.error('User Service Request Error:', error);
      throw error;
    }
  }

  // ============================================================================
  // USER PROFILE METHODS
  // ============================================================================

  /**
   * Get user profile by user ID
   */
  async getUserProfile(userId: string): Promise<UserProfile> {
    try {
      const response = await this.request<ApiResponse<UserProfile>>(`/api/users/profiles/${userId}`);
      if (!response.success) {
        throw new Error(response.message || 'Không thể lấy thông tin profile');
      }
      return response.data!;
    } catch (error) {
      console.error('Error fetching user profile:', error);
      throw error;
    }
  }

  /**
   * Create user profile for current user
   */
  async createCurrentUserProfile(): Promise<UserProfile> {
    try {
      // Get current user from auth service
      const currentUser = await authService.getCurrentUser();
      if (!currentUser || !currentUser.id) {
        throw new Error('Cannot get current user or user ID');
      }

      console.log('🔄 Creating profile for user:', {
        userId: currentUser.id,
        email: currentUser.email,
        organizationId: currentUser.organizationId
      });

      // Create profile using current user data
      const response = await this.request<ApiResponse<UserProfile>>('/api/users/profiles', {
        method: 'POST',
        body: JSON.stringify({
          userId: currentUser.id,
          email: currentUser.email,
          firstName: currentUser.firstName,
          lastName: currentUser.lastName,
          organizationId: currentUser.organizationId,
        }),
      });
      
      if (!response.success) {
        console.error('❌ Profile creation failed:', response);
        throw new Error(response.message || 'Không thể tạo profile');
      }
      
      console.log('✅ Profile created successfully:', response.data);
      return response.data!;
    } catch (error) {
      console.error('❌ Error creating current user profile:', error);
      
      // Check if it's a specific error we can handle
      if (error instanceof Error) {
        if (error.message.includes('PROFILE_EXISTS')) {
          throw new Error('Profile đã tồn tại rồi');
        }
        if (error.message.includes('Foreign key constraint')) {
          throw new Error('Lỗi liên kết dữ liệu - sẽ tự động sửa trong lần tạo tiếp theo');
        }
      }
      
      throw error;
    }
  }

  /**
   * Get current user profile
   */
  async getCurrentUserProfile(): Promise<UserProfile> {
    try {
      // Get current user from auth service
      const currentUser = await authService.getCurrentUser();
      if (!currentUser || !currentUser.id) {
        throw new Error('Cannot get current user or user ID');
      }

      // Get profile from user service
      const response = await this.request<ApiResponse<any>>(`/api/users/profiles/${currentUser.id}`);
      if (!response.success) {
        throw new Error(response.message || 'Không thể lấy thông tin profile');
      }

      // Convert profile data to UserProfile interface
      const profileData = response.data;
      const userProfile: UserProfile = {
        id: profileData.id,
        userId: currentUser.id, // Foreign key từ Auth service
        email: currentUser.email,
        firstName: profileData.firstName || currentUser.firstName,
        lastName: profileData.lastName || currentUser.lastName,
        displayName: profileData.displayName || `${profileData.firstName || currentUser.firstName} ${profileData.lastName || currentUser.lastName}`,
        bio: profileData.bio,
        status: currentUser.status === 'PENDING' ? 'INACTIVE' : currentUser.status,
        emailVerified: currentUser.emailVerified,
        avatarUrl: profileData.avatarUrl || currentUser.avatar,
        avatarUrls: profileData.metadata?.avatarUrls,
        phone: profileData.phone,
        dateOfBirth: profileData.dateOfBirth ? 
          String(profileData.dateOfBirth).split('T')[0] : 
          undefined,
        address: profileData.address,
        city: profileData.city,
        country: profileData.country,
        timezone: profileData.timezone,
        language: profileData.language || 'vi',
        preferences: profileData.preferences || {},
        createdAt: profileData.createdAt,
        updatedAt: profileData.updatedAt,
        lastLoginAt: currentUser.lastLoginAt ? currentUser.lastLoginAt.toString() : undefined,
        profileCompleteness: this.calculateProfileCompleteness(profileData)
      };

      return userProfile;
    } catch (error) {
      console.error('Error fetching current user profile:', error);
      throw error;
    }
  }

  /**
   * Calculate profile completeness percentage
   */
  private calculateProfileCompleteness(profile: any): number {
    const fields = ['firstName', 'lastName', 'phone', 'dateOfBirth', 'address', 'city', 'country', 'bio'];
    const completedFields = fields.filter(field => profile[field] && profile[field].trim() !== '');
    return Math.round((completedFields.length / fields.length) * 100);
  }

  /**
   * Update user profile
   */
  async updateUserProfile(userId: string, profileData: Partial<UserProfile>): Promise<UserProfile> {
    try {
      const response = await this.request<ApiResponse<UserProfile>>(`/api/users/profiles/${userId}/test`, {
        method: 'PUT',
        body: JSON.stringify(profileData),
      });
      if (!response.success) {
        throw new Error(response.message || 'Cập nhật profile thất bại');
      }
      return response.data!;
    } catch (error) {
      console.error('Error updating user profile:', error);
      throw error;
    }
  }

  /**
   * Update current user profile
   */
  async updateCurrentUserProfile(profileData: Partial<UserProfile>): Promise<UserProfile> {
    try {
      // Get current user from auth service
      const currentUser = await authService.getCurrentUser();
      if (!currentUser || !currentUser.id) {
        throw new Error('Cannot get current user or user ID');
      }

      // Update profile using the user ID
      return await this.updateUserProfile(currentUser.id, profileData);
    } catch (error) {
      console.error('Error updating current user profile:', error);
      throw error;
    }
  }

  /**
   * Upload user avatar
   */
  async uploadAvatar(userId: string, file: File): Promise<UserProfile> {
    try {
      const formData = new FormData();
      formData.append('avatar', file);

      const token = this.getAuthToken();
      const response = await fetch(`${this.baseURL}/api/users/profiles/${userId}/avatar`, {
        method: 'POST',
        headers: {
          ...(token && { Authorization: `Bearer ${token}` }),
        },
        body: formData,
      });

      if (!response.ok) {
        throw new Error('Upload avatar thất bại');
      }

      const data = await response.json();
      return data.data;
    } catch (error) {
      console.error('Error uploading avatar:', error);
      throw error;
    }
  }

  /**
   * Upload current user avatar
   */
  async uploadCurrentUserAvatar(file: File): Promise<UserProfile> {
    try {
      // Get current user from auth service
      const currentUser = await authService.getCurrentUser();
      if (!currentUser || !currentUser.id) {
        throw new Error('Cannot get current user or user ID');
      }

      // Upload avatar using the user ID
      return await this.uploadAvatar(currentUser.id, file);
    } catch (error) {
      console.error('Error uploading current user avatar:', error);
      throw error;
    }
  }

  // ============================================================================
  // USER MANAGEMENT METHODS (ADMIN)
  // ============================================================================

  /**
   * Lấy danh sách users (Admin only)
   */
  async getUsers(options: {
    limit?: number;
    offset?: number;
    search?: string;
    organizationId?: string;
  } = {}): Promise<{
    users: UserProfile[];
    pagination: {
      total: number;
      limit: number;
      offset: number;
      hasMore: boolean;
    };
  }> {
    try {
      const params = new URLSearchParams();
      if (options.limit) params.append('limit', options.limit.toString());
      if (options.offset) params.append('offset', options.offset.toString());
      if (options.search) params.append('search', options.search);
      if (options.organizationId) params.append('organizationId', options.organizationId);

      const response = await this.request<ApiResponse<{
        users: UserProfile[];
        total: number;
        limit: number;
        offset: number;
      }>>(`/api/users/admin/users?${params.toString()}`);
      
      if (!response.success) {
        throw new Error(response.message || 'Không thể lấy danh sách users');
      }
      
      // Transform response to match expected format
      const { users, total, limit, offset } = response.data!;
      return {
        users,
        pagination: {
          total,
          limit,
          offset,
          hasMore: offset + limit < total
        }
      };
    } catch (error) {
      console.error('Get users error:', error);
      throw error;
    }
  }

  /**
   * Lấy thông tin user theo ID
   */
  async getUserById(userId: string): Promise<UserProfile> {
    try {
      const response = await this.request<ApiResponse<UserProfile>>(`/api/users/admin/users/${userId}`);
      
      if (!response.success) {
        throw new Error(response.message || 'Lấy thông tin user thất bại');
      }

      return response.data!;
    } catch (error) {
      throw new Error(error instanceof Error ? error.message : 'Lấy thông tin user thất bại');
    }
  }

  /**
   * Cập nhật trạng thái user
   */
  async updateUserStatus(userId: string, status: 'ACTIVE' | 'INACTIVE' | 'SUSPENDED'): Promise<UserProfile> {
    try {
      const response = await this.request<ApiResponse<UserProfile>>(`/api/users/admin/users/${userId}/status`, {
        method: 'PUT',
        body: JSON.stringify({ status }),
      });
      
      if (!response.success) {
        throw new Error(response.message || 'Cập nhật trạng thái thất bại');
      }

      return response.data!;
    } catch (error) {
      console.error('Update user status error:', error);
      throw error;
    }
  }

  /**
   * Xóa user
   */
  async deleteUser(userId: string): Promise<void> {
    try {
      const response = await this.request<ApiResponse<void>>(`/api/users/admin/users/${userId}`, {
        method: 'DELETE',
      });
      if (!response.success) {
        throw new Error(response.message || 'Không thể xóa user');
      }
    } catch (error) {
      console.error('Delete user error:', error);
      throw error;
    }
  }

  /**
   * Tạo user mới (Admin only)
   */
  async createUser(userData: {
    firstName: string;
    lastName: string;
    email?: string;
    password?: string;
    organizationId?: string;
    roleId?: string;
  }): Promise<UserProfile> {
    try {
      const response = await this.request<ApiResponse<UserProfile>>('/api/users/admin/users', {
        method: 'POST',
        body: JSON.stringify(userData),
      });
      
      if (!response.success) {
        throw new Error(response.message || 'Không thể tạo user');
      }
      
      return response.data!;
    } catch (error) {
      console.error('Create user error:', error);
      throw error;
    }
  }

  /**
   * Cập nhật thông tin user (Admin only)
   */
  async updateUser(userId: string, userData: Partial<UserProfile>): Promise<UserProfile> {
    try {
      const response = await this.request<ApiResponse<UserProfile>>(`/api/users/admin/users/${userId}`, {
        method: 'PUT',
        body: JSON.stringify(userData),
      });
      
      if (!response.success) {
        throw new Error(response.message || 'Không thể cập nhật user');
      }
      
      return response.data!;
    } catch (error) {
      console.error('Update user error:', error);
      throw error;
    }
  }

  // ============================================================================
  // ROLE MANAGEMENT METHODS
  // ============================================================================

  /**
   * Lấy danh sách roles
   */
  async getRoles(): Promise<UserRole[]> {
    try {
      const response = await this.request<ApiResponse<UserRole[]>>('/api/users/roles');
      return response.success ? response.data! : [];
    } catch (error) {
      console.error('Get roles error:', error);
      return [];
    }
  }

  /**
   * Lấy user roles
   */
  async getUserRoles(userId: string): Promise<any[]> {
    try {
      const response = await this.request<ApiResponse<any[]>>(`/api/users/${userId}/roles`);
      if (!response.success) {
        throw new Error(response.message || 'Không thể lấy roles của user');
      }
      return response.data || [];
    } catch (error) {
      console.error('Get user roles error:', error);
      return [];
    }
  }

  /**
   * Gán role cho user
   */
  async assignUserRole(data: {
    userId: string;
    roleId: string;
    organizationId: string;
    teamId?: string;
  }): Promise<void> {
    try {
      const response = await this.request<ApiResponse<any>>('/api/users/roles/assign', {
        method: 'POST',
        body: JSON.stringify(data),
      });
      if (!response.success) {
        throw new Error(response.message || 'Không thể assign role');
      }
    } catch (error) {
      console.error('Assign user role error:', error);
      throw error;
    }
  }

  /**
   * Xóa role khỏi user
   */
  async removeUserRole(userId: string, roleId: string): Promise<void> {
    try {
      const response = await this.request<ApiResponse<void>>(`/api/users/${userId}/roles/${roleId}`, {
        method: 'DELETE',
      });

      if (!response.success) {
        throw new Error(response.message || 'Xóa role thất bại');
      }
    } catch (error) {
      throw new Error(error instanceof Error ? error.message : 'Xóa role thất bại');
    }
  }

  // ============================================================================
  // PERMISSION METHODS
  // ============================================================================

  /**
   * Lấy danh sách permissions
   */
  async getPermissions(): Promise<UserPermission[]> {
    try {
      const response = await this.request<ApiResponse<UserPermission[]>>('/api/users/permissions');
      return response.success ? response.data! : [];
    } catch (error) {
      console.error('Get permissions error:', error);
      return [];
    }
  }

  /**
   * Lấy user permissions
   */
  async getUserPermissions(userId: string): Promise<any[]> {
    try {
      const response = await this.request<ApiResponse<any[]>>(`/api/users/${userId}/permissions`);
      if (!response.success) {
        throw new Error(response.message || 'Không thể lấy permissions của user');
      }
      return response.data || [];
    } catch (error) {
      console.error('Get user permissions error:', error);
      return [];
    }
  }

  // ============================================================================
  // ORGANIZATION METHODS
  // ============================================================================

  /**
   * Lấy danh sách organizations
   */
  async getOrganizations(options: {
    limit?: number;
    offset?: number;
    search?: string;
  } = {}): Promise<{
    organizations: any[];
    pagination: any;
  }> {
    try {
      const params = new URLSearchParams();
      if (options.limit) params.append('limit', options.limit.toString());
      if (options.offset) params.append('offset', options.offset.toString());
      if (options.search) params.append('search', options.search);

      const response = await this.request<ApiResponse<any>>(`/api/users/organizations?${params.toString()}`);
      
      if (!response.success) {
        throw new Error(response.message || 'Không thể lấy danh sách organizations');
      }
      
      // Handle different response formats from API
      if (Array.isArray(response.data)) {
        // API returns array directly in data field
        return {
          organizations: response.data,
          pagination: { total: response.data.length, limit: 50, offset: 0 }
        };
      } else if (response.data && response.data.organizations) {
        // API returns wrapped format
        return response.data;
      } else {
        // Fallback
        return {
          organizations: [],
          pagination: { total: 0, limit: 50, offset: 0 }
        };
      }
    } catch (error) {
      console.error('Get organizations error:', error);
      throw error;
    }
  }

  // ============================================================================
  // STATISTICS METHODS
  // ============================================================================

  /**
   * Lấy thống kê users
   */
  async getUserStats(): Promise<UserStats> {
    try {
      // Endpoint này có thể chưa tồn tại, sẽ cần implement trong backend
      const response = await this.request<ApiResponse<UserStats>>('/api/users/stats');
      if (!response.success) {
        throw new Error(response.message || 'Không thể lấy thống kê users');
      }
      return response.data!;
    } catch (error) {
      console.error('Get user stats error:', error);
      // Return mock data for now
      return {
        totalUsers: 0,
        activeUsers: 0,
        newUsersToday: 0,
        newUsersThisWeek: 0,
        newUsersThisMonth: 0,
        usersByRole: {},
        usersByStatus: {},
      };
    }
  }

  // ============================================================================
  // ORGANIZATION MANAGEMENT (ADMIN)
  // ============================================================================

  /**
   * Get all organizations (Admin only)
   */
  async adminGetOrganizations(queryParams?: string): Promise<{
    organizations: Array<{
      id: string;
      name: string;
      slug: string;
      description?: string;
      subscription: string;
      memberCount: number;
      roleAssignmentCount: number;
      isActive: boolean;
      createdAt: string;
      updatedAt: string;
    }>;
    pagination: {
      total: number;
      limit: number;
      offset: number;
      hasMore: boolean;
    };
  }> {
    try {
      const url = queryParams ? `/api/users/admin/organizations?${queryParams}` : '/api/users/admin/organizations';
      const response = await this.request<any>(url);
      if (!response.success) {
        throw new Error(response.message || 'Không thể lấy danh sách organizations');
      }
      return response.data!;
    } catch (error) {
      console.error('Get organizations error:', error);
      throw error;
    }
  }

  /**
   * Create new organization (Admin only)
   */
  async adminCreateOrganization(organizationData: {
    name: string;
    slug: string;
    description?: string;
    subscription?: string;
    settings?: Record<string, any>;
  }): Promise<any> {
    try {
      const response = await this.request<any>('/api/users/admin/organizations', {
        method: 'POST',
        body: JSON.stringify(organizationData)
      });
      if (!response.success) {
        throw new Error(response.message || 'Không thể tạo organization');
      }
      return response.data!;
    } catch (error) {
      console.error('Create organization error:', error);
      throw error;
    }
  }

  /**
   * Get organization details (Admin only)
   */
  async adminGetOrganizationById(organizationId: string): Promise<any> {
    try {
      const response = await this.request<any>(`/api/users/admin/organizations/${organizationId}`);
      if (!response.success) {
        throw new Error(response.message || 'Không thể lấy thông tin organization');
      }
      return response.data!;
    } catch (error) {
      console.error('Get organization details error:', error);
      throw error;
    }
  }

  /**
   * Update organization (Admin only)
   */
  async adminUpdateOrganization(organizationId: string, updateData: {
    name?: string;
    description?: string;
    subscription?: string;
    settings?: Record<string, any>;
    isActive?: boolean;
  }): Promise<any> {
    try {
      const response = await this.request<any>(`/api/users/admin/organizations/${organizationId}`, {
        method: 'PUT',
        body: JSON.stringify(updateData)
      });
      if (!response.success) {
        throw new Error(response.message || 'Không thể cập nhật organization');
      }
      return response.data!;
    } catch (error) {
      console.error('Update organization error:', error);
      throw error;
    }
  }

  /**
   * Delete organization (Admin only)
   */
  async adminDeleteOrganization(organizationId: string): Promise<void> {
    try {
      const response = await this.request<any>(`/api/users/admin/organizations/${organizationId}`, {
        method: 'DELETE'
      });
      if (!response.success) {
        throw new Error(response.message || 'Không thể xóa organization');
      }
    } catch (error) {
      console.error('Delete organization error:', error);
      throw error;
    }
  }

  /**
   * Get organization by ID
   */
  async getOrganizationById(organizationId: string): Promise<any> {
    try {
      const response = await this.request<any>(`/api/users/organizations/${organizationId}`);
      if (!response.success) {
        throw new Error(response.message || 'Không thể lấy thông tin organization');
      }
      return response.data!;
    } catch (error) {
      console.error('Get organization error:', error);
      throw error;
    }
  }

  /**
   * Get organization members
   */
  async getOrganizationMembers(organizationId: string): Promise<Array<{
    userId: string;
    firstName?: string;
    lastName?: string;
    displayName?: string;
    roles: Array<{
      id: string;
      name: string;
      level: number;
      assignedAt: string;
    }>;
    joinedAt: string;
  }>> {
    try {
      const response = await this.request<any>(`/api/users/organizations/${organizationId}/members`);
      if (!response.success) {
        throw new Error(response.message || 'Không thể lấy danh sách members');
      }
      return response.data!.members;
    } catch (error) {
      console.error('Get organization members error:', error);
      throw error;
    }
  }

  /**
   * Add member to organization
   */
  async addOrganizationMember(organizationId: string, memberData: {
    userId: string;
    roleId: string;
  }): Promise<any> {
    try {
      const response = await this.request<any>(`/api/users/organizations/${organizationId}/members`, {
        method: 'POST',
        body: JSON.stringify(memberData)
      });
      if (!response.success) {
        throw new Error(response.message || 'Không thể thêm member vào organization');
      }
      return response.data!;
    } catch (error) {
      console.error('Add organization member error:', error);
      throw error;
    }
  }

  /**
   * Remove member from organization
   */
  async removeOrganizationMember(organizationId: string, userId: string): Promise<ApiResponse<any>> {
    try {
      const response = await this.request<ApiResponse<any>>(`/api/users/organizations/${organizationId}/members/${userId}`, {
        method: 'DELETE'
      });
      
      if (!response.success) {
        throw new Error(response.message || 'Không thể xóa thành viên');
      }
      
      return response;
    } catch (error) {
      console.error('Error removing organization member:', error);
      throw error;
    }
  }

  /**
   * Assign organization owner
   */
  async assignOrganizationOwner(organizationId: string, userId: string, assignedBy: string): Promise<ApiResponse<any>> {
    try {
      const response = await this.request<ApiResponse<any>>(`/api/users/organizations/${organizationId}/owner`, {
        method: 'PUT',
        body: JSON.stringify({
          userId,
          assignedBy
        })
      });
      
      if (!response.success) {
        throw new Error(response.message || 'Không thể gán owner');
      }
      
      return response;
    } catch (error) {
      console.error('Error assigning organization owner:', error);
      throw error;
    }
  }

  /**
   * Get all users (Admin only)
   */
  async adminGetUsers(options: {
    limit?: number;
    offset?: number;
    search?: string;
  } = {}): Promise<ApiResponse<{ users: any[]; pagination: any }>> {
    try {
      const params = new URLSearchParams();
      if (options.limit) params.append('limit', options.limit.toString());
      if (options.offset) params.append('offset', options.offset.toString());
      if (options.search) params.append('search', options.search);

      const response = await this.request<ApiResponse<{ users: any[]; pagination: any }>>(`/api/users/admin/users?${params.toString()}`);
      
      if (!response.success) {
        throw new Error(response.message || 'Không thể lấy danh sách users');
      }
      
      return response;
    } catch (error) {
      console.error('Error fetching admin users:', error);
      throw error;
    }
  }

  /**
   * Health check cho User Service
   */
  async healthCheck(): Promise<boolean> {
    try {
      const response = await fetch(`${this.baseURL}/health`);
      return response.ok;
    } catch (error) {
      console.error('Health check error:', error);
      return false;
    }
  }
}

export const userService = new UserService();
export default userService; 