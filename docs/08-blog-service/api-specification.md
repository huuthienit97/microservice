# 🔗 BLOG SERVICE - API SPECIFICATION

## 🎯 API Overview

**Base URL**: `http://localhost:7004`  
**Swagger UI**: `http://localhost:7004/api-docs`  
**API Version**: `v1`  
**Authentication**: JWT Bearer Token (từ Auth Service)  
**Authorization**: RBAC System (từ User Service)

## 🔐 Authentication & Authorization

### Headers Required
```http
Authorization: Bearer <jwt_token>
Content-Type: application/json
X-Organization-ID: <org_id> # Optional, for org-specific operations
```

### Permission Levels
- **Super Admin (Level 100)**: Full system access
- **Org Admin (Level 85)**: Organization management
- **Content Manager (Level 60)**: Content creation/editing
- **Member (Level 20)**: Read-only access

## 📝 Blog Management APIs

### 1. Public Blog APIs (No Auth Required)

#### GET /api/blogs/public
Lấy danh sách blog công khai với pagination và filtering

**Query Parameters:**
```typescript
interface PublicBlogQuery {
  page?: number;        // Default: 1
  limit?: number;       // Default: 10, Max: 50
  category?: string;    // Category slug
  tag?: string;         // Tag slug
  search?: string;      // Search in title, content, excerpt
  sort?: 'latest' | 'popular' | 'trending' | 'featured';
  author?: string;      // Author ID
  organization?: string; // Organization ID
}
```

**Response:**
```typescript
interface PublicBlogListResponse {
  success: boolean;
  data: {
    blogs: PublicBlog[];
    pagination: {
      page: number;
      limit: number;
      total: number;
      totalPages: number;
      hasNext: boolean;
      hasPrev: boolean;
    };
    filters: {
      categories: CategoryOption[];
      tags: TagOption[];
      authors: AuthorOption[];
    };
  };
}

interface PublicBlog {
  id: string;
  title: string;
  slug: string;
  excerpt: string;
  featuredImage: {
    url: string;
    alt: string;
    sizes: {
      thumbnail: string;
      medium: string;
      large: string;
    };
  };
  author: {
    id: string;
    name: string;
    avatar?: string;
  };
  category: {
    id: string;
    name: string;
    slug: string;
    color: string;
  };
  tags: Array<{
    id: string;
    name: string;
    slug: string;
  }>;
  stats: {
    viewCount: number;
    likeCount: number;
    commentCount: number;
    readingTime: number; // minutes
  };
  publishedAt: string;
  createdAt: string;
}
```

#### GET /api/blogs/public/:slug
Lấy chi tiết blog công khai theo slug

**Response:**
```typescript
interface PublicBlogDetailResponse {
  success: boolean;
  data: {
    blog: PublicBlogDetail;
    related: PublicBlog[]; // 5 related blogs
    seo: {
      title: string;
      description: string;
      keywords: string[];
      canonicalUrl: string;
      ogImage: string;
      structuredData: object;
    };
  };
}

interface PublicBlogDetail extends PublicBlog {
  content: string; // Full HTML content
  media: Array<{
    id: string;
    type: 'image' | 'video' | 'audio' | 'document';
    url: string;
    alt?: string;
    caption?: string;
    position: number;
  }>;
  versions: {
    current: number;
    lastUpdated: string;
  };
}
```

#### POST /api/blogs/public/:id/like
Thích/bỏ thích blog (cần authentication)

**Request Body:**
```typescript
interface LikeBlogRequest {
  action: 'like' | 'unlike';
}
```

**Response:**
```typescript
interface LikeBlogResponse {
  success: boolean;
  data: {
    liked: boolean;
    likeCount: number;
  };
}
```

### 2. Content Manager APIs (Level 60+)

#### GET /api/blogs/my
Lấy danh sách blog của content manager

**Query Parameters:**
```typescript
interface MyBlogQuery {
  page?: number;
  limit?: number;
  status?: 'draft' | 'pending' | 'published' | 'archived' | 'rejected';
  search?: string;
  sort?: 'latest' | 'updated' | 'published';
}
```

#### POST /api/blogs
Tạo blog mới (draft)

