# Improved Blog Service Testing Strategy

## 📊 Phân Tích Source Code

Sau khi review chi tiết source code, đây là những insights quan trọng:

### 🔍 Critical Business Logic Discovered

#### 1. BlogService - Complex Access Control
```typescript
// Các methods cần test thoroughly:
- canAccessBlog(blog, userId, userRole)
  ✓ Public + Published blogs → anyone
  ✓ Author → always access
  ✓ Super Admin → always access  
  ✓ Organization members → organization blogs
  ✓ Unauthenticated → public only

- canEditBlog(blog, userId, userRole)
  ✓ Author ownership
  ✓ Super Admin override
  ✓ Org Admin for organization blogs
  ✓ Role normalization ('SUPER_ADMIN' vs 'Super Admin')

- canPublishBlog(blog, userId, userRole)
  ✓ Author can publish own blogs
  ✓ Super Admin can publish all
  ✓ Org Admin/Content Manager for org blogs

- canFeatureBlog(blog, userId, userRole)
  ✓ Only Super Admin và Org Admin

- applyAccessControlFilters(filters, userId, userRole)
  ✓ Unauthenticated → PUBLIC + PUBLISHED only
  ✓ Super Admin → all blogs
  ✓ Regular users → filtered access
```

#### 2. BlogService - Service Integrations
```typescript
// User Service Integration
- enrichBlogsWithAuthors(blogs)
  ✓ Batch fetch user profiles
  ✓ Fallback on User Service failure
  ✓ Author map creation
  ✓ Error handling → return blogs với fallback authors

// Blog Media Service Integration  
- handleMediaVisibilityUpdate(blogId, status, visibility, userId)
  ✓ Called when blog status changes
  ✓ Called when blog visibility changes
  ✓ Non-blocking (catches errors)
  ✓ Optional dependency (blogMediaService may be undefined)
```

#### 3. BlogService - Like/Unlike Logic
```typescript
- likeBlog(blogId, userId)
  ✓ Check blog exists
  ✓ Check blog is published
  ✓ Create like record (repository handles duplicates)
  ✓ Update like count
  ✓ Error handling

- unlikeBlog(blogId, userId)
  ✓ Check blog exists
  ✓ Remove like
  ✓ Update like count
  ✓ Error handling

- hasUserLikedBlog(blogId, userId)
  ✓ Query like status
  ✓ Error handling → return false
```

#### 4. CommentService - Threading Complexity
```typescript
- createComment(data)
  ✓ Validate blog exists và is PUBLISHED
  ✓ Calculate thread depth từ parent
  ✓ Validate parent belongs to same blog
  ✓ Max thread depth = 5
  ✓ Auto-moderation (spam detection)
  ✓ Update parent reply count
  ✓ Update blog comment count
  ✓ Process comment content (convert to HTML)

- determineCommentStatus(data)  
  ✓ Spam keywords detection
  ✓ Inappropriate content detection
  ✓ Auto-approve vs PENDING logic

- toggleCommentLike(commentId, userId)
  ✓ Toggle logic (like/unlike)
  ✓ Update like count
  ✓ Handle duplicates

- moderateComment(id, action, moderatorId, reason)
  ✓ 5 moderation actions
  ✓ Status mapping
  ✓ Moderator tracking
```

#### 5. Enhanced Auth Middleware - Multi-layer Auth
```typescript
- enhancedAuthMiddleware
  ✓ Basic JWT validation
  ✓ User Service integration
  ✓ Fallback khi User Service unavailable
  ✓ Permission enrichment
  ✓ Profile enrichment
  ✓ Cache User Service data

- enhancedRbacMiddleware(level)
  ✓ Super Admin bypass
  ✓ Permission level checking
  ✓ Multiple sources (permissions.level, userServiceData, JWT level)
  ✓ Fallback logic

- requireOrganizationAccess(paramName)
  ✓ Super Admin bypass
  ✓ Organization membership check
  ✓ Real-time verification via User Service
  ✓ Multiple param sources (params, body, query)

- requirePermission(permission)
  ✓ Super Admin bypass
  ✓ Permission checking từ multiple sources
  ✓ Granular permissions (canCreate, canRead, etc.)
```

