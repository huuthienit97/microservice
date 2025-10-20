-- ============================================================================
-- Setup Super Admin Account for User Service
-- Email: hongochai10@icloud.com
-- User ID: cmgx9s86m0000mip4tmod23ef
-- ============================================================================

BEGIN;

-- Step 1: Create all system permissions
-- User Management Permissions
INSERT INTO permissions (id, name, resource, action, category, description, "isActive", "createdAt", "updatedAt") VALUES
('perm_users_read', 'users.read', 'users', 'read', 'user_management', 'View users', true, NOW(), NOW()),
('perm_users_create', 'users.create', 'users', 'create', 'user_management', 'Create users', true, NOW(), NOW()),
('perm_users_update', 'users.update', 'users', 'update', 'user_management', 'Update users', true, NOW(), NOW()),
('perm_users_delete', 'users.delete', 'users', 'delete', 'user_management', 'Delete users', true, NOW(), NOW()),
('perm_users_manage_roles', 'users.manage_roles', 'users', 'manage_roles', 'user_management', 'Manage user roles', true, NOW(), NOW()),

-- Role Management Permissions
('perm_roles_read', 'roles.read', 'roles', 'read', 'rbac', 'View roles', true, NOW(), NOW()),
('perm_roles_create', 'roles.create', 'roles', 'create', 'rbac', 'Create roles', true, NOW(), NOW()),
('perm_roles_update', 'roles.update', 'roles', 'update', 'rbac', 'Update roles', true, NOW(), NOW()),
('perm_roles_delete', 'roles.delete', 'roles', 'delete', 'rbac', 'Delete roles', true, NOW(), NOW()),

-- Permission Management
('perm_permissions_read', 'permissions.read', 'permissions', 'read', 'rbac', 'View permissions', true, NOW(), NOW()),
('perm_permissions_create', 'permissions.create', 'permissions', 'create', 'rbac', 'Create permissions', true, NOW(), NOW()),
('perm_permissions_update', 'permissions.update', 'permissions', 'update', 'rbac', 'Update permissions', true, NOW(), NOW()),
('perm_permissions_delete', 'permissions.delete', 'permissions', 'delete', 'rbac', 'Delete permissions', true, NOW(), NOW()),

-- Organization Management
('perm_orgs_read', 'organizations.read', 'organizations', 'read', 'organization', 'View organizations', true, NOW(), NOW()),
('perm_orgs_create', 'organizations.create', 'organizations', 'create', 'organization', 'Create organizations', true, NOW(), NOW()),
('perm_orgs_update', 'organizations.update', 'organizations', 'update', 'organization', 'Update organizations', true, NOW(), NOW()),
('perm_orgs_delete', 'organizations.delete', 'organizations', 'delete', 'organization', 'Delete organizations', true, NOW(), NOW()),
('perm_orgs_manage_members', 'organizations.manage_members', 'organizations', 'manage_members', 'organization', 'Manage organization members', true, NOW(), NOW()),

-- Team Management
('perm_teams_read', 'teams.read', 'teams', 'read', 'team', 'View teams', true, NOW(), NOW()),
('perm_teams_create', 'teams.create', 'teams', 'create', 'team', 'Create teams', true, NOW(), NOW()),
('perm_teams_update', 'teams.update', 'teams', 'update', 'team', 'Update teams', true, NOW(), NOW()),
('perm_teams_delete', 'teams.delete', 'teams', 'delete', 'team', 'Delete teams', true, NOW(), NOW()),
('perm_teams_manage_members', 'teams.manage_members', 'teams', 'manage_members', 'team', 'Manage team members', true, NOW(), NOW()),

-- Blog Management
('perm_blog_read', 'blog.read', 'blog', 'read', 'content', 'View blog posts', true, NOW(), NOW()),
('perm_blog_create', 'blog.create', 'blog', 'create', 'content', 'Create blog posts', true, NOW(), NOW()),
('perm_blog_update', 'blog.update', 'blog', 'update', 'content', 'Update blog posts', true, NOW(), NOW()),
('perm_blog_delete', 'blog.delete', 'blog', 'delete', 'content', 'Delete blog posts', true, NOW(), NOW()),
('perm_blog_moderate', 'blog.moderate', 'blog', 'moderate', 'content', 'Moderate blog content', true, NOW(), NOW()),

-- Storage Management
('perm_storage_read', 'storage.read', 'storage', 'read', 'storage', 'View files', true, NOW(), NOW()),
('perm_storage_upload', 'storage.upload', 'storage', 'upload', 'storage', 'Upload files', true, NOW(), NOW()),
('perm_storage_delete', 'storage.delete', 'storage', 'delete', 'storage', 'Delete files', true, NOW(), NOW()),
('perm_storage_manage', 'storage.manage', 'storage', 'manage', 'storage', 'Full storage management', true, NOW(), NOW()),

-- System Admin
('perm_system_admin', 'system.admin', 'system', 'admin', 'system', 'Full system administration', true, NOW(), NOW()),
('perm_system_config', 'system.config', 'system', 'config', 'system', 'System configuration', true, NOW(), NOW()),
('perm_system_audit', 'system.audit', 'system', 'audit', 'system', 'View audit logs', true, NOW(), NOW()),