**Request Body:**
```typescript
interface CreateBlogRequest {
  title: string;
  content: string;
  excerpt?: string;
  categoryId: string;
  tagIds: string[];
  featuredImageId?: string; // Storage service file ID
  visibility: 'private' | 'organization' | 'public';
  seo?: {
    metaTitle?: string;
    metaDescription?: string;
    metaKeywords?: string[];
    canonicalUrl?: string;
  };
  scheduledAt?: string; // ISO date for scheduled publishing
}
```

**Response:**
```typescript
interface CreateBlogResponse {
  success: boolean;
  data: {
    blog: BlogDetail;
    message: string;
  };
}
```

#### PATCH /api/blogs/:id
Cập nhật blog

**Request Body:** `Partial<CreateBlogRequest>`

#### POST /api/blogs/:id/submit
Submit blog for approval

**Response:**
```typescript
interface SubmitBlogResponse {
  success: boolean;
  data: {
    blog: BlogDetail;
    status: 'pending';
    submittedAt: string;
    message: string;
  };
}
```

#### POST /api/blogs/:id/media
Thêm media vào blog

**Request Body:**
```typescript
interface AddMediaRequest {
  storageFileId: string;
  mediaType: 'image' | 'video' | 'audio' | 'document';
  usageType: 'featured' | 'content' | 'gallery' | 'attachment';
  position?: number;
  altText?: string;
  caption?: string;
  title?: string;
}
```

#### DELETE /api/blogs/:id/media/:mediaId
Xóa media khỏi blog

### 3. Organization Admin APIs (Level 85+)

#### GET /api/blogs/org/:orgId
Lấy danh sách blog của organization

**Query Parameters:**
```typescript
interface OrgBlogQuery extends MyBlogQuery {
  authorId?: string; // Filter by specific author
  status?: 'all' | 'draft' | 'pending' | 'published' | 'archived';
}
```

#### POST /api/blogs/org/:orgId/assign-content-manager
Chỉ định content manager cho organization

**Request Body:**
```typescript
interface AssignContentManagerRequest {
  userId: string;
  permissions: Array<{
    action: 'create' | 'edit' | 'delete' | 'publish';
    scope: 'own' | 'organization';
  }>;
}
```

#### PATCH /api/blogs/org/:orgId/:id/approve
Phê duyệt blog từ content manager

**Request Body:**
```typescript
interface ApproveBlogRequest {
  action: 'approve' | 'reject';
  feedback?: string;
  publishedAt?: string; // Override publish time
}
```

#### GET /api/blogs/org/:orgId/pending
Lấy danh sách blog đang chờ phê duyệt

#### GET /api/blogs/org/:orgId/analytics
Thống kê blog của organization

**Response:**
```typescript
interface OrgBlogAnalyticsResponse {
  success: boolean;
  data: {
    overview: {
      totalBlogs: number;
      publishedBlogs: number;
      draftBlogs: number;
      pendingBlogs: number;
      totalViews: number;
      totalLikes: number;
      totalComments: number;
    };
    trends: {
      viewsLastMonth: number[];
      likesLastMonth: number[];
      publishedLastMonth: number[];
    };
    topBlogs: PublicBlog[];
    topAuthors: Array<{
      authorId: string;
      authorName: string;
      blogCount: number;
      totalViews: number;
    }>;
    categories: Array<{
      categoryId: string;
      categoryName: string;
      blogCount: number;
      viewCount: number;
    }>;
  };
}
```

### 4. Super Admin APIs (Level 100)

#### GET /api/blogs/admin/global
Lấy tất cả blog trong hệ thống

**Query Parameters:**
```typescript
interface AdminBlogQuery {
  page?: number;
  limit?: number;
  organizationId?: string;
  authorId?: string;
  status?: string;
  visibility?: string;
  search?: string;
  dateFrom?: string;
  dateTo?: string;
  sort?: string;
}
```

#### POST /api/blogs/admin/featured
Đặt blog nổi bật toàn hệ thống

**Request Body:**
```typescript
interface SetFeaturedBlogRequest {
  blogIds: string[];
  featuredOrder?: number[];
}
```

#### GET /api/blogs/admin/pending
Lấy tất cả blog đang chờ phê duyệt

#### PATCH /api/blogs/admin/approve/:id
Phê duyệt blog organization-level

