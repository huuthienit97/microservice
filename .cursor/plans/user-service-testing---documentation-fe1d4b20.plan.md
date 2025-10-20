<!-- fe1d4b20-0521-4396-9e2d-e46ffb04a6d5 f1e0e842-5d0f-4a06-a035-afcc875e3cbf -->
# User Service Testing & Documentation Plan

## Tổng Quan

Dự án: Viết tests toàn diện và documentation đầy đủ cho User Service - RBAC System

- **Test Framework**: Jest với TypeScript support
- **Coverage Target**: 100% (branches, functions, lines, statements)
- **Database Strategy**: Test với real PostgreSQL (Neon) database
- **Documentation**: Full documentation với JSDoc comments và API docs

## Mục Tiêu

1. Setup test infrastructure (Jest, TypeScript, test utilities, admin login helpers)
2. Viết Unit Tests cho tất cả services, controllers, middleware, utilities
3. Viết Integration Tests cho API endpoints với database
4. Viết E2E Tests cho complete workflows (RBAC, Organization, User management)
5. Viết comprehensive documentation
6. Đạt 100% code coverage

## Cấu Trúc Hệ Thống Hiện Tại

### Core Services (3 services)

- `user.service.simple.ts` - Main user service với profile, role, permission management
- `auth-service.client.ts` - Client để communicate với auth-service
- `organization-request.service.ts` - Organization approval workflow service

### Controllers (2 controllers)

- `user.controller.simple.ts` - Main user controller với CRUD và admin operations
- `profile.controller.ts` - Profile-specific operations

### Middleware (2 middleware)

- `auth.middleware.ts` - Authentication và JWT validation
- `permission.middleware.ts` - Permission checking và authorization

### Database Models (9 models - Prisma)

- `Organization`, `Team`, `TeamMember`, `UserProfile`, `Role`, `Permission`, `RolePermission`, `UserRole`, `UserPermissionCache`, `OrganizationRequest`

### Route Modules (6 route modules)

- `admin.routes.ts` - Admin management routes
- `health.routes.ts` - Health check routes
- `organization-request.routes.ts` - Organization request workflow
- `organization.routes.ts` - Organization management
- `profile.routes.ts` - User profile routes
- `role.routes.ts` - Role management routes

## Phase 1: Test Infrastructure Setup

### 1.1 Install Dependencies

```bash
cd services/user-service
npm install --save-dev @types/jest @types/supertest jest ts-jest supertest
```

### 1.2 Create Test Configuration

**File: `jest.config.js`**

```javascript
module.exports = {
  preset: 'ts-jest',
  testEnvironment: 'node',
  roots: ['<rootDir>/test', '<rootDir>/src'],
  testMatch: ['**/__tests__/**/*.ts', '**/?(*.)+(spec|test).ts'],
  collectCoverageFrom: [
    'src/**/*.ts',
    '!src/**/*.d.ts',
    '!src/index.ts',
    '!src/types/**',
    '!src/config/**'
  ],
  coverageThreshold: {
    global: {
      branches: 100,
      functions: 100,
      lines: 100,
      statements: 100
    }
  },
  coverageDirectory: 'coverage',
  verbose: true,
  testTimeout: 30000
};
```

### 1.3 Create Test Utilities

**File: `test/utils/test-helpers.ts`**

- Database setup/teardown functions
- Mock data generators (users, roles, permissions, organizations)
- JWT token generator for admin account
- Response assertion helpers
- Test data cleanup utilities

**File: `test/utils/auth-helpers.ts`**

- Admin login helper (hongochai10@icloud.com)
- JWT token generation for tests
- Role assignment helpers
- Permission checking utilities

**File: `test/setup.ts`**

- Global test setup
- Database connection
- Admin account verification
- Default roles/permissions seeding

## Phase 2: Unit Tests (Target: 100% Coverage)

### 2.1 Service Layer Tests

**File: `test/unit/services/user.service.test.ts`**

Test cases:

