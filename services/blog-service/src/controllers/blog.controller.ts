import { Request, Response, NextFunction } from 'express';
import { BlogService, CreateBlogServiceData, BlogServiceFilters } from '../services/blog.service';
import { AppError } from '../utils/AppError';
import { validateBlogContent } from '../utils/blog.utils';
import { parseAndValidateDate } from '../utils/date.utils';

// Extend Request interface for authenticated requests
interface AuthenticatedRequest extends Request {
  user?: {
    id: string;
    email: string;
    firstName?: string;
    lastName?: string;
    role?: string;
    organizationId?: string;
    permissions?: {
      level: number;
      roles: string[];
      organizationId?: string;
    };
  };
}

export class BlogController {
  constructor(private blogService: BlogService) {}

  /**
   * Create a new blog post
   * POST /api/blogs
   */
  createBlog = async (req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> => {
    try {
      const userId = req.user?.id;
      if (!userId) {
        throw AppError.unauthorized('Authentication required');
      }

      const blogData: CreateBlogServiceData = req.body;

      // Validate content
      const validation = validateBlogContent(blogData.title, blogData.content, blogData.excerpt);
      if (!validation.isValid) {
        throw AppError.validation('Invalid blog content', validation.errors);
      }

      // Create blog
      const blog = await this.blogService.createBlog(blogData, userId);

      res.status(201).json({
        success: true,
        message: 'Blog created successfully',
        data: blog,
        warnings: validation.warnings.length > 0 ? validation.warnings : undefined
      });
    } catch (error) {
      next(error);
    }
  };

  /**
   * Get all blogs with filters and pagination
   * GET /api/blogs
   */
  getBlogs = async (req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> => {
    try {
      const userId = req.user?.id;
      // Normalize role: derive system roles from roles[] if missing
      const rolesArray = (req.user as any)?.roles || [];
      const permissionLevel = (req.user as any)?.permissionLevel;
      const userRole = req.user?.role 
        || (rolesArray.includes('Super Admin') ? 'SUPER_ADMIN' 
        : rolesArray.includes('Org Admin') ? 'ORG_ADMIN' 
        : permissionLevel >= 100 ? 'SUPER_ADMIN' 
        : permissionLevel >= 85 ? 'ORG_ADMIN' 
        : undefined);

      // Parse query parameters
      const filters: BlogServiceFilters = {
        page: parseInt(req.query.page as string) || 1,
        limit: parseInt(req.query.limit as string) || 10,
        ...(req.query.authorId && { authorId: req.query.authorId as string }),
        ...(req.query.organizationId && { organizationId: req.query.organizationId as string }),
        ...(req.query.categoryId && { categoryId: req.query.categoryId as string }),
        ...(req.query.status && { status: req.query.status as any }),
        ...(req.query.visibility && { visibility: req.query.visibility as any }),
        ...(req.query.isFeatured === 'true' && { isFeatured: true }),
        ...(req.query.isFeatured === 'false' && { isFeatured: false }),
        ...(req.query.isPinned === 'true' && { isPinned: true }),
        ...(req.query.isPinned === 'false' && { isPinned: false }),
        ...(req.query.search && { search: req.query.search as string }),
        ...(parseAndValidateDate(req.query.publishedAfter as string) && { 
          publishedAfter: parseAndValidateDate(req.query.publishedAfter as string)! 
        }),
        ...(parseAndValidateDate(req.query.publishedBefore as string) && { 
          publishedBefore: parseAndValidateDate(req.query.publishedBefore as string)! 
        })
      };

      const result = await this.blogService.getBlogs(filters, userId, userRole);

      res.json({
        success: true,
        message: 'Blogs retrieved successfully',
        data: result.data,
        meta: result.meta
      });
    } catch (error) {
      next(error);
    }
  };

  /**
   * Get published blogs (public endpoint)
   * GET /api/blogs/published
   */
  getPublishedBlogs = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const filters: BlogServiceFilters = {
        page: parseInt(req.query.page as string) || 1,
        limit: parseInt(req.query.limit as string) || 10,
        ...(req.query.categoryId && { categoryId: req.query.categoryId as string }),
        ...(req.query.search && { search: req.query.search as string }),
        ...(parseAndValidateDate(req.query.publishedAfter as string) && { 
          publishedAfter: parseAndValidateDate(req.query.publishedAfter as string)! 
        }),
        ...(parseAndValidateDate(req.query.publishedBefore as string) && { 
          publishedBefore: parseAndValidateDate(req.query.publishedBefore as string)! 
        })
      };

      const result = await this.blogService.getPublishedBlogs(filters);

      res.json({
        success: true,
        message: 'Published blogs retrieved successfully',
        data: result.data,
        meta: result.meta
      });
    } catch (error) {
      next(error);
    }
  };