#### 6. BlogController - Query Parameter Parsing
```typescript
- getBlogs endpoint
  ✓ Role normalization (SUPER_ADMIN, Org Admin, roles array)
  ✓ Permission level mapping
  ✓ Date parsing và validation
  ✓ Boolean parsing (isFeatured, isPinned)
  ✓ Pagination parameters
  ✓ Complex filter building
```

## 🎯 Improved Testing Strategy

### Phase 2A: Critical Business Logic Tests

#### BlogService Access Control Tests (HIGH PRIORITY)
```typescript
// File: tests/unit/services/blog.service.access-control.test.ts

describe('BlogService - Access Control', () => {
  describe('canAccessBlog', () => {
    it('should allow anyone to access public published blogs');
    it('should deny unauthenticated users from private blogs');
    it('should allow author to access own blog regardless of status');
    it('should allow Super Admin to access all blogs');
    it('should allow organization members to access org blogs');
    it('should deny non-members from organization blogs');
    it('should deny access to draft blogs from non-authors');
    
    // Edge cases
    it('should handle undefined userId');
    it('should handle undefined userRole');
    it('should handle missing organizationId');
  });

  describe('canEditBlog', () => {
    it('should allow author to edit own blog');
    it('should allow SUPER_ADMIN to edit any blog');
    it('should allow Super Admin (normalized) to edit any blog');
    it('should allow ORG_ADMIN to edit organization blogs');
    it('should deny regular users from editing others blogs');
    it('should handle role case variations');
  });

  describe('canPublishBlog', () => {
    it('should allow author to publish own blog');
    it('should allow Super Admin to publish any blog');
    it('should allow Org Admin to publish org blogs');
    it('should allow Content Manager to publish org blogs');
    it('should deny Member from publishing');
  });

  describe('applyAccessControlFilters', () => {
    it('should return PUBLIC + PUBLISHED for unauthenticated users');
    it('should return all blogs for Super Admin');
    it('should apply organization filters for Org Admin');
    it('should handle undefined userId gracefully');
  });
});
```

#### BlogService Integration Tests (HIGH PRIORITY)
```typescript
// File: tests/unit/services/blog.service.integrations.test.ts

describe('BlogService - Service Integrations', () => {
  describe('enrichBlogsWithAuthors', () => {
    it('should fetch authors from User Service');
    it('should create author map for quick lookup');
    it('should handle User Service errors gracefully');
    it('should return fallback authors on failure');
    it('should handle empty blogs array');
    it('should deduplicate author IDs');
    it('should handle missing authorIds');
  });

  describe('handleMediaVisibilityUpdate', () => {
    it('should call blogMediaService when status changes');
    it('should call blogMediaService when visibility changes');
    it('should not fail blog update if media update fails');
    it('should handle blogMediaService being undefined');
    it('should catch và log errors');
  });
});
```

#### BlogService Like/Unlike Tests (MEDIUM PRIORITY)
```typescript
// File: tests/unit/services/blog.service.engagement.test.ts

describe('BlogService - Engagement Features', () => {
  describe('likeBlog', () => {
    it('should create like for published blog');
    it('should update like count after creating like');
    it('should throw error if blog not found');
    it('should throw error if blog not published');
    it('should handle duplicate likes in repository');
  });

  describe('unlikeBlog', () => {
    it('should remove like');
    it('should update like count after removing like');
    it('should throw error if blog not found');
    it('should handle unlike when not liked');
  });

  describe('hasUserLikedBlog', () => {
    it('should return true if user liked blog');
    it('should return false if user not liked blog');
    it('should return false on errors');
  });
});
```

### Phase 2B: Comment Service Tests (HIGH PRIORITY)