User Profile Management:

- ✅ Create user profile với organizationId
- ✅ Create user profile without organizationId (auto default org)
- ✅ Get user profile by userId
- ✅ Get batch user profiles
- ✅ Update user profile với partial data
- ✅ Delete user profile (soft delete)
- ✅ Error: Profile already exists
- ✅ Error: Profile not found
- ✅ Profile completeness calculation

Role Management:

- ✅ Get default role (Member)
- ✅ Assign role to user
- ✅ Assign role with organizationId
- ✅ Get user roles (all organizations)
- ✅ Get user roles filtered by organizationId
- ✅ Remove user role
- ✅ Error: Role already assigned
- ✅ Error: User role not found

Permission Management:

- ✅ Get user permissions from roles
- ✅ Get user permissions with multiple roles
- ✅ Permission deduplication
- ✅ Update user permission cache
- ✅ Get user permission cache
- ✅ Cache expiration check

Admin Role Management:

- ✅ Get all roles (system + custom)
- ✅ Get roles by organizationId
- ✅ Create custom role
- ✅ Update role
- ✅ Delete role
- ✅ Error: Cannot delete role in use
- ✅ Role permission assignment

Admin Permission Management:

- ✅ Get all permissions
- ✅ Get permissions by category
- ✅ Create permission
- ✅ Update permission
- ✅ Delete permission
- ✅ Error: Cannot delete permission in use

Admin User Management:

- ✅ Get all users with pagination
- ✅ Get all users with search
- ✅ Get all users by organizationId
- ✅ Get user with roles
- ✅ Update user status (ACTIVE/INACTIVE)
- ✅ Create user (with auth-service integration)
- ✅ Update user
- ✅ Delete user (soft delete + deactivate roles)

Organization Management:

- ✅ Get or create default organization
- ✅ Sync organization from external source
- ✅ Get organizations list
- ✅ Admin get organizations with pagination
- ✅ Admin create organization
- ✅ Admin get organization by ID
- ✅ Admin update organization
- ✅ Admin delete organization
- ✅ Error: Organization has active members

Organization Member Management:

- ✅ Get organization by ID
- ✅ Get organization members
- ✅ Add organization member
- ✅ Remove organization member
- ✅ Assign organization owner
- ✅ Error: User already member
- ✅ Error: Organization already has owner

**File: `test/unit/services/organization-request.service.test.ts`**

Test cases:

Organization Request Creation:

- ✅ Create new organization request
- ✅ Create request with business type templates
- ✅ Validate slug uniqueness
- ✅ Error: Slug already exists
- ✅ Error: User has pending request

Modification Request:

- ✅ Create modification request (Org Admin)
- ✅ Store original organization data
- ✅ Error: Not authorized (not org admin)
- ✅ Error: Organization not found
- ✅ Error: Pending modification exists

Request Retrieval:

- ✅ Get user requests with filters
- ✅ Get user requests by status
- ✅ Get admin requests (all)
- ✅ Get admin requests with filters
- ✅ Get requests summary statistics

Request Approval:

- ✅ Approve new organization request
- ✅ Approve modification request
- ✅ Create organization from request data
- ✅ Assign organization owner
- ✅ Apply customizations
- ✅ Error: Request not found
- ✅ Error: Request already processed

Request Rejection:

- ✅ Reject request with reason
- ✅ Store review notes
- ✅ Error: Request not found
- ✅ Error: Request already processed

Business Type Templates:

- ✅ Get template for small_business
- ✅ Get template for corporation
- ✅ Get template for educational
- ✅ Get template for conglomerate
- ✅ Get template for nonprofit
- ✅ Get template for government
- ✅ Get template for startup
- ✅ Get template for freelancer

**File: `test/unit/services/auth-service.client.test.ts`**

Test cases:

- ✅ Register user via auth-service
- ✅ Get user by ID from auth-service
- ✅ Handle auth-service errors
- ✅ HTTP client configuration
- ✅ Token passing to auth-service

