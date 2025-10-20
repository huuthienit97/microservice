// ============================================================================
// ROUTE CONSTANTS - Centralized route definitions
// ============================================================================

export const ROUTE_PATHS = {
  // Health routes
  HEALTH: '/health',
  
  // Profile routes
  PROFILES: '/profiles',
  PROFILE_BY_ID: '/profiles/:userId',
  PROFILE_SYNC: '/profiles/:userId/sync-from-auth',
  PROFILE_TEST: '/profiles/:userId/test',
  
  // Role & Permission routes
  ROLES_DEFAULT: '/roles/default',
  ROLES_ASSIGN: '/roles/assign',
  ROLES_LIST: '/roles',
  USER_ROLES: '/:userId/roles',
  USER_PERMISSIONS: '/:userId/permissions',
  USER_ROLE_REMOVE: '/:userId/roles/:roleId',
  
  // Organization routes
  ORGANIZATIONS_SYNC: '/organizations/sync',
  ORGANIZATIONS: '/organizations',
  ORGANIZATION_BY_ID: '/organizations/:id',
  ORGANIZATION_MEMBERS: '/organizations/:id/members',
  ORGANIZATION_MEMBER_BY_ID: '/organizations/:id/members/:userId',
  ORGANIZATION_OWNER: '/organizations/:id/owner',
  
  // Admin routes
  ADMIN_ROLES: '/admin/roles',
  ADMIN_ROLE_BY_ID: '/admin/roles/:roleId',
  ADMIN_PERMISSIONS: '/admin/permissions',
  ADMIN_PERMISSION_BY_ID: '/admin/permissions/:permissionId',
  ADMIN_USERS: '/admin/users',
  ADMIN_USER_BY_ID: '/admin/users/:userId',
  ADMIN_USER_STATUS: '/admin/users/:userId/status',
  
  // Admin Organization Management
  ADMIN_ORGANIZATIONS: '/admin/organizations',
  ADMIN_ORGANIZATION_BY_ID: '/admin/organizations/:id',
} as const;

export const SWAGGER_TAGS = {
  HEALTH: 'Health',
  USER_PROFILES: 'User Profiles',
  ROLES_PERMISSIONS: 'Roles & Permissions',
  ORGANIZATIONS: 'Organizations',
  INTER_SERVICE: 'Inter-Service',
  ADMIN_ROLE_MANAGEMENT: 'Admin - Role Management',
  ADMIN_PERMISSION_MANAGEMENT: 'Admin - Permission Management',
  ADMIN_USER_MANAGEMENT: 'Admin - User Management',
  ADMIN_ORGANIZATION_MANAGEMENT: 'Admin - Organization Management',
} as const;

export const SWAGGER_TAG_DESCRIPTIONS = {
  [SWAGGER_TAGS.HEALTH]: 'Service health monitoring và system status',
  [SWAGGER_TAGS.USER_PROFILES]: 'User profile management và extended user data',
  [SWAGGER_TAGS.ROLES_PERMISSIONS]: 'RBAC system management - roles, permissions, assignments',
  [SWAGGER_TAGS.ORGANIZATIONS]: 'Organization và team management',
  [SWAGGER_TAGS.INTER_SERVICE]: 'Service-to-service communication endpoints (Auth Service → User Service)',
  [SWAGGER_TAGS.ADMIN_ROLE_MANAGEMENT]: 'Administrative role management operations',
  [SWAGGER_TAGS.ADMIN_PERMISSION_MANAGEMENT]: 'Administrative permission management operations',
  [SWAGGER_TAGS.ADMIN_USER_MANAGEMENT]: 'Administrative user management operations',
  [SWAGGER_TAGS.ADMIN_ORGANIZATION_MANAGEMENT]: 'Administrative organization management operations',
} as const;

export const HTTP_STATUS = {
  OK: 200,
  CREATED: 201,
  BAD_REQUEST: 400,
  UNAUTHORIZED: 401,
  FORBIDDEN: 403,
  NOT_FOUND: 404,
  CONFLICT: 409,
  INTERNAL_SERVER_ERROR: 500,
} as const;

