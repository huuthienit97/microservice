import { Router } from 'express';
import { BlogController } from '../controllers/blog.controller';
import BlogService from '../services/blog.service';
import BlogRepository from '../repositories/blog.repository';
import { PrismaClient } from '../../prisma/generated/client';
import { 
  authMiddleware, 
  optionalAuthMiddleware, 
  requireMember, 
  requireContentManager, 
  requireOrgAdmin,
  requireSuperAdmin 
} from '../middleware/auth.middleware';

const router = Router();

// Initialize dependencies
const prisma = new PrismaClient();
const blogRepository = new BlogRepository(prisma);
const blogService = new BlogService(blogRepository);
const blogController = new BlogController(blogService);

// =============================================
// PUBLIC ROUTES (No authentication required)
// =============================================

/**
 * @swagger
 * tags:
 *   name: Public Blogs
 *   description: Public blog endpoints (no authentication required)
 */

/**
 * @swagger
 * /api/blogs/published:
 *   get:
 *     tags: [Public Blogs]
 *     summary: Get published blogs
 *     description: Retrieve all published blogs with optional pagination and filtering. Authentication is optional for personalization.
 *     parameters:
 *       - in: query
 *         name: page
 *         schema:
 *           type: integer
 *           minimum: 1
 *           default: 1
 *         description: Page number for pagination
 *       - in: query
 *         name: limit
 *         schema:
 *           type: integer
 *           minimum: 1
 *           maximum: 100
 *           default: 10
 *         description: Number of blogs per page
 *       - in: query
 *         name: category
 *         schema:
 *           type: string
 *         description: Filter by category ID
 *       - in: query
 *         name: tags
 *         schema:
 *           type: string
 *         description: Comma-separated tag IDs
 *       - in: query
 *         name: search
 *         schema:
 *           type: string
 *         description: Search in title, content, and excerpt
 *       - in: query
 *         name: sort
 *         schema:
 *           type: string
 *           enum: [latest, popular, trending, featured]
 *           default: latest
 *           description: Sort order for results
 *     responses:
 *       200:
 *         description: Successfully retrieved published blogs
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 data:
 *                   type: object
 *                   properties:
 *                     blogs:
 *                       type: array
 *                       items:
 *                         $ref: '#/components/schemas/PublicBlog'
 *                     pagination:
 *                       $ref: '#/components/schemas/Pagination'
 *                 message:
 *                   type: string
 *                   example: "Published blogs retrieved successfully"
 *       400:
 *         description: Invalid query parameters
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 *       500:
 *         description: Internal server error
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 */
router.get('/published', optionalAuthMiddleware, blogController.getPublishedBlogs);

/**
 * @swagger
 * /api/blogs/featured:
 *   get:
 *     tags: [Public Blogs]
 *     summary: Get featured blogs
 *     description: Retrieve all featured blogs, typically displayed on homepage or special sections
 *     parameters:
 *       - in: query
 *         name: limit
 *         schema:
 *           type: integer
 *           minimum: 1
 *           maximum: 20
 *           default: 5
 *         description: Number of featured blogs to return
 *     responses:
 *       200:
 *         description: Successfully retrieved featured blogs
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 data:
 *                   type: array
 *                   items:
 *                     $ref: '#/components/schemas/PublicBlog'
 *                 message:
 *                   type: string
 *                   example: "Featured blogs retrieved successfully"
 *       500:
 *         description: Internal server error
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 */
router.get('/featured', optionalAuthMiddleware, blogController.getFeaturedBlogs);

/**
 * @swagger
 * /api/blogs/slug/{slug}:
 *   get:
 *     tags: [Public Blogs]
 *     summary: Get blog by slug
 *     description: Retrieve a published blog by its unique slug. Automatically tracks views if user is authenticated.
 *     parameters:
 *       - in: path
 *         name: slug
 *         required: true
 *         schema:
 *           type: string
 *         description: Unique slug identifier for the blog
 *         example: "getting-started-with-microservices"
 *     responses:
 *       200:
 *         description: Blog found and retrieved successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 data:
 *                   $ref: '#/components/schemas/PublicBlog'
 *                 message:
 *                   type: string
 *                   example: "Blog retrieved successfully"
 *       404:
 *         description: Blog not found or not published
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 *       500:
 *         description: Internal server error
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 */
router.get('/slug/:slug', optionalAuthMiddleware, blogController.getBlogBySlug);

