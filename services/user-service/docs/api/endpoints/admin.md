# Admin Endpoints Documentation

## 📋 Overview

Admin endpoints cho user management, role/permission management, và organization management (Super Admin only).

**Authorization**: All endpoints require Super Admin role or specific admin permissions.

## Admin User Management

### Get All Users

**GET** `/api/admin/users`

**Query Parameters:**
- `organizationId` - Filter by organization
- `limit` - Default: 20
- `offset` - Default: 0
- `search` - Search by name, email, userId

**Response:** `200 OK`
```json
{
  "success": true,
  "data": {
    "users": [...],
    "total": 100,
    "limit": 20,
    "offset": 0
  }
}
```

### Get User with Roles

**GET** `/api/admin/users/:userId`

Lấy user details với roles và permissions.

**Response:** `200 OK`
```json
{
  "success": true,
  "data": {
    "userId": "user-123",
    "email": "user@example.com",
    "firstName": "John",
    "lastName": "Doe",
    "emailVerified": true,
    "status": "ACTIVE",
    "profileCompleteness": 80,
    "userRoles": [
      {
        "role": {
          "name": "Organization Admin",
          "level": 8,
          "rolePermissions": [...]
        }
      }
    ]
  }
}
```

### Create User

**POST** `/api/admin/users`

Tạo user mới (with Auth Service registration).

**Request Body:**
```json
{
  "firstName": "New",
  "lastName": "User",
  "email": "newuser@example.com",
  "password": "SecurePass123!",
  "organizationId": "org-123",
  "roleId": "role-456"
}
```

**Response:** `201 Created`

### Update User

**PUT** `/api/admin/users/:userId`

Cập nhật user information.

**Response:** `200 OK`

### Delete User

**DELETE** `/api/admin/users/:userId`

Soft delete user và deactivate roles.

**Response:** `200 OK`

### Update User Status

**PUT** `/api/admin/users/:userId/status`

Activate hoặc deactivate user.

**Request Body:**
```json
{
  "status": "ACTIVE" // or "INACTIVE"
}
```

**Response:** `200 OK`

## Examples

### Create User Flow

```javascript
// Create user in both Auth Service and User Service
const createUser = await axios.post(
  'http://localhost:7002/api/admin/users',
  {
    firstName: 'Jane',
    lastName: 'Smith',
    email: 'jane@company.com',
    password: 'SecurePass123!',
    organizationId: 'org-123',
    roleId: 'member-role-id'
  },
  {
    headers: { Authorization: `Bearer ${adminToken}` }
  }
);

// User now has:
// - Auth account (can login)
// - User profile in User Service
// - Organization membership
// - Assigned role
```

### Manage User Status

```javascript
// Deactivate user
await axios.put(
  'http://localhost:7002/api/admin/users/user-123/status',
  { status: 'INACTIVE' },
  { headers: { Authorization: `Bearer ${adminToken}` } }
);

// User cannot login
// All roles deactivated
```