### 2.2 Controller Layer Tests

**File: `test/unit/controllers/user.controller.test.ts`**

Test cases:

Health Check:

- ✅ Health check endpoint
- ✅ Database connection verification

Profile Management:

- ✅ Create user profile endpoint
- ✅ Get user profile endpoint
- ✅ Get user profile with auto-create
- ✅ Get batch user profiles endpoint
- ✅ Update user profile endpoint
- ✅ Sync user profile from auth endpoint
- ✅ Request validation errors
- ✅ Authorization checks

Role Management:

- ✅ Get default role endpoint
- ✅ Assign role endpoint
- ✅ Get user roles endpoint
- ✅ Get user permissions endpoint
- ✅ Remove user role endpoint
- ✅ Request validation

Admin Role Management:

- ✅ Get all roles endpoint
- ✅ Create role endpoint
- ✅ Update role endpoint
- ✅ Delete role endpoint
- ✅ Permission assignment

Admin Permission Management:

- ✅ Get all permissions endpoint
- ✅ Get permissions by category endpoint
- ✅ Create permission endpoint
- ✅ Update permission endpoint
- ✅ Delete permission endpoint

Admin User Management:

- ✅ Get all users endpoint
- ✅ Get user with roles endpoint
- ✅ Update user status endpoint
- ✅ Create user endpoint
- ✅ Update user endpoint
- ✅ Delete user endpoint

Organization Management:

- ✅ Sync organization endpoint
- ✅ Get organizations endpoint
- ✅ Admin get organizations endpoint
- ✅ Admin create organization endpoint
- ✅ Admin get organization by ID endpoint
- ✅ Admin update organization endpoint
- ✅ Admin delete organization endpoint

Organization Member Management:

- ✅ Get organization by ID endpoint
- ✅ Get organization members endpoint
- ✅ Add organization member endpoint
- ✅ Remove organization member endpoint
- ✅ Assign organization owner endpoint

Error Handling:

- ✅ Validation error responses
- ✅ Not found error responses
- ✅ Conflict error responses
- ✅ Forbidden error responses
- ✅ Internal server error responses

**File: `test/unit/controllers/profile.controller.test.ts`**

Test cases:

- ✅ Get current user profile
- ✅ Update current user profile
- ✅ Upload avatar
- ✅ Delete avatar
- ✅ Profile completion check
- ✅ Authorization validation

### 2.3 Middleware Tests

**File: `test/unit/middleware/auth.middleware.test.ts`**

Test cases:

Authentication:

- ✅ JWT token validation
- ✅ Auth service integration
- ✅ User data extraction from token
- ✅ Token from Authorization header
- ✅ Token from query string
- ✅ Optional authentication
- ✅ Error: Missing token
- ✅ Error: Invalid token
- ✅ Error: Expired token
- ✅ Error: Auth service unreachable

User Data Enrichment:

- ✅ Fetch user roles from user-service
- ✅ Fetch user permissions
- ✅ Attach user to request object
- ✅ Handle user not found

**File: `test/unit/middleware/permission.middleware.test.ts`**

Test cases:

Permission Checking:

- ✅ Check single permission
- ✅ Check multiple permissions (AND)
- ✅ Check multiple permissions (OR)
- ✅ Permission with conditions
- ✅ Resource ownership check
- ✅ Organization context
- ✅ Team context
- ✅ Error: Permission denied
- ✅ Error: Missing required permission

Role Checking:

- ✅ Check Super Admin role
- ✅ Check Organization Admin role
- ✅ Check custom role
- ✅ Role level comparison
- ✅ Error: Insufficient role level

### 2.4 Utility Tests

**File: `test/unit/utils/prisma.client.test.ts`**

- ✅ Prisma client singleton
- ✅ Database connection
- ✅ Connection pooling
- ✅ Error handling

**File: `test/unit/controllers/user.controller.utils.test.ts`**

