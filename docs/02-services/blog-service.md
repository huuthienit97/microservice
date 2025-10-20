# Blog Service - Content Management System

## Tổng quan

**Blog Service** là dịch vụ quản lý nội dung (CMS) trong hệ thống microservice. Service cung cấp các tính năng tạo, quản lý blog posts với hỗ trợ categories, tags, comments, likes, analytics và SEO optimization.

### Thông tin cơ bản

- **Port**: 7004
- **Database**: `blogdb` (NeonDB PostgreSQL)
- **Status**: ✅ Production Ready
- **Version**: 1.0.0
- **Dependencies**:
  - Auth Service (Authentication)
  - User Service (Author profiles)
  - Storage Service (Media management)

## Tính năng chính

### 1. Blog Management

- **CRUD Operations**: Create, Read, Update, Delete blogs
- **Draft System**: Save và publish blogs
- **Scheduling**: Schedule future publications
- **Status Management**: Draft, Pending, Published, Archived, Rejected
- **Visibility Control**: Private, Organization, Public
- **Featured Posts**: Pin important posts
- **Reading Time**: Auto-calculate reading time

### 2. Content Features

- **Rich Text Editor**: CKEditor integration
- **Media Management**: Images, videos, attachments
- **Featured Images**: Main post image
- **Excerpt**: Auto-generated hoặc custom excerpt
- **Slug Generation**: SEO-friendly URLs
- **Version History**: Track changes over time

### 3. Organization & Categories

- **Categories**: Hierarchical category system
- **Tags**: Flexible tagging system
- **Search**: Full-text search
- **Filtering**: By category, tag, author, date

### 4. Social Features

- **Comments**: Nested comment threads
- **Comment Moderation**: Approve/reject comments
- **Comment Likes**: Like comments
- **Blog Likes**: Like blog posts
- **View Tracking**: Page view analytics
- **Social Sharing**: Share count tracking

### 5. Analytics & SEO

- **View Analytics**: Track views, unique visitors
- **Engagement Metrics**: Likes, comments, shares
- **Reading Metrics**: Time spent, scroll depth
- **Traffic Sources**: Direct, social, search, referrer
- **SEO Fields**: Meta title, description, keywords
- **Canonical URLs**: SEO optimization

## API Endpoints

### Blog Operations

| Method | Endpoint | Description | Auth Required |
|--------|----------|-------------|---------------|
| POST | `/api/blogs` | Create blog | ✅ |
| GET | `/api/blogs` | List blogs | ❌ Public |
| GET | `/api/blogs/:id` | Get blog by ID | ❌ Public |
| GET | `/api/blogs/slug/:slug` | Get blog by slug | ❌ Public |
| PUT | `/api/blogs/:id` | Update blog | ✅ Owner/Admin |
| DELETE | `/api/blogs/:id` | Delete blog | ✅ Owner/Admin |
| POST | `/api/blogs/:id/publish` | Publish blog | ✅ Owner/Admin |
| POST | `/api/blogs/:id/schedule` | Schedule blog | ✅ Owner/Admin |
| GET | `/api/blogs/featured` | Get featured blogs | ❌ Public |
| GET | `/api/blogs/trending` | Get trending blogs | ❌ Public |

### Category Operations

| Method | Endpoint | Description | Auth Required |
|--------|----------|-------------|---------------|
| GET | `/api/categories` | List categories | ❌ Public |
| GET | `/api/categories/:id` | Get category | ❌ Public |
| POST | `/api/categories` | Create category | ✅ Admin |
| PUT | `/api/categories/:id` | Update category | ✅ Admin |
| DELETE | `/api/categories/:id` | Delete category | ✅ Admin |
| GET | `/api/categories/:id/blogs` | Get category blogs | ❌ Public |

### Tag Operations

