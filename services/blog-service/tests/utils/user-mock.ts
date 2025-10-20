/**
 * User Service Mock Utilities
 * 
 * Mock responses từ User Service cho unit testing
 */

/**
 * Mock user profile
 */
export interface MockUser {
  id: string;
  email: string;
  username?: string;
  fullName?: string;
  avatar?: string;
  role: string;
  permissions: string[];
  organizationId?: string;
  organizationRole?: string;
  isActive: boolean;
  createdAt: Date;
}

/**
 * User roles
 */
export enum UserRole {
  SUPER_ADMIN = 'super_admin',
  ORG_ADMIN = 'org_admin',
  CONTENT_MANAGER = 'content_manager',
  MEMBER = 'member'
}

/**
 * Role to permissions mapping
 */
export const ROLE_PERMISSIONS: Record<string, string[]> = {
  super_admin: [
    'blog:create', 'blog:read', 'blog:update', 'blog:delete',
    'blog:publish', 'blog:approve', 'blog:moderate',
    'category:create', 'category:read', 'category:update', 'category:delete',
    'tag:create', 'tag:read', 'tag:update', 'tag:delete',
    'comment:create', 'comment:read', 'comment:update', 'comment:delete', 'comment:moderate',
    'analytics:read', 'settings:read', 'settings:update',
    '*' // All permissions
  ],
  org_admin: [
    'blog:create', 'blog:read', 'blog:update', 'blog:delete',
    'blog:publish', 'blog:approve',
    'category:create', 'category:read', 'category:update', 'category:delete',
    'tag:create', 'tag:read', 'tag:update', 'tag:delete',
    'comment:read', 'comment:moderate',
    'analytics:read'
  ],
  content_manager: [
    'blog:create', 'blog:read', 'blog:update',
    'category:read',
    'tag:create', 'tag:read',
    'comment:read',
    'media:upload', 'media:read'
  ],
  member: [
    'blog:read',
    'category:read',
    'tag:read',
    'comment:create', 'comment:read'
  ]
};

/**
 * Generate mock user
 * 
 * @param overrides - Optional overrides for default values
 * @returns Mock user object
 */
export function generateMockUser(overrides?: Partial<MockUser>): MockUser {
  const role = overrides?.role || UserRole.MEMBER;
  const id = overrides?.id || `user-${Date.now()}`;
  
  return {
    id,
    email: overrides?.email || `user-${id}@example.com`,
    username: overrides?.username || `user${id.substring(0, 8)}`,
    fullName: overrides?.fullName || `Test User ${id.substring(0, 8)}`,
    avatar: overrides?.avatar,
    role,
    permissions: overrides?.permissions || ROLE_PERMISSIONS[role] || [],
    organizationId: overrides?.organizationId,
    organizationRole: overrides?.organizationRole,
    isActive: overrides?.isActive ?? true,
    createdAt: overrides?.createdAt || new Date(),
    ...overrides
  };
}

/**
 * Generate admin user
 * 
 * @returns Mock admin user
 */
export function generateAdminUser(): MockUser {
  return generateMockUser({
    id: 'admin-user-id',
    email: 'hongochai10@icloud.com',
    username: 'admin',
    fullName: 'Super Admin',
    role: UserRole.SUPER_ADMIN,
    permissions: ROLE_PERMISSIONS.super_admin
  });
}

/**
 * Generate org admin user
 * 
 * @param organizationId - Organization ID
 * @returns Mock org admin user
 */
export function generateOrgAdminUser(organizationId: string): MockUser {
  return generateMockUser({
    role: UserRole.ORG_ADMIN,
    organizationId,
    organizationRole: 'admin',
    permissions: ROLE_PERMISSIONS.org_admin
  });
}

/**
 * Generate content manager user
 * 
 * @param organizationId - Organization ID
 * @returns Mock content manager user
 */
export function generateContentManagerUser(organizationId: string): MockUser {
  return generateMockUser({
    role: UserRole.CONTENT_MANAGER,
    organizationId,
    organizationRole: 'content_manager',
    permissions: ROLE_PERMISSIONS.content_manager
  });
}

/**
 * Mock user profile response
 * 
 * @param user - User object
 * @returns Mock response
 */
export function mockUserProfileResponse(user: MockUser) {
  return {
    success: true,
    data: {
      user
    }
  };
}

/**
 * Mock batch users response
 * 
 * @param userIds - Array of user IDs
 * @returns Mock response with users
 */
export function mockBatchUsersResponse(userIds: string[]) {
  const users = userIds.map(id => generateMockUser({ id }));
  
  return {
    success: true,
    data: {
      users
    }
  };
}

/**
 * Mock user roles response
 * 
 * @param userId - User ID
 * @param role - User role
 * @param permissions - User permissions
 * @returns Mock response
 */
export function mockUserRolesResponse(userId: string, role: string, permissions: string[]) {
  return {
    success: true,
    data: {
      userId,
      role,
      permissions,
      organizationRoles: []
    }
  };
}

/**
 * Create mock User Service client
 */
export function createMockUserClient() {
  return {
    get: jest.fn(),
    post: jest.fn(),
    put: jest.fn(),
    delete: jest.fn()
  };
}

/**
 * Setup mock User Service responses
 * 
 * @param mockClient - Mock axios client
 */
export function setupUserMocks(mockClient: any) {
  // Mock get user profile
  mockClient.get.mockImplementation((url: string) => {
    const userIdMatch = url.match(/\/users\/([^/]+)/);
    if (userIdMatch) {
      const userId = userIdMatch[1];
      const user = generateMockUser({ id: userId });
      return Promise.resolve({
        data: mockUserProfileResponse(user)
      });
    }
    
    // Mock batch users
    if (url.includes('/users/batch')) {
      return Promise.resolve({
        data: mockBatchUsersResponse(['user-1', 'user-2'])
      });
    }
    
    return Promise.reject(new Error('Unknown endpoint'));
  });

  // Mock get user roles
  mockClient.get.mockImplementation((url: string) => {
    if (url.includes('/roles')) {
      return Promise.resolve({
        data: mockUserRolesResponse('test-user-id', UserRole.MEMBER, ROLE_PERMISSIONS.member)
      });
    }
    return Promise.resolve({ data: mockUserProfileResponse(generateMockUser()) });
  });
}

/**
 * Check if user has permission
 * 
 * @param permissions - User permissions array
 * @param requiredPermission - Required permission
 * @returns Boolean indicating if user has permission
 */
export function hasPermission(permissions: string[], requiredPermission: string): boolean {
  // Super admin has all permissions
  if (permissions.includes('*')) {
    return true;
  }
  
  return permissions.includes(requiredPermission);
}

/**
 * Check if user has any of the permissions
 * 
 * @param permissions - User permissions array
 * @param requiredPermissions - Array of required permissions
 * @returns Boolean indicating if user has any permission
 */
export function hasAnyPermission(permissions: string[], requiredPermissions: string[]): boolean {
  if (permissions.includes('*')) {
    return true;
  }
  
  return requiredPermissions.some(perm => permissions.includes(perm));
}

/**
 * Check if user has all permissions
 * 
 * @param permissions - User permissions array
 * @param requiredPermissions - Array of required permissions
 * @returns Boolean indicating if user has all permissions
 */
export function hasAllPermissions(permissions: string[], requiredPermissions: string[]): boolean {
  if (permissions.includes('*')) {
    return true;
  }
  
  return requiredPermissions.every(perm => permissions.includes(perm));
}

