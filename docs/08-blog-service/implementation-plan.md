# 🚀 BLOG SERVICE - IMPLEMENTATION PLAN

## 📋 Implementation Roadmap

### Timeline: 8 tuần phát triển

```
Week 1-2: Database & Core APIs
Week 3-4: RBAC Integration & Media Management  
Week 5-6: Advanced Features & Analytics
Week 7-8: Frontend Integration & Testing
```

## 🏗️ Phase 1: Foundation Setup (Week 1-2)

### Week 1: Database & Basic Structure

#### Day 1-2: Project Setup
```bash
# Tạo blog-service structure
mkdir services/blog-service
cd services/blog-service

# Initialize Node.js project
npm init -y
npm install express cors helmet morgan compression
npm install @prisma/client prisma
npm install joi bcryptjs jsonwebtoken
npm install swagger-jsdoc swagger-ui-express
npm install dotenv cross-env

# Development dependencies
npm install -D typescript @types/node @types/express
npm install -D nodemon ts-node jest @types/jest
npm install -D eslint @typescript-eslint/parser
```

#### Day 2-3: Database Schema Implementation
```typescript
// prisma/schema.prisma
generator client {
  provider = "prisma-client-js"
}

datasource db {
  provider = "postgresql"
  url      = env("DATABASE_URL")
}

// Implement all tables from database-design.md
model Blog {
  id             String    @id @default(cuid())
  title          String    @db.VarChar(255)
  slug           String    @unique @db.VarChar(255)
  content        String    @db.Text
  excerpt        String?   @db.Text
  featuredImageId String?  @db.Uuid
  authorId       String    @db.Uuid
  organizationId String?   @db.Uuid
  categoryId     String?   @db.Uuid
  status         BlogStatus @default(DRAFT)
  visibility     BlogVisibility @default(PRIVATE)
  
  // SEO fields
  metaTitle      String?   @db.VarChar(255)
  metaDescription String?  @db.Text
  metaKeywords   String[]
  canonicalUrl   String?   @db.VarChar(500)
  
  // Metrics
  readingTime    Int?
  viewCount      Int       @default(0)
  likeCount      Int       @default(0)
  commentCount   Int       @default(0)
  shareCount     Int       @default(0)
  
  // Management
  isFeatured     Boolean   @default(false)
  isPinned       Boolean   @default(false)
  publishedAt    DateTime?
  scheduledAt    DateTime?
  
  // Audit
  createdAt      DateTime  @default(now())
  updatedAt      DateTime  @updatedAt
  deletedAt      DateTime?
  
  // Relations
  category       Category? @relation(fields: [categoryId], references: [id])
  tags           BlogTag[]
  media          BlogMedia[]
  comments       BlogComment[]
  likes          BlogLike[]
  views          BlogView[]
  versions       BlogVersion[]
  
  // Indexes
  @@index([authorId])
  @@index([organizationId])
  @@index([categoryId])
  @@index([status])
  @@index([visibility])
  @@index([publishedAt])
  @@index([slug])
  @@map("blogs")
}

enum BlogStatus {
  DRAFT
  PENDING
  PUBLISHED
  SCHEDULED
  ARCHIVED
  REJECTED
}

enum BlogVisibility {
  PRIVATE
  ORGANIZATION
  PUBLIC
}

// Continue with other models...
```

#### Day 3-4: Core Service Structure
```typescript
// src/index.ts - Main application
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import compression from 'compression';
import swaggerUi from 'swagger-ui-express';
import { swaggerSpec } from './config/swagger';
import { authMiddleware } from './middleware/auth.middleware';
import { errorHandler } from './middleware/error.middleware';
import blogRoutes from './routes/blog.routes';

const app = express();
const PORT = process.env.PORT || 7004;

// Middleware
app.use(helmet());
app.use(cors());
app.use(compression());
app.use(morgan('combined'));
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));

// Swagger documentation
app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(swaggerSpec));

// Health check
app.get('/health', (req, res) => {
  res.json({ 
    service: 'blog-service',
    status: 'healthy',
    timestamp: new Date().toISOString(),
    version: process.env.npm_package_version || '1.0.0'
  });
});

// Routes
app.use('/api/blogs', blogRoutes);

// Error handling
app.use(errorHandler);

app.listen(PORT, () => {
  console.log(`🚀 Blog Service running on port ${PORT}`);
  console.log(`📚 API Documentation: http://localhost:${PORT}/api-docs`);
});
```

#### Day 4-5: Database Connection & Migration
```bash
# Create NeonDB database
# Connect blog-service to NeonDB
echo "DATABASE_URL=postgresql://username:password@host/blog_service" > .env

