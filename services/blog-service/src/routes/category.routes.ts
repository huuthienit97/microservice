import { Router } from 'express';
import { CategoryController } from '../controllers/category.controller';
import CategoryService from '../services/category.service';
import CategoryRepository from '../repositories/category.repository';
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
const categoryRepository = new CategoryRepository(prisma);
const categoryService = new CategoryService(categoryRepository);
const categoryController = new CategoryController(categoryService);

// =============================================
// PUBLIC ROUTES (No authentication required)
// =============================================

/**
 * @swagger
 * tags:
 *   name: Public Categories
 *   description: Public category endpoints (no authentication required)
 */

/**
 * @swagger
 * /api/categories/public/tree:
 *   get:
 *     tags: [Public Categories]
 *     summary: Get public category tree
 *     description: Retrieve hierarchical category structure for public use. Returns nested categories with blog counts.
 *     responses:
 *       200:
 *         description: Category tree retrieved successfully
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
 *                         example: "Technology"
 *                       slug:
 *                         type: string
 *                         example: "technology"
 *                       description:
 *                         type: string
 *                       color:
 *                         type: string
 *                         example: "#3B82F6"
 *                       blogCount:
 *                         type: integer
 *                         example: 25
 *                       children:
 *                         type: array
 *                         items:
 *                           type: object
 *                 message:
 *                   type: string
 *                   example: "Category tree retrieved successfully"
 *       500:
 *         description: Internal server error
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 */
router.get('/public/tree', categoryController.getPublicCategoryTree);

/**
 * @swagger
 * /api/categories/public/popular:
 *   get:
 *     tags: [Public Categories]
 *     summary: Get popular categories
 *     description: Retrieve most popular categories based on blog count and recent activity
 *     parameters:
 *       - in: query
 *         name: limit
 *         schema:
 *           type: integer
 *           minimum: 1
 *           maximum: 20
 *           default: 10
 *         description: Number of popular categories to return
 *     responses:
 *       200:
 *         description: Popular categories retrieved successfully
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
 *                       blogCount:
 *                         type: integer
 *                       color:
 *                         type: string
 *                 message:
 *                   type: string
 *                   example: "Popular categories retrieved successfully"
 *       500:
 *         description: Internal server error
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 */
router.get('/public/popular', categoryController.getPublicPopularCategories);

/**
 * @swagger
 * /api/categories/public/slug/{slug}:
 *   get:
 *     tags: [Public Categories]
 *     summary: Get category by slug
 *     description: Retrieve category information by slug for public access
 *     parameters:
 *       - in: path
 *         name: slug
 *         required: true
 *         schema:
 *           type: string
 *         description: Category slug identifier
 *         example: "web-development"
 *     responses:
 *       200:
 *         description: Category found and retrieved successfully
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
 *                     blogCount:
 *                       type: integer
 *                     isActive:
 *                       type: boolean
 *                 message:
 *                   type: string
 *                   example: "Category retrieved successfully"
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
router.get('/public/slug/:slug', categoryController.getPublicCategoryBySlug);

// =============================================
// AUTHENTICATED ROUTES (Authentication required)
// =============================================

/**
 * @swagger
 * tags:
 *   name: Category Management
 *   description: Category management endpoints (authentication required)
 */

