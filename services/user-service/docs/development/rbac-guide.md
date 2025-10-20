# RBAC Development Guide

## 📋 Overview

Guide cho developers để làm việc với RBAC system trong User Service.

## 🎯 Adding New Roles

### System Roles

System roles are predefined và cannot be deleted.

**Add via migration:**

```sql
INSERT INTO roles (name, description, level, is_system, is_active, organization_id)
VALUES ('New System Role', 'Description', 7, true, true, null);
```

**Add via seed script:**

```javascript
// scripts/setup-rbac.js
const systemRoles = [
  {
    name: 'New System Role',
    description: 'Description',
    level: 7,
    isSystem: true
  }
];
```

### Custom Roles

Organization admins tạo custom roles via API:

```typescript
const role = await UserService.createRole({
  name: 'Project Manager',
  description: 'Manages projects and teams',
  level: 6,
  organizationId: 'org-123',
  permissions: [perm1.id, perm2.id]
});
```

## 🔐 Adding New Permissions

### 1. Define Permission

```typescript
const permission = {
  name: 'projects:manage',  // Format: resource:action
  resource: 'projects',
  action: 'manage',
  category: 'projects',
  description: 'Manage project settings'
};
```

### 2. Add to Database

```typescript
const perm = await UserService.createPermission(permission);
```

### 3. Assign to Roles

```typescript
await prisma.rolePermission.create({
  data: {
    roleId: role.id,
    permissionId: perm.id,
    isActive: true
  }
});
```

### 4. Use in Middleware

```typescript
router.post('/projects',
  authenticateToken,
  requirePermission('projects:manage'),
  ProjectController.create
);
```

## 📏 Role Level Guidelines

### Choosing Role Level

| Level | Type | Use Case |
|-------|------|----------|
| 10 | Super Admin | System administrators |
| 8-9 | Organization Admin | Organization owners, admins |
| 6-7 | Manager | Department heads, team leads |
| 4-5 | Advanced Member | Power users, moderators |
| 2-3 | Member | Regular users |
| 1 | Guest | Limited access users |

### Level Rules

1. **Lower levels cannot assign higher levels**
   ```typescript
   canAssignRole(assignerLevel, targetLevel) {
     return assignerLevel > targetLevel;
   }
   ```

2. **Higher levels inherit lower level permissions** (convention, not enforced)

3. **System roles should use levels 8-10**

4. **Custom roles should use levels 1-7**

## 🏷️ Permission Naming Conventions

### Format

```
resource:action
```

### Resource Names

- Lowercase
- Plural nouns
- Descriptive

Examples:
- `users`, `roles`, `organizations`, `teams`, `projects`

### Action Names

- Lowercase
- Action verbs
- Specific

Common actions:
- `read` - View/get data
- `write` - Create/update data
- `delete` - Delete data
- `manage` - Full CRUD
- `assign` - Assign resources
- `approve` - Approve requests

### Examples

```
users:read          - View user profiles
users:write         - Create/update users
roles:assign        - Assign roles to users
organizations:manage - Full organization management
teams:delete        - Delete teams
```

## 🧪 Testing RBAC Changes

### Test New Role

```typescript
describe('New Custom Role', () => {
  it('should have correct permissions', async () => {
    const role = await UserService.createRole({
      name: 'New Role',
      level: 5,
      permissions: [perm1.id, perm2.id]
    });

    const roleWithPerms = await prisma.role.findUnique({
      where: { id: role.id },
      include: {
        rolePermissions: {
          include: { permission: true }
        }
      }
    });

    expect(roleWithPerms.rolePermissions).toHaveLength(2);
  });
});
```

### Test New Permission

```typescript
describe('New Permission', () => {
  it('should work in authorization check', async () => {
    const user = await createTestUser();
    const role = await createRoleWithPermission('new:permission');
    await assignRoleToUser(user.id, role.id);

    const permissions = await UserService.getUserPermissions(user.id);
    
    const hasPermission = permissions.some(p => p.name === 'new:permission');
    expect(hasPermission).toBe(true);
  });
});
```

