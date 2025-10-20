import { Router } from 'express';
import { TagController } from '../controllers/tag.controller';
import TagService from '../services/tag.service';
import TagRepository from '../repositories/tag.repository';
import { PrismaClient } from '../../prisma/generated/client';
import { 
  authMiddleware, 
  optionalAuthMiddleware,
  requireMember, 
  requireContentManager, 
  requireOrgAdmin 
} from '../middleware/auth.middleware';

const router = Router();

// Initialize dependencies
const prisma = new PrismaClient();
const tagRepository = new TagRepository(prisma);
const tagService = new TagService(tagRepository);
const tagController = new TagController(tagService);

// =============================================
// PUBLIC ROUTES (No authentication required)
// =============================================

/**
 * @swagger
 * tags:
 *   name: Public Tags
 *   description: Public tag endpoints (no authentication required)
 */

/**
 * @swagger
 * /api/tags/public/trending:
 *   get:
 *     tags: [Public Tags]
 *     summary: Get trending tags
 *     description: Retrieve currently trending tags based on recent usage and engagement
 *     parameters:
 *       - in: query
 *         name: limit
 *         schema:
 *           type: integer
 *           minimum: 1
 *           maximum: 50
 *           default: 10
 *         description: Number of trending tags to return
 *       - in: query
 *         name: timeframe
 *         schema:
 *           type: string
 *           enum: [1h, 6h, 24h, 7d, 30d]
 *           default: 24h
 *         description: Timeframe for trending calculation
 *     responses:
 *       200:
 *         description: Trending tags retrieved successfully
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
 *                     type: object
 *                     properties:
 *                       id:
 *                         type: string
 *                       name:
 *                         type: string
 *                         example: "javascript"
 *                       slug:
 *                         type: string
 *                         example: "javascript"
 *                       color:
 *                         type: string
 *                         example: "#F7DF1E"
 *                       usageCount:
 *                         type: integer
 *                         example: 156
 *                       trendingScore:
 *                         type: number
 *                         example: 8.5
 *                 message:
 *                   type: string
 *                   example: "Trending tags retrieved successfully"
 *       500:
 *         description: Internal server error
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 */
router.get('/public/trending', tagController.getPublicTrendingTags);

/**
 * @swagger
 * /api/tags/public/popular:
 *   get:
 *     tags: [Public Tags]
 *     summary: Get popular tags
 *     description: Retrieve most popular tags based on overall usage count
 *     parameters:
 *       - in: query
 *         name: limit
 *         schema:
 *           type: integer
 *           minimum: 1
 *           maximum: 50
 *           default: 20
 *         description: Number of popular tags to return
 *       - in: query
 *         name: minUsage
 *         schema:
 *           type: integer
 *           minimum: 1
 *           default: 1
 *         description: Minimum usage count filter
 *     responses:
 *       200:
 *         description: Popular tags retrieved successfully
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
 *                     type: object
 *                     properties:
 *                       id:
 *                         type: string
 *                       name:
 *                         type: string
 *                       slug:
 *                         type: string
 *                       color:
 *                         type: string
 *                       usageCount:
 *                         type: integer
 *                       isTrending:
 *                         type: boolean
 *                 message:
 *                   type: string
 *                   example: "Popular tags retrieved successfully"
 *       500:
 *         description: Internal server error
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 */
router.get('/public/popular', tagController.getPublicPopularTags);