/**
 * @swagger
 * /api/categories:
 *   post:
 *     tags: [Category Management]
 *     summary: Create new category
 *     description: Create a new category. Requires Member level access (Level 20+). Supports hierarchical categories with parent-child relationships.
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
 *                 maxLength: 100
 *                 example: "Web Development"
 *               description:
 *                 type: string
 *                 maxLength: 500
 *                 example: "Articles about web development technologies and practices"
 *               parentId:
 *                 type: string
 *                 format: uuid
 *                 description: "Parent category ID for hierarchical structure"
 *               color:
 *                 type: string
 *                 pattern: "^#[0-9A-Fa-f]{6}$"
 *                 example: "#3B82F6"
 *                 description: "Hex color code for category display"
 *               icon:
 *                 type: string
 *                 example: "code"
 *                 description: "Icon identifier for category display"
 *               sortOrder:
 *                 type: integer
 *                 minimum: 0
 *                 example: 1
 *                 description: "Sort order within parent category"
 *           examples:
 *             root_category:
 *               summary: Root category
 *               value:
 *                 name: "Technology"
 *                 description: "All technology-related articles"
 *                 color: "#3B82F6"
 *                 icon: "laptop"
 *             child_category:
 *               summary: Child category
 *               value:
 *                 name: "Frontend Development"
 *                 description: "Frontend frameworks and libraries"
 *                 parentId: "123e4567-e89b-12d3-a456-426614174000"
 *                 color: "#10B981"
 *                 icon: "browser"
 *     responses:
 *       201:
 *         description: Category created successfully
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
 *                     parentId:
 *                       type: string
 *                     color:
 *                       type: string
 *                     icon:
 *                       type: string
 *                     sortOrder:
 *                       type: integer
 *                     blogCount:
 *                       type: integer
 *                     isActive:
 *                       type: boolean
 *                 message:
 *                   type: string
 *                   example: "Category created successfully"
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
 *         description: Forbidden - Insufficient permissions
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
router.post('/', authMiddleware, requireMember, categoryController.createCategory);

/**
 * @swagger
 * /api/categories:
 *   get:
 *     tags: [Category Management]
 *     summary: Get categories with filters
 *     description: Retrieve categories based on user permissions and filters. Supports hierarchy navigation and search.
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
 *         description: Number of categories per page
 *       - in: query
 *         name: parentId
 *         schema:
 *           type: string
 *         description: Filter by parent category ID (null for root categories)
 *       - in: query
 *         name: search
 *         schema:
 *           type: string
 *         description: Search in category name and description
 *       - in: query
 *         name: isActive
 *         schema:
 *           type: boolean
 *         description: Filter by active status
 *       - in: query
 *         name: sort
 *         schema:
 *           type: string
 *           enum: [name, blogCount, createdAt, sortOrder]
 *           default: sortOrder
 *         description: Sort order for results
 *     responses:
 *       200:
 *         description: Categories retrieved successfully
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
 *                     categories:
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
 *                           blogCount:
 *                             type: integer
 *                           isActive:
 *                             type: boolean
 *                           children:
 *                             type: array
 *                     pagination:
 *                       $ref: '#/components/schemas/Pagination'
 *                 message:
 *                   type: string
 *                   example: "Categories retrieved successfully"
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
router.get('/', authMiddleware, categoryController.getCategories);

// Get category tree (requires authentication)
router.get('/tree', authMiddleware, categoryController.getCategoryTree);

// Get root categories (requires authentication)
router.get('/roots', authMiddleware, categoryController.getRootCategories);

// Get popular categories (requires authentication)
router.get('/popular', authMiddleware, categoryController.getPopularCategories);

/**
 * @swagger
 * /api/categories/search:
 *   get:
 *     tags: [Category Management]
 *     summary: Search categories (authenticated)
 *     description: Advanced category search with filtering and autocomplete capabilities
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
 *         example: "technology"
 *       - in: query
 *         name: level
 *         schema:
 *           type: integer
 *           minimum: 0
 *           maximum: 10
 *         description: Category level to search in
 *       - in: query
 *         name: parentId
 *         schema:
 *           type: string
 *         description: Search within specific parent category
 *       - in: query
 *         name: limit
 *         schema:
 *           type: integer
 *           minimum: 1
 *           maximum: 50
 *           default: 20
 *         description: Maximum number of results
 *     responses:
 *       200:
 *         description: Category search completed successfully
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
 *                       level:
 *                         type: integer
 *                       blogCount:
 *                         type: integer
 *                       path:
 *                         type: string
 *                       parentName:
 *                         type: string
 *                       canEdit:
 *                         type: boolean
 *                 message:
 *                   type: string
 *                   example: "Category search completed successfully"
 *       400:
 *         description: Invalid search parameters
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
// Search categories (requires authentication)
router.get('/search', authMiddleware, categoryController.searchCategories);

/**
 * @swagger
 * /api/categories/stats:
 *   get:
 *     tags: [Category Management]
 *     summary: Get category statistics
 *     description: Retrieve comprehensive category usage statistics and analytics. Requires Content Manager level access.
 *     security:
 *       - BearerAuth: []
 *     parameters:
 *       - $ref: '#/components/parameters/OrganizationId'
 *       - in: query
 *         name: depth
 *         schema:
 *           type: integer
 *           minimum: 1
 *           maximum: 10
 *           default: 3
 *         description: Maximum depth for hierarchical stats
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
 *     responses:
 *       200:
 *         description: Category statistics retrieved successfully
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
 *                         totalCategories:
 *                           type: integer
 *                           example: 48
 *                         activeCategories:
 *                           type: integer
 *                           example: 42
 *                         rootCategories:
 *                           type: integer
 *                           example: 8
 *                         maxDepth:
 *                           type: integer
 *                           example: 4
 *                         totalBlogs:
 *                           type: integer
 *                           example: 156
 *                     topCategories:
 *                       type: array
 *                       items:
 *                         type: object
 *                         properties:
 *                           id:
 *                             type: string
 *                           name:
 *                             type: string
 *                           path:
 *                             type: string
 *                           blogCount:
 *                             type: integer
 *                           growthRate:
 *                             type: number
 *                     hierarchy:
 *                       type: object
 *                       properties:
 *                         depthDistribution:
 *                           type: array
 *                           items:
 *                             type: object
 *                             properties:
 *                               level:
 *                                 type: integer
 *                               count:
 *                                 type: integer
 *                 message:
 *                   type: string
 *                   example: "Category statistics retrieved successfully"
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
// Get category statistics (requires Content Manager level)
router.get('/stats', authMiddleware, requireContentManager, categoryController.getCategoryStatistics);

/**
 * @swagger
 * /api/categories/{id}:
 *   get:
 *     tags: [Category Management]
 *     summary: Get category by ID
 *     description: Retrieve a specific category by its ID with detailed information and hierarchy context
 *     security:
 *       - BearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         description: Category ID
 *         example: "123e4567-e89b-12d3-a456-426614174000"
 *       - in: query
 *         name: includeChildren
 *         schema:
 *           type: boolean
 *           default: false
 *         description: Include child categories in response
 *       - in: query
 *         name: includeBreadcrumbs
 *         schema:
 *           type: boolean
 *           default: false
 *         description: Include breadcrumb path in response
 *     responses:
 *       200:
 *         description: Category retrieved successfully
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
 *                     level:
 *                       type: integer
 *                     path:
 *                       type: string
 *                     blogCount:
 *                       type: integer
 *                     isActive:
 *                       type: boolean
 *                     color:
 *                       type: string
 *                     icon:
 *                       type: string
 *                     sortOrder:
 *                       type: integer
 *                     createdAt:
 *                       type: string
 *                       format: date-time
 *                     updatedAt:
 *                       type: string
 *                       format: date-time
 *                     children:
 *                       type: array
 *                       items:
 *                         type: object
 *                         description: "Child categories (if includeChildren=true)"
 *                     breadcrumbs:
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
 *                       description: "Breadcrumb path (if includeBreadcrumbs=true)"
 *                     canEdit:
 *                       type: boolean
 *                     canDelete:
 *                       type: boolean
 *                 message:
 *                   type: string
 *                   example: "Category retrieved successfully"
 *       404:
 *         description: Category not found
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
 *     tags: [Category Management]
 *     summary: Update category
 *     description: Update an existing category. User must be the creator or have sufficient permissions. Member level access required.
 *     security:
 *       - BearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         description: Category ID to update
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
 *                 maxLength: 100
 *                 example: "Updated Web Development"  
 *               description:
 *                 type: string
 *                 maxLength: 500
 *                 example: "Updated description for web development category"
 *               parentId:
 *                 type: string
 *                 format: uuid
 *                 description: "Parent category ID (null for root level)"
 *               color:
 *                 type: string
 *                 pattern: "^#[0-9A-Fa-f]{6}$"
 *                 example: "#10B981"
 *               icon:
 *                 type: string
 *                 example: "globe"
 *               sortOrder:
 *                 type: integer
 *                 minimum: 0
 *                 example: 2
 *               isActive:
 *                 type: boolean
 *                 description: "Category active status (Content Manager+ only)"
 *           examples:
 *             basic_update:
 *               summary: Basic category update
 *               value:
 *                 name: "Frontend Development"
 *                 description: "Modern frontend development practices and frameworks"
 *             move_category:
 *               summary: Move to different parent
 *               value:
 *                 parentId: "456e7890-e89b-12d3-a456-426614174000"
 *                 sortOrder: 1
 *     responses:
 *       200:
 *         description: Category updated successfully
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
 *                     level:
 *                       type: integer
 *                     path:
 *                       type: string
 *                     updatedAt:
 *                       type: string
 *                       format: date-time
 *                 message:
 *                   type: string
 *                   example: "Category updated successfully"
 *       400:
 *         description: Invalid request data or circular reference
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
 *         description: Forbidden - Not category creator or insufficient permissions
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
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
 *   delete:
 *     tags: [Category Management]
 *     summary: Delete category
 *     description: Delete a category permanently. All child categories will be reassigned to parent. Blogs in this category will be moved to parent or uncategorized. Requires Content Manager level access.
 *     security:
 *       - BearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         description: Category ID to delete
 *         example: "123e4567-e89b-12d3-a456-426614174000"
 *       - in: query
 *         name: moveChildrenTo
 *         schema:
 *           type: string
 *         description: "Target parent ID for child categories (default: current parent)"
 *       - in: query
 *         name: moveBlogsTo
 *         schema:
 *           type: string  
 *         description: "Target category ID for blogs (default: parent or uncategorized)"
 *     responses:
 *       200:
 *         description: Category deleted successfully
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
 *                     deletedCategoryId:
 *                       type: string
 *                       example: "123e4567-e89b-12d3-a456-426614174000"
 *                     deletedAt:
 *                       type: string
 *                       format: date-time
 *                     movedChildren:
 *                       type: integer
 *                       example: 3
 *                     movedBlogs:
 *                       type: integer
 *                       example: 12
 *                     newParentId:
 *                       type: string
 *                       description: "Where children were moved to"
 *                 message:
 *                   type: string
 *                   example: "Category deleted successfully"
 *       400:
 *         description: Cannot delete root category or has dependencies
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
// Get category by ID (requires authentication)
router.get('/:id', authMiddleware, categoryController.getCategoryById);

/**
 * @swagger
 * /api/categories/slug/{slug}:
 *   get:
 *     tags: [Category Management]
 *     summary: Get category by slug
 *     description: Retrieve a specific category by its slug identifier with detailed information
 *     security:
 *       - BearerAuth: []
 *     parameters:
 *       - in: path
 *         name: slug
 *         required: true
 *         schema:
 *           type: string
 *         description: Category slug identifier
 *         example: "web-development"
 *     responses:
 *       200:
 *         description: Category retrieved successfully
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
 *                     level:
 *                       type: integer
 *                     path:
 *                       type: string
 *                     blogCount:
 *                       type: integer
 *                     isActive:
 *                       type: boolean
 *                     canEdit:
 *                       type: boolean
 *                 message:
 *                   type: string
 *                   example: "Category retrieved successfully"
 *       404:
 *         description: Category not found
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
// Get category by slug (requires authentication) 
router.get('/slug/:slug', authMiddleware, categoryController.getCategoryBySlug);

/**
 * @swagger
 * /api/categories/{id}/breadcrumbs:
 *   get:
 *     tags: [Category Management]
 *     summary: Get category breadcrumbs
 *     description: Retrieve the hierarchical path (breadcrumbs) for a specific category from root to current
 *     security:
 *       - BearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         description: Category ID
 *         example: "123e4567-e89b-12d3-a456-426614174000"
 *     responses:
 *       200:
 *         description: Category breadcrumbs retrieved successfully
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
 *                     categoryId:
 *                       type: string
 *                     breadcrumbs:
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
 *                           level:
 *                             type: integer
 *                           isActive:
 *                             type: boolean
 *                     pathString:
 *                       type: string
 *                       example: "Technology > Web Development > Frontend"
 *                       description: "Human-readable path string"
 *                     depth:
 *                       type: integer
 *                       example: 3
 *                       description: "Total depth of category hierarchy"
 *                 message:
 *                   type: string
 *                   example: "Category breadcrumbs retrieved successfully"
 *       404:
 *         description: Category not found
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
// Get category breadcrumbs (requires authentication)
router.get('/:id/breadcrumbs', authMiddleware, categoryController.getCategoryBreadcrumbs);

// Update category (requires Member level - ownership checked in controller)
router.put('/:id', authMiddleware, requireMember, categoryController.updateCategory);

// Delete category (requires Content Manager level)
router.delete('/:id', authMiddleware, requireContentManager, categoryController.deleteCategory);

// =============================================
// CATEGORY ACTION ROUTES
// =============================================

// Move category (requires Content Manager level)
router.post('/:id/move', authMiddleware, requireContentManager, categoryController.moveCategory);

// Reorder categories (requires Content Manager level)
router.post('/reorder', authMiddleware, requireContentManager, categoryController.reorderCategories);

// Toggle active status (requires Org Admin level)
router.post('/:id/toggle-active', authMiddleware, requireOrgAdmin, categoryController.toggleActiveStatus);

// Update blog count (requires Content Manager level - maintenance operation)
router.post('/:id/update-blog-count', authMiddleware, requireContentManager, categoryController.updateBlogCount);

export default router;