```typescript
// File: tests/unit/services/comment.service.test.ts

describe('CommentService', () => {
  describe('createComment', () => {
    // Basic creation
    it('should create comment on published blog');
    it('should throw error if blog not found');
    it('should throw error if blog not published');
    
    // Threading logic
    it('should create root comment với threadDepth = 0');
    it('should create reply với calculated threadDepth');
    it('should throw error if parent not found');
    it('should throw error if parent belongs to different blog');
    it('should throw error if thread depth exceeds 5');
    it('should update parent reply count');
    it('should update blog comment count');
    
    // Auto-moderation
    it('should mark as SPAM if spam keywords detected');
    it('should mark as PENDING if inappropriate content');
    it('should auto-approve normal comments');
    
    // Content processing
    it('should trim comment content');
    it('should process content to HTML');
    it('should store IP address if provided');
    it('should store user agent if provided');
  });

  describe('moderateComment', () => {
    it('should approve comment');
    it('should reject comment');
    it('should mark as spam');
    it('should hide comment');
    it('should restore comment');
    it('should throw error for invalid action');
    it('should store moderator ID');
    it('should store moderation reason');
    it('should set moderatedAt timestamp');
  });

  describe('toggleCommentLike', () => {
    it('should like comment if not liked');
    it('should unlike comment if already liked');
    it('should return liked status và count');
    it('should throw error if comment not found');
    it('should update likeCount correctly');
  });

  describe('getBlogComments', () => {
    it('should return root comments only by default');
    it('should include nested replies up to 2 levels');
    it('should limit nested replies to 5');
    it('should filter by status');
    it('should filter by authorId');
    it('should search by content');
    it('should sort by createdAt, likeCount, replyCount');
    it('should exclude deleted comments');
    it('should exclude rejected comments from replies');
  });

  describe('getCommentStats', () => {
    it('should return total comments');
    it('should group by status');
    it('should calculate average thread depth');
    it('should count top-level comments');
    it('should count replies');
    it('should filter by blogId if provided');
  });
});
```

### Phase 2C: Enhanced Auth Middleware Tests (CRITICAL)

```typescript
// File: tests/unit/middleware/enhanced-auth.middleware.test.ts

describe('Enhanced Auth Middleware', () => {
  describe('enhancedAuthMiddleware', () => {
    it('should throw error if no user in request');
    it('should fetch permissions from User Service');
    it('should fetch profile from User Service');
    it('should enrich user object with permissions');
    it('should enrich user object with profile data');
    it('should cache User Service data in request');
    
    // Fallback logic
    it('should continue với basic JWT if User Service fails');
    it('should log warning on User Service error');
    it('should not fail request on User Service error');
    
    // Token extraction
    it('should extract token from Authorization header');
    it('should throw error if no token');
  });

  describe('enhancedRbacMiddleware', () => {
    it('should allow Super Admin to bypass level check');
    it('should check permission level từ multiple sources');
    it('should throw error if level insufficient');
    it('should use permissions.level first');
    it('should fallback to userServiceData.permissions.level');
    it('should fallback to JWT level');
    it('should default to 0 if no level found');
  });

  describe('requireOrganizationAccess', () => {
    it('should allow Super Admin to access any organization');
    it('should extract orgId from params');
    it('should extract orgId from body');
    it('should extract orgId from query');
    it('should throw error if no orgId parameter');
    it('should check user.organizationId match');
    it('should verify via User Service if mismatch');
    it('should throw error if not organization member');
  });

  describe('requirePermission', () => {
    it('should allow Super Admin to bypass');
    it('should check user[permission] first');
    it('should check userServiceData.permissions[permission]');
    it('should throw error if permission not found');
    it('should work for canCreate');
    it('should work for canUpdate');
    it('should work for canDelete');
    it('should work for canPublish');
  });
});
```

### Phase 2D: Controller Query Parsing Tests