/**
 * @swagger
 * /api/blogs/category/{categoryId}:
 *   get:
 *     tags: [Public Blogs]
 *     summary: Get blogs by category
 *     description: Retrieve all published blogs in a specific category. Optional authentication for personalization.
 *     parameters:
 *       - in: path
 *         name: categoryId
 *         required: true
 *         schema:
 *           type: string
 *         description: Category ID
 *         example: "123e4567-e89b-12d3-a456-426614174000"
 *       - in: query
 *         name: page
 *         schema:
 *           type: integer
 *           minimum: 1
 *           default: 1
 *         description: Page number for pagination
 *       - in: query
 *         name: limit
 *         schema:
 *           type: integer
 *           minimum: 1
 *           maximum: 50
 *           default: 10
 *         description: Number of blogs per page
 *       - in: query
 *         name: includeSubcategories
 *         schema:
 *           type: boolean
 *           default: false
 *         description: Include blogs from subcategories
 *       - in: query
 *         name: sort
 *         schema:
 *           type: string
 *           enum: [latest, popular, featured]
 *           default: latest
 *         description: Sort order for results
 *     responses:
 *       200:
 *         description: Category blogs retrieved successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 data:
 *                   type: object
 *                   properties:
 *                     blogs:
 *                       type: array
 *                       items:
 *                         $ref: '#/components/schemas/PublicBlog'
 *                     category:
 *                       type: object
 *                       properties:
 *                         id:
 *                           type: string
 *                         name:
 *                           type: string
 *                         slug:
 *                           type: string
 *                         description:
 *                           type: string
 *                         blogCount:
 *                           type: integer
 *                     pagination:
 *                       $ref: '#/components/schemas/Pagination'
 *                 message:
 *                   type: string
 *                   example: "Category blogs retrieved successfully"
 *       404:
 *         description: Category not found
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 *       500:
 *         description: Internal server error
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 */
// Get blogs by category (public - optional auth for personalization)
router.get('/category/:categoryId', optionalAuthMiddleware, blogController.getBlogsByCategory);

/**
 * @swagger
 * /api/blogs/author/{authorId}:
 *   get:
 *     tags: [Public Blogs]
 *     summary: Get blogs by author
 *     description: Retrieve all published blogs by a specific author. Optional authentication for personalization.
 *     parameters:
 *       - in: path
 *         name: authorId
 *         required: true
 *         schema:
 *           type: string
 *         description: Author's user ID
 *         example: "123e4567-e89b-12d3-a456-426614174000"
 *       - in: query
 *         name: page
 *         schema:
 *           type: integer
 *           minimum: 1
 *           default: 1
 *         description: Page number for pagination
 *       - in: query
 *         name: limit
 *         schema:
 *           type: integer
 *           minimum: 1
 *           maximum: 50
 *           default: 10
 *         description: Number of blogs per page
 *       - in: query
 *         name: sort
 *         schema:
 *           type: string
 *           enum: [latest, popular, featured]
 *           default: latest
 *         description: Sort order for results
 *     responses:
 *       200:
 *         description: Author's blogs retrieved successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 data:
 *                   type: object
 *                   properties:
 *                     blogs:
 *                       type: array
 *                       items:
 *                         $ref: '#/components/schemas/PublicBlog'
 *                     author:
 *                       type: object
 *                       properties:
 *                         id:
 *                           type: string
 *                         displayName:
 *                           type: string
 *                         avatar:
 *                           type: string
 *                         totalBlogs:
 *                           type: integer
 *                     pagination:
 *                       $ref: '#/components/schemas/Pagination'
 *                 message:
 *                   type: string
 *                   example: "Author's blogs retrieved successfully"
 *       404:
 *         description: Author not found
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 *       500:
 *         description: Internal server error
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 */
// Get blogs by author (public - optional auth for personalization)
router.get('/author/:authorId', optionalAuthMiddleware, blogController.getBlogsByAuthor);