### Test Authorization

```typescript
describe('Authorization with New Permission', () => {
  it('should allow access with permission', async () => {
    mockRequest.user = {
      permissions: ['new:permission']
    };

    const middleware = requirePermission('new:permission');
    middleware(mockRequest, mockResponse, mockNext);

    expect(mockNext).toHaveBeenCalled();
  });
});
```

## 📊 RBAC Data Management

### Seed RBAC Data

```bash
npm run setup:rbac
```

This creates:
- System roles (Super Admin, Organization Admin, Member)
- Base permissions (users, roles, organizations, teams)
- Default role-permission mappings

### Reset RBAC Data

```sql
-- Reset roles (keep system roles)
UPDATE roles SET is_active = false WHERE is_system = false;

-- Reset custom permissions
UPDATE permissions SET is_active = false WHERE name LIKE 'custom:%';

-- Clear user role assignments
UPDATE user_roles SET is_active = false;
```

### Backup RBAC Data

```bash
# Export roles and permissions
npx prisma db pull
```

## 🔍 Debugging RBAC Issues

### Check User Permissions

```typescript
const permissions = await UserService.getUserPermissions(userId);
console.log('User permissions:', permissions.map(p => p.name));
```

### Check User Roles

```typescript
const roles = await UserService.getUserRoles(userId);
console.log('User roles:', roles.map(r => r.name));
```

### Check Role Permissions

```typescript
const role = await prisma.role.findUnique({
  where: { id: roleId },
  include: {
    rolePermissions: {
      include: { permission: true }
    }
  }
});

console.log('Role permissions:', 
  role.rolePermissions.map(rp => rp.permission.name)
);
```

### Verify Cache

```typescript
const cache = await UserService.getUserPermissionCache(userId);
console.log('Cached permissions:', cache?.permissions);
console.log('Cache expires:', cache?.expiresAt);
```

## 📝 Best Practices

### 1. Permission Granularity

```typescript
// ✅ Good: Specific permissions
'users:read'
'users:write'
'users:delete'

// ❌ Bad: Too generic
'users:all'
'users:manage'
```

### 2. Role Naming

```typescript
// ✅ Good: Descriptive names
'Project Manager'
'Team Lead'
'Content Moderator'

// ❌ Bad: Generic names
'Role 1'
'Custom Role'
'Test'
```

### 3. Permission Checks

```typescript
// ✅ Good: Check specific permission
requirePermission('users:delete')

// ❌ Bad: Check role instead of permission
requireRole('admin') // What if we add new admin types?
```

### 4. Organization Scoping

```typescript
// ✅ Good: Always specify scope when relevant
await assignRole({
  userId,
  roleId,
  organizationId: 'org-123'
});

// ⚠️ Caution: Null organization = system-wide
await assignRole({
  userId,
  roleId,
  organizationId: null // System-wide role
});
```

## 🚀 Advanced Topics

### Custom Permission Conditions

Future feature - permissions with conditions:

```typescript
const permission = {
  name: 'users:delete',
  conditions: {
    scope: 'own',           // Only own resources
    timeRestriction: 'business_hours',
    ipWhitelist: ['192.168.1.0/24']
  }
};
```

### Dynamic Role Creation

Users có thể request custom roles:

```typescript
const requestData = {
  roleName: 'Custom Department Head',
  permissions: ['users:read', 'teams:write'],
  justification: 'Need to manage department team'
};

// Submit for admin approval
```

### Role Templates

Predefined role templates for common use cases:

```typescript
const ROLE_TEMPLATES = {
  'content-moderator': {
    permissions: ['posts:read', 'posts:write', 'comments:delete']
  },
  'support-agent': {
    permissions: ['users:read', 'tickets:write']
  }
};
```

