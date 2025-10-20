# User Service Architecture Overview

## 🏗️ System Architecture

User Service là core service quản lý user profiles, RBAC (Role-Based Access Control), organizations, và teams.

```
┌─────────────────────────────────────────────────────────────┐
│                     User Service (Port 7002)                │
├─────────────────────────────────────────────────────────────┤
│                                                             │
│  ┌─────────────┐   ┌──────────────┐   ┌────────────────┐  │
│  │ Controllers │──▶│   Services   │──▶│  Repositories  │  │
│  └─────────────┘   └──────────────┘   └────────────────┘  │
│         │                  │                    │          │
│         ▼                  ▼                    ▼          │
│  ┌─────────────┐   ┌──────────────┐   ┌────────────────┐  │
│  │ Middleware  │   │   Utilities  │   │    Prisma DB   │  │
│  └─────────────┘   └──────────────┘   └────────────────┘  │
│                                                             │
└─────────────────────────────────────────────────────────────┘
         │                    │                    │
         ▼                    ▼                    ▼
┌──────────────┐    ┌──────────────┐    ┌──────────────┐
│ Auth Service │    │Storage Service│    │  PostgreSQL  │
│  Port 7001   │    │  Port 7003    │    │    (Neon)    │
└──────────────┘    └──────────────┘    └──────────────┘
```

## 📦 Service Layers

### 1. Controllers Layer

HTTP request handlers, validation, response formatting.

**Files:**
- `user.controller.simple.ts` - User, role, permission, organization operations
- `profile.controller.ts` - Avatar upload/delete với Storage Service integration

**Responsibilities:**
- Validate requests
- Call service layer
- Format responses
- Error handling

### 2. Services Layer

Business logic và database operations.

**Files:**
- `user.service.simple.ts` - Core user, RBAC, organization logic
- `organization-request.service.ts` - Organization request approval workflow
- `auth-service.client.ts` - Auth Service integration client

**Responsibilities:**
- Business logic
- Database transactions
- Data validation
- Inter-service communication

### 3. Middleware Layer

Authentication, authorization, request processing.

**Files:**
- `auth.middleware.ts` - JWT authentication, role/permission checks
- `permission.middleware.ts` - Permission validation với wildcard support

**Responsibilities:**
- Token verification
- User authentication
- Permission checking
- Service authentication

### 4. Routes Layer

API route definitions và Swagger documentation.

**Files:**
- `admin.routes.ts` - Admin operations
- `organization.routes.ts` - Organization CRUD
- `organization-request.routes.ts` - Request workflow
- `profile.routes.ts` - Profile operations
- `role.routes.ts` - Role operations
- `health.routes.ts` - Health check

## 🗄️ Database Schema

### Core Models (10 Prisma models)

**1. Organization**
- Organization hierarchy support (parent/child)
- Business type classification
- Subscription tiers
- Member limits

**2. UserProfile**
- User information
- Organization membership
- Profile metadata

**3. Role**
- Hierarchical roles (level 1-10)
- System roles vs Custom roles
- Organization-scoped roles

**4. Permission**
- Resource-action format (`resource:action`)
- Category classification
- Active/inactive status

**5. RolePermission**
- Many-to-many mapping
- Conditions support
- Active/inactive status

**6. UserRole**
- User-Role assignments
- Organization scope
- Team scope
- Expiration support

**7. UserPermissionCache**
- Permission caching (5 minute TTL)
- Role level caching
- Organization/team scope

**8. OrganizationRequest**
- Request approval workflow
- Business type classification
- Requester/reviewer tracking

**9. Team**
- Team hierarchy
- Organization membership

**10. TeamMember**
- Team membership
- Role trong team

## 🔄 Service Communication

### Auth Service Integration

```typescript
// Token verification
const user = await authServiceClient.verifyToken(token);

// Get user data
const userData = await authServiceClient.getUserById(userId, token);

// Register new user
const newUser = await authServiceClient.registerUser({
  email, password, firstName, lastName
});
```

### Storage Service Integration

```typescript
// Upload avatar
const avatarResult = await axios.post(
  `${storageServiceUrl}/api/avatars/upload`,
  formData,
  { headers: { Authorization: authToken } }
);

// Delete avatar
await axios.delete(
  `${storageServiceUrl}/api/avatars/${userId}`,
  { headers: { Authorization: authToken } }
);
```

## 🔐 RBAC System Architecture

### Role Hierarchy

```
Level 10: Super Admin        (Full system access)
Level 8:  Organization Admin (Organization management)
Level 6:  Manager            (Team management)
Level 3:  Member             (Basic access)
Level 1:  Guest              (Read-only)
```

### Permission Model

```
Format: resource:action

Examples:
- users:read
- users:write
- users:delete
- roles:write
- organizations:write
```

### Scoping

**System-wide Roles:**
- `organizationId: null`
- Apply across all organizations
- Examples: Super Admin

**Organization-scoped Roles:**
- `organizationId: <org-id>`
- Apply only within organization
- Examples: Organization Admin, custom org roles

**Team-scoped Roles:**
- `teamId: <team-id>`
- Apply only within team
- Examples: Team Lead

## 📊 Request Flow

### Authentication Flow

```
1. Client → Request với JWT token
2. Middleware → Verify token với Auth Service
3. Middleware → Fetch user profile và roles từ DB
4. Middleware → Attach user to request object
5. Controller → Access req.user
6. Service → Business logic
7. Response → JSON response
```

### Authorization Flow

```
1. Middleware → Check req.user exists
2. Middleware → Check user has required role/permission
3. Allow/Deny → Continue to controller or return 403
```

## 🎯 Key Features

### 1. User Profile Management
- Create, read, update, delete profiles
- Batch operations
- Organization assignment
- Avatar upload via Storage Service

### 2. RBAC System
- Hierarchical roles với levels
- Resource-based permissions
- Organization-scoped roles
- Team-scoped roles
- Permission caching (5 min TTL)

### 3. Organization Management
- Organization CRUD
- Member management
- Owner assignment
- Request approval workflow

### 4. Organization Request Workflow
- User submits request
- Super Admin reviews
- Approve/Reject workflow
- Business type templates
- Modification requests

### 5. Inter-Service Integration
- Auth Service - Authentication
- Storage Service - Avatar storage
- Service-to-service authentication

## 🔧 Configuration

Environment variables:

```env
# Service
PORT=7002
NODE_ENV=development

# Database (Neon PostgreSQL)
DATABASE_URL=postgresql://...

# JWT
JWT_SECRET=your-secret-key

# Services
AUTH_SERVICE_URL=http://localhost:7001
STORAGE_SERVICE_URL=http://localhost:7003

# Service Token
SERVICE_TOKEN=service-secret-token
```

## 📈 Performance Considerations

### Permission Caching

- Permissions cached cho 5 minutes
- Auto-refresh on role changes
- Reduces database queries

### Batch Operations

- Batch get profiles
- Reduce N+1 queries
- Optimize for frontend needs

### Database Indexing

- Indexed fields: userId, organizationId, roleId
- Composite indexes for user_roles
- Optimized for common queries

## 🔗 Related Documentation

- [RBAC System Details](./rbac-system.md)
- [Organization Workflow](./organization-workflow.md)
- [Inter-Service Communication](./inter-service-communication.md)
- [API Endpoints](../api/README.md)

