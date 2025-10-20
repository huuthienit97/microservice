# 📝 BLOG SERVICE - COMPREHENSIVE PLANNING

## 🎯 Tổng quan Blog Service

Blog Service là microservice thứ 4 trong hệ thống, cung cấp hệ thống quản lý nội dung (CMS) với phân quyền RBAC và tích hợp storage service.

### 🏗️ Kiến trúc tổng thể
```
Port 7004: Blog Service
Database: blog_service (NeonDB)
Integration: Auth Service, User Service, Storage Service
Frontend: NextJS Client Integration
```

## 🔐 RBAC System cho Blog Service

### Phân quyền theo Level
- **Super Admin (Level 100)**: Quản lý toàn bộ blog hệ thống
- **Org Admin (Level 85)**: Quản lý blog tổ chức, chỉ định Content Manager
- **Content Manager (Level 60)**: Tạo và chỉnh sửa nội dung blog
- **Member (Level 20)**: Chỉ đọc blog public

### Chi tiết quyền hạn

#### Super Admin Permissions
- ✅ Tạo/sửa/xóa blog toàn hệ thống
- ✅ Quản lý categories và tags global
- ✅ Duyệt/từ chối blog từ organizations
- ✅ Cấu hình hệ thống blog
- ✅ Thống kê và analytics toàn hệ thống
- ✅ Quản lý SEO settings global

#### Org Admin Permissions  
- ✅ Tạo/sửa/xóa blog thuộc organization
- ✅ Chỉ định Content Manager cho tổ chức
- ✅ Quản lý categories và tags organization
- ✅ Duyệt blog từ Content Manager
- ✅ Thống kê blog organization
- ✅ SEO settings cho organization

#### Content Manager Permissions
- ✅ Tạo/chỉnh sửa blog draft
- ✅ Upload media files qua Storage Service
- ✅ Quản lý draft và pending blogs
- ✅ Xem analytics blog của mình
- ❌ Không thể publish trực tiếp (cần approval)

#### Member Permissions
- ✅ Đọc blog public
- ✅ Comment blog (nếu được bật)
- ✅ Like/share blog
- ❌ Không thể tạo blog

## 🗄️ Database Schema Design

### Core Tables

#### blogs
```sql
CREATE TABLE blogs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title VARCHAR(255) NOT NULL,
  slug VARCHAR(255) UNIQUE NOT NULL,
  content TEXT NOT NULL,
  excerpt TEXT,
  featured_image_id UUID REFERENCES storage_files(id),
  author_id UUID NOT NULL, -- User ID from user-service
  organization_id UUID, -- NULL for global blogs
  category_id UUID REFERENCES categories(id),
  status blog_status DEFAULT 'draft',
  visibility blog_visibility DEFAULT 'private',
  meta_title VARCHAR(255),
  meta_description TEXT,
  meta_keywords TEXT[],
  reading_time INTEGER, -- minutes
  view_count INTEGER DEFAULT 0,
  like_count INTEGER DEFAULT 0,
  comment_count INTEGER DEFAULT 0,
  published_at TIMESTAMP,
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW(),
  deleted_at TIMESTAMP
);

CREATE TYPE blog_status AS ENUM ('draft', 'pending', 'published', 'archived');
CREATE TYPE blog_visibility AS ENUM ('private', 'organization', 'public');
```

#### categories
```sql
CREATE TABLE categories (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name VARCHAR(100) NOT NULL,
  slug VARCHAR(100) NOT NULL,
  description TEXT,
  organization_id UUID, -- NULL for global categories
  parent_id UUID REFERENCES categories(id),
  color VARCHAR(7), -- Hex color
  is_active BOOLEAN DEFAULT true,
  sort_order INTEGER DEFAULT 0,
  created_by UUID NOT NULL,
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW(),
  
  UNIQUE(slug, organization_id)
);
```

#### tags
```sql
CREATE TABLE tags (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name VARCHAR(50) NOT NULL,
  slug VARCHAR(50) NOT NULL,
  organization_id UUID, -- NULL for global tags
  usage_count INTEGER DEFAULT 0,
  created_at TIMESTAMP DEFAULT NOW(),
  
  UNIQUE(slug, organization_id)
);
```