/**
 * @swagger
 * /api/tags/public/slug/{slug}:
 *   get:
 *     tags: [Public Tags]
 *     summary: Get tag by slug
 *     description: Retrieve tag information by slug for public access
 *     parameters:
 *       - in: path
 *         name: slug
 *         required: true
 *         schema:
 *           type: string
 *         description: Tag slug identifier
 *         example: "react"
 *     responses:
 *       200:
 *         description: Tag found and retrieved successfully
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
 *                     id:
 *                       type: string
 *                     name:
 *                       type: string
 *                     slug:
 *                       type: string
 *                     description:
 *                       type: string
 *                     color:
 *                       type: string
 *                     usageCount:
 *                       type: integer
 *                     isTrending:
 *                       type: boolean
 *                     isActive:
 *                       type: boolean
 *                 message:
 *                   type: string
 *                   example: "Tag retrieved successfully"
 *       404:
 *         description: Tag not found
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
router.get('/public/slug/:slug', tagController.getPublicTagBySlug);

/**
 * @swagger
 * /api/tags/public/search:
 *   get:
 *     tags: [Public Tags]
 *     summary: Search public tags
 *     description: Search for tags by name with autocomplete support
 *     parameters:
 *       - in: query
 *         name: q
 *         required: true
 *         schema:
 *           type: string
 *           minLength: 1
 *         description: Search query (tag name)
 *         example: "java"
 *       - in: query
 *         name: limit
 *         schema:
 *           type: integer
 *           minimum: 1
 *           maximum: 20
 *           default: 10
 *         description: Maximum number of results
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
 *                   type: array
 *                   items:
 *                     type: object
 *                     properties:
 *                       id:
 *                         type: string
 *                       name:
 *                         type: string
 *                       slug:
 *                         type: string
 *                       color:
 *                         type: string
 *                       usageCount:
 *                         type: integer
 *                 message:
 *                   type: string
 *                   example: "Search results retrieved successfully"
 *       400:
 *         description: Invalid search query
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
router.get('/public/search', tagController.searchPublicTags);

// =============================================
// AUTHENTICATED ROUTES (Authentication required)
// =============================================

/**
 * @swagger
 * tags:
 *   name: Tag Management
 *   description: Tag management endpoints (authentication required)
 */

