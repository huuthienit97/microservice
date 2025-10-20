# User Service - User Management & RBAC

## Tổng quan

**User Service** là dịch vụ quản lý người dùng và RBAC (Role-Based Access Control) trong hệ thống microservice. Service cung cấp các tính năng quản lý user profiles, organizations, teams, roles và permissions với hỗ trợ multi-tenant.

### Thông tin cơ bản

- **Port**: 7002
- **Database**: `usersdb` (NeonDB PostgreSQL)  
- **Status**: ✅ Production Ready
- **Version**: 1.0.0
- **Dependencies**:
  - User Service ⇄ Auth Service (Inter-service communication)
  - User Service → Storage Service (Profile avatars)

## Tính năng chính

### 1. User Profile Management

- **Profile CRUD**: Create, Read, Update, Delete user profiles
- **Extended Information**: Bio, phone, address, timezone, language
- **Custom Metadata**: Flexible JSON metadata storage
- **Avatar Management**: Profile picture upload và storage
- **Multi-language Support**: i18n preferences

### 2. Organization Management

- **Organization Hierarchy**: Parent-child organization structure
- **Organization Details**: Complete business information
- **Subscription Management**: Free, Pro, Enterprise tiers
- **Multi-tenant Isolation**: Separate data per organization
- **Organization Requests**: Request/approval workflow cho organization creation
- **Custom Settings**: Per-organization configuration

### 3. Team Management

- **Team Hierarchy**: Nested team structure với levels
- **Team Members**: User assignment to teams
- **Team Roles**: Role-based access per team
- **Team Isolation**: Team-specific permissions

### 4. RBAC System

- **System Roles**: Predefined roles (Super Admin, Org Admin, Manager, Member)
- **Custom Roles**: Organization-specific custom roles
- **Hierarchical Levels**: Role levels 0-100
- **Permission Management**: Granular permission system
- **Role Assignment**: Assign roles to users với context (org, team)
- **Permission Caching**: Performance optimization

### 5. Organization Request Workflow

- **Request Submission**: Users submit organization creation requests
- **Business Validation**: Validate business information
- **Document Upload**: Support documents for verification
- **Admin Review**: Review và approval workflow
- **Auto-provisioning**: Automatic organization setup upon approval

## API Endpoints

### User Management

| Method | Endpoint | Description | Auth Required |
|--------|----------|-------------|---------------|
| GET | `/api/users` | Search/list users | ✅ |
| GET | `/api/users/me` | Get current user profile | ✅ |
| GET | `/api/users/:userId` | Get user by ID | ✅ |
| POST | `/api/users` | Create user (Admin) | ✅ Admin |
| PUT | `/api/users/me` | Update current user | ✅ |
| PUT | `/api/users/:userId` | Update user (Admin) | ✅ Admin |
| PUT | `/api/users/me/password` | Update password | ✅ |
| DELETE | `/api/users/:userId` | Delete user | ✅ Admin |
| GET | `/api/users/:userId/permissions` | Get user permissions | ✅ |
| PATCH | `/api/users/:userId/activate` | Activate user | ✅ Admin |
| PATCH | `/api/users/:userId/deactivate` | Deactivate user | ✅ Admin |

### Profile Management

| Method | Endpoint | Description | Auth Required |
|--------|----------|-------------|---------------|
| GET | `/api/profiles/:userId` | Get user profile | ✅ |
| POST | `/api/profiles` | Create profile (Inter-service) | ✅ Service |
| PUT | `/api/profiles/:userId` | Update profile | ✅ |

### Organization Management

| Method | Endpoint | Description | Auth Required |
|--------|----------|-------------|---------------|
| GET | `/api/organizations` | List organizations | ✅ |
| GET | `/api/organizations/:id` | Get organization by ID | ✅ |
| POST | `/api/organizations` | Create organization | ✅ Admin |
| PUT | `/api/organizations/:id` | Update organization | ✅ Org Admin |
| DELETE | `/api/organizations/:id` | Delete organization | ✅ Super Admin |
| POST | `/api/organizations/sync` | Sync org data (Inter-service) | ✅ Service |

### Organization Request Workflow

| Method | Endpoint | Description | Auth Required |
|--------|----------|-------------|---------------|
| GET | `/api/organization-requests` | List requests | ✅ |
| GET | `/api/organization-requests/:id` | Get request detail | ✅ |
| POST | `/api/organization-requests` | Submit new request | ✅ |
| PUT | `/api/organization-requests/:id` | Update request | ✅ |
| GET | `/api/admin/organization-requests` | List all requests (Admin) | ✅ Admin |
| POST | `/api/admin/organization-requests/:id/approve` | Approve request | ✅ Admin |
| POST | `/api/admin/organization-requests/:id/reject` | Reject request | ✅ Admin |
| GET | `/api/business-types` | Get business type options | ✅ |