#### blog_tags (Many-to-Many)
```sql
CREATE TABLE blog_tags (
  blog_id UUID REFERENCES blogs(id) ON DELETE CASCADE,
  tag_id UUID REFERENCES tags(id) ON DELETE CASCADE,
  PRIMARY KEY (blog_id, tag_id)
);
```

#### blog_media (Blog - Storage Integration)
```sql
CREATE TABLE blog_media (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  blog_id UUID REFERENCES blogs(id) ON DELETE CASCADE,
  storage_file_id UUID NOT NULL, -- Reference to storage-service
  media_type VARCHAR(20) NOT NULL, -- image, video, audio, document
  position INTEGER DEFAULT 0,
  alt_text VARCHAR(255),
  caption TEXT,
  created_at TIMESTAMP DEFAULT NOW()
);
```

#### blog_comments
```sql
CREATE TABLE blog_comments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  blog_id UUID REFERENCES blogs(id) ON DELETE CASCADE,
  author_id UUID NOT NULL, -- User ID
  content TEXT NOT NULL,
  parent_id UUID REFERENCES blog_comments(id), -- For replies
  status comment_status DEFAULT 'pending',
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);

CREATE TYPE comment_status AS ENUM ('pending', 'approved', 'rejected', 'spam');
```

#### blog_analytics
```sql
CREATE TABLE blog_analytics (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  blog_id UUID REFERENCES blogs(id) ON DELETE CASCADE,
  date DATE NOT NULL,
  views INTEGER DEFAULT 0,
  unique_views INTEGER DEFAULT 0,
  likes INTEGER DEFAULT 0,
  shares INTEGER DEFAULT 0,
  comments INTEGER DEFAULT 0,
  reading_time_avg INTEGER, -- seconds
  bounce_rate DECIMAL(5,2),
  
  UNIQUE(blog_id, date)
);
```

## 🚀 API Endpoints Design

### Blog Management APIs

#### Super Admin Endpoints
```
GET    /api/blogs/admin/global          # All blogs in system
POST   /api/blogs/admin/featured        # Set featured blogs
GET    /api/blogs/admin/pending         # Pending approval blogs
PATCH  /api/blogs/admin/approve/:id     # Approve org blog
DELETE /api/blogs/admin/:id             # Delete any blog
```

#### Organization Admin Endpoints  
```
GET    /api/blogs/org/:orgId            # Organization blogs
POST   /api/blogs/org/:orgId            # Create org blog
PATCH  /api/blogs/org/:orgId/:id        # Update org blog
DELETE /api/blogs/org/:orgId/:id        # Delete org blog
POST   /api/blogs/org/:orgId/assign     # Assign content manager
```

#### Content Manager Endpoints
```
GET    /api/blogs/my                    # My blogs
POST   /api/blogs                       # Create blog draft
PATCH  /api/blogs/:id                   # Update my blog
POST   /api/blogs/:id/media             # Add media to blog
DELETE /api/blogs/:id/media/:mediaId    # Remove media
POST   /api/blogs/:id/submit            # Submit for approval
```

#### Public Endpoints
```
GET    /api/blogs/public                # Public blogs (paginated)
GET    /api/blogs/public/:slug          # Single blog by slug
GET    /api/blogs/public/category/:slug # Blogs by category
GET    /api/blogs/public/tag/:slug      # Blogs by tag
POST   /api/blogs/public/:id/like       # Like blog
GET    /api/blogs/public/:id/related    # Related blogs
```

### Category Management APIs
```
GET    /api/categories                  # Get categories
POST   /api/categories                  # Create category
PATCH  /api/categories/:id              # Update category
DELETE /api/categories/:id              # Delete category
```

### Tag Management APIs
```
GET    /api/tags                        # Get tags with suggestions
POST   /api/tags                        # Create tag
GET    /api/tags/popular                # Popular tags
```