```typescript
// File: tests/unit/controllers/blog.controller.query-parsing.test.ts

describe('BlogController - Query Parameter Parsing', () => {
  describe('getBlogs - Role Normalization', () => {
    it('should extract role từ req.user.role');
    it('should normalize từ roles array (Super Admin → SUPER_ADMIN)');
    it('should normalize từ roles array (Org Admin → ORG_ADMIN)');
    it('should derive role từ permissionLevel >= 100 → SUPER_ADMIN');
    it('should derive role từ permissionLevel >= 85 → ORG_ADMIN');
    it('should handle undefined permissionLevel');
  });

  describe('getBlogs - Filter Parsing', () => {
    it('should parse page và limit');
    it('should parse authorId filter');
    it('should parse organizationId filter');
    it('should parse categoryId filter');
    it('should parse status filter');
    it('should parse visibility filter');
    it('should parse isFeatured boolean');
    it('should parse isPinned boolean');
    it('should parse search query');
    it('should parse publishedAfter date');
    it('should parse publishedBefore date');
    it('should handle invalid dates gracefully');
  });
});
```

## 🎯 Test Priority Matrix

### 🔴 CRITICAL (Must Test First)
1. **Access Control Logic** - Security-critical
   - canAccessBlog, canEditBlog, canPublishBlog
   - applyAccessControlFilters
   - Organization isolation

2. **Enhanced Auth Middleware** - Security-critical  
   - RBAC enforcement
   - Permission checking
   - Organization access validation
   - Fallback logic

3. **Comment Threading** - Complex business logic
   - Thread depth calculation
   - Parent validation
   - Count updates (reply count, blog comment count)
   - Cascade effects

4. **Auto-moderation** - Critical feature
   - Spam detection
   - Content filtering
   - Status determination

### 🟡 HIGH (Important Features)
5. **Service Integrations**
   - User Service: enrichBlogsWithAuthors
   - Media Service: handleMediaVisibilityUpdate
   - Error handling và fallbacks

6. **Like/Unlike Logic**
   - Toggle functionality
   - Count updates
   - Duplicate handling

7. **Soft Delete**
   - Soft delete vs permanent delete
   - Cascade effects
   - Content replacement

### 🟢 MEDIUM (Standard Features)
8. **CRUD Operations**
   - Basic create, read, update, delete
   - Validation
   - Error cases

9. **Search và Filtering**
   - Search query building
   - Filter combinations
   - Pagination

### 🔵 LOW (Nice to Have)
10. **Statistics và Analytics**
11. **SEO Features**
12. **Scheduling**

## 📋 Improved Test Files Structure

```
tests/
├── unit/
│   ├── services/
│   │   ├── blog.service.test.ts ✅ (Basic CRUD)
│   │   ├── blog.service.access-control.test.ts ⚠️ CRITICAL
│   │   ├── blog.service.integrations.test.ts ⚠️ HIGH
│   │   ├── blog.service.engagement.test.ts ⚠️ HIGH
│   │   ├── category.service.test.ts ✅
│   │   ├── tag.service.test.ts ✅
│   │   ├── comment.service.test.ts ⚠️ CRITICAL
│   │   ├── comment.service.threading.test.ts ⚠️ CRITICAL
│   │   ├── comment.service.moderation.test.ts ⚠️ CRITICAL
│   │   ├── blog-media.service.test.ts
│   │   ├── media.service.test.ts
│   │   ├── storage-client.service.test.ts ⚠️ HIGH
│   │   └── user-service.client.test.ts ⚠️ HIGH
│   │
│   ├── middleware/
│   │   ├── enhanced-auth.middleware.test.ts ⚠️ CRITICAL
│   │   ├── enhanced-auth.rbac.test.ts ⚠️ CRITICAL
│   │   ├── enhanced-auth.organization.test.ts ⚠️ CRITICAL
│   │   ├── auth.middleware.test.ts ⚠️ HIGH
│   │   ├── error.middleware.test.ts ⚠️ HIGH
│   │   ├── rateLimit.middleware.test.ts
│   │   └── notFound.middleware.test.ts
│   │
│   ├── controllers/
│   │   ├── blog.controller.test.ts
│   │   ├── blog.controller.query-parsing.test.ts ⚠️ HIGH
│   │   ├── category.controller.test.ts
│   │   ├── tag.controller.test.ts
│   │   ├── comment.controller.test.ts
│   │   ├── blog-media.controller.test.ts
│   │   └── media.controller.test.ts
│   │
│   └── repositories/
│       ├── blog.repository.test.ts
│       ├── category.repository.test.ts
│       ├── tag.repository.test.ts
│       └── blog-media.repository.test.ts
│
├── integration/
│   ├── access-control.integration.test.ts ⚠️ CRITICAL
│   ├── comment-threading.integration.test.ts ⚠️ CRITICAL
│   ├── blog-lifecycle.integration.test.ts ⚠️ HIGH
│   ├── user-service.integration.test.ts ⚠️ HIGH
│   ├── storage-service.integration.test.ts
│   └── multi-tenancy.integration.test.ts ⚠️ HIGH
│
└── e2e/
    ├── blog-workflow.e2e.test.ts
    ├── comment-workflow.e2e.test.ts
    ├── organization-isolation.e2e.test.ts
    └── permission-scenarios.e2e.test.ts
```

