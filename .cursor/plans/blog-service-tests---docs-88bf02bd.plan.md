<!-- 88bf02bd-75ca-47a1-92dd-0a04c56c6e3f 9e42cafc-dd15-45b4-86ea-b51b0b7bd234 -->
# Blog Service Testing & Documentation Plan

## Tổng Quan

Dự án: Viết tests toàn diện và documentation đầy đủ cho Blog Service (Port 7004)

- **Test Framework**: Jest với TypeScript support
- **Coverage Target**: 100%
- **Database Strategy**: Test với real NeonDB connection (blogdb)
- **Integration**: Test với Storage Service, Auth Service, User Service
- **Documentation**: Full documentation với JSDoc comments

## Mục Tiêu

1. Setup test infrastructure (Jest, TypeScript, test utilities)
2. Viết Unit Tests cho tất cả services, controllers, repositories, middleware
3. Viết Integration Tests cho API endpoints với database
4. Viết E2E Tests cho complete workflows
5. Viết comprehensive documentation
6. Đạt 100% code coverage

## Cấu Trúc Hệ Thống Hiện Tại

### Core Services (9 services)

- `blog.service.ts` - Blog CRUD operations
- `blog-media.service.ts` - Media attachment management
- `category.service.ts` - Category management
- `tag.service.ts` - Tag management
- `comment.service.ts` - Comment & moderation
- `comment-analytics.service.ts` - Comment analytics
- `media.service.ts` - Media processing
- `storage-client.service.ts` - Storage service integration
- `user-service.client.ts` - User service integration

### Controllers (6 controllers)

- `blog.controller.ts` - Blog management endpoints
- `blog-media.controller.ts` - Media attachment endpoints
- `category.controller.ts` - Category endpoints
- `tag.controller.ts` - Tag endpoints
- `comment.controller.ts` - Comment endpoints
- `media.controller.ts` - Media management endpoints

### Repositories (4 repositories)

- `blog.repository.ts` - Blog data access
- `blog-media.repository.ts` - Media data access
- `category.repository.ts` - Category data access
- `tag.repository.ts` - Tag data access

### Middleware (5 middleware)

- `auth.middleware.ts` - JWT authentication
- `enhanced-auth.middleware.ts` - Enhanced auth with RBAC
- `error.middleware.ts` - Error handling
- `notFound.middleware.ts` - 404 handler
- `rateLimit.middleware.ts` - Rate limiting

### Database Models (15 models - Prisma)

- `Blog`, `Category`, `Tag`, `BlogTag`, `BlogMedia`, `BlogComment`, `CommentLike`, `BlogLike`, `BlogView`, `BlogAnalytics`, `BlogVersion`, `BlogSchedule`, `BlogSettings`

### Utilities (3 utilities)

- `AppError.ts` - Custom error handling
- `blog.utils.ts` - Blog utilities (slug generation, sanitization)
- `date.utils.ts` - Date formatting utilities

## Phase 1: Test Infrastructure Setup

### 1.1 Verify/Update Jest Configuration

Kiểm tra file `jest.config.js` hiện tại, update nếu cần:

```javascript
module.exports = {
  preset: 'ts-jest',
  testEnvironment: 'node',
  roots: ['<rootDir>/tests', '<rootDir>/src'],
  testMatch: ['**/__tests__/**/*.ts', '**/?(*.)+(spec|test).ts'],
  collectCoverageFrom: [
    'src/**/*.ts',
    '!src/**/*.d.ts',
    '!src/index.ts',
    '!src/types/**'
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

### 1.2 Create Test Utilities

**File: `tests/utils/test-helpers.ts`**

- Database setup/teardown functions
- Mock data generators (blogs, categories, tags, comments)
- JWT token generator cho admin account (hongochai10@icloud.com)
- Response assertion helpers
- Test blog content generators

**File: `tests/utils/storage-mock.ts`**

- Mock Storage Service responses
- Test file upload helpers
- Media metadata generators

**File: `tests/utils/user-mock.ts`**

- Mock User Service responses
- Test user profile generators
- Role/permission mock data

**File: `tests/setup.ts`**

- Global test setup
- Database connection (NeonDB blogdb)
- Admin account login helper
- Storage Service mock setup
- User Service mock setup

### 1.3 Create Test Data Factories

**File: `tests/factories/blog.factory.ts`**

- Generate test blog data với different statuses
- Generate blog với categories, tags, media
- Generate SEO metadata

**File: `tests/factories/comment.factory.ts`**

- Generate test comments với threading
- Generate comment moderation scenarios

## Phase 2: Unit Tests (Target: 100% Coverage)

### 2.1 Service Layer Tests

**File: `tests/unit/services/blog.service.test.ts`**

Test cases:

- Create blog với validation
- Get blogs với pagination và filters
- Update blog với version tracking
- Delete blog (soft delete)
- Publish blog workflow
- Schedule blog publishing
- Blog status transitions (DRAFT → PENDING → PUBLISHED)
- Slug generation và conflict handling
- Reading time calculation
- SEO metadata generation
- Blog search với full-text
- Featured blogs management
- Error cases: not found, unauthorized, validation errors

**File: `tests/unit/services/category.service.test.ts`**

Test cases:

- Create category với hierarchy
- Get category tree
- Update category
- Delete category với cascade handling
- Category slug uniqueness
- Organization-scoped categories
- Active/inactive categories
- Sort order management
- Blog count updates

**File: `tests/unit/services/tag.service.test.ts`**

Test cases:

- Create tag
- Get popular tags
- Tag auto-suggestion
- Tag usage count tracking
- Trending tags detection
- Organization-scoped tags
- Tag cleanup (unused tags)

**File: `tests/unit/services/comment.service.test.ts`**

Test cases:

- Create comment
- Reply to comment (threading)
- Comment moderation workflow
- Get comment tree với pagination
- Like/unlike comments
- Spam detection
- Comment status management
- Thread depth limits
- Comment count updates

**File: `tests/unit/services/comment-analytics.service.test.ts`**

Test cases:

- Comment engagement metrics
- Top commenters
- Comment trends over time
- Moderation statistics
- Response time analytics

**File: `tests/unit/services/blog-media.service.test.ts`**

Test cases:

- Attach media to blog
- Update media metadata (alt text, caption)
- Reorder media
- Remove media from blog
- Featured image management
- Media usage tracking
- Media type validation

**File: `tests/unit/services/media.service.test.ts`**

Test cases:

- Process uploaded media
- Generate thumbnails
- Extract media metadata
- Media optimization
- Media validation

**File: `tests/unit/services/storage-client.service.test.ts`**

Test cases:

- Upload file to Storage Service
- Get file metadata
- Delete file from Storage Service
- Generate signed URLs
- Handle Storage Service errors
- Retry logic

**File: `tests/unit/services/user-service.client.ts`**

Test cases:

- Fetch user profile
- Get user roles/permissions
- Batch user fetch
- Handle User Service errors
- Cache user data

### 2.2 Repository Layer Tests

**File: `tests/unit/repositories/blog.repository.test.ts`**

Test cases:

- Create blog record
- Find blogs với complex filters
- Update blog với relations
- Delete blog
- Find by slug
- Count blogs
- Prisma query optimization

**File: `tests/unit/repositories/category.repository.test.ts`**

Test cases:

- Category CRUD operations
- Hierarchy queries
- Find với organization filter
- Active categories only

**File: `tests/unit/repositories/tag.repository.test.ts`**

Test cases:

- Tag CRUD operations
- Find or create tag
- Popular tags query
- Usage count updates

**File: `tests/unit/repositories/blog-media.repository.test.ts`**

Test cases:

- Media attachment CRUD
- Find media by blog
- Reorder operations
- Featured media queries

### 2.3 Controller Layer Tests

**File: `tests/unit/controllers/blog.controller.test.ts`**

Test cases:

- Create blog endpoint
- Get blogs endpoint với pagination
- Get single blog endpoint
- Update blog endpoint
- Delete blog endpoint
- Publish blog endpoint
- Schedule blog endpoint
- Get my blogs endpoint
- Search blogs endpoint
- Featured blogs endpoint
- Authentication validation
- RBAC authorization checks
- Request validation
- Error response formatting

**File: `tests/unit/controllers/category.controller.test.ts`**

Test cases:

- CRUD category endpoints
- Get category tree endpoint
- Category blogs endpoint
- Request validation
- Authorization checks

**File: `tests/unit/controllers/tag.controller.test.ts`**

Test cases:

- CRUD tag endpoints
- Popular tags endpoint
- Tag suggestions endpoint
- Request validation

**File: `tests/unit/controllers/comment.controller.test.ts`**

Test cases:

- Create comment endpoint
- Reply to comment endpoint
- Get comments endpoint với threading
- Update comment endpoint
- Delete comment endpoint
- Like comment endpoint
- Moderate comment endpoint
- Request validation
- Rate limiting

**File: `tests/unit/controllers/blog-media.controller.test.ts`**

Test cases:

- Attach media endpoint
- Update media metadata endpoint
- Remove media endpoint
- Reorder media endpoint
- Get blog media endpoint

**File: `tests/unit/controllers/media.controller.test.ts`**

Test cases:

- Upload media endpoint
- Get media endpoint
- Delete media endpoint
- Media validation

### 2.4 Middleware Tests

**File: `tests/unit/middleware/auth.middleware.test.ts`**

Test cases:

- JWT token validation
- Auth service integration
- Token from header
- Token from cookies
- Missing token handling
- Invalid token handling
- Expired token handling

**File: `tests/unit/middleware/enhanced-auth.middleware.test.ts`**

Test cases:

- User role fetching
- Permission checking
- RBAC enforcement (Super Admin, Org Admin, Content Manager, Member)
- Organization context validation
- Resource ownership validation
- Permission denied errors

**File: `tests/unit/middleware/error.middleware.test.ts`**

Test cases:

- Handle custom AppError
- Handle Prisma errors
- Handle validation errors
- Handle unexpected errors
- Error response formatting
- Development vs production error details

**File: `tests/unit/middleware/notFound.middleware.test.ts`**

Test cases:

- 404 response
- Proper error format

**File: `tests/unit/middleware/rateLimit.middleware.test.ts`**

Test cases:

- Rate limit enforcement
- Different limits for different endpoints
- Authenticated vs anonymous limits
- Rate limit headers
- Redis integration

### 2.5 Utility Tests

**File: `tests/unit/utils/AppError.test.ts`**

Test cases:

- Custom error creation
- Error status codes
- Error messages
- Error serialization

**File: `tests/unit/utils/blog.utils.test.ts`**

Test cases:

- Slug generation from title
- Slug conflict resolution
- HTML sanitization
- Content excerpt generation
- Reading time calculation
- SEO metadata extraction

**File: `tests/unit/utils/date.utils.test.ts`**

Test cases:

- Date formatting
- Relative time (e.g., "2 days ago")
- Timezone handling
- Schedule validation

## Phase 3: Integration Tests

### 3.1 API Endpoint Tests với Real Database

**File: `tests/integration/blog.api.test.ts`**

Test scenarios:

- Complete blog creation workflow
- Blog listing với pagination và filters
- Blog search functionality
- Blog update với media
- Blog publish workflow
- Blog schedule và auto-publish
- Blog version tracking
- Blog deletion với cleanup
- Database consistency checks
- SEO metadata persistence

**File: `tests/integration/category.api.test.ts`**

Test scenarios:

- Category CRUD workflow
- Category hierarchy management
- Blogs by category
- Category statistics

**File: `tests/integration/tag.api.test.ts`**

Test scenarios:

- Tag CRUD workflow
- Blog-tag associations
- Popular tags
- Tag suggestions

**File: `tests/integration/comment.api.test.ts`**

Test scenarios:

- Comment creation và threading
- Comment moderation workflow
- Comment likes
- Comment pagination
- Spam filtering

**File: `tests/integration/media.api.test.ts`**

Test scenarios:

- Media upload workflow
- Media attachment to blog
- Media metadata updates
- Media deletion với cleanup
- Storage Service integration

**File: `tests/integration/analytics.api.test.ts`**

Test scenarios:

- View tracking
- Engagement metrics
- Blog analytics
- Organization analytics
- Global analytics (Super Admin)

### 3.2 Database Integration Tests

**File: `tests/integration/database/prisma-operations.test.ts`**

Test cases:

- Blog CRUD với relations
- Category hierarchy queries
- Tag associations
- Comment threading
- Media attachments
- Analytics aggregations
- Transaction handling
- Cascade deletions
- Soft delete functionality

### 3.3 Service Integration Tests

**File: `tests/integration/storage-integration.test.ts`**

Test cases:

- Upload file via Storage Service
- Retrieve file metadata
- Delete file from Storage Service
- Handle Storage Service downtime
- Retry logic

**File: `tests/integration/user-service-integration.test.ts`**

Test cases:

- Fetch user profiles
- Get user roles
- Organization membership
- Handle User Service downtime

## Phase 4: E2E Tests

**File: `tests/e2e/complete-workflows.test.ts`**

Scenarios:

### 1. Complete Blog Creation & Publishing Workflow

- Admin login (hongochai10@icloud.com)
- Create category và tags
- Upload featured image via Storage Service
- Create blog draft với rich content
- Attach media to blog
- Preview blog
- Update blog metadata (SEO)
- Submit blog for review (Content Manager → Org Admin)
- Approve blog (Org Admin)
- Publish blog
- Verify blog public visibility
- Track blog views
- Verify analytics updates

### 2. Blog Commenting Workflow

- Create public blog
- User comments on blog
- Reply to comment (threading)
- Like comments
- Moderate comments (approve/reject/spam)
- Verify comment counts
- Check comment notifications

### 3. Multi-Organization Blog Workflow

- Create organization A
- Create organization B
- Org A admin creates blog
- Org B admin cannot see Org A blog
- Org A blog published to public
- Public can view blog
- Verify organization isolation

### 4. Blog Media Management Workflow

- Upload multiple images
- Create blog với gallery
- Reorder images
- Update alt text và captions
- Set featured image
- Remove image from blog
- Verify media cleanup

### 5. Blog Analytics & Reporting Workflow

- Create multiple blogs
- Simulate views từ different users
- Track engagement (likes, comments, shares)
- Generate blog analytics
- Generate organization analytics
- Export analytics report

## Phase 5: Documentation

### 5.1 API Documentation

**File: `docs/api/README.md`**

- Complete API reference
- Authentication guide
- RBAC permissions guide
- Request/response examples
- Error codes documentation

**File: `docs/api/endpoints/blogs.md`**

- All blog endpoints
- Request parameters
- Response schemas
- Code examples (curl, JavaScript, Python)
- RBAC requirements

**File: `docs/api/endpoints/categories.md`**

- Category endpoints
- Hierarchy management
- Examples

**File: `docs/api/endpoints/tags.md`**

- Tag endpoints
- Tag suggestions
- Popular tags

**File: `docs/api/endpoints/comments.md`**

- Comment endpoints
- Threading structure
- Moderation workflow

**File: `docs/api/endpoints/media.md`**

- Media upload endpoints
- Media attachment
- Storage integration

**File: `docs/api/endpoints/analytics.md`**

- Analytics endpoints
- Metrics explanation
- Report formats

### 5.2 Architecture Documentation

**File: `docs/architecture/overview.md`**

- System architecture diagram
- Service layer explanation
- Database schema
- Storage Service integration
- User Service integration

**File: `docs/architecture/data-flow.md`**

- Blog creation flow
- Publishing workflow
- Media upload flow
- Comment moderation flow
- Analytics tracking flow

**File: `docs/architecture/security.md`**

- Authentication flow
- RBAC authorization
- Content security (XSS prevention)
- Rate limiting
- Input sanitization

**File: `docs/architecture/multi-tenancy.md`**

- Organization isolation
- Global vs organization content
- Permission boundaries
- Data segregation

### 5.3 Development Guide

**File: `docs/development/getting-started.md`**

- Setup instructions
- Environment configuration
- Database setup (NeonDB)
- Service dependencies (Auth, User, Storage)
- Running tests

**File: `docs/development/testing-guide.md`**

- Test structure
- Running tests
- Writing new tests
- Coverage requirements
- Test data management

**File: `docs/development/rbac-guide.md`**

- Role definitions
- Permission matrix
- Testing RBAC
- Adding new permissions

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
- Database connection problems
- Storage Service issues
- Performance tuning

### 5.5 JSDoc Comments

Add comprehensive JSDoc comments to:

- All service methods
- All controller methods
- All repository methods
- All middleware functions
- All utility functions
- Complex type definitions

**Format:**

````typescript
/**
 * Create a new blog post với validation và RBAC checking
 * 
 * @param data - Blog creation data (title, content, category, tags)
 * @param userId - ID của user tạo blog
 * @param organizationId - Optional organization context
 * @param permissions - User permissions từ RBAC middleware
 * 
 * @returns BlogResponse object với complete blog data
 * 
 * @throws {AppError} Khi validation fails (400)
 * @throws {AppError} Khi unauthorized (401)
 * @throws {AppError} Khi slug conflicts (409)
 * 
 * @example
 * ```typescript
 * const blog = await blogService.createBlog(
 *   {
 *     title: 'My First Blog',
 *     content: '<p>Content here</p>',
 *     categoryId: 'cat-123',
 *     tagIds: ['tag-1', 'tag-2'],
 *     status: BlogStatus.DRAFT
 *   },
 *   'user-123',
 *   'org-456',
 *   ['blog:create']
 * );
 * ```
 */
async createBlog(
  data: CreateBlogDto,
  userId: string,
  organizationId?: string,
  permissions?: string[]
): Promise<BlogResponse>
````

### 5.6 README Updates

**File: `README.md`** (Blog Service root)

- Service overview
- Features list
- Quick start guide
- API documentation link
- Testing guide link
- Deployment guide link
- RBAC documentation link

## Phase 6: Coverage Verification

### 6.1 Run Coverage Report

```bash
npm run test:coverage
```

### 6.2 Identify Gaps

- Review coverage report
- Identify uncovered lines
- Add missing test cases
- Focus on error paths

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
- Super Admin endpoints access
- Blog approval workflow
- Global category/tag management
- Analytics endpoints
- RBAC permission testing
- E2E workflow testing

### NPM Scripts Restrictions (từ @reject-npm.mdc)

**⚠️ QUAN TRỌNG - KHÔNG SỬ DỤNG:**

```bash
# ❌ CẤM sử dụng khi chạy tests
npm run dev      # Blog Service đang chạy Port 7004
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