// =============================================
// AUTHENTICATED ROUTES (Authentication required)
// =============================================

/**
 * @swagger
 * tags:
 *   name: Blog Management
 *   description: Blog management endpoints (authentication required)
 */

/**
 * @swagger
 * /api/blogs:
 *   post:
 *     tags: [Blog Management]
 *     summary: Create new blog
 *     description: Create a new blog post. Requires Member level access (Level 20+). Blog is created as DRAFT by default.
 *     security:
 *       - BearerAuth: []
 *     parameters:
 *       - $ref: '#/components/parameters/OrganizationId'
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/CreateBlogRequest'
 *           examples:
 *             basic:
 *               summary: Basic blog creation
 *               value:
 *                 title: "Getting Started with Microservices"
 *                 content: "<h1>Introduction</h1><p>Microservices architecture...</p>"
 *                 excerpt: "Learn the fundamentals of microservice architecture"
 *                 categoryId: "123e4567-e89b-12d3-a456-426614174000"
 *                 tagIds: ["tag1-uuid", "tag2-uuid"]
 *                 visibility: "public"
 *             with_seo:
 *               summary: Blog with SEO optimization
 *               value:
 *                 title: "Advanced API Design Patterns"
 *                 content: "<h1>API Design</h1><p>Best practices for API design...</p>"
 *                 excerpt: "Comprehensive guide to API design patterns"
 *                 categoryId: "456e7890-e89b-12d3-a456-426614174001"
 *                 tagIds: ["api-uuid", "design-uuid"]
 *                 visibility: "public"
 *                 seo:
 *                   metaTitle: "Advanced API Design Patterns - Complete Guide"
 *                   metaDescription: "Learn advanced API design patterns and best practices"
 *                   metaKeywords: ["API", "design", "patterns", "REST", "GraphQL"]
 *     responses:
 *       201:
 *         description: Blog created successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 data:
 *                   $ref: '#/components/schemas/PublicBlog'
 *                 message:
 *                   type: string
 *                   example: "Blog created successfully"
 *       400:
 *         description: Invalid request data
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 *       401:
 *         description: Unauthorized - Invalid or missing token
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 *       403:
 *         description: Forbidden - Insufficient permissions (requires Member level)
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 *       500:
 *         description: Internal server error
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 */
router.post('/', authMiddleware, requireMember, blogController.createBlog);

/**
 * @swagger
 * /api/blogs:
 *   get:
 *     tags: [Blog Management]
 *     summary: Get all blogs with filters
 *     description: Retrieve blogs based on user permissions and filters. Users can only see blogs they have access to based on RBAC.
 *     security:
 *       - BearerAuth: []
 *     parameters:
 *       - $ref: '#/components/parameters/OrganizationId'
 *       - in: query
 *         name: page
 *         schema:
 *           type: integer
 *           minimum: 1
 *           default: 1
 *         description: Page number for pagination
 *       - in: query
 *         name: limit
 *         schema:
 *           type: integer
 *           minimum: 1
 *           maximum: 100
 *           default: 10
 *         description: Number of blogs per page
 *       - in: query
 *         name: status
 *         schema:
 *           type: string
 *           enum: [DRAFT, PUBLISHED, SCHEDULED, ARCHIVED]
 *         description: Filter by blog status
 *       - in: query
 *         name: visibility
 *         schema:
 *           type: string
 *           enum: [PRIVATE, ORGANIZATION, PUBLIC]
 *         description: Filter by visibility level
 *       - in: query
 *         name: authorId
 *         schema:
 *           type: string
 *         description: Filter by author ID
 *       - in: query
 *         name: categoryId
 *         schema:
 *           type: string
 *         description: Filter by category ID
 *       - in: query
 *         name: search
 *         schema:
 *           type: string
 *         description: Search in title, content, and excerpt
 *       - in: query
 *         name: sort
 *         schema:
 *           type: string
 *           enum: [latest, oldest, popular, trending, featured]
 *           default: latest
 *         description: Sort order for results
 *     responses:
 *       200:
 *         description: Blogs retrieved successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 data:
 *                   type: object
 *                   properties:
 *                     blogs:
 *                       type: array
 *                       items:
 *                         $ref: '#/components/schemas/PublicBlog'
 *                     pagination:
 *                       $ref: '#/components/schemas/Pagination'
 *                 message:
 *                   type: string
 *                   example: "Blogs retrieved successfully"
 *       401:
 *         description: Unauthorized - Invalid or missing token
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 *       500:
 *         description: Internal server error
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 */
router.get('/', authMiddleware, blogController.getBlogs);