# Run migrations
npx prisma migrate dev --name init
npx prisma generate
```

### Week 2: Core APIs & CRUD Operations

#### Day 1-2: Blog Repository Layer
```typescript
// src/repositories/blog.repository.ts
import { PrismaClient, Blog, BlogStatus, BlogVisibility } from '@prisma/client';
import { CreateBlogData, UpdateBlogData, BlogFilters } from '../types/blog.types';

export class BlogRepository {
  constructor(private prisma: PrismaClient) {}

  async create(data: CreateBlogData): Promise<Blog> {
    return this.prisma.blog.create({
      data: {
        ...data,
        slug: this.generateSlug(data.title),
        readingTime: this.calculateReadingTime(data.content)
      },
      include: {
        category: true,
        tags: { include: { tag: true } },
        media: true
      }
    });
  }

  async findById(id: string, includeDeleted = false): Promise<Blog | null> {
    return this.prisma.blog.findFirst({
      where: {
        id,
        deletedAt: includeDeleted ? undefined : null
      },
      include: {
        category: true,
        tags: { include: { tag: true } },
        media: true,
        comments: {
          where: { status: 'APPROVED' },
          take: 5,
          orderBy: { createdAt: 'desc' }
        }
      }
    });
  }

  async findBySlug(slug: string): Promise<Blog | null> {
    return this.prisma.blog.findFirst({
      where: {
        slug,
        status: 'PUBLISHED',
        deletedAt: null
      },
      include: {
        category: true,
        tags: { include: { tag: true } },
        media: true
      }
    });
  }

  async findMany(filters: BlogFilters) {
    const {
      page = 1,
      limit = 10,
      status,
      visibility,
      categoryId,
      authorId,
      organizationId,
      search,
      sort = 'latest'
    } = filters;

    const skip = (page - 1) * limit;
    
    const where: any = {
      deletedAt: null
    };

    if (status) where.status = status;
    if (visibility) where.visibility = visibility;
    if (categoryId) where.categoryId = categoryId;
    if (authorId) where.authorId = authorId;
    if (organizationId !== undefined) where.organizationId = organizationId;
    
    if (search) {
      where.OR = [
        { title: { contains: search, mode: 'insensitive' } },
        { content: { contains: search, mode: 'insensitive' } },
        { excerpt: { contains: search, mode: 'insensitive' } }
      ];
    }

    const orderBy = this.getOrderBy(sort);

    const [blogs, total] = await Promise.all([
      this.prisma.blog.findMany({
        where,
        skip,
        take: limit,
        orderBy,
        include: {
          category: true,
          tags: { include: { tag: true } },
          media: { where: { isFeatured: true }, take: 1 }
        }
      }),
      this.prisma.blog.count({ where })
    ]);

    return {
      blogs,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
        hasNext: page * limit < total,
        hasPrev: page > 1
      }
    };
  }

  private generateSlug(title: string): string {
    return title
      .toLowerCase()
      .replace(/[^a-z0-9\s-]/g, '')
      .replace(/\s+/g, '-')
      .replace(/-+/g, '-')
      .trim();
  }

  private calculateReadingTime(content: string): number {
    const wordsPerMinute = 200;
    const wordCount = content.split(/\s+/).length;
    return Math.ceil(wordCount / wordsPerMinute);
  }

  private getOrderBy(sort: string) {
    switch (sort) {
      case 'popular':
        return { viewCount: 'desc' };
      case 'trending':
        return { likeCount: 'desc' };
      case 'featured':
        return { isFeatured: 'desc' };
      case 'oldest':
        return { publishedAt: 'asc' };
      default:
        return { publishedAt: 'desc' };
    }
  }
}
```

#### Day 2-3: Blog Service Layer
```typescript
// src/services/blog.service.ts
import { BlogRepository } from '../repositories/blog.repository';
import { StorageServiceClient } from './storage-client.service';
import { UserServiceClient } from './user-service.client';
import { SEOService } from './seo.service';
import { AnalyticsService } from './analytics.service';