## 🔧 Specific Test Scenarios

### Access Control Integration Test
```typescript
describe('Access Control Integration', () => {
  it('should enforce complete blog visibility rules', async () => {
    // Create blogs với different visibility
    const publicBlog = await createPublishedBlog({ visibility: PUBLIC });
    const orgBlog = await createPublishedBlog({ visibility: ORGANIZATION });
    const privateBlog = await createDraftBlog({ visibility: PRIVATE });
    
    // Test unauthenticated access
    const publicResponse = await getBlogAsGuest(publicBlog.slug);
    expect(publicResponse.success).toBe(true);
    
    await expect(getBlogAsGuest(orgBlog.slug)).rejects.toThrow('403');
    await expect(getBlogAsGuest(privateBlog.slug)).rejects.toThrow('403');
    
    // Test author access
    const authorResponse = await getBlogAsAuthor(privateBlog.slug);
    expect(authorResponse.success).toBe(true);
    
    // Test Super Admin access
    const adminResponse = await getBlogAsSuperAdmin(privateBlog.slug);
    expect(adminResponse.success).toBe(true);
    
    // Test organization member access
    const orgMemberResponse = await getBlogAsOrgMember(orgBlog.slug);
    expect(orgMemberResponse.success).toBe(true);
  });
});
```

### Comment Threading Integration Test
```typescript
describe('Comment Threading Integration', () => {
  it('should handle deep comment threads correctly', async () => {
    const blog = await createPublishedBlog();
    
    // Level 0
    const comment1 = await createComment(blog.id, { content: 'Level 0' });
    expect(comment1.threadDepth).toBe(0);
    
    // Level 1
    const reply1 = await createComment(blog.id, { 
      content: 'Level 1',
      parentId: comment1.id 
    });
    expect(reply1.threadDepth).toBe(1);
    
    // Level 2-4
    let parentId = reply1.id;
    for (let i = 2; i <= 4; i++) {
      const reply = await createComment(blog.id, {
        content: `Level ${i}`,
        parentId
      });
      expect(reply.threadDepth).toBe(i);
      parentId = reply.id;
    }
    
    // Level 5 - should fail
    await expect(
      createComment(blog.id, { content: 'Level 5', parentId })
    ).rejects.toThrow('Maximum thread depth exceeded');
    
    // Verify reply counts
    const updatedComment1 = await getComment(comment1.id);
    expect(updatedComment1.replyCount).toBeGreaterThan(0);
  });
});
```