/**
 * @swagger
 * /api/blogs/search:
 *   get:
 *     tags: [Blog Management]
 *     summary: Search blogs
 *     description: Full-text search across blogs based on user permissions. Returns blogs user has access to.
 *     security:
 *       - BearerAuth: []
 *     parameters:
 *       - in: query
 *         name: q
 *         required: true
 *         schema:
 *           type: string
 *           minLength: 1
 *         description: Search query
 *         example: "microservices architecture"
 *       - in: query
 *         name: page
 *         schema:
 *           type: integer
 *           minimum: 1
 *           default: 1
 *         description: Page number for pagination
 *       - in: query
 *         name: limit
 *         schema:
 *           type: integer
 *           minimum: 1
 *           maximum: 50
 *           default: 10
 *         description: Number of results per page
 *       - in: query
 *         name: fields
 *         schema:
 *           type: array
 *           items:
 *             type: string
 *             enum: [title, content, excerpt, tags]
 *         description: Fields to search in
 *       - in: query
 *         name: status
 *         schema:
 *           type: string
 *           enum: [DRAFT, PUBLISHED, SCHEDULED, ARCHIVED]
 *         description: Filter by blog status
 *     responses:
 *       200:
 *         description: Search results retrieved successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 data:
 *                   type: object
 *                   properties:
 *                     results:
 *                       type: array
 *                       items:
 *                         $ref: '#/components/schemas/PublicBlog'
 *                     searchInfo:
 *                       type: object
 *                       properties:
 *                         query:
 *                           type: string
 *                         totalResults:
 *                           type: integer
 *                         searchTime:
 *                           type: number
 *                         suggestions:
 *                           type: array
 *                           items:
 *                             type: string
 *                     pagination:
 *                       $ref: '#/components/schemas/Pagination'
 *                 message:
 *                   type: string
 *                   example: "Search completed successfully"
 *       400:
 *         description: Invalid search query
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 *       401:
 *         description: Unauthorized
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 *       500:
 *         description: Internal server error
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 */
// Search blogs (requires authentication)
router.get('/search', authMiddleware, blogController.searchBlogs);

