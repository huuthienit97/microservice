'use client';

// ============================================================================
// AUTHENTICATION CONTEXT ENHANCED
// ============================================================================

import React, {
  createContext,
  useContext,
  useEffect,
  useState,
  ReactNode,
  useCallback
} from 'react';
import { useRouter } from 'next/navigation';
import { toast } from 'react-hot-toast';
import {
  User,
  EnhancedUser,
  AuthContextType,
  LoginRequest,
  RegisterRequest
} from '@/types/auth';
import { authService } from '@/lib/auth.service';
import { userService } from '@/lib/user.service';

// ============================================================================
// CONTEXT DEFINITION
// ============================================================================

export const AuthContext = createContext<AuthContextType | undefined>(undefined);

interface AuthProviderProps {
  children: ReactNode;
}

// ============================================================================
// ENHANCED AUTH PROVIDER COMPONENT
// ============================================================================

export function AuthProvider({ children }: AuthProviderProps) {
  const [user, setUser] = useState<EnhancedUser | null>(null);
  const [loading, setLoading] = useState(true);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const router = useRouter();

  // ============================================================================
  // REDIRECT HELPER
  // ============================================================================
  
  const redirectToLogin = useCallback((message: string = 'Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.') => {
    
    toast.error(message);
    
    // Clear auth data
    authService.clearAuth();
    setUser(null);
    setIsAuthenticated(false);
    
    // Delay redirect để user có thể đọc toast message
    setTimeout(() => {
      router.push('/auth/login');
    }, 1000);
  }, [router]);

  // ============================================================================
  // ENHANCED USER DATA FETCHING
  // ============================================================================

  const fetchEnhancedUserData = useCallback(async (baseUser: User): Promise<EnhancedUser> => {
    try {
      
      // Fetch roles and permissions in parallel
      const [rolesResponse, permissionsResponse] = await Promise.allSettled([
        userService.getUserRoles(baseUser.id),
        userService.getUserPermissions(baseUser.id)
      ]);

      // Process roles
      let roles: any[] = [];
      if (rolesResponse.status === 'fulfilled' && rolesResponse.value) {
        roles = rolesResponse.value;
      } else {
        console.warn('⚠️ Could not fetch roles:', rolesResponse.status === 'rejected' ? rolesResponse.reason : 'No data');
      }

      // Process permissions
      let permissions: any[] = [];
      if (permissionsResponse.status === 'fulfilled' && permissionsResponse.value) {
        permissions = permissionsResponse.value;
      } else {
        console.warn('⚠️ Could not fetch permissions:', permissionsResponse.status === 'rejected' ? permissionsResponse.reason : 'No data');
      }

      // Transform roles to match usePermissions expected structure
      const enhancedRoles = roles.map(role => ({
        id: role.id,
        name: role.name,
        level: role.level,
        permissions: permissions.map(perm => ({
          id: perm.id,
          name: perm.name,
          resource: perm.resource,
          action: perm.action,
          status: 'ACTIVE' as const,
          category: perm.category
        })),
        status: 'ACTIVE' as const
      }));

      // Create enhanced user object
      const enhancedUser: EnhancedUser = {
        ...baseUser,
        enhancedRoles: enhancedRoles,
        permissions: permissions
      };

      return enhancedUser;
    } catch (error) {
      console.error('❌ Error fetching enhanced user data:', error);
      // Return base user if enhancement fails
      return baseUser as EnhancedUser;
    }
  }, []);

  // ============================================================================
  // INITIALIZATION
  // ============================================================================

  const initializeAuth = useCallback(async () => {
    // Prevent multiple initialization calls
    if (loading && user) {
      return;
    }

    try {
      setLoading(true);
      
      // Kiểm tra xem có token trong localStorage không
      const hasToken = authService.isAuthenticated();
      
      if (!hasToken) {
        setUser(null);
        setIsAuthenticated(false);
        setLoading(false);
        return;
      }

      // Try to get current user directly (this will validate token)
      const currentUser = await authService.getCurrentUser();
      
      if (currentUser) {
        
        // Fetch enhanced user data with roles and permissions
        const enhancedUser = await fetchEnhancedUserData(currentUser);
        
        setUser(enhancedUser);
        setIsAuthenticated(true);
      } else {
        authService.clearAuth();
        setUser(null);
        setIsAuthenticated(false);
      }
      
    } catch (error) {
      console.error('🚨 Auth initialization error:', error);
      
      // If error is token-related, try refresh
      if (error instanceof Error && (
        error.message.includes('Token has expired') ||
        error.message.includes('Invalid token') ||
        error.message.includes('Unauthorized')
      )) {
        try {
          const newToken = await authService.refreshToken();
          if (newToken) {
            const currentUser = await authService.getCurrentUser();
            if (currentUser) {
              
              // Fetch enhanced user data
              const enhancedUser = await fetchEnhancedUserData(currentUser);
              
              setUser(enhancedUser);
              setIsAuthenticated(true);
            } else {
              throw new Error('Failed to get user after refresh');
            }
          } else {
            throw new Error('Failed to refresh token');
          }
        } catch (refreshError) {
          console.error('❌ Token refresh failed:', refreshError);
          redirectToLogin('Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.');
        }
      } else {
        // For other errors, redirect to login
        redirectToLogin('Có lỗi xác thực. Vui lòng đăng nhập lại.');
      }
    } finally {
      setLoading(false);
    }
  }, [fetchEnhancedUserData, redirectToLogin]);

  useEffect(() => {
    // Setup callback for auth service
    authService.setTokenExpiredCallback(redirectToLogin);
    
    initializeAuth();

    // Cleanup callback on unmount
    return () => {
      authService.clearTokenExpiredCallback();
    };
  }, []); // Remove dependencies to prevent multiple calls

  // ============================================================================
  // CLIENT-SIDE REDIRECT FOR AUTHENTICATED USERS ON AUTH PAGES
  // ============================================================================
  
  useEffect(() => {
    // Only run on client side
    if (typeof window === 'undefined') return;
    
    // Check if user is authenticated and on auth pages
    if (isAuthenticated && !loading) {
      const currentPath = window.location.pathname;
      const isOnAuthPage = currentPath.includes('/auth/') && !currentPath.includes('/auth/logout');
      
      if (isOnAuthPage) {
        
        // Get locale from current path
        const pathParts = currentPath.split('/');
        const locale = pathParts[1];
        const dashboardUrl = `/${locale}/dashboard`;
        
        
        // Small delay to prevent conflicts
        setTimeout(() => {
          window.location.href = dashboardUrl;
        }, 500);
      }
    }
  }, [isAuthenticated, loading]);

  // ============================================================================
  // AUTH METHODS
  // ============================================================================

  const login = useCallback(async (credentials: LoginRequest): Promise<void> => {
    try {
      setLoading(true);
      const response = await authService.login(credentials);
      
      if (response.user && response.token) {
        // Fetch enhanced user data with roles and permissions
        const enhancedUser = await fetchEnhancedUserData(response.user);
        
        setUser(enhancedUser);
        setIsAuthenticated(true);
        toast.success('Đăng nhập thành công!');
      } else {
        console.error('❌ AuthContext: Invalid response structure:', response);
        throw new Error('Đăng nhập thất bại - phản hồi không hợp lệ');
      }
    } catch (error) {
      console.error('❌ AuthContext: Login failed:', error);
      const errorMessage = error instanceof Error ? error.message : 'Đăng nhập thất bại';
      toast.error(errorMessage);
      throw error;
    } finally {
      setLoading(false);
    }
  }, [fetchEnhancedUserData]);

  const register = useCallback(async (data: RegisterRequest): Promise<void> => {
    try {
      setLoading(true);
      const response = await authService.register(data);
      
      if (response.user && response.token) {
        // Fetch enhanced user data with roles and permissions
        const enhancedUser = await fetchEnhancedUserData(response.user);
        
        setUser(enhancedUser);
        setIsAuthenticated(true);
        toast.success('Đăng ký thành công!');
      } else {
        console.error('❌ AuthContext: Invalid response structure:', response);
        throw new Error('Đăng ký thất bại - phản hồi không hợp lệ');
      }
    } catch (error) {
      console.error('❌ AuthContext: Register failed:', error);
      const errorMessage = error instanceof Error ? error.message : 'Đăng ký thất bại';
      toast.error(errorMessage);
      throw error;
    } finally {
      setLoading(false);
    }
  }, [fetchEnhancedUserData]);

  const logout = useCallback(async (): Promise<void> => {
    try {
      setLoading(true);
      await authService.logout();
      setUser(null);
      setIsAuthenticated(false);
      toast.success('Đăng xuất thành công!');
    } catch (error) {
      console.error('Logout error:', error);
      // Vẫn clear state local ngay cả khi API call thất bại
      setUser(null);
      setIsAuthenticated(false);
      toast.error('Có lỗi khi đăng xuất, nhưng bạn đã được đăng xuất khỏi ứng dụng');
    } finally {
      setLoading(false);
    }
  }, []);

  const refreshToken = useCallback(async (): Promise<void> => {
    try {
      await authService.refreshToken();
      // Token được refresh thành công, có thể cập nhật user info nếu cần
      const currentUser = await authService.getCurrentUser();
      if (currentUser) {
        const enhancedUser = await fetchEnhancedUserData(currentUser);
        setUser(enhancedUser);
        setIsAuthenticated(true);
      }
    } catch (error) {
      console.error('Token refresh failed:', error);
      // Refresh failed, logout user and redirect
      redirectToLogin('Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.');
      throw error;
    }
  }, [logout, fetchEnhancedUserData, redirectToLogin]);

  const updateUser = useCallback((updatedUser: Partial<EnhancedUser>): void => {
    setUser(prevUser => {
      if (!prevUser) return null;
      return { ...prevUser, ...updatedUser };
    });
  }, []);

  // ============================================================================
  // REFRESH USER ROLES & PERMISSIONS
  // ============================================================================

  const refreshUserRoles = useCallback(async (): Promise<void> => {
    if (!user) return;
    
    try {
      const enhancedUser = await fetchEnhancedUserData(user);
      setUser(enhancedUser);
    } catch (error) {
      console.error('❌ Failed to refresh user roles:', error);
    }
  }, [user, fetchEnhancedUserData]);

  // ============================================================================
  // CONTEXT VALUE
  // ============================================================================

  const contextValue: AuthContextType = {
    user,
    loading,
    isAuthenticated,
    login,
    register,
    logout,
    refreshToken,
    updateUser,
    refreshUserRoles, // Add new method
  };

  return (
    <AuthContext.Provider value={contextValue}>
      {children}
    </AuthContext.Provider>
  );
}