### Enhanced Auth Fallback Test
```typescript
describe('Enhanced Auth - User Service Fallback', () => {
  it('should continue with basic JWT when User Service unavailable', async () => {
    // Mock User Service to fail
    mockUserService.getUserPermissions.mockRejectedValue(
      new Error('User Service unavailable')
    );
    
    const req = createMockRequest({
      user: { id: 'user-123', email: 'test@example.com' }
    });
    
    await enhancedAuthMiddleware(req, res, next);
    
    // Should continue without throwing
    expect(next).toHaveBeenCalledWith();
    expect(next).not.toHaveBeenCalledWith(expect.any(Error));
    
    // Should log warning
    expect(console.warn).toHaveBeenCalledWith(
      expect.stringContaining('User Service integration failed')
    );
    
    // User should still be in request
    expect(req.user).toBeDefined();
    expect(req.user.id).toBe('user-123');
  });
});
```

## 🧪 Mock Strategy Updates

### User Service Client Mock
```typescript
// tests/utils/user-service-client.mock.ts

export function createMockUserServiceClient() {
  return {
    getUserProfile: jest.fn().mockResolvedValue({
      userId: 'user-123',
      firstName: 'Test',
      lastName: 'User',
      email: 'test@example.com',
      organizationId: 'org-123'
    }),
    
    getUserProfiles: jest.fn().mockResolvedValue([
      { userId: 'user-1', displayName: 'User 1' },
      { userId: 'user-2', displayName: 'User 2' }
    ]),
    
    getUserPermissions: jest.fn().mockResolvedValue({
      level: 50,
      roles: ['Content Manager'],
      canCreate: true,
      canRead: true,
      canUpdate: true,
      canDelete: false,
      canPublish: false
    }),
    
    isOrganizationMember: jest.fn().mockResolvedValue(true)
  };
}

export function mockUserServiceFailure(client: any) {
  client.getUserProfile.mockRejectedValue(new Error('Service unavailable'));
  client.getUserPermissions.mockRejectedValue(new Error('Service unavailable'));
}
```

### Storage Service Client Mock
```typescript
// tests/utils/storage-service-client.mock.ts

export function createMockStorageServiceClient() {
  return {
    uploadFile: jest.fn().mockResolvedValue({
      id: 'file-123',
      url: 'https://cdn.example.com/file.jpg',
      thumbnailUrl: 'https://cdn.example.com/file-thumb.jpg'
    }),
    
    deleteFile: jest.fn().mockResolvedValue({ success: true }),
    
    getFileMetadata: jest.fn().mockResolvedValue({
      id: 'file-123',
      size: 1024000,
      mimeType: 'image/jpeg'
    })
  };
}
```

## 📚 Test Data Setup Improvements

### Better Test Blog Factory
```typescript
// tests/factories/blog.factory.enhanced.ts

export function createTestBlogWithCompleteData() {
  return {
    // Required fields
    title: `Test Blog ${Date.now()}`,
    slug: `test-blog-${Date.now()}`,
    content: generateRichContent(), // HTML với headings, lists, images
    
    // Author tracking
    authorId: 'test-author-id',
    
    // Organization context
    organizationId: null, // or 'org-123'
    
    // Taxonomy
    categoryId: undefined,
    tagIds: [],
    
    // Status và visibility
    status: BlogStatus.DRAFT,
    visibility: BlogVisibility.PRIVATE,
    
    // SEO fields
    excerpt: 'Auto-generated excerpt',
    metaTitle: 'Test Blog Meta Title',
    metaDescription: 'Test blog description for SEO',
    metaKeywords: ['test', 'blog', 'seo'],
    canonicalUrl: undefined,
    
    // Calculated fields
    readingTime: 5,
    
    // Metrics
    viewCount: 0,
    likeCount: 0,
    commentCount: 0,
    shareCount: 0,
    
    // Features
    isFeatured: false,
    isPinned: false,
    
    // Publishing
    publishedAt: undefined,
    scheduledAt: undefined
  };
}
```

## 🎯 Updated Test Execution Order