export class BlogService {
  constructor(
    private blogRepo: BlogRepository,
    private storageClient: StorageServiceClient,
    private userClient: UserServiceClient,
    private seoService: SEOService,
    private analyticsService: AnalyticsService
  ) {}

  async createBlog(data: CreateBlogRequest, authorId: string, organizationId?: string) {
    // Validate category and tags
    await this.validateCategoryAndTags(data.categoryId, data.tagIds, organizationId);

    // Create blog
    const blog = await this.blogRepo.create({
      ...data,
      authorId,
      organizationId,
      status: 'DRAFT'
    });

    // Generate SEO metadata
    if (data.seo) {
      await this.seoService.updateSEOMetadata(blog.id, data.seo);
    }

    // Track creation event
    await this.analyticsService.trackEvent('blog_created', {
      blogId: blog.id,
      authorId,
      organizationId
    });

    return blog;
  }

  async updateBlog(id: string, data: UpdateBlogRequest, userId: string) {
    // Check permissions
    const blog = await this.blogRepo.findById(id);
    if (!blog) throw new Error('Blog not found');
    
    await this.checkUpdatePermissions(blog, userId);

    // Update blog
    const updatedBlog = await this.blogRepo.update(id, data);

    // Update SEO if provided
    if (data.seo) {
      await this.seoService.updateSEOMetadata(id, data.seo);
    }

    return updatedBlog;
  }

  async publishBlog(id: string, userId: string) {
    const blog = await this.blogRepo.findById(id);
    if (!blog) throw new Error('Blog not found');

    await this.checkPublishPermissions(blog, userId);

    const publishedBlog = await this.blogRepo.update(id, {
      status: 'PUBLISHED',
      publishedAt: new Date()
    });

    // Generate sitemap update
    await this.seoService.updateSitemap();

    // Send notifications
    await this.notifySubscribers(publishedBlog);

    return publishedBlog;
  }

  async getPublicBlogs(filters: PublicBlogFilters) {
    return this.blogRepo.findMany({
      ...filters,
      status: 'PUBLISHED',
      visibility: 'PUBLIC'
    });
  }

  async getBlogBySlug(slug: string) {
    const blog = await this.blogRepo.findBySlug(slug);
    if (!blog) throw new Error('Blog not found');

    // Track view
    await this.analyticsService.trackView(blog.id);

    // Get related blogs
    const related = await this.getRelatedBlogs(blog);

    return {
      blog,
      related,
      seo: await this.seoService.generateSEO(blog)
    };
  }

  private async checkUpdatePermissions(blog: Blog, userId: string) {
    // Implementation for permission checking
    const userPermissions = await this.userClient.getUserPermissions(userId);
    
    if (blog.authorId === userId) return; // Author can edit
    
    if (userPermissions.level >= 85 && blog.organizationId === userPermissions.organizationId) {
      return; // Org admin can edit org blogs
    }
    
    if (userPermissions.level >= 100) return; // Super admin can edit all
    
    throw new Error('Insufficient permissions');
  }
}
```

#### Day 3-4: Blog Controller Layer
```typescript
// src/controllers/blog.controller.ts
import { Request, Response, NextFunction } from 'express';
import { BlogService } from '../services/blog.service';
import { validateRequest } from '../middleware/validation.middleware';
import { createBlogSchema, updateBlogSchema } from '../validators/blog.validators';

export class BlogController {
  constructor(private blogService: BlogService) {}

  // Public endpoints
  getPublicBlogs = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const filters = {
        page: parseInt(req.query.page as string) || 1,
        limit: Math.min(parseInt(req.query.limit as string) || 10, 50),
        category: req.query.category as string,
        tag: req.query.tag as string,
        search: req.query.search as string,
        sort: req.query.sort as string || 'latest',
        author: req.query.author as string,
        organization: req.query.organization as string
      };

      const result = await this.blogService.getPublicBlogs(filters);
      