// ============================================================================
// CUSTOM HOOK
// ============================================================================

export function useAuth(): AuthContextType {
  const context = useContext(AuthContext);
  
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  
  return context;
}

// ============================================================================
// HOC FOR AUTHENTICATION REQUIREMENT
// ============================================================================

export function withAuth<P extends object>(
  Component: React.ComponentType<P>
): React.ComponentType<P> {
  return function AuthenticatedComponent(props: P) {
    const { isAuthenticated, loading } = useAuth();
    const router = useRouter();

    // Always call useEffect at the top level, never conditionally
    React.useEffect(() => {
      if (!loading && !isAuthenticated) {
        router.push('/auth/login');
      }
    }, [loading, isAuthenticated, router]);

    if (loading) {
      return (
        <div className="min-h-screen flex items-center justify-center">
          <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-blue-600"></div>
        </div>
      );
    }

    if (!isAuthenticated) {
      // Show loading state while redirecting
      return (
        <div className="min-h-screen flex items-center justify-center">
          <div className="text-center">
            <div className="animate-spin rounded-full h-16 w-16 border-b-2 border-blue-600 mx-auto mb-4"></div>
            <p className="text-gray-600">
              Đang chuyển hướng đến trang đăng nhập...
            </p>
          </div>
        </div>
      );
    }

    return <Component {...props} />;
  };
}