#### DELETE /api/blogs/admin/:id
Xóa bất kỳ blog nào (soft delete)

#### GET /api/blogs/admin/analytics/global
Thống kê toàn hệ thống

**Response:**
```typescript
interface GlobalAnalyticsResponse {
  success: boolean;
  data: {
    systemOverview: {
      totalBlogs: number;
      totalAuthors: number;
      totalOrganizations: number;
      totalViews: number;
      totalEngagement: number;
    };
    performanceMetrics: {
      avgResponseTime: number;
      errorRate: number;
      uptime: number;
    };
    contentMetrics: {
      publishingRate: number; // blogs per day
      engagementRate: number;
      averageReadingTime: number;
    };
    organizationStats: Array<{
      organizationId: string;
      organizationName: string;
      blogCount: number;
      viewCount: number;
      engagementScore: number;
    }>;
    trends: {
      dailyViews: number[];
      dailyPublished: number[];
      dailyEngagement: number[];
      dates: string[];
    };
  };
}
```

## 📂 Category Management APIs

### GET /api/categories
Lấy danh sách categories

**Query Parameters:**
```typescript
interface CategoryQuery {
  organizationId?: string; // NULL for global categories
  parentId?: string;       // For hierarchical categories
  isActive?: boolean;
  includeCount?: boolean;  // Include blog count
}
```

**Response:**
```typescript
interface CategoryListResponse {
  success: boolean;
  data: {
    categories: Array<{
      id: string;
      name: string;
      slug: string;
      description?: string;
      color?: string;
      icon?: string;
      coverImage?: {
        url: string;
        alt: string;
      };
      parentId?: string;
      level: number;
      path: string;
      blogCount: number;
      isActive: boolean;
      sortOrder: number;
      children?: Category[]; // If hierarchical
      createdAt: string;
      updatedAt: string;
    }>;
  };
}
```

### POST /api/categories
Tạo category mới (Admin/Org Admin)

**Request Body:**
```typescript
interface CreateCategoryRequest {
  name: string;
  slug?: string; // Auto-generated if not provided
  description?: string;
  parentId?: string;
  color?: string;
  icon?: string;
  coverImageId?: string; // Storage service file ID
  sortOrder?: number;
  seo?: {
    metaTitle?: string;
    metaDescription?: string;
  };
}
```

### PATCH /api/categories/:id
Cập nhật category

### DELETE /api/categories/:id
Xóa category (chỉ khi không có blog nào sử dụng)

## 🏷️ Tag Management APIs

### GET /api/tags
Lấy danh sách tags với auto-suggestion

**Query Parameters:**
```typescript
interface TagQuery {
  organizationId?: string;
  search?: string;      // For auto-complete
  popular?: boolean;    // Popular tags only
  trending?: boolean;   // Trending tags
  limit?: number;       // For suggestions
}
```

### POST /api/tags
Tạo tag mới

**Request Body:**
```typescript
interface CreateTagRequest {
  name: string;
  slug?: string;
  description?: string;
  color?: string;
}
```

### GET /api/tags/popular
Lấy tags phổ biến

### GET /api/tags/suggestions/:query
Gợi ý tags khi typing

## 💬 Comment Management APIs

### GET /api/blogs/:id/comments
Lấy comments của blog

**Query Parameters:**
```typescript
interface CommentQuery {
  page?: number;
  limit?: number;
  sort?: 'latest' | 'oldest' | 'likes';
  status?: 'approved' | 'pending' | 'all'; // Admin only
}
```

### POST /api/blogs/:id/comments
Tạo comment mới

**Request Body:**
```typescript
interface CreateCommentRequest {
  content: string;
  parentId?: string; // For replies
}
```

### PATCH /api/comments/:id
Cập nhật comment (chỉ author hoặc admin)

### DELETE /api/comments/:id
Xóa comment

### POST /api/comments/:id/moderate
Moderate comment (Admin only)

**Request Body:**
```typescript
interface ModerateCommentRequest {
  action: 'approve' | 'reject' | 'spam';
  reason?: string;
}
```

## 📊 Analytics APIs

### GET /api/analytics/blogs/:id
Thống kê chi tiết 1 blog