      res.json({
        success: true,
        data: result
      });
    } catch (error) {
      next(error);
    }
  };

  getBlogBySlug = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { slug } = req.params;
      const result = await this.blogService.getBlogBySlug(slug);
      
      res.json({
        success: true,
        data: result
      });
    } catch (error) {
      next(error);
    }
  };

  // Authenticated endpoints
  createBlog = [
    validateRequest(createBlogSchema),
    async (req: Request, res: Response, next: NextFunction) => {
      try {
        const blog = await this.blogService.createBlog(
          req.body,
          req.user.id,
          req.user.organizationId
        );
        
        res.status(201).json({
          success: true,
          data: { blog },
          message: 'Blog created successfully'
        });
      } catch (error) {
        next(error);
      }
    }
  ];

  updateBlog = [
    validateRequest(updateBlogSchema),
    async (req: Request, res: Response, next: NextFunction) => {
      try {
        const { id } = req.params;
        const blog = await this.blogService.updateBlog(id, req.body, req.user.id);
        
        res.json({
          success: true,
          data: { blog },
          message: 'Blog updated successfully'
        });
      } catch (error) {
        next(error);
      }
    }
  ];

  getMyBlogs = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const filters = {
        ...req.query,
        authorId: req.user.id
      };
      
      const result = await this.blogService.getMyBlogs(filters);
      
      res.json({
        success: true,
        data: result
      });
    } catch (error) {
      next(error);
    }
  };
}
```

#### Day 4-5: Routes & Middleware Setup
```typescript
// src/routes/blog.routes.ts
import { Router } from 'express';
import { BlogController } from '../controllers/blog.controller';
import { authMiddleware } from '../middleware/auth.middleware';
import { rbacMiddleware } from '../middleware/rbac.middleware';

const router = Router();
const blogController = new BlogController(/* dependencies */);

// Public routes
router.get('/public', blogController.getPublicBlogs);
router.get('/public/:slug', blogController.getBlogBySlug);
router.post('/public/:id/like', authMiddleware, blogController.likeBlog);

// Content Manager routes (Level 60+)
router.use(authMiddleware);
router.get('/my', rbacMiddleware(60), blogController.getMyBlogs);
router.post('/', rbacMiddleware(60), blogController.createBlog);
router.patch('/:id', rbacMiddleware(60), blogController.updateBlog);
router.post('/:id/submit', rbacMiddleware(60), blogController.submitBlog);
router.post('/:id/media', rbacMiddleware(60), blogController.addMedia);

// Organization Admin routes (Level 85+)
router.get('/org/:orgId', rbacMiddleware(85), blogController.getOrgBlogs);
router.post('/org/:orgId/assign-content-manager', rbacMiddleware(85), blogController.assignContentManager);
router.patch('/org/:orgId/:id/approve', rbacMiddleware(85), blogController.approveBlog);

// Super Admin routes (Level 100)
router.get('/admin/global', rbacMiddleware(100), blogController.getGlobalBlogs);
router.post('/admin/featured', rbacMiddleware(100), blogController.setFeaturedBlogs);
router.delete('/admin/:id', rbacMiddleware(100), blogController.deleteBlog);

export default router;
```

## 🔗 Phase 2: Integration & Media Management (Week 3-4)

### Week 3: RBAC Integration & Auth Middleware

#### Day 1-2: Auth Service Integration
```typescript
// src/services/auth-service.client.ts
import axios from 'axios';

export class AuthServiceClient {
  private baseURL = process.env.AUTH_SERVICE_URL || 'http://localhost:7001';

  async validateToken(token: string) {
    try {
      const response = await axios.get(`${this.baseURL}/api/auth/me`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      return response.data;
    } catch (error) {
      throw new Error('Invalid token');
    }
  }
}

// src/middleware/auth.middleware.ts
import { Request, Response, NextFunction } from 'express';
import { AuthServiceClient } from '../services/auth-service.client';

export const authMiddleware = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const token = req.headers.authorization?.replace('Bearer ', '');
    if (!token) {
      return res.status(401).json({
        success: false,
        error: { code: 'AUTHENTICATION_REQUIRED', message: 'Token required' }
      });
    }

    const authClient = new AuthServiceClient();
    const user = await authClient.validateToken(token);
    