| Method | Endpoint | Description | Auth Required |
|--------|----------|-------------|---------------|
| GET | `/api/tags` | List tags | ❌ Public |
| GET | `/api/tags/:id` | Get tag | ❌ Public |
| POST | `/api/tags` | Create tag | ✅ |
| GET | `/api/tags/:id/blogs` | Get tagged blogs | ❌ Public |
| GET | `/api/tags/trending` | Get trending tags | ❌ Public |

### Comment Operations

| Method | Endpoint | Description | Auth Required |
|--------|----------|-------------|---------------|
| GET | `/api/blogs/:id/comments` | Get blog comments | ❌ Public |
| POST | `/api/blogs/:id/comments` | Create comment | ✅ |
| PUT | `/api/comments/:id` | Update comment | ✅ Owner |
| DELETE | `/api/comments/:id` | Delete comment | ✅ Owner/Admin |
| POST | `/api/comments/:id/reply` | Reply to comment | ✅ |
| POST | `/api/comments/:id/like` | Like comment | ✅ |
| DELETE | `/api/comments/:id/like` | Unlike comment | ✅ |
| POST | `/api/comments/:id/moderate` | Moderate comment | ✅ Admin |

### Like Operations

| Method | Endpoint | Description | Auth Required |
|--------|----------|-------------|---------------|
| POST | `/api/blogs/:id/like` | Like blog | ✅ |
| DELETE | `/api/blogs/:id/like` | Unlike blog | ✅ |
| GET | `/api/blogs/:id/likes` | Get blog likes | ❌ Public |

### Media Operations

| Method | Endpoint | Description | Auth Required |
|--------|----------|-------------|---------------|
| POST | `/api/blogs/:id/media` | Upload blog media | ✅ Owner |
| GET | `/api/blogs/:id/media` | Get blog media | ❌ Public |
| PUT | `/api/blogs/:id/media/:mediaId` | Update media | ✅ Owner |
| DELETE | `/api/blogs/:id/media/:mediaId` | Delete media | ✅ Owner |
| POST | `/api/blogs/:id/featured-image` | Set featured image | ✅ Owner |

### Analytics Operations

| Method | Endpoint | Description | Auth Required |
|--------|----------|-------------|---------------|
| GET | `/api/blogs/:id/analytics` | Get blog analytics | ✅ Owner |
| GET | `/api/blogs/:id/views` | Get view stats | ✅ Owner |
| POST | `/api/blogs/:id/view` | Track view | ❌ Public |

