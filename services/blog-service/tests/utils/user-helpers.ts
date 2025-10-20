/**
 * User Service Test Helpers
 * 
 * Utilities cho testing User Service integration
 * - Mock User Service responses
 * - User profile mock data
 * - Permission/role test data
 */

import axios from 'axios';

/**
 * Mock user profile
 */
export function mockUserProfile(overrides?: any) {
  return {
    id: 'user-123',
    email: 'test@example.com',
    firstName: 'Test',
    lastName: 'User',
    displayName: 'Test User',
    avatar: null,
    roles: ['member'],
    permissions: ['blog:read', 'blog:write'],
    organizationId: null,
    createdAt: new Date(),
    updatedAt: new Date(),
    ...overrides
  };
}

/**
 * Mock admin user profile
 */
export function mockAdminProfile(overrides?: any) {
  return mockUserProfile({
    id: 'admin-123',
    email: 'hongochai10@icloud.com',
    displayName: 'Admin User',
    roles: ['super_admin'],
    permissions: ['*'],
    ...overrides
  });
}

/**
 * Mock organization admin profile
 */
export function mockOrgAdminProfile(organizationId: string, overrides?: any) {
  return mockUserProfile({
    id: 'org-admin-123',
    email: 'org-admin@example.com',
    displayName: 'Org Admin',
    roles: ['org_admin'],
    permissions: ['blog:*', 'category:*', 'comment:moderate'],
    organizationId,
    ...overrides
  });
}

/**
 * Mock User Service response
 */
export function mockUserServiceResponse(user: any) {
  return {
    success: true,
    data: {
      user
    }
  };
}

/**
 * Mock User Service error response
 */
export function mockUserServiceError(message: string = 'User not found') {
  return {
    success: false,
    error: {
      message,
      status: 404
    }
  };
}

/**
 * Get user from User Service (real integration)
 */
export async function getUserFromUserService(
  token: string,
  userId: string
) {
  try {
    const response = await axios.get(
      `${process.env.USER_SERVICE_URL}/api/users/${userId}`,
      {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      }
    );

    return response.data;
  } catch (error: any) {
    throw new Error(`Get user failed: ${error.message}`);
  }
}

/**
 * Check user permissions (real integration)
 */
export async function checkUserPermissions(
  token: string,
  userId: string,
  permissions: string[]
) {
  try {
    const response = await axios.post(
      `${process.env.USER_SERVICE_URL}/api/users/${userId}/check-permissions`,
      { permissions },
      {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      }
    );

    return response.data;
  } catch (error: any) {
    throw new Error(`Check permissions failed: ${error.message}`);
  }
}

/**
 * Mock User Service client for unit tests
 */
export function createMockUserServiceClient() {
  return {
    getUser: jest.fn().mockResolvedValue(mockUserServiceResponse(mockUserProfile())),
    checkPermissions: jest.fn().mockResolvedValue({
      success: true,
      data: {
        hasPermission: true,
        permissions: ['blog:read', 'blog:write']
      }
    }),
    getUserRoles: jest.fn().mockResolvedValue({
      success: true,
      data: {
        roles: ['member']
      }
    }),
    getOrganizationMembers: jest.fn().mockResolvedValue({
      success: true,
      data: {
        members: []
      }
    })
  };
}

/**
 * Role definitions for testing
 */
export const TEST_ROLES = {
  SUPER_ADMIN: {
    name: 'super_admin',
    permissions: ['*']
  },
  ORG_ADMIN: {
    name: 'org_admin',
    permissions: [
      'blog:*',
      'category:*',
      'tag:*',
      'comment:moderate',
      'settings:*'
    ]
  },
  AUTHOR: {
    name: 'author',
    permissions: [
      'blog:create',
      'blog:read',
      'blog:update:own',
      'blog:delete:own',
      'comment:read',
      'comment:reply'
    ]
  },
  MEMBER: {
    name: 'member',
    permissions: [
      'blog:read',
      'comment:read',
      'comment:create'
    ]
  },
  GUEST: {
    name: 'guest',
    permissions: [
      'blog:read:public',
      'comment:read'
    ]
  }
};

/**
 * Permission check helpers
 */
export function hasPermission(userPermissions: string[], requiredPermission: string): boolean {
  // Wildcard check
  if (userPermissions.includes('*')) {
    return true;
  }

  // Exact match
  if (userPermissions.includes(requiredPermission)) {
    return true;
  }

  // Wildcard resource check (e.g., 'blog:*' matches 'blog:read')
  const [resource] = requiredPermission.split(':');
  if (userPermissions.includes(`${resource}:*`)) {
    return true;
  }

  return false;
}

/**
 * Check if user has role
 */
export function hasRole(userRoles: string[], requiredRole: string): boolean {
  return userRoles.includes(requiredRole) || userRoles.includes('super_admin');
}

/**
 * Generate test user with specific permissions
 */
export function generateUserWithPermissions(permissions: string[], overrides?: any) {
  return mockUserProfile({
    permissions,
    ...overrides
  });
}

/**
 * Generate test user with specific roles
 */
export function generateUserWithRoles(roles: string[], overrides?: any) {
  const permissions = roles.flatMap(role => {
    const roleConfig = Object.values(TEST_ROLES).find(r => r.name === role);
    return roleConfig ? roleConfig.permissions : [];
  });

  return mockUserProfile({
    roles,
    permissions,
    ...overrides
  });
}