    req.user = user;
    next();
  } catch (error) {
    res.status(401).json({
      success: false,
      error: { code: 'INVALID_TOKEN', message: 'Invalid or expired token' }
    });
  }
};
```

#### Day 2-3: RBAC Middleware Implementation
```typescript
// src/middleware/rbac.middleware.ts
import { Request, Response, NextFunction } from 'express';
import { UserServiceClient } from '../services/user-service.client';

export const rbacMiddleware = (requiredLevel: number) => {
  return async (req: Request, res: Response, next: NextFunction) => {
    try {
      const userClient = new UserServiceClient();
      const permissions = await userClient.getUserPermissions(req.user.id);
      
      if (permissions.level < requiredLevel) {
        return res.status(403).json({
          success: false,
          error: {
            code: 'INSUFFICIENT_PERMISSIONS',
            message: `Required permission level: ${requiredLevel}, User level: ${permissions.level}`
          }
        });
      }
      
      req.userPermissions = permissions;
      next();
    } catch (error) {
      next(error);
    }
  };
};
```

#### Day 3-4: User Service Integration
```typescript
// src/services/user-service.client.ts
import axios from 'axios';

export class UserServiceClient {
  private baseURL = process.env.USER_SERVICE_URL || 'http://localhost:7002';

  async getUserPermissions(userId: string) {
    const response = await axios.get(`${this.baseURL}/${userId}/permissions`);
    return response.data.data;
  }

  async getUserProfile(userId: string) {
    const response = await axios.get(`${this.baseURL}/profiles/${userId}`);
    return response.data.data;
  }

  async getOrganizationUsers(organizationId: string) {
    const response = await axios.get(`${this.baseURL}/organizations/${organizationId}/users`);
    return response.data.data;
  }
}
```

### Week 4: Storage Service Integration & Media Management

#### Day 1-2: Storage Service Client
```typescript
// src/services/storage-client.service.ts
import axios from 'axios';
import FormData from 'form-data';

export class StorageServiceClient {
  private baseURL = process.env.STORAGE_SERVICE_URL || 'http://localhost:7003';

  async uploadFile(file: Express.Multer.File, context: UploadContext) {
    const formData = new FormData();
    formData.append('file', file.buffer, file.originalname);
    formData.append('context', 'blog');
    formData.append('blogId', context.blogId);
    formData.append('userId', context.userId);
    formData.append('organizationId', context.organizationId);

    const response = await axios.post(`${this.baseURL}/api/upload`, formData, {
      headers: formData.getHeaders()
    });

    return response.data.data;
  }

  async getFileInfo(fileId: string) {
    const response = await axios.get(`${this.baseURL}/api/files/${fileId}`);
    return response.data.data;
  }

  async deleteFile(fileId: string, userId: string) {
    await axios.delete(`${this.baseURL}/api/files/${fileId}`, {
      headers: { 'X-User-ID': userId }
    });
  }

  async getMediaLibrary(userId: string, organizationId?: string) {
    const params = { userId, organizationId, context: 'blog' };
    const response = await axios.get(`${this.baseURL}/api/files`, { params });
    return response.data.data;
  }
}

interface UploadContext {
  blogId?: string;
  userId: string;
  organizationId?: string;
}
```

#### Day 2-3: Media Management Service
```typescript
// src/services/media.service.ts
import { StorageServiceClient } from './storage-client.service';
import { BlogMediaRepository } from '../repositories/blog-media.repository';

export class MediaService {
  constructor(
    private storageClient: StorageServiceClient,
    private blogMediaRepo: BlogMediaRepository
  ) {}

  async addMediaToBlog(blogId: string, mediaData: AddMediaRequest, userId: string) {
    // Validate blog exists and user has permission
    await this.validateBlogAccess(blogId, userId);

    // Get file info from storage service
    const fileInfo = await this.storageClient.getFileInfo(mediaData.storageFileId);

    // Create blog media record
    const blogMedia = await this.blogMediaRepo.create({
      blogId,
      storageFileId: mediaData.storageFileId,
      mediaType: this.detectMediaType(fileInfo.mimeType),
      usageType: mediaData.usageType,
      position: mediaData.position || 0,
      altText: mediaData.altText,
      caption: mediaData.caption,
      title: mediaData.title,
      isFeatured: mediaData.usageType === 'featured'
    });

    return {
      ...blogMedia,
      file: fileInfo
    };
  }