/**
 * @swagger
 * /api/blogs/stats:
 *   get:
 *     tags: [Blog Management]
 *     summary: Get blog statistics
 *     description: Retrieve comprehensive blog statistics and analytics. Requires Content Manager level access.
 *     security:
 *       - BearerAuth: []
 *     parameters:
 *       - in: query
 *         name: timeframe
 *         schema:
 *           type: string
 *           enum: [7d, 30d, 90d, 1y, all]
 *           default: 30d
 *         description: Statistics timeframe
 *       - in: query
 *         name: organizationId
 *         schema:
 *           type: string
 *         description: Organization filter (Super Admin only)
 *     responses:
 *       200:
 *         description: Blog statistics retrieved successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 data:
 *                   type: object
 *                   properties:
 *                     overview:
 *                       type: object
 *                       properties:
 *                         totalBlogs:
 *                           type: integer
 *                           example: 245
 *                         publishedBlogs:
 *                           type: integer
 *                           example: 187
 *                         draftBlogs:
 *                           type: integer
 *                           example: 58
 *                         totalViews:
 *                           type: integer
 *                           example: 125000
 *                         totalEngagement:
 *                           type: integer
 *                           example: 8500
 *                     trends:
 *                       type: object
 *                       properties:
 *                         viewsGrowth:
 *                           type: number
 *                           example: 15.8
 *                         publishingRate:
 *                           type: number
 *                           example: 2.3
 *                     topCategories:
 *                       type: array
 *                       items:
 *                         type: object
 *                         properties:
 *                           category:
 *                             type: string
 *                           count:
 *                             type: integer
 *                           views:
 *                             type: integer
 *                     topAuthors:
 *                       type: array
 *                       items:
 *                         type: object
 *                         properties:
 *                           author:
 *                             type: string
 *                           blogCount:
 *                             type: integer
 *                           totalViews:
 *                             type: integer
 *                 message:
 *                   type: string
 *                   example: "Blog statistics retrieved successfully"
 *       401:
 *         description: Unauthorized
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 *       403:
 *         description: Forbidden - Requires Content Manager level
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 *       500:
 *         description: Internal server error
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 */
// Get blog statistics (requires Content Manager level)
router.get('/stats', authMiddleware, requireContentManager, blogController.getBlogStats);

/**
 * @swagger
 * /api/blogs/my:
 *   get:
 *     tags: [Blog Management]
 *     summary: Get current user's blogs
 *     description: Retrieve blogs created by the authenticated user with all statuses (draft, published, etc.)
 *     security:
 *       - BearerAuth: []
 *     parameters:
 *       - in: query
 *         name: page
 *         schema:
 *           type: integer
 *           minimum: 1
 *           default: 1
 *         description: Page number for pagination
 *       - in: query
 *         name: limit
 *         schema:
 *           type: integer
 *           minimum: 1
 *           maximum: 50
 *           default: 10
 *         description: Number of blogs per page
 *       - in: query
 *         name: status
 *         schema:
 *           type: string
 *           enum: [DRAFT, PUBLISHED, SCHEDULED, ARCHIVED]
 *         description: Filter by blog status
 *       - in: query
 *         name: sort
 *         schema:
 *           type: string
 *           enum: [latest, oldest, popular, title]
 *           default: latest
 *         description: Sort order for results
 *     responses:
 *       200:
 *         description: User's blogs retrieved successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 data:
 *                   type: object
 *                   properties:
 *                     blogs:
 *                       type: array
 *                       items:
 *                         $ref: '#/components/schemas/PublicBlog'
 *                     summary:
 *                       type: object
 *                       properties:
 *                         totalBlogs:
 *                           type: integer
 *                         publishedCount:
 *                           type: integer
 *                         draftCount:
 *                           type: integer
 *                         totalViews:
 *                           type: integer
 *                     pagination:
 *                       $ref: '#/components/schemas/Pagination'
 *                 message:
 *                   type: string
 *                   example: "Your blogs retrieved successfully"
 *       401:
 *         description: Unauthorized
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 *       500:
 *         description: Internal server error
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 */
// Get user's own blogs (requires authentication)
router.get('/my', authMiddleware, blogController.getMyBlogs);

/**
 * @swagger
 * /api/blogs/{id}:
 *   get:
 *     tags: [Blog Management]
 *     summary: Get blog by ID
 *     description: Retrieve a specific blog by ID. User must have access based on RBAC permissions and blog visibility.
 *     security:
 *       - BearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         description: Blog ID
 *         example: "123e4567-e89b-12d3-a456-426614174000"
 *       - in: query
 *         name: includeAnalytics
 *         schema:
 *           type: boolean
 *           default: false
 *         description: Include analytics data (author/admin only)
 *     responses:
 *       200:
 *         description: Blog retrieved successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 data:
 *                   $ref: '#/components/schemas/PublicBlog'
 *                 message:
 *                   type: string
 *                   example: "Blog retrieved successfully"
 *       404:
 *         description: Blog not found or access denied
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 *       401:
 *         description: Unauthorized
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 *       500:
 *         description: Internal server error
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 */
// Get blog by ID (requires authentication)
router.get('/:id', authMiddleware, blogController.getBlogById);