### Week 1: Critical Security & Business Logic
1. ✅ Utilities (DONE)
2. ⚠️ Enhanced Auth Middleware - Access control
3. ⚠️ BlogService - Access control tests
4. ⚠️ CommentService - Threading tests
5. ⚠️ CommentService - Moderation tests

### Week 2: Service Integration & Controllers
6. BlogService - Integration tests (User Service, Media Service)
7. Comment Service - Complete tests
8. Storage Client Service tests
9. User Service Client tests
10. Controllers với proper request/response testing

### Week 3: Repositories & Integration Tests
11. Repository tests (data access layer)
12. API integration tests với real database
13. Multi-tenancy isolation tests
14. Permission boundary tests

### Week 4: E2E & Documentation
15. E2E workflow tests
16. Documentation
17. JSDoc comments
18. Coverage verification

## 💡 Key Testing Insights

### 1. User Service Dependency
- **Unit Tests**: Mock User Service responses
- **Integration Tests**: Test với real User Service
- **Critical**: Test fallback behavior khi User Service fails

### 2. Access Control Complexity
- Multiple permission sources (JWT, User Service, defaults)
- Role normalization ('SUPER_ADMIN' vs 'Super Admin')
- Organization context validation
- Author ownership checks

### 3. Comment Threading Edge Cases
- Max depth enforcement (5 levels)
- Parent blog validation
- Cross-blog comment prevention
- Count update propagation

### 4. Auto-moderation Logic
- Spam keyword detection
- Inappropriate content filtering
- Default approval strategy
- Moderation workflow

## 📊 Coverage Goals - Refined

### Must Achieve 100%
- Access control methods (security-critical)
- RBAC middleware (security-critical)
- Comment threading logic (complex business logic)
- Auto-moderation logic (critical feature)

### Should Achieve 95%+
- Service integrations với fallbacks
- Like/unlike logic
- Soft delete logic
- Query parameter parsing

### Can Achieve 80%+
- Statistics và analytics
- SEO utilities
- Scheduling features

## 🚀 Immediate Next Steps

1. **Create Access Control Tests**
   ```bash
   tests/unit/services/blog.service.access-control.test.ts
   ```

2. **Create Comment Threading Tests**
   ```bash
   tests/unit/services/comment.service.test.ts
   tests/unit/services/comment.service.threading.test.ts
   ```

3. **Create Enhanced Auth Tests**
   ```bash
   tests/unit/middleware/enhanced-auth.middleware.test.ts
   tests/unit/middleware/enhanced-auth.rbac.test.ts
   ```

4. **Update Test Utilities**
   - Add User Service client mock
   - Add Storage Service client mock
   - Add role/permission test helpers
   - Add threading test helpers

## ✨ Why This Plan Is Better

### Old Plan Issues
- ❌ Didn't identify critical access control logic
- ❌ Missed complex threading validation
- ❌ Didn't recognize User Service integration complexity
- ❌ Overlooked fallback logic importance
- ❌ Missed role normalization complexity
- ❌ Didn't prioritize security-critical tests

### New Plan Improvements
- ✅ Prioritizes security-critical tests (access control, RBAC)
- ✅ Recognizes complex business logic (threading, moderation)
- ✅ Tests service integrations WITH fallback scenarios
- ✅ Tests role normalization edge cases
- ✅ Separates concerns into focused test files
- ✅ Provides specific test scenarios based on actual code
- ✅ Includes integration test strategies
- ✅ Better mock strategy for external services

## 📝 Summary

**Old Coverage**: ~30% với basic tests
**Target Coverage**: ~95%+ với critical logic focus

**Old Test Count**: ~300 test cases
**Target Test Count**: ~800+ test cases (more focused, better coverage)

**Old Confidence**: Medium (basic CRUD)
**New Confidence**: High (security + complex logic covered)

---

**Recommendation**: Follow this improved plan để đạt comprehensive coverage với focus vào critical security và business logic.