  async removeMediaFromBlog(blogId: string, mediaId: string, userId: string) {
    await this.validateBlogAccess(blogId, userId);
    
    const media = await this.blogMediaRepo.findById(mediaId);
    if (!media || media.blogId !== blogId) {
      throw new Error('Media not found');
    }

    // Remove from blog
    await this.blogMediaRepo.delete(mediaId);

    // Optionally delete from storage if not used elsewhere
    const isUsedElsewhere = await this.blogMediaRepo.isFileUsedElsewhere(
      media.storageFileId, 
      blogId
    );
    
    if (!isUsedElsewhere) {
      await this.storageClient.deleteFile(media.storageFileId, userId);
    }
  }

  async getBlogMedia(blogId: string) {
    const mediaList = await this.blogMediaRepo.findByBlogId(blogId);
    
    // Enhance with file info from storage service
    const enhancedMedia = await Promise.all(
      mediaList.map(async (media) => {
        const fileInfo = await this.storageClient.getFileInfo(media.storageFileId);
        return {
          ...media,
          file: fileInfo
        };
      })
    );

    return enhancedMedia;
  }

  private detectMediaType(mimeType: string): MediaType {
    if (mimeType.startsWith('image/')) return 'image';
    if (mimeType.startsWith('video/')) return 'video';
    if (mimeType.startsWith('audio/')) return 'audio';
    return 'document';
  }
}
```

## 📊 Phase 3: Advanced Features & Analytics (Week 5-6)

### Week 5: SEO & Analytics Implementation

#### Day 1-2: SEO Service
```typescript
// src/services/seo.service.ts
export class SEOService {
  async generateSEO(blog: Blog): Promise<SEOMetadata> {
    return {
      title: blog.metaTitle || `${blog.title} | Blog`,
      description: blog.metaDescription || blog.excerpt || '',
      keywords: await this.extractKeywords(blog),
      canonicalUrl: blog.canonicalUrl || `${process.env.FRONTEND_URL}/blog/${blog.slug}`,
      ogImage: await this.getOGImage(blog),
      structuredData: this.generateArticleSchema(blog)
    };
  }

  private generateArticleSchema(blog: Blog) {
    return {
      "@context": "https://schema.org",
      "@type": "Article",
      "headline": blog.title,
      "description": blog.excerpt,
      "image": blog.featuredImage?.url,
      "author": {
        "@type": "Person",
        "name": blog.author?.name
      },
      "publisher": {
        "@type": "Organization",
        "name": "Your Blog",
        "logo": {
          "@type": "ImageObject",
          "url": `${process.env.FRONTEND_URL}/logo.png`
        }
      },
      "datePublished": blog.publishedAt,
      "dateModified": blog.updatedAt
    };
  }
}
```

#### Day 2-3: Analytics Service
```typescript
// src/services/analytics.service.ts
export class AnalyticsService {
  async trackView(blogId: string, viewData?: ViewData) {
    await this.blogViewRepo.create({
      blogId,
      userId: viewData?.userId,
      sessionId: viewData?.sessionId,
      ipAddress: viewData?.ipAddress,
      userAgent: viewData?.userAgent,
      referrer: viewData?.referrer
    });

    // Update blog view count
    await this.blogRepo.incrementViewCount(blogId);
    
    // Update daily analytics
    await this.updateDailyAnalytics(blogId, 'view');
  }

  async generateBlogAnalytics(blogId: string, dateRange: DateRange) {
    const [overview, timeline, demographics, traffic] = await Promise.all([
      this.getOverviewStats(blogId, dateRange),
      this.getTimelineData(blogId, dateRange),
      this.getDemographics(blogId, dateRange),
      this.getTrafficSources(blogId, dateRange)
    ]);

    return {
      overview,
      timeline,
      demographics,
      traffic
    };
  }
}
```

### Week 6: Comment System & Search

#### Day 1-2: Comment System
```typescript
// src/services/comment.service.ts
export class CommentService {
  async createComment(commentData: CreateCommentRequest, authorId: string) {
    // Validate blog exists and comments are enabled
    await this.validateCommentingEnabled(commentData.blogId);

    const comment = await this.commentRepo.create({
      ...commentData,
      authorId,
      status: 'PENDING' // Requires moderation
    });

    // Update blog comment count
    await this.blogRepo.incrementCommentCount(commentData.blogId);

    // Notify blog author
    await this.notificationService.notifyNewComment(comment);

    return comment;
  }