/**
 * @swagger
 * /api/blogs/{id}:
 *   put:
 *     tags: [Blog Management]
 *     summary: Update blog
 *     description: Update an existing blog. User must be the author or have sufficient permissions. Member level access required.
 *     security:
 *       - BearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         description: Blog ID to update
 *         example: "123e4567-e89b-12d3-a456-426614174000"
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/UpdateBlogRequest'
 *           examples:
 *             basic_update:
 *               summary: Basic blog update
 *               value:
 *                 title: "Updated: Getting Started with Microservices"
 *                 content: "<h1>Updated Introduction</h1><p>Updated content...</p>"
 *                 excerpt: "Updated excerpt for the blog post"
 *             status_change:
 *               summary: Update with status change
 *               value:
 *                 title: "Advanced API Design Patterns"
 *                 status: "PUBLISHED"
 *                 visibility: "PUBLIC"
 *     responses:
 *       200:
 *         description: Blog updated successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 data:
 *                   $ref: '#/components/schemas/PublicBlog'
 *                 message:
 *                   type: string
 *                   example: "Blog updated successfully"
 *       400:
 *         description: Invalid request data
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 *       401:
 *         description: Unauthorized
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 *       403:
 *         description: Forbidden - Not blog author or insufficient permissions
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 *       404:
 *         description: Blog not found
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 *       500:
 *         description: Internal server error
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 *   delete:
 *     tags: [Blog Management]
 *     summary: Delete blog
 *     description: Delete a blog permanently. User must be the author or have sufficient permissions. Member level access required.
 *     security:
 *       - BearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         description: Blog ID to delete
 *         example: "123e4567-e89b-12d3-a456-426614174000"
 *       - in: query
 *         name: permanent
 *         schema:
 *           type: boolean
 *           default: false
 *         description: Permanently delete (default is soft delete)
 *     responses:
 *       200:
 *         description: Blog deleted successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 data:
 *                   type: object
 *                   properties:
 *                     deletedBlogId:
 *                       type: string
 *                       example: "123e4567-e89b-12d3-a456-426614174000"
 *                     deletedAt:
 *                       type: string
 *                       format: date-time
 *                     permanent:
 *                       type: boolean
 *                 message:
 *                   type: string
 *                   example: "Blog deleted successfully"
 *       401:
 *         description: Unauthorized
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 *       403:
 *         description: Forbidden - Not blog author or insufficient permissions
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 *       404:
 *         description: Blog not found
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 *       500:
 *         description: Internal server error
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 */
// Update blog (requires Member level - ownership checked in controller)
router.put('/:id', authMiddleware, requireMember, blogController.updateBlog);

// Delete blog (requires Member level - ownership checked in controller)
router.delete('/:id', authMiddleware, requireMember, blogController.deleteBlog);

// =============================================
// BLOG ACTION ROUTES
// =============================================

/**
 * @swagger
 * /api/blogs/{id}/publish:
 *   post:
 *     tags: [Blog Management]
 *     summary: Publish blog
 *     description: Publish a draft or scheduled blog. Requires Content Manager level access.
 *     security:
 *       - BearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         description: Blog ID to publish
 *         example: "123e4567-e89b-12d3-a456-426614174000"
 *     requestBody:
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               publishedAt:
 *                 type: string
 *                 format: date-time
 *                 description: Custom publish timestamp (optional, defaults to now)
 *               notifySubscribers:
 *                 type: boolean
 *                 default: true
 *                 description: Send notifications to subscribers
 *               socialShare:
 *                 type: boolean
 *                 default: false
 *                 description: Auto-share to social media
 *     responses:
 *       200:
 *         description: Blog published successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 data:
 *                   type: object
 *                   properties:
 *                     blog:
 *                       $ref: '#/components/schemas/PublicBlog'
 *                     publishInfo:
 *                       type: object
 *                       properties:
 *                         publishedAt:
 *                           type: string
 *                           format: date-time
 *                         notificationsSent:
 *                           type: integer
 *                         socialShared:
 *                           type: boolean
 *                 message:
 *                   type: string
 *                   example: "Blog published successfully"
 *       400:
 *         description: Invalid request or blog already published
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 *       401:
 *         description: Unauthorized
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 *       403:
 *         description: Forbidden - Requires Content Manager level
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 *       404:
 *         description: Blog not found
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 *       500:
 *         description: Internal server error
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 */
// Publish blog (requires Content Manager level)
router.post('/:id/publish', authMiddleware, requireContentManager, blogController.publishBlog);