- Blog Service đang chạy trên **Port 7004**
- Auth Service chạy trên **Port 7001** (cần cho authentication)
- User Service chạy trên **Port 7002** (cần cho roles/permissions)
- Storage Service chạy trên **Port 7003** (cần cho media upload)
- Running npm run dev sẽ gây port conflicts
- Tests chỉ cần connect tới running services

**Testing workflow:**

1. Verify services đang chạy (7001, 7002, 7003, 7004)
2. Run tests với `npm test`
3. Tests sẽ connect tới existing services
4. Database operations test với real NeonDB
5. KHÔNG start service mới với npm run dev

### Database Testing Strategy

- Sử dụng real NeonDB (blogdb database)
- Test database cleanup trong afterEach/afterAll hooks
- Transaction rollback cho isolated tests
- Seed data cho integration tests
- Verify database constraints và indexes

### Service Integration Strategy

- Mock Storage Service responses trong unit tests
- Real Storage Service calls trong integration tests
- Mock User Service responses trong unit tests
- Real User Service calls trong integration tests
- Handle service downtime gracefully
- Test retry mechanisms

## Success Criteria

✅ Test infrastructure hoàn chỉnh

✅ 100% code coverage (branches, functions, lines, statements)

✅ Tất cả tests pass với real database

✅ Integration tests với Storage và User Services