### Health Check

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/health` | Basic health check |
| GET | `/health/detailed` | Detailed health metrics |

## Database Schema

Blog Service sử dụng **14 tables** trong database `blogdb`:

### 1. Blog
**Mục đích**: Main blog posts

```prisma
model Blog {
  id             String        @id @default(cuid())
  title          String
  slug           String        @unique
  content        String        @db.Text
  excerpt        String?
  featuredImageId String?
  authorId       String
  organizationId String?
  categoryId     String?
  status         BlogStatus    @default(DRAFT)
  visibility     BlogVisibility @default(PRIVATE)
  
  // SEO
  metaTitle      String?
  metaDescription String?
  metaKeywords   String[]
  canonicalUrl   String?
  
  // Metrics
  readingTime    Int?
  viewCount      Int           @default(0)
  likeCount      Int           @default(0)
  commentCount   Int           @default(0)
  shareCount     Int           @default(0)
  
  // Management
  isFeatured     Boolean       @default(false)
  isPinned       Boolean       @default(false)
  publishedAt    DateTime?
  scheduledAt    DateTime?
  
  createdAt      DateTime      @default(now())
  updatedAt      DateTime      @updatedAt
  deletedAt      DateTime?
  
  // Relations
  category       Category?
  tags           BlogTag[]
  media          BlogMedia[]
  comments       BlogComment[]
  likes          BlogLike[]
  views          BlogView[]
  versions       BlogVersion[]
  schedules      BlogSchedule[]
  analytics      BlogAnalytics[]
}
```

**Blog Status Enum**:
- `DRAFT`: Work in progress
- `PENDING`: Waiting for approval
- `PUBLISHED`: Live on site
- `SCHEDULED`: Scheduled for future
- `ARCHIVED`: Archived
- `REJECTED`: Rejected by moderator

**Blog Visibility Enum**:
- `PRIVATE`: Only author
- `ORGANIZATION`: Organization members
- `PUBLIC`: Everyone

### 2. Category
**Mục đích**: Blog categorization

```prisma
model Category {
  id             String    @id @default(cuid())
  name           String
  slug           String
  description    String?
  organizationId String?
  
  // Hierarchy
  parentId       String?
  level          Int       @default(0)
  path           String?
  
  // Visual
  color          String?
  icon           String?
  coverImageId   String?
  
  // Management
  isActive       Boolean   @default(true)
  sortOrder      Int       @default(0)
  blogCount      Int       @default(0)
  
  // SEO
  metaTitle      String?
  metaDescription String?
  
  createdBy      String
  createdAt      DateTime  @default(now())
  updatedAt      DateTime  @updatedAt
  
  // Relations
  parent         Category? @relation("CategoryHierarchy", fields: [parentId], references: [id])
  children       Category[] @relation("CategoryHierarchy")
  blogs          Blog[]
}
```

### 3. Tag
**Mục đích**: Flexible tagging

```prisma
model Tag {
  id             String    @id @default(cuid())
  name           String
  slug           String
  description    String?
  organizationId String?
  color          String?
  usageCount     Int       @default(0)
  isTrending     Boolean   @default(false)
  createdBy      String?
  createdAt      DateTime  @default(now())
  updatedAt      DateTime  @updatedAt
  
  // Relations
  blogs          BlogTag[]
}
```

### 4. BlogTag
**Mục đích**: Blog-Tag many-to-many

```prisma
model BlogTag {
  blogId    String
  tagId     String
  createdAt DateTime @default(now())
  
  blog      Blog     @relation(fields: [blogId], references: [id])
  tag       Tag      @relation(fields: [tagId], references: [id])
  
  @@id([blogId, tagId])
}
```

### 5. BlogMedia
**Mục đích**: Blog media files

```prisma
model BlogMedia {
  id            String    @id @default(cuid())
  blogId        String
  storageFileId String    // Reference to Storage Service
  
  // Classification
  mediaType     MediaType
  usageType     UsageType @default(CONTENT)
  
  // Display
  position      Int       @default(0)
  altText       String?
  caption       String?
  title         String?
  description   String?
  sizes         Json?
  
  isFeatured    Boolean   @default(false)
  isActive      Boolean   @default(true)
  createdAt     DateTime  @default(now())
  updatedAt     DateTime  @updatedAt
  
  blog          Blog      @relation(fields: [blogId], references: [id])
}
```

**MediaType Enum**: IMAGE, VIDEO, AUDIO, DOCUMENT, EMBED

**UsageType Enum**: FEATURED, CONTENT, GALLERY, ATTACHMENT

### 6. BlogComment
**Mục đích**: Nested comments

```prisma
model BlogComment {
  id               String        @id @default(cuid())
  blogId           String
  authorId         String
  content          String        @db.Text
  contentHtml      String?       @db.Text
  
  // Threading
  parentId         String?
  threadDepth      Int           @default(0)
  
  // Moderation
  status           CommentStatus @default(PENDING)
  moderatedBy      String?
  moderatedAt      DateTime?
  moderationReason String?
  
  // Engagement
  likeCount        Int           @default(0)
  replyCount       Int           @default(0)
  
  // Security
  ipAddress        String?       @db.Inet
  userAgent        String?
  
  createdAt        DateTime      @default(now())
  updatedAt        DateTime      @updatedAt
  deletedAt        DateTime?
  
  // Relations
  blog             Blog          @relation(fields: [blogId], references: [id])
  parent           BlogComment?  @relation("CommentReplies", fields: [parentId], references: [id])
  replies          BlogComment[] @relation("CommentReplies")
  likes            CommentLike[]
}
```

**CommentStatus Enum**: PENDING, APPROVED, REJECTED, SPAM, HIDDEN

### 7. CommentLike
**Mục đích**: Comment likes

```prisma
model CommentLike {
  id        String   @id @default(cuid())
  commentId String
  userId    String
  createdAt DateTime @default(now())
  
  comment   BlogComment @relation(fields: [commentId], references: [id])
  
  @@unique([commentId, userId])
}
```

### 8. BlogLike
**Mục đích**: Blog likes

```prisma
model BlogLike {
  id        String   @id @default(cuid())
  blogId    String
  userId    String
  createdAt DateTime @default(now())
  
  blog      Blog     @relation(fields: [blogId], references: [id])
  
  @@unique([blogId, userId])
}
```

### 9. BlogView
**Mục đích**: View tracking

```prisma
model BlogView {
  id           String    @id @default(cuid())
  blogId       String
  userId       String?
  sessionId    String?
  ipAddress    String?   @db.Inet
  userAgent    String?
  referrer     String?
  readingTime  Int?      // seconds
  scrollDepth  Int?      // percentage
  country      String?
  city         String?
  viewedAt     DateTime  @default(now())
  
  blog         Blog      @relation(fields: [blogId], references: [id])
}
```

### 10. BlogAnalytics
**Mục đích**: Aggregated analytics

```prisma
model BlogAnalytics {
  id              String   @id @default(cuid())
  blogId          String
  date            DateTime @db.Date
  
  // Views
  views           Int      @default(0)
  uniqueViews     Int      @default(0)
  anonymousViews  Int      @default(0)
  
  // Engagement
  likes           Int      @default(0)
  comments        Int      @default(0)
  shares          Int      @default(0)
  
  // Reading
  avgReadingTime  Int?
  avgScrollDepth  Int?
  bounceRate      Decimal? @db.Decimal(5, 2)
  
  // Traffic
  directTraffic   Int      @default(0)
  socialTraffic   Int      @default(0)
  searchTraffic   Int      @default(0)
  referrerTraffic Int      @default(0)
  topCountries    Json?
  
  updatedAt       DateTime @updatedAt
  blog            Blog     @relation(fields: [blogId], references: [id])
  
  @@unique([blogId, date])
}
```

### 11. BlogVersion
**Mục đích**: Version history

```prisma
model BlogVersion {
  id            String   @id @default(cuid())
  blogId        String
  versionNumber Int
  title         String
  content       String   @db.Text
  excerpt       String?
  changeSummary String?
  createdBy     String
  createdAt     DateTime @default(now())
  
  blog          Blog     @relation(fields: [blogId], references: [id])
  
  @@unique([blogId, versionNumber])
}
```

### 12. BlogSchedule
**Mục đích**: Scheduled publishing

```prisma
model BlogSchedule {
  id           String         @id @default(cuid())
  blogId       String
  scheduledAt  DateTime
  timezone     String         @default("UTC")
  status       ScheduleStatus @default(PENDING)
  executedAt   DateTime?
  errorMessage String?
  createdBy    String
  createdAt    DateTime       @default(now())
  
  blog         Blog           @relation(fields: [blogId], references: [id])
}
```

**ScheduleStatus Enum**: PENDING, EXECUTED, FAILED, CANCELLED

### 13. BlogSettings
**Mục đích**: System configuration

```prisma
model BlogSettings {
  id             String   @id @default(cuid())
  organizationId String?
  settingKey     String
  settingValue   Json
  settingType    String   @default("string")
  description    String?
  isPublic       Boolean  @default(false)
  createdBy      String
  updatedBy      String
  createdAt      DateTime @default(now())
  updatedAt      DateTime @updatedAt
  
  @@unique([settingKey, organizationId])
}
```

## Integration với Storage Service

### Media Upload Flow

1. **Upload to Storage Service**:
```typescript
POST /api/storage/upload
→ Returns: { id, url, ... }
```

2. **Create BlogMedia record**:
```typescript
POST /api/blogs/:id/media
{
  storageFileId: "file-id-from-storage",
  mediaType: "IMAGE",
  usageType: "CONTENT"
}
```

3. **Reference in content**:
```html
<img src="/api/storage/files/{fileId}/download" alt="..." />
```

## Author Enrichment

Blog Service enriches author data từ User Service:

```typescript
{
  blog: {
    authorId: "user-123",
    author: {
      id: "user-123",
      firstName: "John",
      lastName: "Doe",
      avatarUrl: "...",
      bio: "..."
    }
  }
}
```

## SEO Features

### 1. Meta Tags
- **Title**: Custom meta title hoặc blog title
- **Description**: Custom meta description hoặc excerpt
- **Keywords**: Tag-based keywords
- **Canonical URL**: Prevent duplicate content

### 2. Slug Generation
- Auto-generate từ title
- SEO-friendly (lowercase, hyphens)
- Unique validation

### 3. Sitemap Integration
- Auto-update sitemap
- Priority based on views
- Update frequency

## Comment Moderation

### Moderation Workflow

1. **New Comment**: Status = PENDING
2. **Auto-approve**: Trusted users
3. **Manual Review**: Admin approval
4. **Spam Detection**: Mark as SPAM
5. **Hide/Reject**: Remove from public view

### Moderation Actions

- **Approve**: Make comment public
- **Reject**: Hide from public
- **Mark as Spam**: Flag spam
- **Delete**: Permanent removal

## Analytics & Reporting

### View Tracking

```typescript
POST /api/blogs/:id/view
{
  sessionId: "...",
  readingTime: 120, // seconds
  scrollDepth: 85,  // percentage
  referrer: "google.com"
}
```

### Analytics Dashboard

- **Real-time views**: Live view counter
- **Engagement rate**: Likes / Views ratio
- **Comment activity**: Comments per day
- **Traffic sources**: Where readers come from
- **Popular posts**: Most viewed blogs

## Configuration

### Environment Variables

```env
# Server
PORT=7004
HOST=0.0.0.0
NODE_ENV=development