### Role & Permission Management

| Method | Endpoint | Description | Auth Required |
|--------|----------|-------------|---------------|
| GET | `/api/roles` | List roles | ✅ |
| GET | `/api/roles/default` | Get default role | ✅ Service |
| POST | `/api/roles` | Create custom role | ✅ Admin |
| PUT | `/api/roles/:id` | Update role | ✅ Admin |
| DELETE | `/api/roles/:id` | Delete role | ✅ Admin |
| POST | `/api/roles/assign` | Assign role to user | ✅ Admin |
| GET | `/api/:userId/roles` | Get user roles | ✅ |
| GET | `/api/permissions` | List permissions | ✅ |

### Health Check

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/health` | Basic health check |
| GET | `/health/detailed` | Detailed health với metrics |

## Database Schema

User Service sử dụng **9 tables** trong database `usersdb`:

### 1. Organization
**Mục đích**: Quản lý organizations (source of truth)

```prisma
model Organization {
  id              String         @id @default(cuid())
  name            String
  slug            String         @unique
  description     String?
  logo            String?
  settings        Json           @default("{}")
  subscription    String         @default("free")
  isActive        Boolean        @default(true)
  
  // Enhanced fields
  address         String?
  annualRevenue   Decimal?
  businessHours   Json           @default("{}")
  businessType    String?
  city            String?
  country         String?
  customFields    Json           @default("{}")
  email           String?
  employeeCount   Int?
  establishedYear Int?
  industry        String?
  maxProjects     Int            @default(50)
  maxTeams        Int            @default(10)
  maxUsers        Int            @default(100)
  parentOrgId     String?
  phoneNumber     String?
  postalCode      String?
  sizeCategory    String?
  state           String?
  subsidiaries    String[]
  taxId           String?
  timezone        String?        @default("UTC")
  website         String?
  
  // Relations
  parentOrg       Organization?  @relation("OrganizationHierarchy", fields: [parentOrgId], references: [id])
  childOrgs       Organization[] @relation("OrganizationHierarchy")
  roles           Role[]
  teams           Team[]
  userProfiles    UserProfile[]
  userRoles       UserRole[]
  requests        OrganizationRequest[]
  
  createdAt       DateTime       @default(now())
  updatedAt       DateTime       @updatedAt
  deletedAt       DateTime?
}
```

### 2. UserProfile
**Mục đích**: Extended user information

```prisma
model UserProfile {
  id                String                @id @default(cuid())
  userId            String                @unique
  firstName         String?
  lastName          String?
  displayName       String?
  bio               String?
  phone             String?
  address           String?
  city              String?
  country           String?
  timezone          String?
  language          String                @default("en")
  preferences       Json                  @default("{}")
  organizationId    String?
  avatarUrl         String?
  metadata          Json                  @default("{}")
  dateOfBirth       DateTime?
  
  // Relations
  organization      Organization?         @relation(fields: [organizationId], references: [id])
  teamMembers       TeamMember[]
  permissionCache   UserPermissionCache[]
  assignedRoles     UserRole[]            @relation("AssignedBy")
  userRoles         UserRole[]
  submittedRequests OrganizationRequest[] @relation("RequestSubmitter")
  reviewedRequests  OrganizationRequest[] @relation("RequestReviewer")
  
  createdAt         DateTime              @default(now())
  updatedAt         DateTime              @updatedAt
  deletedAt         DateTime?
}
```

### 3. Team
**Mục đích**: Team hierarchy và organization

```prisma
model Team {
  id             String       @id @default(cuid())
  name           String
  description    String?
  organizationId String
  parentTeamId   String?
  level          Int          @default(0)
  isActive       Boolean      @default(true)
  
  // Relations
  organization   Organization @relation(fields: [organizationId], references: [id], onDelete: Cascade)
  parentTeam     Team?        @relation("TeamHierarchy", fields: [parentTeamId], references: [id])
  childTeams     Team[]       @relation("TeamHierarchy")
  teamMembers    TeamMember[]
  userRoles      UserRole[]
  
  createdAt      DateTime     @default(now())
  updatedAt      DateTime     @updatedAt
  deletedAt      DateTime?
}
```

### 4. TeamMember
**Mục đích**: User-team assignments

```prisma
model TeamMember {
  id          String      @id @default(cuid())
  teamId      String
  userId      String
  role        String      @default("member")
  joinedAt    DateTime    @default(now())
  leftAt      DateTime?
  isActive    Boolean     @default(true)
  
  // Relations
  team        Team        @relation(fields: [teamId], references: [id], onDelete: Cascade)
  userProfile UserProfile @relation(fields: [userId], references: [userId])
  
  createdAt   DateTime    @default(now())
  updatedAt   DateTime    @updatedAt
}
```

### 5. Role
**Mục đích**: System và custom roles

```prisma
model Role {
  id              String           @id @default(cuid())
  name            String
  description     String?
  level           Int              // 0-100 hierarchy
  organizationId  String?
  isSystem        Boolean          @default(false)
  isCustom        Boolean          @default(false)
  isActive        Boolean          @default(true)
  
  // Relations
  organization    Organization?    @relation(fields: [organizationId], references: [id])
  rolePermissions RolePermission[]
  userRoles       UserRole[]
  
  createdAt       DateTime         @default(now())
  updatedAt       DateTime         @updatedAt
  deletedAt       DateTime?
}
```

**Predefined Roles**:
- **Super Admin** (Level 100): Full system access
- **Org Admin** (Level 85): Organization management
- **Manager** (Level 70): Team management
- **Member** (Level 20): Basic access

### 6. Permission
**Mục đích**: Granular permissions

```prisma
model Permission {
  id              String           @id @default(cuid())
  name            String           @unique
  resource        String           // "user", "organization", "blog"
  action          String           // "create", "read", "update", "delete"
  conditions      Json?            @default("[]")
  category        String
  description     String?
  isActive        Boolean          @default(true)
  
  // Relations
  rolePermissions RolePermission[]
  
  createdAt       DateTime         @default(now())
  updatedAt       DateTime         @updatedAt
}
```

**Permission Format**: `resource:action`
- Example: `user:create`, `blog:update`, `organization:delete`

### 7. RolePermission
**Mục đích**: Role-Permission mapping

```prisma
model RolePermission {
  id           String     @id @default(cuid())
  roleId       String
  permissionId String
  conditions   Json?      @default("{}")
  isActive     Boolean    @default(true)
  
  // Relations
  role         Role       @relation(fields: [roleId], references: [id], onDelete: Cascade)
  permission   Permission @relation(fields: [permissionId], references: [id], onDelete: Cascade)
  
  createdAt    DateTime   @default(now())
  updatedAt    DateTime   @updatedAt
}
```

### 8. UserRole
**Mục đích**: User-Role assignments với context

```prisma
model UserRole {
  id             String        @id @default(cuid())
  userId         String
  roleId         String
  organizationId String?
  teamId         String?
  assignedBy     String
  expiresAt      DateTime?
  isActive       Boolean       @default(true)
  
  // Relations
  userProfile    UserProfile   @relation(fields: [userId], references: [userId], onDelete: Cascade)
  role           Role          @relation(fields: [roleId], references: [id], onDelete: Cascade)
  organization   Organization? @relation(fields: [organizationId], references: [id])
  team           Team?         @relation(fields: [teamId], references: [id])
  assignedByUser UserProfile   @relation("AssignedBy", fields: [assignedBy], references: [userId])
  
  createdAt      DateTime      @default(now())
  updatedAt      DateTime      @updatedAt
}
```

### 9. UserPermissionCache
**Mục đích**: Performance optimization

```prisma
model UserPermissionCache {
  id             String      @id @default(cuid())
  userId         String
  organizationId String?
  teamId         String?
  permissions    Json        // Cached permissions array
  roleLevel      Int         // Highest role level
  lastUpdated    DateTime    @default(now())
  expiresAt      DateTime
  
  // Relations
  userProfile    UserProfile @relation(fields: [userId], references: [userId], onDelete: Cascade)
}
```

### 10. OrganizationRequest
**Mục đích**: Organization creation workflow

```prisma
model OrganizationRequest {
  id                    String        @id @default(cuid())
  requesterId           String
  organizationId        String?       // For modification requests
  organizationData      Json          // Requested organization data
  businessType          String
  requestType           String        @default("new") // "new" | "modify"
  status                String        @default("pending")
  reviewerId            String?
  reviewNotes           String?
  reviewedAt            DateTime?
  documents             String[]      // Document URLs
  verificationData      Json          @default("{}")
  businessJustification String
  expectedUsers         Int
  
  // Relations
  requester             UserProfile   @relation("RequestSubmitter", fields: [requesterId], references: [userId])
  reviewer              UserProfile?  @relation("RequestReviewer", fields: [reviewerId], references: [userId])
  organization          Organization? @relation(fields: [organizationId], references: [id])
  
  createdAt             DateTime      @default(now())
  updatedAt             DateTime      @updatedAt
}
```

## Inter-service Communication

### Auth Service → User Service

| Endpoint | Purpose | Method |
|----------|---------|--------|
| `/api/profiles` | Create user profile | POST |
| `/api/profiles/:userId` | Get user profile | GET |
| `/api/roles/default` | Get default role | GET |
| `/api/roles/assign` | Assign role | POST |
| `/api/:userId/roles` | Get user roles | GET |
| `/api/organizations/sync` | Sync organization | POST |

## RBAC Implementation

### Hierarchical Role System

**Role Levels** (0-100):
- Higher level = More permissions
- Users inherit permissions from lower-level roles
- Context-aware: Same user can have different roles in different orgs/teams

### Permission Checking

```typescript
// Check if user has permission
const hasPermission = await checkUserPermission(
  userId,
  'blog:create',
  { organizationId, teamId }
);
```

### Permission Caching

- **Cache Duration**: 5 minutes
- **Cache Key**: `${userId}:${organizationId}:${teamId}`
- **Auto-refresh**: On role assignment changes
- **Invalidation**: Manual trigger available

## Organization Request Workflow

### 1. Submit Request

User điền form với:
- Organization details
- Business type
- Business justification
- Expected user count
- Supporting documents

### 2. Admin Review

Admin có thể:
- **Approve**: Auto-create organization và assign requester as Org Admin
- **Reject**: Provide rejection reason
- **Request More Info**: Ask for additional documents

### 3. Auto-provisioning

Upon approval:
1. Create organization
2. Assign requester as Org Admin
3. Setup default teams (optional)
4. Send notification

### Business Types

Supported business types:
- Enterprise
- SME (Small-Medium Enterprise)
- Startup
- Non-profit
- Education
- Government
- Healthcare
- Technology
- Retail
- Other

## Security Features

### 1. Multi-tenant Isolation

- **Organization-scoped queries**: Always filter by organizationId
- **Team-based access**: Restrict data to team members
- **Cross-org prevention**: Prevent access to other organizations' data

### 2. Role Validation

- **Level checking**: Ensure user has sufficient role level
- **Context validation**: Verify role assignment context
- **Permission aggregation**: Combine permissions from all roles

### 3. Audit Trail

- All role assignments logged
- Organization changes tracked
- Permission modifications recorded

## Configuration

### Environment Variables

```env
# Server
PORT=7002
HOST=0.0.0.0
NODE_ENV=development