✅ E2E tests cover major workflows

✅ Comprehensive documentation đầy đủ

✅ JSDoc comments cho tất cả public APIs

✅ RBAC testing toàn diện

✅ CI/CD ready test suite

✅ Clear testing guidelines

## Execution Order

1. Setup test infrastructure (jest.config, test utilities, factories)
2. Write unit tests cho services (core business logic)
3. Write unit tests cho repositories (data access)
4. Write unit tests cho controllers (API handlers)
5. Write unit tests cho middleware (auth, RBAC, error handling)
6. Write unit tests cho utilities
7. Write integration tests (API + DB)
8. Write service integration tests (Storage, User Service)
9. Write E2E tests (complete workflows)
10. Write documentation (API, Architecture, Development)
11. Add JSDoc comments
12. Verify 100% coverage
13. Final review và cleanup

## Estimated Effort

- Phase 1 (Setup): 2-3 hours
- Phase 2 (Unit Tests): 20-25 hours
- Phase 3 (Integration Tests): 12-15 hours
- Phase 4 (E2E Tests): 6-8 hours
- Phase 5 (Documentation): 10-12 hours
- Phase 6 (Coverage Verification): 3-4 hours

**Total: 53-67 hours**

## Notes

- Real database testing đảm bảo accuracy
- RBAC testing rất quan trọng cho security
- Storage Service integration cần careful testing
- Comment system với threading cần thorough testing
- Analytics calculations cần validation
- SEO metadata generation cần verification
- Multi-tenancy isolation PHẢI được test kỹ lưỡng

### To-dos

- [ ] Setup test infrastructure: Jest config, test utilities, factories, mocks
- [ ] Write unit tests cho tất cả services (blog, category, tag, comment, media, integrations)
- [ ] Write unit tests cho tất cả repositories (blog, category, tag, blog-media)
- [ ] Write unit tests cho tất cả controllers (blog, category, tag, comment, media)
- [ ] Write unit tests cho middleware (auth, enhanced-auth, error, notFound, rateLimit)
- [ ] Write unit tests cho utilities (AppError, blog.utils, date.utils)
- [ ] Write integration tests cho API endpoints với real database
- [ ] Write integration tests cho Storage Service và User Service integrations
- [ ] Write E2E tests cho complete workflows (blog creation, publishing, commenting, analytics)
- [ ] Write API documentation với endpoints, examples, RBAC requirements
- [ ] Write architecture documentation (overview, data flow, security, multi-tenancy)
- [ ] Write development guides (getting started, testing guide, RBAC guide, contributing)
- [ ] Add comprehensive JSDoc comments cho tất cả public APIs
- [ ] Verify 100% coverage và fill gaps