/**
 * @swagger
 * /api/blogs/{id}/unpublish:
 *   post:
 *     tags: [Blog Management]
 *     summary: Unpublish blog
 *     description: Unpublish a published blog (revert to draft status). Requires Content Manager level access.
 *     security:
 *       - BearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         description: Blog ID to unpublish
 *         example: "123e4567-e89b-12d3-a456-426614174000"
 *     requestBody:
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               reason:
 *                 type: string
 *                 description: Reason for unpublishing (optional)
 *                 example: "Content needs revision"
 *               notifyAuthor:
 *                 type: boolean
 *                 default: true
 *                 description: Notify the blog author
 *     responses:
 *       200:
 *         description: Blog unpublished successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 data:
 *                   type: object
 *                   properties:
 *                     blog:
 *                       $ref: '#/components/schemas/PublicBlog'
 *                     unpublishInfo:
 *                       type: object
 *                       properties:
 *                         unpublishedAt:
 *                           type: string
 *                           format: date-time
 *                         reason:
 *                           type: string
 *                         authorNotified:
 *                           type: boolean
 *                 message:
 *                   type: string
 *                   example: "Blog unpublished successfully"
 *       400:
 *         description: Invalid request or blog not published
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 *       401:
 *         description: Unauthorized
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 *       403:
 *         description: Forbidden - Requires Content Manager level
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 *       404:
 *         description: Blog not found
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 *       500:
 *         description: Internal server error
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 */
// Unpublish blog (requires Content Manager level)
router.post('/:id/unpublish', authMiddleware, requireContentManager, blogController.unpublishBlog);

/**
 * @swagger
 * /api/blogs/{id}/schedule:
 *   post:
 *     tags: [Blog Management]
 *     summary: Schedule blog publication
 *     description: Schedule a blog for future publication. Requires Content Manager level access.
 *     security:
 *       - BearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         description: Blog ID to schedule
 *         example: "123e4567-e89b-12d3-a456-426614174000"
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [scheduledAt]
 *             properties:
 *               scheduledAt:
 *                 type: string
 *                 format: date-time
 *                 description: Future publication timestamp
 *                 example: "2024-02-15T10:00:00.000Z"
 *               timezone:
 *                 type: string
 *                 description: Timezone for scheduled publication
 *                 example: "America/New_York"
 *               notifySubscribers:
 *                 type: boolean
 *                 default: true
 *                 description: Send notifications when published
 *               socialShare:
 *                 type: boolean
 *                 default: false
 *                 description: Auto-share to social media when published
 *     responses:
 *       200:
 *         description: Blog scheduled successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 data:
 *                   type: object
 *                   properties:
 *                     blog:
 *                       $ref: '#/components/schemas/PublicBlog'
 *                     scheduleInfo:
 *                       type: object
 *                       properties:
 *                         scheduledAt:
 *                           type: string
 *                           format: date-time
 *                         timezone:
 *                           type: string
 *                         timeUntilPublish:
 *                           type: string
 *                           example: "2 days, 5 hours"
 *                 message:
 *                   type: string
 *                   example: "Blog scheduled for publication"
 *       400:
 *         description: Invalid schedule time or blog status
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 *       401:
 *         description: Unauthorized
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 *       403:
 *         description: Forbidden - Requires Content Manager level
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 *       404:
 *         description: Blog not found
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 *       500:
 *         description: Internal server error
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 */
// Schedule blog (requires Content Manager level)
router.post('/:id/schedule', authMiddleware, requireContentManager, blogController.scheduleBlog);