// ============================================================================
// ENHANCED PERMISSION CHECKING HOOKS
// ============================================================================

export function usePermissions() {
  const { user } = useAuth();

  const hasPermission = useCallback((resource: string, action: string): boolean => {
    if (!user || !user.permissions) return false;

    // Check direct permissions
    const hasDirectPermission = user.permissions.some(permission => 
      permission.resource === resource && 
      permission.action === action
    );

    if (hasDirectPermission) return true;

    // Check role-based permissions
    if (user.enhancedRoles && user.enhancedRoles.length > 0) {
      return user.enhancedRoles.some(role => 
        role.permissions.some(permission => 
          permission.resource === resource && 
          permission.action === action &&
          permission.status === 'ACTIVE'
        )
      );
    }

    return false;
  }, [user]);

  const hasRole = useCallback((roleName: string): boolean => {
    if (!user || !user.enhancedRoles) return false;

    return user.enhancedRoles.some(role => 
      role.name === roleName && 
      role.status === 'ACTIVE'
    );
  }, [user]);

  const hasMinimumRoleLevel = useCallback((minLevel: number): boolean => {
    if (!user || !user.enhancedRoles) return false;

    return user.enhancedRoles.some(role => 
      role.level >= minLevel && 
      role.status === 'ACTIVE'
    );
  }, [user]);

  const getUserHighestRoleLevel = useCallback((): number => {
    if (!user || !user.enhancedRoles || user.enhancedRoles.length === 0) return 0;
    return Math.max(...user.enhancedRoles.map(role => role.level));
  }, [user]);

  const getUserRoles = useCallback(() => {
    return user?.enhancedRoles || [];
  }, [user]);

  const getUserPermissions = useCallback(() => {
    return user?.permissions || [];
  }, [user]);

  return {
    hasPermission,
    hasRole,
    hasMinimumRoleLevel,
    getUserHighestRoleLevel,
    getUserRoles,
    getUserPermissions,
  };
} 