-- NFT Service
('perm_nft_read', 'nft.read', 'nft', 'read', 'nft', 'View NFTs', true, NOW(), NOW()),
('perm_nft_create', 'nft.create', 'nft', 'create', 'nft', 'Create NFTs', true, NOW(), NOW()),
('perm_nft_update', 'nft.update', 'nft', 'update', 'nft', 'Update NFTs', true, NOW(), NOW()),
('perm_nft_delete', 'nft.delete', 'nft', 'delete', 'nft', 'Delete NFTs', true, NOW(), NOW()),

-- Wallet Service
('perm_wallet_read', 'wallet.read', 'wallet', 'read', 'wallet', 'View wallets', true, NOW(), NOW()),
('perm_wallet_create', 'wallet.create', 'wallet', 'create', 'wallet', 'Create wallets', true, NOW(), NOW()),
('perm_wallet_manage', 'wallet.manage', 'wallet', 'manage', 'wallet', 'Manage wallets', true, NOW(), NOW()),

-- Points Service
('perm_points_read', 'points.read', 'points', 'read', 'points', 'View points', true, NOW(), NOW()),
('perm_points_grant', 'points.grant', 'points', 'grant', 'points', 'Grant points', true, NOW(), NOW()),
('perm_points_manage', 'points.manage', 'points', 'manage', 'points', 'Manage points system', true, NOW(), NOW()),

-- Challenge Service
('perm_challenge_read', 'challenge.read', 'challenge', 'read', 'challenge', 'View challenges', true, NOW(), NOW()),
('perm_challenge_create', 'challenge.create', 'challenge', 'create', 'challenge', 'Create challenges', true, NOW(), NOW()),
('perm_challenge_update', 'challenge.update', 'challenge', 'update', 'challenge', 'Update challenges', true, NOW(), NOW()),
('perm_challenge_delete', 'challenge.delete', 'challenge', 'delete', 'challenge', 'Delete challenges', true, NOW(), NOW())
ON CONFLICT (name) DO NOTHING;

-- Step 2: Create super_admin role
INSERT INTO roles (id, name, description, level, "isSystem", "isCustom", "isActive", "createdAt", "updatedAt") VALUES
('role_super_admin', 'super_admin', 'Super Administrator with full system access', 999, true, false, true, NOW(), NOW())
ON CONFLICT (name, "organizationId") DO NOTHING;

-- Step 3: Assign all permissions to super_admin role
INSERT INTO role_permissions (id, "roleId", "permissionId", conditions, "isActive", "createdAt", "updatedAt")
SELECT 
  'rp_' || p.id AS id,
  'role_super_admin' AS "roleId",
  p.id AS "permissionId",
  '{}'::jsonb AS conditions,
  true AS "isActive",
  NOW() AS "createdAt",
  NOW() AS "updatedAt"
FROM permissions p
WHERE p."isActive" = true
ON CONFLICT ("roleId", "permissionId") DO NOTHING;

-- Step 4: Assign super_admin role to user cmgx9s86m0000mip4tmod23ef
INSERT INTO user_roles (id, "userId", "roleId", "assignedBy", "isActive", "createdAt", "updatedAt") VALUES
('ur_super_admin_cmgx9s86m', 'cmgx9s86m0000mip4tmod23ef', 'role_super_admin', 'cmgx9s86m0000mip4tmod23ef', true, NOW(), NOW())
ON CONFLICT ("userId", "roleId", "organizationId") DO NOTHING;

-- Step 5: Create permission cache for instant access
INSERT INTO user_permission_cache (id, "userId", permissions, "roleLevel", "lastUpdated", "expiresAt")
SELECT 
  'cache_' || 'cmgx9s86m0000mip4tmod23ef' AS id,
  'cmgx9s86m0000mip4tmod23ef' AS "userId",
  jsonb_agg(p.name) AS permissions,
  999 AS "roleLevel",
  NOW() AS "lastUpdated",
  NOW() + INTERVAL '7 days' AS "expiresAt"
FROM permissions p
WHERE p."isActive" = true
ON CONFLICT ("userId", "organizationId", "teamId") DO UPDATE SET
  permissions = EXCLUDED.permissions,
  "roleLevel" = EXCLUDED."roleLevel",
  "lastUpdated" = NOW(),
  "expiresAt" = NOW() + INTERVAL '7 days';

COMMIT;

-- Verification queries
SELECT 
  '✅ Setup Complete!' AS status,
  (SELECT COUNT(*) FROM permissions) AS total_permissions,
  (SELECT COUNT(*) FROM roles WHERE name = 'super_admin') AS super_admin_role,
  (SELECT COUNT(*) FROM role_permissions WHERE "roleId" = 'role_super_admin') AS assigned_permissions,
  (SELECT COUNT(*) FROM user_roles WHERE "userId" = 'cmgx9s86m0000mip4tmod23ef' AND "roleId" = 'role_super_admin') AS user_has_role;