# Database
DATABASE_URL=postgresql://user:pass@host/blogdb?sslmode=require

# Services
AUTH_SERVICE_URL=http://localhost:7001
USER_SERVICE_URL=http://localhost:7002
STORAGE_SERVICE_URL=http://localhost:7003

# Content
MAX_BLOG_LENGTH=100000
MIN_BLOG_LENGTH=100
ENABLE_COMMENTS=true
ENABLE_LIKES=true
AUTO_APPROVE_COMMENTS=false

# SEO
AUTO_GENERATE_SLUG=true
ENABLE_SITEMAP=true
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
```

## Swagger Documentation

**Swagger UI**: http://localhost:7004/api-docs

## Error Handling

### Common Error Codes

| Code | HTTP Status | Description |
|------|-------------|-------------|
| `BLOG_NOT_FOUND` | 404 | Blog không tồn tại |
| `SLUG_EXISTS` | 409 | Slug đã được sử dụng |
| `UNAUTHORIZED_UPDATE` | 403 | Không có quyền cập nhật |
| `CATEGORY_NOT_FOUND` | 404 | Category không tồn tại |
| `COMMENT_NOT_FOUND` | 404 | Comment không tồn tại |
| `ALREADY_LIKED` | 409 | Đã like blog/comment |
| `INVALID_SCHEDULE_TIME` | 400 | Thời gian schedule không hợp lệ |

## Related Documentation

- [Blog Service Details](../08-blog-service/README.md)
- [API Specification](../08-blog-service/api-specification.md)
- [Database Design](../08-blog-service/database-design.md)
- [Frontend Integration](../08-blog-service/frontend-integration.md)