- ✅ Handle validation error
- ✅ Handle error with types
- ✅ Extract user from token
- ✅ Send success response
- ✅ Send error response
- ✅ Build profile update data

**File: `test/unit/controllers/user.controller.validations.test.ts`**

- ✅ Create user profile validation
- ✅ Update user profile validation
- ✅ Assign role validation
- ✅ Get user roles validation
- ✅ Sync organization validation
- ✅ Express-validator integration

## Phase 3: Integration Tests

### 3.1 API Endpoint Tests với Real Database

**File: `test/integration/user-profile.api.test.ts`**

Test scenarios:

- ✅ Complete user profile workflow
- ✅ Create profile → Update → Get → Delete
- ✅ Batch profile retrieval
- ✅ Profile auto-creation on first access
- ✅ Database consistency checks
- ✅ Soft delete verification

**File: `test/integration/rbac.api.test.ts`**

Test scenarios:

- ✅ Role assignment workflow
- ✅ Permission inheritance
- ✅ User with multiple roles
- ✅ Permission cache updates
- ✅ Role-based access control
- ✅ Permission checking in different contexts

**File: `test/integration/organization.api.test.ts`**

Test scenarios:

- ✅ Organization CRUD workflow
- ✅ Organization member management
- ✅ Organization owner assignment
- ✅ Member role assignments
- ✅ Organization deletion with member check

**File: `test/integration/organization-request.api.test.ts`**

Test scenarios:

- ✅ Create organization request workflow
- ✅ Admin review and approval
- ✅ Organization creation from request
- ✅ Owner assignment after approval
- ✅ Request rejection workflow
- ✅ Modification request workflow
- ✅ Modification approval and application

**File: `test/integration/admin.api.test.ts`**

Test scenarios:

- ✅ Admin user management
- ✅ Admin role management
- ✅ Admin permission management
- ✅ Admin organization management
- ✅ Super Admin privileges
- ✅ Authorization checks

### 3.2 Database Integration Tests

**File: `test/integration/database/prisma-operations.test.ts`**

Test cases:

- ✅ User profile CRUD operations
- ✅ Role and permission queries
- ✅ Organization hierarchy queries
- ✅ User role relationships
- ✅ Permission cache operations
- ✅ Transaction handling
- ✅ Cascade deletions
- ✅ Soft delete operations

## Phase 4: E2E Tests

**File: `test/e2e/complete-workflows.test.ts`**

Scenarios:

1. **Complete User Onboarding Workflow**

            - Admin login (hongochai10@icloud.com)
            - Create user account
            - Create user profile
            - Assign default role
            - Verify permissions
            - Update profile
            - Check profile completeness

2. **RBAC Workflow**

            - Create custom role
            - Assign permissions to role
            - Create user
            - Assign role to user
            - Verify user permissions
            - Test permission-protected endpoint
            - Remove role
            - Verify permission revoked

3. **Organization Management Workflow**

            - User submits organization request
            - Admin reviews request
            - Admin approves request
            - Organization created
            - User becomes organization owner
            - Owner adds members
            - Owner assigns roles to members
            - Members access organization resources

4. **Organization Modification Workflow**

            - Organization Admin submits modification request
            - Super Admin reviews changes
            - Super Admin approves modifications
            - Organization updated
            - Verify changes applied

5. **Multi-Organization User Workflow**

            - User joins multiple organizations
            - Different roles in different organizations
            - Permission isolation per organization
            - Organization context switching
            - Access control verification

## Phase 5: Documentation

### 5.1 API Documentation

**File: `docs/api/README.md`**

- Complete API reference
- Authentication guide
- RBAC system overview
- Request/response examples
- Error codes documentation

**File: `docs/api/endpoints/users.md`**

- User profile endpoints
- Request parameters
- Response schemas
- Code examples (curl, JavaScript, Python)

**File: `docs/api/endpoints/roles.md`**

- Role management endpoints
- Permission system
- Role assignment
- Custom roles

**File: `docs/api/endpoints/organizations.md`**