/**
 * @swagger
 * /api/tags:
 *   post:
 *     tags: [Tag Management]
 *     summary: Create new tag
 *     description: Create a new tag for content organization. Requires Member level access (Level 20+).
 *     security:
 *       - BearerAuth: []
 *     parameters:
 *       - $ref: '#/components/parameters/OrganizationId'
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [name]
 *             properties:
 *               name:
 *                 type: string
 *                 minLength: 1
 *                 maxLength: 50
 *                 example: "JavaScript"
 *               description:
 *                 type: string
 *                 maxLength: 200
 *                 example: "JavaScript programming language and frameworks"
 *               color:
 *                 type: string
 *                 pattern: "^#[0-9A-Fa-f]{6}$"
 *                 example: "#F7DF1E"
 *                 description: "Hex color code for tag display"
 *           examples:
 *             simple_tag:
 *               summary: Simple tag
 *               value:
 *                 name: "React"
 *                 color: "#61DAFB"
 *             detailed_tag:
 *               summary: Detailed tag
 *               value:
 *                 name: "Machine Learning"
 *                 description: "AI and ML algorithms, frameworks, and applications"
 *                 color: "#FF6B6B"
 *     responses:
 *       201:
 *         description: Tag created successfully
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
 *                     id:
 *                       type: string
 *                     name:
 *                       type: string
 *                     slug:
 *                       type: string
 *                     description:
 *                       type: string
 *                     color:
 *                       type: string
 *                     usageCount:
 *                       type: integer
 *                       example: 0
 *                     isActive:
 *                       type: boolean
 *                       example: true
 *                 message:
 *                   type: string
 *                   example: "Tag created successfully"
 *       400:
 *         description: Invalid request data or tag already exists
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
 *         description: Forbidden - Requires Member level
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
 *   get:
 *     tags: [Tag Management]
 *     summary: Get tags with filters
 *     description: Retrieve tags based on user permissions and filters. Supports search and pagination.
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
 *           default: 20
 *         description: Number of tags per page
 *       - in: query
 *         name: search
 *         schema:
 *           type: string
 *         description: Search in tag name and description
 *       - in: query
 *         name: minUsage
 *         schema:
 *           type: integer
 *           minimum: 0
 *         description: Minimum usage count filter
 *       - in: query
 *         name: isActive
 *         schema:
 *           type: boolean
 *         description: Filter by active status
 *       - in: query
 *         name: sort
 *         schema:
 *           type: string
 *           enum: [name, usageCount, createdAt, trending]
 *           default: name
 *         description: Sort order for results
 *     responses:
 *       200:
 *         description: Tags retrieved successfully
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
 *                     tags:
 *                       type: array
 *                       items:
 *                         type: object
 *                         properties:
 *                           id:
 *                             type: string
 *                           name:
 *                             type: string
 *                           slug:
 *                             type: string
 *                           description:
 *                             type: string
 *                           color:
 *                             type: string
 *                           usageCount:
 *                             type: integer
 *                           isTrending:
 *                             type: boolean
 *                           isActive:
 *                             type: boolean
 *                     pagination:
 *                       $ref: '#/components/schemas/Pagination'
 *                 message:
 *                   type: string
 *                   example: "Tags retrieved successfully"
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
// Create new tag (requires Member level)
router.post('/', authMiddleware, requireMember, tagController.createTag);

// Get all tags with filters (requires authentication)
router.get('/', authMiddleware, tagController.getTags);

/**
 * @swagger
 * /api/tags/trending:
 *   get:
 *     tags: [Tag Management]
 *     summary: Get trending tags (authenticated)
 *     description: Retrieve currently trending tags with enhanced data for authenticated users
 *     security:
 *       - BearerAuth: []
 *     parameters:
 *       - $ref: '#/components/parameters/OrganizationId'
 *       - in: query
 *         name: limit
 *         schema:
 *           type: integer
 *           minimum: 1
 *           maximum: 50
 *           default: 15
 *         description: Number of trending tags to return
 *       - in: query
 *         name: timeframe
 *         schema:
 *           type: string
 *           enum: [1h, 6h, 24h, 7d, 30d]
 *           default: 24h
 *         description: Timeframe for trending calculation
 *     responses:
 *       200:
 *         description: Trending tags retrieved successfully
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
 *                     type: object
 *                     properties:
 *                       id:
 *                         type: string
 *                       name:
 *                         type: string
 *                       slug:
 *                         type: string
 *                       color:
 *                         type: string
 *                       usageCount:
 *                         type: integer
 *                       trendingScore:
 *                         type: number
 *                       growthRate:
 *                         type: number
 *                       canEdit:
 *                         type: boolean
 *                 message:
 *                   type: string
 *                   example: "Trending tags retrieved successfully"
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
// Get trending tags (requires authentication)
router.get('/trending', authMiddleware, tagController.getTrendingTags);

/**
 * @swagger
 * /api/tags/popular:
 *   get:
 *     tags: [Tag Management]
 *     summary: Get popular tags (authenticated)
 *     description: Retrieve most popular tags with enhanced data and management capabilities
 *     security:
 *       - BearerAuth: []
 *     parameters:
 *       - $ref: '#/components/parameters/OrganizationId'
 *       - in: query
 *         name: limit
 *         schema:
 *           type: integer
 *           minimum: 1
 *           maximum: 50
 *           default: 20
 *         description: Number of popular tags to return
 *       - in: query
 *         name: minUsage
 *         schema:
 *           type: integer
 *           minimum: 1
 *           default: 1
 *         description: Minimum usage count filter
 *     responses:
 *       200:
 *         description: Popular tags retrieved successfully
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
 *                     type: object
 *                     properties:
 *                       id:
 *                         type: string
 *                       name:
 *                         type: string
 *                       slug:
 *                         type: string
 *                       color:
 *                         type: string
 *                       usageCount:
 *                         type: integer
 *                       isTrending:
 *                         type: boolean
 *                       canEdit:
 *                         type: boolean
 *                       canDelete:
 *                         type: boolean
 *                 message:
 *                   type: string
 *                   example: "Popular tags retrieved successfully"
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
// Get popular tags (requires authentication)
router.get('/popular', authMiddleware, tagController.getPopularTags);

/**
 * @swagger
 * /api/tags/search:
 *   get:
 *     tags: [Tag Management]
 *     summary: Search tags (authenticated)
 *     description: Advanced tag search with autocomplete and filtering capabilities for authenticated users
 *     security:
 *       - BearerAuth: []
 *     parameters:
 *       - $ref: '#/components/parameters/OrganizationId'
 *       - in: query
 *         name: q
 *         required: true
 *         schema:
 *           type: string
 *           minLength: 1
 *         description: Search query
 *         example: "java"
 *       - in: query
 *         name: limit
 *         schema:
 *           type: integer
 *           minimum: 1
 *           maximum: 50
 *           default: 20
 *         description: Maximum number of results
 *       - in: query
 *         name: exactMatch
 *         schema:
 *           type: boolean
 *           default: false
 *         description: Search for exact matches only
 *     responses:
 *       200:
 *         description: Tag search completed successfully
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
 *                     type: object
 *                     properties:
 *                       id:
 *                         type: string
 *                       name:
 *                         type: string
 *                       slug:
 *                         type: string
 *                       color:
 *                         type: string
 *                       usageCount:
 *                         type: integer
 *                       relevanceScore:
 *                         type: number
 *                       canEdit:
 *                         type: boolean
 *                 message:
 *                   type: string
 *                   example: "Tag search completed successfully"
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
// Search tags (requires authentication)  
router.get('/search', authMiddleware, tagController.searchTags);

/**
 * @swagger
 * /api/tags/suggestions:
 *   get:
 *     tags: [Tag Management]
 *     summary: Get tag suggestions
 *     description: Get intelligent tag suggestions for content creation and tag management
 *     security:
 *       - BearerAuth: []
 *     parameters:
 *       - $ref: '#/components/parameters/OrganizationId'
 *       - in: query
 *         name: query
 *         schema:
 *           type: string
 *         description: Partial query for suggestions
 *         example: "web"
 *       - in: query
 *         name: limit
 *         schema:
 *           type: integer
 *           minimum: 1
 *           maximum: 20
 *           default: 10
 *         description: Maximum number of suggestions
 *       - in: query
 *         name: context
 *         schema:
 *           type: string
 *           enum:
 *             - blog
 *             - category
 *             - general
 *         description: Context for suggestions
 *     responses:
 *       200:
 *         description: Tag suggestions retrieved successfully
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
 *                     type: object
 *                     properties:
 *                       id:
 *                         type: string
 *                       name:
 *                         type: string
 *                       slug:
 *                         type: string
 *                       color:
 *                         type: string
 *                       usageCount:
 *                         type: integer
 *                       isTrending:
 *                         type: boolean
 *                       relevanceScore:
 *                         type: number
 *                 message:
 *                   type: string
 *                   example: "Tag suggestions retrieved successfully"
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
// Get tag suggestions (requires authentication)
router.get('/suggestions', authMiddleware, tagController.getTagSuggestions);

/**
 * @swagger
 * /api/tags/stats:
 *   get:
 *     tags: [Tag Management]
 *     summary: Get tag statistics
 *     description: Retrieve comprehensive tag usage statistics and analytics. Requires Content Manager level access.
 *     security:
 *       - BearerAuth: []
 *     parameters:
 *       - $ref: '#/components/parameters/OrganizationId'
 *       - in: query
 *         name: timeframe
 *         schema:
 *           type: string
 *           enum:
 *             - 7d
 *             - 30d
 *             - 90d
 *             - 1y
 *             - all
 *           default: 30d
 *         description: Statistics timeframe
 *       - in: query
 *         name: top
 *         schema:
 *           type: integer
 *           minimum: 5
 *           maximum: 100
 *           default: 20
 *         description: Number of top tags to include
 *     responses:
 *       200:
 *         description: Tag statistics retrieved successfully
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
 *                         totalTags:
 *                           type: integer
 *                           example: 156
 *                         activeTags:
 *                           type: integer
 *                           example: 142
 *                         trendingTags:
 *                           type: integer
 *                           example: 12
 *                         averageUsage:
 *                           type: number
 *                           example: 8.5
 *                     topTags:
 *                       type: array
 *                       items:
 *                         type: object
 *                         properties:
 *                           id:
 *                             type: string
 *                           name:
 *                             type: string
 *                           usageCount:
 *                             type: integer
 *                           growthRate:
 *                             type: number
 *                     trends:
 *                       type: object
 *                       properties:
 *                         newTags:
 *                           type: integer
 *                         growingTags:
 *                           type: integer
 *                         decliningTags:
 *                           type: integer
 *                 message:
 *                   type: string
 *                   example: "Tag statistics retrieved successfully"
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
// Get tag statistics (requires Content Manager level)
router.get('/stats', authMiddleware, requireContentManager, tagController.getTagStatistics);

/**
 * @swagger
 * /api/tags/find-or-create:
 *   post:
 *     tags: [Tag Management]
 *     summary: Find or create tag
 *     description: Find existing tag by name or create new one if not found. Useful for dynamic tag creation during content editing.
 *     security:
 *       - BearerAuth: []
 *     parameters:
 *       - $ref: '#/components/parameters/OrganizationId'
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [name]
 *             properties:
 *               name:
 *                 type: string
 *                 minLength: 1
 *                 maxLength: 50
 *                 example: "Vue.js"
 *               description:
 *                 type: string
 *                 maxLength: 200
 *                 example: "Vue.js framework and ecosystem"
 *               color:
 *                 type: string
 *                 pattern: "^#[0-9A-Fa-f]{6}$"
 *                 example: "#4FC08D"
 *                 description: "Color for new tag (ignored if tag exists)"
 *     responses:
 *       200:
 *         description: Existing tag found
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
 *                     tag:
 *                       type: object
 *                       properties:
 *                         id:
 *                           type: string
 *                         name:
 *                           type: string
 *                         slug:
 *                           type: string
 *                         usageCount:
 *                           type: integer
 *                     wasCreated:
 *                       type: boolean
 *                       example: false
 *                 message:
 *                   type: string
 *                   example: "Tag found successfully"
 *       201:
 *         description: New tag created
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
 *                     tag:
 *                       type: object
 *                       properties:
 *                         id:
 *                           type: string
 *                         name:
 *                           type: string
 *                         slug:
 *                           type: string
 *                         usageCount:
 *                           type: integer
 *                           example: 0
 *                     wasCreated:
 *                       type: boolean
 *                       example: true
 *                 message:
 *                   type: string
 *                   example: "Tag created successfully"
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
 *         description: Forbidden - Requires Member level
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
// Find or create tag (requires Member level)
router.post('/find-or-create', authMiddleware, requireMember, tagController.findOrCreateTag);

/**
 * @swagger
 * /api/tags/blog/{blogId}:
 *   get:
 *     tags: [Tag Management]
 *     summary: Get tags by blog ID
 *     description: Retrieve all tags associated with a specific blog post
 *     security:
 *       - BearerAuth: []
 *     parameters:
 *       - in: path
 *         name: blogId
 *         required: true
 *         schema:
 *           type: string
 *         description: Blog ID
 *         example: "123e4567-e89b-12d3-a456-426614174000"
 *     responses:
 *       200:
 *         description: Blog tags retrieved successfully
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
 *                     blogId:
 *                       type: string
 *                     tags:
 *                       type: array
 *                       items:
 *                         type: object
 *                         properties:
 *                           id:
 *                             type: string
 *                           name:
 *                             type: string
 *                           slug:
 *                             type: string
 *                           color:
 *                             type: string
 *                           usageCount:
 *                             type: integer
 *                     tagCount:
 *                       type: integer
 *                       example: 3
 *                 message:
 *                   type: string
 *                   example: "Blog tags retrieved successfully"
 *       404:
 *         description: Blog not found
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
// Get tags by blog ID (requires authentication)
router.get('/blog/:blogId', authMiddleware, tagController.getTagsByBlogId);

/**
 * @swagger
 * /api/tags/assign:
 *   post:
 *     tags: [Tag Management]
 *     summary: Assign tags to blog
 *     description: Assign existing tags to a blog post. Replaces current tag assignments.
 *     security:
 *       - BearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [blogId, tagIds]
 *             properties:
 *               blogId:
 *                 type: string
 *                 description: Target blog ID
 *                 example: "123e4567-e89b-12d3-a456-426614174000"
 *               tagIds:
 *                 type: array
 *                 items:
 *                   type: string
 *                 description: Array of tag IDs to assign
 *                 example: ["tag1-uuid", "tag2-uuid", "tag3-uuid"]
 *               replace:
 *                 type: boolean
 *                 default: true
 *                 description: Replace existing tags (true) or add to existing (false)
 *     responses:
 *       200:
 *         description: Tags assigned successfully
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
 *                     blogId:
 *                       type: string
 *                     assignedTags:
 *                       type: array
 *                       items:
 *                         type: object
 *                         properties:
 *                           id:
 *                             type: string
 *                           name:
 *                             type: string
 *                     assignedCount:
 *                       type: integer
 *                       example: 3
 *                     previousCount:
 *                       type: integer
 *                       example: 1
 *                 message:
 *                   type: string
 *                   example: "Tags assigned to blog successfully"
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
 *         description: Forbidden - Requires Member level
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 *       404:
 *         description: Blog or tags not found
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
// Assign tags to blog (requires Member level)
router.post('/assign', authMiddleware, requireMember, tagController.assignTagsToBlog);

/**
 * @swagger
 * /api/tags/create-and-assign:
 *   post:
 *     tags: [Tag Management]
 *     summary: Create and assign tags to blog
 *     description: Create new tags if they don't exist and assign them to a blog post in one operation
 *     security:
 *       - BearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [blogId, tags]
 *             properties:
 *               blogId:
 *                 type: string
 *                 description: Target blog ID
 *                 example: "123e4567-e89b-12d3-a456-426614174000"
 *               tags:
 *                 type: array
 *                 items:
 *                   type: object
 *                   properties:
 *                     name:
 *                       type: string
 *                       example: "Node.js"
 *                     color:
 *                       type: string
 *                       example: "#339933"
 *                     description:
 *                       type: string
 *                       example: "Node.js runtime and ecosystem"
 *                 description: Array of tag data (will find existing or create new)
 *               replace:
 *                 type: boolean
 *                 default: true
 *                 description: Replace existing tags (true) or add to existing (false)
 *           examples:
 *             simple_tags:
 *               summary: Simple tag names
 *               value:
 *                 blogId: "123e4567-e89b-12d3-a456-426614174000"
 *                 tags:
 *                   - name: "React"
 *                   - name: "TypeScript"
 *                   - name: "Frontend"
 *             detailed_tags:
 *               summary: Detailed tag data
 *               value:
 *                 blogId: "123e4567-e89b-12d3-a456-426614174000"
 *                 tags:
 *                   - name: "GraphQL"
 *                     color: "#E10098"
 *                     description: "GraphQL query language and ecosystem"
 *                   - name: "Apollo"
 *                     color: "#311C87"
 *     responses:
 *       200:
 *         description: Tags created/found and assigned successfully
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
 *                     blogId:
 *                       type: string
 *                     assignedTags:
 *                       type: array
 *                       items:
 *                         type: object
 *                         properties:
 *                           id:
 *                             type: string
 *                           name:
 *                             type: string
 *                           wasCreated:
 *                             type: boolean
 *                     summary:
 *                       type: object
 *                       properties:
 *                         totalAssigned:
 *                           type: integer
 *                           example: 3
 *                         newlyCreated:
 *                           type: integer
 *                           example: 1
 *                         existing:
 *                           type: integer
 *                           example: 2
 *                 message:
 *                   type: string
 *                   example: "Tags created and assigned successfully"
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
 *         description: Forbidden - Requires Member level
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
// Create and assign tags to blog (requires Member level)
router.post('/create-and-assign', authMiddleware, requireMember, tagController.createAndAssignTags);

/**
 * @swagger
 * /api/tags/{id}:
 *   get:
 *     tags: [Tag Management]
 *     summary: Get tag by ID
 *     description: Retrieve a specific tag by its ID with detailed information
 *     security:
 *       - BearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         description: Tag ID
 *         example: "123e4567-e89b-12d3-a456-426614174000"
 *     responses:
 *       200:
 *         description: Tag retrieved successfully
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
 *                     id:
 *                       type: string
 *                     name:
 *                       type: string
 *                     slug:
 *                       type: string
 *                     description:
 *                       type: string
 *                     color:
 *                       type: string
 *                     usageCount:
 *                       type: integer
 *                     isTrending:
 *                       type: boolean
 *                     isActive:
 *                       type: boolean
 *                     createdAt:
 *                       type: string
 *                       format: date-time
 *                     updatedAt:
 *                       type: string
 *                       format: date-time
 *                     canEdit:
 *                       type: boolean
 *                     canDelete:
 *                       type: boolean
 *                 message:
 *                   type: string
 *                   example: "Tag retrieved successfully"
 *       404:
 *         description: Tag not found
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
 *   put:
 *     tags: [Tag Management]
 *     summary: Update tag
 *     description: Update an existing tag. User must be the creator or have sufficient permissions. Member level access required.
 *     security:
 *       - BearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         description: Tag ID to update
 *         example: "123e4567-e89b-12d3-a456-426614174000"
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               name:
 *                 type: string
 *                 minLength: 1
 *                 maxLength: 50
 *                 example: "Updated JavaScript"
 *               description:
 *                 type: string
 *                 maxLength: 200
 *                 example: "Updated description for JavaScript programming"
 *               color:
 *                 type: string
 *                 pattern: "^#[0-9A-Fa-f]{6}$"
 *                 example: "#F7DF1E"
 *                 description: "Hex color code for tag display"
 *               isActive:
 *                 type: boolean
 *                 description: "Tag active status (Content Manager+ only)"
 *           examples:
 *             basic_update:
 *               summary: Basic tag update
 *               value:
 *                 name: "React.js"
 *                 description: "React JavaScript library for building user interfaces"
 *             color_update:
 *               summary: Update color
 *               value:
 *                 color: "#61DAFB"
 *     responses:
 *       200:
 *         description: Tag updated successfully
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
 *                     id:
 *                       type: string
 *                     name:
 *                       type: string
 *                     slug:
 *                       type: string
 *                     description:
 *                       type: string
 *                     color:
 *                       type: string
 *                     usageCount:
 *                       type: integer
 *                     isActive:
 *                       type: boolean
 *                     updatedAt:
 *                       type: string
 *                       format: date-time
 *                 message:
 *                   type: string
 *                   example: "Tag updated successfully"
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
 *         description: Forbidden - Not tag creator or insufficient permissions
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 *       404:
 *         description: Tag not found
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
 *     tags: [Tag Management]
 *     summary: Delete tag
 *     description: Delete a tag permanently. All tag-blog associations will be removed. Requires Content Manager level access.
 *     security:
 *       - BearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         description: Tag ID to delete
 *         example: "123e4567-e89b-12d3-a456-426614174000"
 *       - in: query
 *         name: force
 *         schema:
 *           type: boolean
 *           default: false
 *         description: Force delete even if tag is in use
 *     responses:
 *       200:
 *         description: Tag deleted successfully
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
 *                     deletedTagId:
 *                       type: string
 *                       example: "123e4567-e89b-12d3-a456-426614174000"
 *                     deletedAt:
 *                       type: string
 *                       format: date-time
 *                     previousUsageCount:
 *                       type: integer
 *                       example: 5
 *                     affectedBlogs:
 *                       type: integer
 *                       example: 5
 *                 message:
 *                   type: string
 *                   example: "Tag deleted successfully"
 *       400:
 *         description: Cannot delete tag in use (unless force=true)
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
 *         description: Tag not found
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
// Get tag by ID (requires authentication)
router.get('/:id', authMiddleware, tagController.getTagById);

/**
 * @swagger
 * /api/tags/slug/{slug}:
 *   get:
 *     tags: [Tag Management]
 *     summary: Get tag by slug
 *     description: Retrieve a specific tag by its slug identifier with detailed information
 *     security:
 *       - BearerAuth: []
 *     parameters:
 *       - in: path
 *         name: slug
 *         required: true
 *         schema:
 *           type: string
 *         description: Tag slug identifier
 *         example: "javascript"
 *     responses:
 *       200:
 *         description: Tag retrieved successfully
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
 *                     id:
 *                       type: string
 *                     name:
 *                       type: string
 *                     slug:
 *                       type: string
 *                     description:
 *                       type: string
 *                     color:
 *                       type: string
 *                     usageCount:
 *                       type: integer
 *                     isTrending:
 *                       type: boolean
 *                     isActive:
 *                       type: boolean
 *                     createdAt:
 *                       type: string
 *                       format: date-time
 *                     canEdit:
 *                       type: boolean
 *                     canDelete:
 *                       type: boolean
 *                 message:
 *                   type: string
 *                   example: "Tag retrieved successfully"
 *       404:
 *         description: Tag not found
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
// Get tag by slug (requires authentication)
router.get('/slug/:slug', authMiddleware, tagController.getTagBySlug);

// Update tag (requires Member level - ownership checked in controller)
router.put('/:id', authMiddleware, requireMember, tagController.updateTag);

// Delete tag (requires Content Manager level)
router.delete('/:id', authMiddleware, requireContentManager, tagController.deleteTag);

// =============================================
// TAG ACTION ROUTES
// =============================================

// Toggle trending status (requires Org Admin level)
router.post('/:id/toggle-trending', authMiddleware, requireOrgAdmin, tagController.toggleTrendingStatus);

// Merge tags (requires Content Manager level)
router.post('/merge', authMiddleware, requireContentManager, tagController.mergeTags);

// =============================================
// MAINTENANCE ROUTES (Admin only)
// =============================================

// Update tag usage counts (requires Org Admin level)
router.post('/update-usage-counts', authMiddleware, requireOrgAdmin, tagController.updateUsageCounts);

// Update trending status (requires Org Admin level)
router.post('/update-trending', authMiddleware, requireOrgAdmin, tagController.updateTrendingStatus);

// Delete unused tags (requires Org Admin level)
router.delete('/unused', authMiddleware, requireOrgAdmin, tagController.deleteUnusedTags);

export default router;