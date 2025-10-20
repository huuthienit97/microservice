// ============================================================================
// AUTHENTICATION TYPES
// ============================================================================

export interface User {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  avatar?: string;
  status: 'ACTIVE' | 'INACTIVE' | 'SUSPENDED' | 'PENDING';
  emailVerified: boolean;
  lastLoginAt?: Date;
  createdAt: Date;
  updatedAt: Date;
  organizationId?: string;
  organization?: Organization;
  teams?: Team[];
  roles?: UserRole[];
}

export interface Organization {
  id: string;
  name: string;
  domain: string;
  status: 'ACTIVE' | 'INACTIVE' | 'SUSPENDED';
  settings: Record<string, any>;
  createdAt: Date;
  updatedAt: Date;
}

export interface Team {
  id: string;
  name: string;
  description?: string;
  organizationId: string;
  status: 'ACTIVE' | 'INACTIVE';
  createdAt: Date;
  updatedAt: Date;
}

export interface Role {
  id: string;
  name: string;
  description?: string;
  level: number;
  permissions: Permission[];
  status: 'ACTIVE' | 'INACTIVE';
  createdAt: Date;
  updatedAt: Date;
}

export interface Permission {
  id: string;
  name: string;
  resource: string;
  action: string;
  description?: string;
  status: 'ACTIVE' | 'INACTIVE';
  createdAt: Date;
  updatedAt: Date;
}

export interface UserRole {
  id: string;
  userId: string;
  roleId: string;
  teamId?: string;
  organizationId: string;
  assignedAt: Date;
  assignedBy: string;
  role: Role;
  team?: Team;
  organization: Organization;
}

// ============================================================================
// ENHANCED USER TYPES FOR RBAC
// ============================================================================

export interface EnhancedUser extends User {
  // Enhanced roles with direct access to role data
  enhancedRoles?: Array<{
    id: string;
    name: string;
    level: number;
    permissions: Array<{
      id: string;
      name: string;
      resource: string;
      action: string;
      status: 'ACTIVE' | 'INACTIVE';
      category?: string;
    }>;
    status: 'ACTIVE' | 'INACTIVE';
  }>;
  // Direct permissions for quick access
  permissions?: Array<{
    id: string;
    name: string;
    resource: string;
    action: string;
    category?: string;
  }>;
}

// Auth API Types
export interface LoginRequest {
  email: string;
  password: string;
  rememberMe?: boolean;
}

export interface RegisterRequest {
  email: string;
  password: string;
  firstName: string;
  lastName: string;
  organizationName?: string;
}

export interface AuthResponse {
  user: User;
  token: string;
  refreshToken: string;
}

export interface RefreshTokenResponse {
  success: boolean;
  data: {
    accessToken: string;
    refreshToken: string;
    expiresIn: number;
  };
}

export interface AuthContextType {
  user: EnhancedUser | null;
  loading: boolean;
  isAuthenticated: boolean;
  login: (credentials: LoginRequest) => Promise<void>;
  register: (data: RegisterRequest) => Promise<void>;
  logout: () => Promise<void>;
  refreshToken: () => Promise<void>;
  updateUser: (user: Partial<EnhancedUser>) => void;
  refreshUserRoles?: () => Promise<void>;
}

// Error Types
export interface AuthError {
  code: string;
  message: string;
  details?: Record<string, any>;
}

// Validation Types
export interface FieldError {
  field: string;
  message: string;
}

export interface ValidationErrors {
  errors: FieldError[];
} 