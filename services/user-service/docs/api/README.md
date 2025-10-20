# User Service API Documentation

## 📋 Overview

User Service quản lý user profiles, RBAC (Role-Based Access Control), organizations, và teams trong hệ thống microservice.

**Base URL**: `http://localhost:7002`  
**Port**: 7002  
**Database**: PostgreSQL (Neon)

## 🔐 Authentication

### JWT Bearer Token

Tất cả authenticated endpoints yêu cầu JWT token trong Authorization header:

```http
Authorization: Bearer <your-jwt-token>
```

### Lấy JWT Token

Login qua Auth Service để lấy token:

```bash
curl -X POST http://localhost:7001/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "user@example.com",
    "password": "yourpassword"
  }'
```

Response:
```json
{
  "success": true,
  "data": {
    "user": { "id": "...", "email": "..." },
    "token": "eyJhbGciOiJIUzI1NiIs...",
    "refreshToken": "..."
  }
}
```

### Admin Test Account

**Email**: `hongochai10@icloud.com`  
**Password**: `Hai@2025`  
**Roles**: Super Admin (full permissions)

## 🎯 Authorization

### RBAC System

User Service sử dụng RBAC system với:
- **Roles**: Hierarchical roles với levels (1-10)
- **Permissions**: Resource-action format (`resource:action`)
- **Scopes**: System-wide, Organization-scoped, Team-scoped

### System Roles

| Role | Level | Description |
|------|-------|-------------|
| Super Admin | 10 | Full system access |
| Organization Admin | 8 | Organization administrator |
| Member | 3 | Regular member |
| Guest | 1 | Read-only access |

### Permission Format

Permissions theo format `resource:action`:

```
users:read       - Read user information
users:write      - Create/update users
users:delete     - Delete users
roles:write      - Manage roles
organizations:write - Manage organizations
```

### Wildcard Permissions

- `*` - All permissions
- `users:*` - All user permissions
- `organizations:*` - All organization permissions

## 📚 API Endpoints

### Health Check

**GET** `/api/health`

Check service health status.

**Response:**
```json
{
  "success": true,
  "data": {
    "service": "user-service",
    "status": "healthy",
    "timestamp": "2025-01-XX..."
  }
}
```

### Profile Management

See [Profile Endpoints](./endpoints/profile.md)

### RBAC Management

See [RBAC Endpoints](./endpoints/rbac.md)

### Organization Management

See [Organization Endpoints](./endpoints/organization.md)

### Admin Operations

See [Admin Endpoints](./endpoints/admin.md)

## 🔄 Inter-Service Communication

### Service Authentication

Inter-service calls sử dụng service tokens:

```http
X-Service-Token: <service-token>
X-Service-Name: <service-name>
```

Example:
```bash
curl -H "X-Service-Token: your-service-token" \
     -H "X-Service-Name: storage-service" \
     http://localhost:7002/api/users/sync
```

## ⚡ Rate Limiting

Default rate limits:
- **Window**: 15 minutes
- **Max Requests**: 1,000,000 per window

## 🚨 Error Codes

### Common Error Codes

| Code | HTTP Status | Description |
|------|-------------|-------------|
| `NO_TOKEN` | 401 | Access token required |
| `INVALID_TOKEN` | 401 | Invalid or expired token |
| `AUTHENTICATION_REQUIRED` | 401 | Authentication required |
| `INSUFFICIENT_PERMISSIONS` | 403 | Missing required permission |
| `INSUFFICIENT_ROLE` | 403 | Missing required role |
| `NO_ORGANIZATION` | 403 | User must belong to organization |
| `ADMIN_REQUIRED` | 403 | Admin privileges required |
| `USER_NOT_FOUND` | 404 | User not found |
| `PROFILE_NOT_FOUND` | 404 | User profile not found |
| `VALIDATION_ERROR` | 400 | Request validation failed |

### Error Response Format

```json
{
  "success": false,
  "error": {
    "code": "ERROR_CODE",
    "message": "Human-readable error message",
    "details": { }
  }
}
```

## 📊 Response Format

### Success Response

```json
{
  "success": true,
  "data": { },
  "message": "Optional success message"
}
```

### Paginated Response

```json
{
  "success": true,
  "data": {
    "items": [ ],
    "total": 100,
    "limit": 20,
    "offset": 0,
    "hasMore": true
  }
}
```

## 🔗 Related Services

- **Auth Service**: `http://localhost:7001` - Authentication & JWT tokens
- **Storage Service**: `http://localhost:7003` - Avatar storage
- **Blog Service**: `http://localhost:7004` - Content management

## 📖 Additional Resources

- [Profile Endpoints Documentation](./endpoints/profile.md)
- [RBAC Endpoints Documentation](./endpoints/rbac.md)
- [Organization Endpoints Documentation](./endpoints/organization.md)
- [Admin Endpoints Documentation](./endpoints/admin.md)
- [Architecture Overview](../architecture/overview.md)
- [RBAC System Guide](../architecture/rbac-system.md)

## 🛠️ Development

### Running Locally

```bash
# Install dependencies
npm install

# Run migrations
npx prisma migrate dev

# Start service
npm run dev
```

Service will run on `http://localhost:7002`

### Testing

```bash
# Run all tests
npm test

# Run with coverage
npm test -- --coverage

# Run specific test file
npm test user.service.test.ts
```

## 📝 Notes

- All timestamps trong ISO 8601 format
- User IDs từ Auth Service
- Soft deletes cho users, roles, organizations
- Permission cache expires sau 5 minutes

