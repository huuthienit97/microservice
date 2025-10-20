# RBAC Endpoints Documentation

## 📋 Overview

RBAC (Role-Based Access Control) endpoints cho role management, permission management, và role assignment.

## Role Management

### Get All Roles

**GET** `/api/admin/roles`

Lấy danh sách tất cả roles.

**Authentication**: Required  
**Authorization**: Admin

**Query Parameters:**
- `organizationId` (optional) - Filter by organization

**Response:** `200 OK`
```json
{
  "success": true,
  "data": [
    {
      "id": "role-123",
      "name": "Super Admin",
      "description": "Full system access",
      "level": 10,
      "isSystem": true,
      "isCustom": false,
      "organizationId": null,
      "rolePermissions": [
        {
          "permission": {
            "name": "users:read",
            "resource": "users",
            "action": "read"
          }
        }
      ],
      "_count": {
        "userRoles": 5
      }
    }
  ]
}
```

### Create Role

**POST** `/api/admin/roles`

Tạo custom role mới.

**Authentication**: Required  
**Authorization**: Admin with `roles:write`

**Request Body:**
```json
{
  "name": "Custom Manager",
  "description": "Custom manager role",
  "level": 6,
  "organizationId": null,
  "permissions": ["perm-1", "perm-2"]
}
```

**Response:** `201 Created`
```json
{
  "success": true,
  "data": {
    "id": "role-456",
    "name": "Custom Manager",
    "level": 6,
    "isCustom": true,
    "isSystem": false
  },
  "message": "Role created successfully"
}
```

### Update Role

**PUT** `/api/admin/roles/:roleId`

Cập nhật role.

**Request Body:**
```json
{
  "name": "Updated Role Name",
  "description": "Updated description",
  "level": 7,
  "permissions": ["perm-1", "perm-3"]
}
```

**Response:** `200 OK`

### Delete Role

**DELETE** `/api/admin/roles/:roleId`

Xóa role (soft delete).

**Response:** `200 OK`

**Error**: Cannot delete role assigned to users

## Permission Management

### Get All Permissions

**GET** `/api/admin/permissions`

Lấy danh sách permissions.

**Query Parameters:**
- `category` (optional) - Filter by category (users, roles, organizations, teams)

**Response:** `200 OK`
```json
{
  "success": true,
  "data": [
    {
      "id": "perm-123",
      "name": "users:read",
      "resource": "users",
      "action": "read",
      "category": "users",
      "description": "Read user information",
      "isActive": true,
      "_count": {
        "rolePermissions": 10
      }
    }
  ]
}
```

### Create Permission

**POST** `/api/admin/permissions`

Tạo permission mới.

**Request Body:**
```json
{
  "name": "projects:manage",
  "resource": "projects",
  "action": "manage",
  "category": "projects",
  "description": "Manage projects"
}
```

**Response:** `201 Created`

### Update Permission

**PUT** `/api/admin/permissions/:permissionId`

Cập nhật permission.

**Response:** `200 OK`

### Delete Permission

**DELETE** `/api/admin/permissions/:permissionId`

Xóa permission.

**Response:** `200 OK`

**Error**: Cannot delete permission assigned to roles

## Role Assignment

### Assign Role to User

**POST** `/api/users/:userId/roles`

Assign role cho user.

**Request Body:**
```json
{
  "roleId": "role-123",
  "organizationId": "org-456",
  "assignedBy": "admin-user-id"
}
```

**Response:** `201 Created`
```json
{
  "success": true,
  "data": {
    "id": "user-role-789",
    "userId": "user-123",
    "roleId": "role-123",
    "organizationId": "org-456",
    "assignedBy": "admin-user-id",
    "isActive": true,
    "role": {
      "name": "Organization Admin",
      "level": 8
    }
  }
}
```

### Get User Roles

**GET** `/api/users/:userId/roles`

Lấy danh sách roles của user.

**Query Parameters:**
- `organizationId` (optional) - Filter by organization

**Response:** `200 OK`
```json
{
  "success": true,
  "data": [
    {
      "id": "role-123",
      "name": "Organization Admin",
      "level": 8,
      "organizationId": "org-456"
    }
  ]
}
```

### Remove User Role

**DELETE** `/api/users/:userId/roles/:roleId`

Remove role từ user.

**Response:** `200 OK`

### Get User Permissions

**GET** `/api/users/:userId/permissions`

Lấy tất cả permissions của user (từ all roles).

**Response:** `200 OK`
```json
{
  "success": true,
  "data": [
    {
      "id": "perm-1",
      "name": "users:read",
      "resource": "users",
      "action": "read",
      "category": "users"
    },
    {
      "id": "perm-2",
      "name": "organizations:write",
      "resource": "organizations",
      "action": "write",
      "category": "organizations"
    }
  ]
}
```

## Code Examples

### Assign Role to User

```javascript
const axios = require('axios');

async function assignRole(userId, roleId, organizationId) {
  const response = await axios.post(
    `http://localhost:7002/api/users/${userId}/roles`,
    {
      roleId,
      organizationId,
      assignedBy: 'admin-user-id'
    },
    {
      headers: {
        Authorization: `Bearer ${adminToken}`
      }
    }
  );

  return response.data;
}
```

### Check User Permissions

```javascript
async function checkUserPermission(userId, requiredPermission) {
  const response = await axios.get(
    `http://localhost:7002/api/users/${userId}/permissions`,
    {
      headers: { Authorization: `Bearer ${token}` }
    }
  );

  const permissions = response.data.data;
  return permissions.some(p => p.name === requiredPermission);
}
```

### Create Custom Role

```javascript
async function createCustomRole(organizationId) {
  const response = await axios.post(
    'http://localhost:7002/api/admin/roles',
    {
      name: 'Project Manager',
      description: 'Manages projects and teams',
      level: 6,
      organizationId,
      permissions: [
        'perm-users-read',
        'perm-teams-write',
        'perm-projects-write'
      ]
    },
    {
      headers: { Authorization: `Bearer ${adminToken}` }
    }
  );

  return response.data.data;
}
```