### Analytics APIs
```
GET    /api/analytics/blogs/:id         # Single blog analytics
GET    /api/analytics/organization/:id  # Org analytics
GET    /api/analytics/global            # Global analytics (Super Admin)
```

## 🔄 Integration với Storage Service

### Media Upload Workflow
1. **Content Manager uploads media** → Storage Service
2. **Storage Service returns file metadata** → Blog Service
3. **Blog Service creates blog_media record**
4. **Blog editor embeds media với CDN URLs**

### Storage Integration Features
- ✅ **Image optimization**: Auto-generate thumbnails
- ✅ **Video processing**: Generate preview thumbnails
- ✅ **Audio waveform**: Generate audio previews
- ✅ **Document preview**: PDF thumbnails
- ✅ **CDN integration**: Fast media delivery
- ✅ **Cleanup automation**: Remove unused media

### Media Management APIs
```typescript
// Blog Service → Storage Service
POST /api/storage/upload
{
  "file": File,
  "context": "blog",
  "blogId": "uuid",
  "userId": "uuid",
  "organizationId": "uuid"
}

// Response from Storage Service
{
  "fileId": "uuid",
  "urls": {
    "original": "https://cdn.../original.jpg",
    "thumbnail": "https://cdn.../thumb.jpg",
    "medium": "https://cdn.../medium.jpg"
  },
  "metadata": {
    "size": 1024000,
    "type": "image/jpeg",
    "dimensions": { "width": 1920, "height": 1080 }
  }
}
```

## 🎨 Frontend Integration Plan

### Blog Admin Dashboard (Super Admin)
```
/admin/blogs/
├── dashboard/           # Blog overview, statistics
├── all-blogs/          # All blogs in system
├── pending/            # Pending approval blogs  
├── categories/         # Global category management
├── tags/              # Global tag management
├── settings/          # Blog system settings
└── analytics/         # Global blog analytics
```

### Organization Blog Management (Org Admin)
```
/org/blogs/
├── dashboard/          # Organization blog overview
├── my-blogs/          # Organization's blogs
├── categories/        # Org category management
├── content-managers/  # Assign content managers
├── pending/           # Pending org blogs
└── analytics/         # Organization analytics
```

### Content Creation Interface (Content Manager)
```
/content/
├── editor/            # Rich text editor with media
├── my-drafts/         # Personal drafts
├── media-library/     # Integrated storage browser
├── analytics/         # Content performance
└── templates/         # Blog templates
```

### Public Blog Interface
```
/blog/
├── [slug]/            # Single blog page
├── category/[slug]/   # Category listing
├── tag/[slug]/        # Tag listing
├── search/            # Blog search
└── archive/           # Blog archive
```

## 🛠️ Technical Implementation

### Blog Service Structure
```
services/blog-service/
├── src/
│   ├── config/
│   │   ├── database.config.ts
│   │   ├── storage.config.ts
│   │   └── swagger.config.ts
│   ├── controllers/
│   │   ├── blog.controller.ts
│   │   ├── category.controller.ts
│   │   ├── tag.controller.ts
│   │   ├── media.controller.ts
│   │   └── analytics.controller.ts
│   ├── services/
│   │   ├── blog.service.ts
│   │   ├── media.service.ts
│   │   ├── seo.service.ts
│   │   ├── analytics.service.ts
│   │   └── storage-client.service.ts
│   ├── middleware/
│   │   ├── auth.middleware.ts
│   │   ├── rbac.middleware.ts
│   │   └── validation.middleware.ts
│   ├── repositories/
│   │   ├── blog.repository.ts
│   │   ├── category.repository.ts
│   │   └── analytics.repository.ts
│   ├── utils/
│   │   ├── slug.utils.ts
│   │   ├── seo.utils.ts
│   │   ├── reading-time.utils.ts
│   │   └── sanitize.utils.ts
│   └── types/
│       ├── blog.types.ts
│       ├── media.types.ts
│       └── analytics.types.ts
├── prisma/
│   ├── schema.prisma
│   └── migrations/
└── tests/
```

### Key Features Implementation