  async moderateComment(commentId: string, action: ModerateAction, moderatorId: string) {
    const comment = await this.commentRepo.findById(commentId);
    if (!comment) throw new Error('Comment not found');

    await this.commentRepo.update(commentId, {
      status: action.toUpperCase(),
      moderatedBy: moderatorId,
      moderatedAt: new Date(),
      moderationReason: action.reason
    });

    // Update blog comment count if approved/rejected
    if (action === 'approve') {
      await this.blogRepo.incrementCommentCount(comment.blogId);
    } else if (action === 'reject') {
      await this.blogRepo.decrementCommentCount(comment.blogId);
    }
  }
}
```

#### Day 2-3: Search Implementation
```typescript
// src/services/search.service.ts
export class SearchService {
  async searchBlogs(query: SearchQuery) {
    const searchVector = this.createSearchVector(query.q);
    
    const results = await this.prisma.$queryRaw`
      SELECT b.*, ts_rank(b.search_vector, ${searchVector}) as rank
      FROM blogs b
      WHERE b.search_vector @@ ${searchVector}
        AND b.status = 'PUBLISHED'
        AND b.visibility = 'PUBLIC'
        ${query.categoryId ? this.sql`AND b.category_id = ${query.categoryId}` : ''}
      ORDER BY rank DESC, b.published_at DESC
      LIMIT ${query.limit || 10}
      OFFSET ${((query.page || 1) - 1) * (query.limit || 10)}
    `;

    return {
      results: await this.enhanceSearchResults(results),
      suggestions: await this.generateSuggestions(query.q)
    };
  }

  async getSearchSuggestions(query: string) {
    // Implement auto-complete suggestions
    const [blogSuggestions, categorySuggestions, tagSuggestions] = await Promise.all([
      this.getBlogTitleSuggestions(query),
      this.getCategorySuggestions(query),
      this.getTagSuggestions(query)
    ]);

    return {
      blogs: blogSuggestions,
      categories: categorySuggestions,
      tags: tagSuggestions
    };
  }
}
```

## 🎨 Phase 4: Frontend Integration & Testing (Week 7-8)

### Week 7: Frontend Components

#### Day 1-2: Blog Admin Dashboard
```typescript
// client/src/components/admin/BlogDashboard.tsx
export const BlogDashboard = () => {
  const { user } = useAuth();
  const { blogs, loading } = useBlogManagement();
  const { analytics } = useBlogAnalytics();

  return (
    <div className="blog-dashboard">
      <DashboardHeader user={user} />
      
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
        <StatCard title="Total Blogs" value={analytics.totalBlogs} />
        <StatCard title="Published" value={analytics.published} />
        <StatCard title="Drafts" value={analytics.drafts} />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <BlogListWidget blogs={blogs} />
        <AnalyticsChart data={analytics.timeline} />
      </div>
    </div>
  );
};
```

#### Day 2-3: Blog Editor Component
```typescript
// client/src/components/blog/BlogEditor.tsx
import { useState } from 'react';
import { useEditor } from '@tiptap/react';
import { useBlogService } from '../../hooks/useBlogService';
import { useStorageService } from '../../hooks/useStorageService';