export const VALIDATION_RULES = {
  UUID_REGEX: /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i,
  MIN_STRING_LENGTH: 2,
  MAX_STRING_LENGTH: 100,
  MAX_BIO_LENGTH: 500,
  MAX_ADDRESS_LENGTH: 200,
  MAX_PHONE_LENGTH: 20,
  MIN_ROLE_LEVEL: 1,
  MAX_ROLE_LEVEL: 99,
  PAGINATION: {
    DEFAULT_LIMIT: 20,
    MAX_LIMIT: 100,
    DEFAULT_OFFSET: 0,
  },
} as const;

export const SECURITY_SCHEMES = {
  BEARER_AUTH: 'bearerAuth',
  SERVICE_AUTH: 'serviceAuth',
} as const;

export const RESPONSE_MESSAGES = {
  SUCCESS: {
    PROFILE_CREATED: 'User profile created successfully',
    PROFILE_UPDATED: 'Profile updated successfully',
    PROFILE_SYNCED: 'Profile synced successfully',
    ROLE_ASSIGNED: 'Role assigned successfully',
    ROLE_REMOVED: 'Role removed successfully',
    ORGANIZATION_SYNCED: 'Organization synced successfully',
    ORGANIZATION_CREATED: 'Organization created successfully',
    ORGANIZATION_UPDATED: 'Organization updated successfully',
    ORGANIZATION_DELETED: 'Organization deleted successfully',
    ORGANIZATION_MEMBER_ADDED: 'Member added to organization successfully',
    ORGANIZATION_MEMBER_REMOVED: 'Member removed from organization successfully',
    ORGANIZATION_OWNER_ASSIGNED: 'Organization owner assigned successfully',
    ROLE_CREATED: 'Role created successfully',
    ROLE_UPDATED: 'Role updated successfully',
    ROLE_DELETED: 'Role deleted successfully',
    PERMISSION_CREATED: 'Permission created successfully',
    PERMISSION_UPDATED: 'Permission updated successfully',
    PERMISSION_DELETED: 'Permission deleted successfully',
    USER_STATUS_UPDATED: 'User status updated successfully',
  },
  ERROR: {
    PROFILE_NOT_FOUND: 'User profile not found',
    PROFILE_EXISTS: 'Profile already exists',
    ROLE_NOT_FOUND: 'Role not found',
    PERMISSION_NOT_FOUND: 'Permission not found',
    USER_NOT_FOUND: 'User not found',
    ORGANIZATION_NOT_FOUND: 'Organization not found',
    ORGANIZATION_EXISTS: 'Organization already exists',
    ORGANIZATION_HAS_MEMBERS: 'Organization has members and cannot be deleted',
    ORGANIZATION_MEMBER_EXISTS: 'User is already a member of this organization',
    ORGANIZATION_MEMBER_NOT_FOUND: 'User is not a member of this organization',
    ORGANIZATION_OWNER_EXISTS: 'Organization already has an owner',
    VALIDATION_ERROR: 'Validation error',
    UNAUTHORIZED: 'Unauthorized',
    FORBIDDEN: 'Forbidden',
    ROLE_IN_USE: 'Role is in use and cannot be deleted',
    PERMISSION_IN_USE: 'Permission is in use and cannot be deleted',
    PERMISSION_EXISTS: 'Permission already exists',
  },
} as const;

export const EXAMPLE_IDS = {
  USER_ID: 'user-123e4567-e89b-12d3-a456-426614174000',
  ORGANIZATION_ID: 'org-123e4567-e89b-12d3-a456-426614174000',
  ROLE_ID: 'role-123e4567-e89b-12d3-a456-426614174000',
  PERMISSION_ID: 'perm-123e4567-e89b-12d3-a456-426614174000',
  USER_ROLE_ID: 'userrole-123e4567-e89b-12d3-a456-426614174000',
} as const; 