  /**
   * Get featured blogs (public endpoint)
   * GET /api/blogs/featured
   */
  getFeaturedBlogs = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const filters: BlogServiceFilters = {
        page: parseInt(req.query.page as string) || 1,
        limit: parseInt(req.query.limit as string) || 6,
        categoryId: req.query.categoryId as string
      };

      const result = await this.blogService.getFeaturedBlogs(filters);

      res.json({
        success: true,
        message: 'Featured blogs retrieved successfully',
        data: result.data,
        meta: result.meta
      });
    } catch (error) {
      next(error);
    }
  };

  /**
   * Get blog by ID
   * GET /api/blogs/:id
   */
  getBlogById = async (req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> => {
    try {
      const blogId = req.params.id;
      if (!blogId) {
        throw AppError.badRequest('Blog ID is required');
      }

      const userId = req.user?.id;
      // Normalize role from multiple sources to support tokens without direct role mapping
      const rolesArray: string[] = (req.user as any)?.roles || [];
      const permissionLevel: number | undefined = (req.user as any)?.permissionLevel;
      const userRole = req.user?.role
        || (rolesArray.includes('Super Admin') || rolesArray.includes('SUPER_ADMIN')
            ? 'SUPER_ADMIN'
            : rolesArray.includes('Org Admin') || rolesArray.includes('ORG_ADMIN')
            ? 'ORG_ADMIN'
            : permissionLevel !== undefined && permissionLevel >= 100
            ? 'SUPER_ADMIN'
            : permissionLevel !== undefined && permissionLevel >= 85
            ? 'ORG_ADMIN'
            : undefined);

      const blog = await this.blogService.getBlogById(blogId, userId, userRole);

      if (!blog) {
        throw AppError.notFound('Blog not found');
      }

      res.json({
        success: true,
        message: 'Blog retrieved successfully',
        data: blog
      });
    } catch (error) {
      next(error);
    }
  };

  /**
   * Get blog by slug (public endpoint)
   * GET /api/blogs/slug/:slug
   */
  getBlogBySlug = async (req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> => {
    try {
      const slug = req.params.slug;
      if (!slug) {
        throw AppError.badRequest('Blog slug is required');
      }

      const userId = req.user?.id;
      const userRole = req.user?.role;

      const blog = await this.blogService.getBlogBySlug(slug, userId, userRole);

      if (!blog) {
        throw AppError.notFound('Blog not found');
      }

      res.json({
        success: true,
        message: 'Blog retrieved successfully',
        data: blog
      });
    } catch (error) {
      next(error);
    }
  };

  /**
   * Update blog
   * PUT /api/blogs/:id
   */
  updateBlog = async (req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> => {
    try {
      const blogId = req.params.id;
      if (!blogId) {
        throw AppError.badRequest('Blog ID is required');
      }

      const userId = req.user?.id;
      const userRole = req.user?.role;

      if (!userId) {
        throw AppError.unauthorized('Authentication required');
      }

      const updateData = req.body;

      // Validate content if provided
      if (updateData.title || updateData.content) {
        const validation = validateBlogContent(
          updateData.title || '',
          updateData.content || '',
          updateData.excerpt
        );
        if (!validation.isValid) {
          throw AppError.validation('Invalid blog content', validation.errors);
        }
      }

      const blog = await this.blogService.updateBlog(blogId, updateData, userId, userRole);

      if (!blog) {
        throw AppError.notFound('Blog not found');
      }

      res.json({
        success: true,
        message: 'Blog updated successfully',
        data: blog
      });
    } catch (error) {
      next(error);
    }
  };

  /**
   * Delete blog
   * DELETE /api/blogs/:id
   */
  deleteBlog = async (req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> => {
    try {
      const blogId = req.params.id;
      if (!blogId) {
        throw AppError.badRequest('Blog ID is required');
      }

      const userId = req.user?.id;
      const userRole = req.user?.role;
      const permanent = req.query.permanent === 'true';

      if (!userId) {
        throw AppError.unauthorized('Authentication required');
      }

      const success = await this.blogService.deleteBlog(blogId, userId, userRole, permanent);

      if (!success) {
        throw AppError.notFound('Blog not found');
      }

      res.json({
        success: true,
        message: permanent ? 'Blog permanently deleted' : 'Blog moved to trash'
      });
    } catch (error) {
      next(error);
    }
  };

  /**
   * Publish blog
   * POST /api/blogs/:id/publish
   */
  publishBlog = async (req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> => {
    try {
      const blogId = req.params.id;
      if (!blogId) {
        throw AppError.badRequest('Blog ID is required');
      }

      const userId = req.user?.id;
      const userRole = req.user?.role;

      if (!userId) {
        throw AppError.unauthorized('Authentication required');
      }

      const blog = await this.blogService.publishBlog(blogId, userId, userRole);

      if (!blog) {
        throw AppError.notFound('Blog not found');
      }

      res.json({
        success: true,
        message: 'Blog published successfully',
        data: blog
      });
    } catch (error) {
      next(error);
    }
  };

  /**
   * Unpublish blog
   * POST /api/blogs/:id/unpublish
   */
  unpublishBlog = async (req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> => {
    try {
      const blogId = req.params.id;
      if (!blogId) {
        throw AppError.badRequest('Blog ID is required');
      }

      const userId = req.user?.id;
      const userRole = req.user?.role;

      if (!userId) {
        throw AppError.unauthorized('Authentication required');
      }

      const blog = await this.blogService.unpublishBlog(blogId, userId, userRole);

      if (!blog) {
        throw AppError.notFound('Blog not found');
      }

      res.json({
        success: true,
        message: 'Blog unpublished successfully',
        data: blog
      });
    } catch (error) {
      next(error);
    }
  };

  /**
   * Schedule blog for publishing
   * POST /api/blogs/:id/schedule
   */
  scheduleBlog = async (req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> => {
    try {
      const blogId = req.params.id;
      if (!blogId) {
        throw AppError.badRequest('Blog ID is required');
      }

      const userId = req.user?.id;
      const userRole = req.user?.role;
      const { scheduledAt } = req.body;

      if (!userId) {
        throw AppError.unauthorized('Authentication required');
      }

      if (!scheduledAt) {
        throw AppError.badRequest('Scheduled date is required');
      }

      const scheduledDate = parseAndValidateDate(scheduledAt);
      if (!scheduledDate) {
        throw AppError.badRequest('Invalid scheduled date format');
      }

      const blog = await this.blogService.scheduleBlog(blogId, scheduledDate, userId, userRole);

      if (!blog) {
        throw AppError.notFound('Blog not found');
      }

      res.json({
        success: true,
        message: 'Blog scheduled successfully',
        data: blog
      });
    } catch (error) {
      next(error);
    }
  };

  /**
   * Toggle featured status
   * POST /api/blogs/:id/featured
   */
  toggleFeatured = async (req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> => {
    try {
      const blogId = req.params.id;
      if (!blogId) {
        throw AppError.badRequest('Blog ID is required');
      }

      const userId = req.user?.id;
      const userRole = req.user?.role;
      const { isFeatured } = req.body;

      if (!userId) {
        throw AppError.unauthorized('Authentication required');
      }

      if (typeof isFeatured !== 'boolean') {
        throw AppError.badRequest('isFeatured must be a boolean value');
      }

      const blog = await this.blogService.toggleFeatured(blogId, isFeatured, userId, userRole);

      if (!blog) {
        throw AppError.notFound('Blog not found');
      }

      res.json({
        success: true,
        message: `Blog ${isFeatured ? 'featured' : 'unfeatured'} successfully`,
        data: blog
      });
    } catch (error) {
      next(error);
    }
  };

  /**
   * Like a blog post
   * POST /api/blogs/:id/like
   */
  likeBlog = async (req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> => {
    try {
      const blogId = req.params.id;
      if (!blogId) {
        throw AppError.badRequest('Blog ID is required');
      }

      const userId = req.user?.id;
      if (!userId) {
        throw AppError.unauthorized('Authentication required');
      }

      const success = await this.blogService.likeBlog(blogId, userId);

      res.json({
        success: true,
        message: 'Blog liked successfully',
        data: { liked: true }
      });
    } catch (error) {
      next(error);
    }
  };

  /**
   * Unlike a blog post
   * DELETE /api/blogs/:id/like
   */
  unlikeBlog = async (req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> => {
    try {
      const blogId = req.params.id;
      if (!blogId) {
        throw AppError.badRequest('Blog ID is required');
      }

      const userId = req.user?.id;
      if (!userId) {
        throw AppError.unauthorized('Authentication required');
      }

      const success = await this.blogService.unlikeBlog(blogId, userId);

      res.json({
        success: true,
        message: 'Blog unliked successfully',
        data: { liked: false }
      });
    } catch (error) {
      next(error);
    }
  };

  /**
   * Check if user liked a blog
   * GET /api/blogs/:id/liked
   */
  checkLikeStatus = async (req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> => {
    try {
      const blogId = req.params.id;
      if (!blogId) {
        throw AppError.badRequest('Blog ID is required');
      }

      const userId = req.user?.id;
      if (!userId) {
        throw AppError.unauthorized('Authentication required');
      }

      const liked = await this.blogService.hasUserLikedBlog(blogId, userId);

      res.json({
        success: true,
        data: { liked }
      });
    } catch (error) {
      next(error);
    }
  };

  /**
   * Search blogs
   * GET /api/blogs/search
   */
  searchBlogs = async (req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> => {
    try {
      const query = req.query.q as string;
      const userId = req.user?.id;
      const userRole = req.user?.role;

      if (!query) {
        throw AppError.badRequest('Search query is required');
      }

      const filters: BlogServiceFilters = {
        page: parseInt(req.query.page as string) || 1,
        limit: parseInt(req.query.limit as string) || 10,
        categoryId: req.query.categoryId as string,
        status: req.query.status as any,
        visibility: req.query.visibility as any
      };

      const result = await this.blogService.searchBlogs(query, filters, userId, userRole);

      res.json({
        success: true,
        message: 'Search completed successfully',
        data: result.data,
        meta: result.meta,
        query
      });
    } catch (error) {
      next(error);
    }
  };

  /**
   * Get blog statistics
   * GET /api/blogs/stats
   */
  getBlogStats = async (req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> => {
    try {
      const userId = req.user?.id;
      const userRole = req.user?.role;
      const organizationId = req.query.organizationId as string;
      const authorId = req.query.authorId as string;

      // Check permissions for organization stats
      if (organizationId && userRole !== 'SUPER_ADMIN') {
        // TODO: Check if user is admin of the organization
      }

      // Check permissions for author stats
      if (authorId && authorId !== userId && userRole !== 'SUPER_ADMIN') {
        throw AppError.forbidden('Cannot access other user statistics');
      }

      const stats = await this.blogService.getBlogStats(organizationId, authorId);

      res.json({
        success: true,
        message: 'Blog statistics retrieved successfully',
        data: stats
      });
    } catch (error) {
      next(error);
    }
  };

  /**
   * Get user's own blogs
   * GET /api/blogs/my
   */
  getMyBlogs = async (req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> => {
    try {
      const userId = req.user?.id;
      if (!userId) {
        throw AppError.unauthorized('Authentication required');
      }

      const filters: BlogServiceFilters = {
        page: parseInt(req.query.page as string) || 1,
        limit: parseInt(req.query.limit as string) || 10,
        authorId: userId,
        status: req.query.status as any,
        search: req.query.search as string
      };

      const result = await this.blogService.getBlogs(filters, userId, req.user?.role);

      res.json({
        success: true,
        message: 'Your blogs retrieved successfully',
        data: result.data,
        meta: result.meta
      });
    } catch (error) {
      next(error);
    }
  };

  /**
   * Get blogs by category
   * GET /api/blogs/category/:categoryId
   */
  getBlogsByCategory = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const categoryId = req.params.categoryId;
      if (!categoryId) {
        throw AppError.badRequest('Category ID is required');
      }

      const filters: BlogServiceFilters = {
        page: parseInt(req.query.page as string) || 1,
        limit: parseInt(req.query.limit as string) || 10,
        categoryId,
        ...(req.query.search && { search: req.query.search as string })
      };

      const result = await this.blogService.getPublishedBlogs(filters);

      res.json({
        success: true,
        message: 'Category blogs retrieved successfully',
        data: result.data,
        meta: result.meta,
        categoryId
      });
    } catch (error) {
      next(error);
    }
  };

  /**
   * Get blogs by author (public)
   * GET /api/blogs/author/:authorId
   */
  getBlogsByAuthor = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const authorId = req.params.authorId;
      if (!authorId) {
        throw AppError.badRequest('Author ID is required');
      }

      const filters: BlogServiceFilters = {
        page: parseInt(req.query.page as string) || 1,
        limit: parseInt(req.query.limit as string) || 10,
        authorId,
        ...(req.query.search && { search: req.query.search as string })
      };

      const result = await this.blogService.getPublishedBlogs(filters);

      res.json({
        success: true,
        message: 'Author blogs retrieved successfully',
        data: result.data,
        meta: result.meta,
        authorId
      });
    } catch (error) {
      next(error);
    }
  };
}

export default BlogController;