- Organization CRUD endpoints
- Member management
- Organization requests
- Approval workflow

**File: `docs/api/endpoints/admin.md`**

- Admin-only endpoints
- User management
- Role management
- Permission management
- Organization management

### 5.2 Architecture Documentation

**File: `docs/architecture/overview.md`**

- User service architecture
- RBAC system design
- Database schema
- Service integration (auth-service)

**File: `docs/architecture/rbac-system.md`**

- Role-based access control
- Permission system
- Role hierarchy
- Permission inheritance
- Organization context
- Team context

**File: `docs/architecture/data-flow.md`**

- User registration flow
- Role assignment flow
- Permission checking flow
- Organization request flow
- Cache management

**File: `docs/architecture/security.md`**

- Authentication flow
- Authorization system
- Permission checking
- Token validation
- Organization isolation

### 5.3 Development Guide

**File: `docs/development/getting-started.md`**

- Setup instructions
- Environment configuration
- Database setup
- Running tests
- Admin account setup

**File: `docs/development/testing-guide.md`**

- Test structure
- Running tests
- Writing new tests
- Coverage requirements
- Test data management

**File: `docs/development/contributing.md`**

- Code style guide
- Commit conventions
- PR process
- Test requirements

### 5.4 Deployment Documentation

**File: `docs/deployment/production-setup.md`**

- Production environment setup
- Database migration
- Environment variables
- Service dependencies
- Monitoring setup

**File: `docs/deployment/troubleshooting.md`**

- Common issues
- Database issues
- Auth service integration
- Permission problems

### 5.5 JSDoc Comments

Add comprehensive JSDoc comments to:

- All service methods
- All controller methods
- All middleware functions
- All utility functions
- Complex type definitions

**Format:**

````typescript
/**
 * Assign a role to a user within an organization
 * 
 * @param data - Role assignment data
 * @param data.userId - ID của user được assign role
 * @param data.roleId - ID của role được assign
 * @param data.organizationId - Optional organization context
 * @param data.assignedBy - ID của user thực hiện assignment
 * 
 * @returns UserRole object với role và organization info
 * 
 * @throws {Error} Khi role not found
 * @throws {Error} Khi user not found
 * @throws {Error} Khi organization not found
 * 
 * @example
 * ```typescript
 * const userRole = await assignRole({
 *   userId: 'user-123',
 *   roleId: 'role-456',
 *   organizationId: 'org-789',
 *   assignedBy: 'admin-001'
 * });
 * ```
 */
async assignRole(data: AssignRoleData): Promise<UserRole>
````

### 5.6 README Updates

**File: `README.md`** (User Service root)

- Service overview
- Features list
- RBAC system overview
- Quick start guide
- API documentation link
- Testing guide link
- Deployment guide link

## Phase 6: Coverage Verification

### 6.1 Run Coverage Report

```bash
npm run test:coverage
```

### 6.2 Identify Gaps

- Review coverage report
- Identify uncovered lines
- Add missing test cases

### 6.3 Final Coverage Check

- Verify 100% coverage across:
        - Branches
        - Functions
        - Lines
        - Statements

## Testing Strategy Details

### Admin Test Account (từ @user-admin.mdc)

**Credentials:**

- **Email**: `hongochai10@icloud.com`
- **Password**: `Hai@2025`
- **Roles**: `super_admin` (full permissions)

**Sử dụng trong tests:**

```typescript
// Login để lấy JWT token
const loginResponse = await axios.post('http://localhost:7001/api/auth/login', {
  email: 'hongochai10@icloud.com',
  password: 'Hai@2025'
});

const adminToken = loginResponse.data.data.token;

// Sử dụng token trong test requests
const headers = {
  Authorization: `Bearer ${adminToken}`
};
```

**Test scenarios với admin account:**

- Login và JWT token generation
- Admin-only endpoint access
- Role and permission management
- User CRUD operations
- Organization management
- E2E workflow testing