/**
 * @swagger
 * /api/blogs/{id}/featured:
 *   post:
 *     tags: [Blog Management]
 *     summary: Toggle featured status
 *     description: Toggle the featured status of a blog. Featured blogs appear prominently on the site. Requires Org Admin level access.
 *     security:
 *       - BearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         description: Blog ID to toggle featured status
 *         example: "123e4567-e89b-12d3-a456-426614174000"
 *     requestBody:
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               featured:
 *                 type: boolean
 *                 description: Set featured status explicitly (optional, defaults to toggle)
 *               featuredAt:
 *                 type: string
 *                 format: date-time
 *                 description: Custom featured timestamp (optional)
 *               reason:
 *                 type: string
 *                 description: Reason for featuring/unfeaturing
 *                 example: "High-quality content with excellent engagement"
 *     responses:
 *       200:
 *         description: Featured status updated successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 data:
 *                   type: object
 *                   properties:
 *                     blog:
 *                       $ref: '#/components/schemas/PublicBlog'
 *                     featuredInfo:
 *                       type: object
 *                       properties:
 *                         isFeatured:
 *                           type: boolean
 *                         featuredAt:
 *                           type: string
 *                           format: date-time
 *                         previousStatus:
 *                           type: boolean
 *                 message:
 *                   type: string
 *                   example: "Blog featured status updated successfully"
 *       400:
 *         description: Invalid request
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 *       401:
 *         description: Unauthorized
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 *       403:
 *         description: Forbidden - Requires Org Admin level
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 *       404:
 *         description: Blog not found
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 *       500:
 *         description: Internal server error
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 */
// Toggle featured status (requires Org Admin level)
router.post('/:id/featured', authMiddleware, requireOrgAdmin, blogController.toggleFeatured);

/**
 * @swagger
 * /api/blogs/{id}/like:
 *   post:
 *     tags: [Blog Management]
 *     summary: Like a blog post
 *     description: Add a like to a published blog post. Only authenticated users can like blogs.
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         description: Blog ID to like
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Blog liked successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 message:
 *                   type: string
 *                   example: "Blog liked successfully"
 *                 data:
 *                   type: object
 *                   properties:
 *                     liked:
 *                       type: boolean
 *                       example: true
 *       400:
 *         description: Bad request - Blog not found or not published
 *       401:
 *         description: Authentication required
 *       500:
 *         description: Server error
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 */
router.post('/:id/like', authMiddleware, requireMember, blogController.likeBlog);

/**
 * @swagger
 * /api/blogs/{id}/like:
 *   delete:
 *     tags: [Blog Management]
 *     summary: Unlike a blog post
 *     description: Remove a like from a blog post. Only authenticated users can unlike blogs they have liked.
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         description: Blog ID to unlike
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Blog unliked successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 message:
 *                   type: string
 *                   example: "Blog unliked successfully"
 *                 data:
 *                   type: object
 *                   properties:
 *                     liked:
 *                       type: boolean
 *                       example: false
 *       401:
 *         description: Authentication required
 *       404:
 *         description: Blog not found
 *       500:
 *         description: Server error
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 */
router.delete('/:id/like', authMiddleware, requireMember, blogController.unlikeBlog);

/**
 * @swagger
 * /api/blogs/{id}/liked:
 *   get:
 *     tags: [Blog Management]
 *     summary: Check if user liked a blog
 *     description: Check if the authenticated user has liked a specific blog post.
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         description: Blog ID to check like status
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Like status retrieved successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 data:
 *                   type: object
 *                   properties:
 *                     liked:
 *                       type: boolean
 *                       example: true
 *                       description: Whether the user has liked this blog
 *       401:
 *         description: Authentication required
 *       404:
 *         description: Blog not found
 *       500:
 *         description: Server error
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 */
router.get('/:id/liked', authMiddleware, requireMember, blogController.checkLikeStatus);

export default router;