# Database
DATABASE_URL=postgresql://user:pass@host/usersdb?sslmode=require
DIRECT_URL=postgresql://user:pass@host/usersdb?sslmode=require

# CORS
CORS_ORIGIN=http://localhost:3001,http://localhost:3000

# Auth Service
AUTH_SERVICE_URL=http://localhost:7001
SERVICE_SECRET=shared-secret-key

# Storage Service (for avatars)
STORAGE_SERVICE_URL=http://localhost:7003
```

## Development

### Start Service

```bash
# Development
npm run dev

# Production
npm run build
npm start

# Database
npm run db:migrate
npm run db:generate
npm run db:seed
npm run db:studio
```

### Database Seeding

Seed data includes:
- Default system roles (Super Admin, Org Admin, Manager, Member)
- Default permissions (user:*, organization:*, etc.)
- Role-permission mappings
- Sample organizations (optional)

## Swagger Documentation

**Swagger UI**: http://localhost:7002/api-docs

**OpenAPI JSON**: http://localhost:7002/api-docs.json

## Error Handling

### Common Error Codes

| Code | HTTP Status | Description |
|------|-------------|-------------|
| `USER_NOT_FOUND` | 404 | User không tồn tại |
| `ORGANIZATION_NOT_FOUND` | 404 | Organization không tồn tại |
| `INSUFFICIENT_PERMISSIONS` | 403 | Không đủ quyền |
| `ROLE_NOT_FOUND` | 404 | Role không tồn tại |
| `INVALID_ROLE_LEVEL` | 400 | Role level không hợp lệ |
| `ORG_REQUEST_EXISTS` | 409 | Request đã tồn tại |
| `ORG_SLUG_EXISTS` | 409 | Organization slug đã được sử dụng |

## Best Practices

### 1. Permission Design
- **Granular permissions**: Specific resource:action pairs
- **Deny by default**: Only grant necessary permissions
- **Regular audit**: Review và cleanup unused permissions

### 2. Role Management
- **Minimize custom roles**: Use system roles when possible
- **Clear naming**: Descriptive role names
- **Document permissions**: Clear role descriptions

### 3. Organization Structure
- **Logical hierarchy**: Parent-child relationships make sense
- **Limit depth**: Max 3-4 levels of nesting
- **Team organization**: Group users by function

## Related Documentation

- [Auth Service Documentation](./auth-service.md)
- [RBAC System Details](../03-rbac/advanced-rbac-system.md)
- [Organization Workflow](../06-organization-workflow/README.md)
- [Architecture Overview](../01-architecture/architecture-overview.md)