### NPM Scripts Restrictions (từ @reject-npm.mdc)

**⚠️ QUAN TRỌNG - KHÔNG SỬ DỤNG:**

```bash
# ❌ CẤM sử dụng khi chạy tests
npm run dev      # Services đang chạy thủ công
npm run build    # Không cần build khi test
npm run start    # Service đã running
```

**✅ CHỈ được sử dụng:**

```bash
# Test commands - AN TOÀN để chạy
npm test                    # Run all tests
npm run test:watch         # Watch mode
npm run test:coverage      # Coverage report
npm run test:unit          # Unit tests only
npm run test:integration   # Integration tests only
npm run test:e2e           # E2E tests only
```

**Lý do:**

- User Service đang chạy trên **Port 7002**
- Auth Service chạy trên **Port 7001** (cần cho authentication)
- Running npm run dev sẽ gây port conflicts
- Tests chỉ cần connect tới running services, không start mới

**Testing workflow:**

1. ✅ Verify services đang chạy (7001, 7002)
2. ✅ Run tests với `npm test`
3. ✅ Tests sẽ connect tới existing services
4. ✅ Database operations test với real Neon database
5. ❌ KHÔNG start service mới với npm run dev

### Database Testing Strategy

- Sử dụng real Neon PostgreSQL database
- Test data với unique identifiers
- Transaction rollback sau mỗi test (khi có thể)
- Seed data cho integration tests
- Cleanup test data trong afterAll hooks
- Idempotent test design

## Success Criteria

✅ Test infrastructure hoàn chỉnh

✅ 100% code coverage (branches, functions, lines, statements)

✅ Tất cả tests pass với real database

✅ Comprehensive documentation đầy đủ

✅ JSDoc comments cho tất cả public APIs

✅ CI/CD ready test suite

✅ Clear testing guidelines

## Execution Order

1. Setup test infrastructure (jest.config, test utilities, auth helpers)
2. Write unit tests cho services (user, organization-request, auth-client)
3. Write unit tests cho controllers (user, profile)
4. Write unit tests cho middleware (auth, permission)
5. Write integration tests (API + DB)
6. Write E2E tests (complete workflows)
7. Write documentation (API, Architecture, Development)
8. Add JSDoc comments
9. Verify 100% coverage
10. Final review và cleanup

## Estimated Effort

- Phase 1 (Setup): 2-3 hours
- Phase 2 (Unit Tests): 20-25 hours
- Phase 3 (Integration Tests): 12-15 hours
- Phase 4 (E2E Tests): 6-8 hours
- Phase 5 (Documentation): 10-12 hours
- Phase 6 (Coverage Verification): 2-3 hours

**Total: 52-66 hours**

## Notes

- RBAC system có nhiều edge cases cần test kỹ
- Permission checking logic phức tạp, cần test thoroughly
- Organization request workflow cần test approval flow đầy đủ
- Auth service integration cần mock/stub cho unit tests
- Integration tests nên test với real database để ensure data integrity
- Test data cleanup rất quan trọng để không pollute database

### To-dos

- [ ] Setup test infrastructure: Jest config, test utilities, auth helpers, database helpers
- [ ] Write unit tests cho tất cả services (user.service, organization-request.service, auth-service.client)
- [ ] Write unit tests cho controllers (user.controller, profile.controller)
- [ ] Write unit tests cho middleware (auth.middleware, permission.middleware)
- [ ] Write unit tests cho utilities (prisma.client, controller.utils, validations)
- [ ] Write integration tests cho API endpoints với real database
- [ ] Write E2E tests cho complete workflows (user onboarding, RBAC, organization management)
- [ ] Write API documentation với endpoints, examples, error codes
- [ ] Write architecture documentation (overview, RBAC system, data flow, security)
- [ ] Write development guides (getting started, testing guide, contributing)
- [ ] Add comprehensive JSDoc comments cho tất cả public APIs
- [ ] Verify 100% coverage và fill gaps nếu có