**Query Parameters:**
```typescript
interface BlogAnalyticsQuery {
  dateFrom?: string;
  dateTo?: string;
  granularity?: 'hour' | 'day' | 'week' | 'month';
}
```

**Response:**
```typescript
interface BlogAnalyticsResponse {
  success: boolean;
  data: {
    overview: {
      totalViews: number;
      uniqueViews: number;
      avgReadingTime: number;
      bounceRate: number;
      engagementRate: number;
    };
    timeline: Array<{
      date: string;
      views: number;
      uniqueViews: number;
      engagement: number;
    }>;
    demographics: {
      topCountries: Array<{
        country: string;
        views: number;
        percentage: number;
      }>;
      deviceTypes: {
        desktop: number;
        mobile: number;
        tablet: number;
      };
    };
    trafficSources: {
      direct: number;
      social: number;
      search: number;
      referral: number;
    };
    engagement: {
      likes: number;
      comments: number;
      shares: number;
      avgScrollDepth: number;
    };
  };
}
```

### GET /api/analytics/dashboard
Dashboard analytics (dựa theo permission level)

## ⚙️ Settings APIs

### GET /api/settings
Lấy cấu hình blog service

**Query Parameters:**
```typescript
interface SettingsQuery {
  organizationId?: string;
  category?: 'general' | 'seo' | 'social' | 'comments' | 'media';
  publicOnly?: boolean; // Chỉ lấy settings public
}
```

### PATCH /api/settings
Cập nhật settings (Admin only)

**Request Body:**
```typescript
interface UpdateSettingsRequest {
  settings: Array<{
    key: string;
    value: any;
    type?: 'string' | 'number' | 'boolean' | 'json';
  }>;
}
```

## 🔍 Search APIs

### GET /api/search
Tìm kiếm blog với full-text search

**Query Parameters:**
```typescript
interface SearchQuery {
  q: string;           // Search query
  type?: 'blog' | 'category' | 'tag' | 'author';
  organizationId?: string;
  categoryId?: string;
  page?: number;
  limit?: number;
  sort?: 'relevance' | 'date' | 'popularity';
  filters?: {
    dateFrom?: string;
    dateTo?: string;
    author?: string;
    minReadingTime?: number;
    maxReadingTime?: number;
  };
}
```

### GET /api/search/suggestions/:query
Gợi ý tìm kiếm auto-complete

## 🗄️ Storage Integration APIs

### POST /api/media/upload
Upload media file qua Storage Service

**Request:**
```typescript
// Multipart form data
interface MediaUploadRequest {
  file: File;
  blogId?: string;
  context: 'blog' | 'category' | 'user';
  alt?: string;
  caption?: string;
}
```

### GET /api/media/library
Lấy media library của user/organization

### DELETE /api/media/:fileId
Xóa media file

## 📈 Performance Monitoring APIs

### GET /api/health
Health check endpoint

### GET /api/metrics
System metrics (Admin only)

## 🔒 Error Response Format

Tất cả APIs sử dụng chuẩn error response:

```typescript
interface ErrorResponse {
  success: false;
  error: {
    code: string;
    message: string;
    details?: any;
    timestamp: string;
    path: string;
  };
}
```

### Common Error Codes
- `AUTHENTICATION_REQUIRED` - 401
- `INSUFFICIENT_PERMISSIONS` - 403
- `RESOURCE_NOT_FOUND` - 404
- `VALIDATION_ERROR` - 400
- `DUPLICATE_RESOURCE` - 409
- `RATE_LIMIT_EXCEEDED` - 429
- `INTERNAL_SERVER_ERROR` - 500
- `SERVICE_UNAVAILABLE` - 503

## 🚀 Rate Limiting

### Rate Limits per Role
- **Public APIs**: 100 requests/minute
- **Authenticated Users**: 1000 requests/minute  
- **Content Managers**: 2000 requests/minute
- **Admins**: 5000 requests/minute

### Headers Returned
```http
X-RateLimit-Limit: 1000
X-RateLimit-Remaining: 999
X-RateLimit-Reset: 1640995200
```

---

**Blog Service API hoàn chỉnh với 50+ endpoints, hỗ trợ đầy đủ chức năng CMS chuyên nghiệp.**