#### Rich Text Editor Integration
```typescript
// Blog Editor với media embedding
interface BlogEditor {
  content: string; // HTML content
  mediaIds: string[]; // Storage service file IDs
  autoSave: boolean;
  versionHistory: boolean;
}

// Media embedding trong content
const embedMedia = (fileId: string, type: 'image' | 'video' | 'audio') => {
  return `<media-embed id="${fileId}" type="${type}" />`;
};
```

#### SEO Optimization
```typescript
// Auto-generate SEO metadata
interface SEOMetadata {
  title: string;
  description: string;
  keywords: string[];
  ogImage: string;
  structuredData: object;
}

const generateSEO = (blog: Blog): SEOMetadata => {
  return {
    title: blog.meta_title || blog.title,
    description: blog.meta_description || blog.excerpt,
    keywords: blog.tags.map(t => t.name),
    ogImage: blog.featured_image_url,
    structuredData: generateArticleSchema(blog)
  };
};
```

#### Analytics & Performance
```typescript
// Real-time analytics tracking
interface BlogAnalytics {
  trackView(blogId: string, userId?: string): void;
  trackEngagement(blogId: string, type: 'like' | 'share' | 'comment'): void;
  trackReadingTime(blogId: string, timeSpent: number): void;
  generateReport(organizationId?: string): AnalyticsReport;
}
```

## 📈 Performance Optimizations

### Caching Strategy
- **Redis caching**: Popular blogs, categories, tags
- **CDN integration**: Static media files
- **Database indexing**: Optimized queries
- **Pagination**: Efficient large dataset handling

### Search Optimization
- **Full-text search**: PostgreSQL text search
- **Elasticsearch integration**: Advanced search features
- **Search suggestions**: Auto-complete functionality
- **Search analytics**: Track popular searches

## 🔒 Security Features

### Content Security
- **Input sanitization**: XSS protection
- **Content validation**: Prevent malicious content
- **Media scanning**: Virus/malware detection
- **Access control**: Role-based permissions

### API Security
- **Rate limiting**: Prevent API abuse
- **Input validation**: Schema validation
- **Authentication**: JWT integration
- **Authorization**: RBAC enforcement

## 🚀 Deployment Strategy

### Database Migration
1. **Create blog_service database** (NeonDB)
2. **Run Prisma migrations**
3. **Seed initial data** (categories, settings)
4. **Setup database indexes**

### Service Deployment
1. **Build blog-service** (Port 7004)
2. **Configure environment variables**
3. **Setup service mesh communication**
4. **Health check endpoints**

### Frontend Integration
1. **Blog admin components**
2. **Content editor integration**
3. **Public blog pages**
4. **SEO optimization**

## 📊 Success Metrics

### Performance KPIs
- **Response time**: < 200ms for blog listing
- **Media loading**: < 2s for images
- **Search performance**: < 100ms
- **Concurrent users**: 1000+ simultaneous

### Business KPIs
- **Content creation rate**: Blogs per week
- **User engagement**: Views, likes, comments
- **SEO performance**: Search rankings
- **System adoption**: Active content managers

## 🎯 Implementation Timeline

### Phase 1 (Week 1-2): Core Setup
- ✅ Database schema design và migration
- ✅ Basic CRUD APIs
- ✅ RBAC integration
- ✅ Storage service integration

### Phase 2 (Week 3-4): Advanced Features
- ✅ Rich text editor
- ✅ Media management
- ✅ SEO optimization
- ✅ Analytics tracking

### Phase 3 (Week 5-6): Frontend Integration
- ✅ Admin dashboard
- ✅ Content creation interface
- ✅ Public blog pages
- ✅ Mobile responsiveness

### Phase 4 (Week 7-8): Testing & Optimization
- ✅ Performance testing
- ✅ Security testing
- ✅ User acceptance testing
- ✅ Production deployment

---

**Tổng kết**: Blog Service sẽ là một CMS hoàn chỉnh với phân quyền RBAC, tích hợp storage service, và tối ưu cho SEO. Hệ thống hỗ trợ đa tổ chức với workflow phê duyệt nội dung chuyên nghiệp.