export const BlogEditor = ({ blogId }: { blogId?: string }) => {
  const { createBlog, updateBlog } = useBlogService();
  const { uploadFile } = useStorageService();
  
  const editor = useEditor({
    extensions: [
      StarterKit,
      Image,
      Video,
      // Custom media embedding extension
    ],
    content: '',
    onUpdate: ({ editor }) => {
      setContent(editor.getHTML());
    },
  });

  const handleImageUpload = async (file: File) => {
    const uploadResult = await uploadFile(file, { context: 'blog' });
    editor?.chain().focus().setImage({ src: uploadResult.url }).run();
  };

  const handleSave = async () => {
    const blogData = {
      title,
      content,
      excerpt,
      categoryId,
      tagIds,
      featuredImageId,
      visibility,
      seo: seoData
    };

    if (blogId) {
      await updateBlog(blogId, blogData);
    } else {
      await createBlog(blogData);
    }
  };

  return (
    <div className="blog-editor">
      <EditorToolbar editor={editor} onImageUpload={handleImageUpload} />
      <EditorContent editor={editor} />
      <BlogMetadataForm {...metadata} onChange={setMetadata} />
      <EditorActions onSave={handleSave} onPreview={handlePreview} />
    </div>
  );
};
```

#### Day 3-4: Public Blog Pages
```typescript
// client/src/app/blog/[slug]/page.tsx
export default async function BlogPage({ params }: { params: { slug: string } }) {
  const { blog, related, seo } = await getBlogBySlug(params.slug);

  return (
    <>
      <Head>
        <title>{seo.title}</title>
        <meta name="description" content={seo.description} />
        <meta name="keywords" content={seo.keywords.join(', ')} />
        <link rel="canonical" href={seo.canonicalUrl} />
        <script type="application/ld+json">
          {JSON.stringify(seo.structuredData)}
        </script>
      </Head>

      <article className="blog-article">
        <BlogHeader blog={blog} />
        <BlogContent content={blog.content} media={blog.media} />
        <BlogFooter blog={blog} />
        <BlogComments blogId={blog.id} />
        <RelatedBlogs blogs={related} />
      </article>
    </>
  );
}
```

### Week 8: Testing & Deployment

#### Day 1-2: Unit & Integration Tests
```typescript
// tests/services/blog.service.test.ts
describe('BlogService', () => {
  let blogService: BlogService;
  let mockBlogRepo: jest.Mocked<BlogRepository>;

  beforeEach(() => {
    mockBlogRepo = createMockBlogRepository();
    blogService = new BlogService(mockBlogRepo, /* other deps */);
  });

  describe('createBlog', () => {
    it('should create a draft blog successfully', async () => {
      const blogData = {
        title: 'Test Blog',
        content: 'Test content',
        categoryId: 'cat-1',
        tagIds: ['tag-1', 'tag-2']
      };

      mockBlogRepo.create.mockResolvedValue(mockBlog);

      const result = await blogService.createBlog(blogData, 'user-1', 'org-1');

      expect(result).toBeDefined();
      expect(mockBlogRepo.create).toHaveBeenCalledWith({
        ...blogData,
        authorId: 'user-1',
        organizationId: 'org-1',
        status: 'DRAFT'
      });
    });
  });
});
```

#### Day 2-3: Performance Testing
```bash
# Load testing với k6
npm install -g k6

# Test script: tests/load/blog-api.js
import http from 'k6/http';
import { check } from 'k6';

export let options = {
  vus: 100,
  duration: '5m',
};

export default function() {
  let response = http.get('http://localhost:7004/api/blogs/public');
  check(response, {
    'status is 200': (r) => r.status === 200,
    'response time < 200ms': (r) => r.timings.duration < 200,
  });
}
```

#### Day 3-4: Production Deployment
```yaml
# docker-compose.yml addition
blog-service:
  build: ./services/blog-service
  ports:
    - "7004:7004"
  environment:
    - DATABASE_URL=${BLOG_SERVICE_DB_URL}
    - AUTH_SERVICE_URL=http://auth-service:7001
    - USER_SERVICE_URL=http://user-service:7002
    - STORAGE_SERVICE_URL=http://storage-service:7003
  depends_on:
    - auth-service
    - user-service
    - storage-service
```

## 📊 Success Metrics & Monitoring

### Performance KPIs
- **Response Time**: < 200ms for blog listing
- **Database Queries**: < 50ms average
- **Memory Usage**: < 512MB
- **CPU Usage**: < 70%

### Business KPIs
- **Content Creation Rate**: Blogs per week
- **User Engagement**: Views, likes, comments
- **SEO Performance**: Search rankings
- **System Adoption**: Active content managers

## 🎯 Post-Implementation Tasks

1. **Documentation**: Complete API docs, user guides
2. **Training**: Train content managers and admins
3. **Monitoring**: Setup alerts and dashboards
4. **Optimization**: Performance tuning based on usage
5. **Feature Enhancements**: Based on user feedback

---

**Implementation plan hoàn chỉnh cho Blog Service trong 8 tuần với timeline chi tiết và deliverables rõ ràng.**