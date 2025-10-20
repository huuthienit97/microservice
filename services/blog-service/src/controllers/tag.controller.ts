import { Request, Response, NextFunction } from 'express';
import { TagService, CreateTagServiceData, TagServiceFilters } from '../services/tag.service';
import { AppError } from '../utils/AppError';

// Extend Request interface for authenticated requests
interface AuthenticatedRequest extends Request {
  user?: {
    id: string;
    email: string;
    role?: string;
    organizationId?: string;
    permissions?: {
      level: number;
    };
  };
}

export class TagController {
  constructor(private tagService: TagService) {}

  /**
   * Create a new tag
   * POST /api/tags
   */
  createTag = async (req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> => {
    try {
      const userId = req.user?.id;
      if (!userId) {
        throw AppError.unauthorized('Authentication required');
      }

      const tagData: CreateTagServiceData = {
        ...req.body,
        organizationId: req.user?.organizationId || req.body.organizationId
      };

      const tag = await this.tagService.createTag(tagData, userId);

      res.status(201).json({
        success: true,
        message: 'Tag created successfully',
        data: tag
      });
    } catch (error) {
      next(error);
    }
  };

  /**
   * Get all tags with filters and pagination
   * GET /api/tags
   */
  getTags = async (req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> => {
    try {
      const organizationId = req.user?.organizationId;

      // Parse query parameters
      const filters: TagServiceFilters = {
        page: parseInt(req.query.page as string) || 1,
        limit: parseInt(req.query.limit as string) || 20,
        ...(req.query.isTrending !== undefined && { 
          isTrending: req.query.isTrending === 'true' 
        }),
        ...(req.query.minUsageCount !== undefined && { 
          minUsageCount: parseInt(req.query.minUsageCount as string) 
        }),
        ...(req.query.search && { search: req.query.search as string })
      };

      const result = await this.tagService.getTags(filters, organizationId);

      res.json({
        success: true,
        message: 'Tags retrieved successfully',
        data: result.data,
        meta: result.meta
      });
    } catch (error) {
      next(error);
    }
  };

  /**
   * Get trending tags
   * GET /api/tags/trending
   */
  getTrendingTags = async (req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> => {
    try {
      const organizationId = req.user?.organizationId;
      const limit = parseInt(req.query.limit as string) || 20;
      
      const tags = await this.tagService.getTrendingTags(organizationId, limit);

      res.json({
        success: true,
        message: 'Trending tags retrieved successfully',
        data: tags
      });
    } catch (error) {
      next(error);
    }
  };

  /**
   * Get popular tags
   * GET /api/tags/popular
   */
  getPopularTags = async (req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> => {
    try {
      const organizationId = req.user?.organizationId;
      const limit = parseInt(req.query.limit as string) || 20;
      
      const tags = await this.tagService.getPopularTags(organizationId, limit);

      res.json({
        success: true,
        message: 'Popular tags retrieved successfully',
        data: tags
      });
    } catch (error) {
      next(error);
    }
  };

  /**
   * Search tags
   * GET /api/tags/search
   */
  searchTags = async (req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> => {
    try {
      const query = req.query.q as string;
      const organizationId = req.user?.organizationId;
      const limit = parseInt(req.query.limit as string) || 50;

      if (!query) {
        throw AppError.badRequest('Search query is required');
      }

      const tags = await this.tagService.searchTags(query, organizationId, limit);

      res.json({
        success: true,
        message: 'Search completed successfully',
        data: tags,
        query
      });
    } catch (error) {
      next(error);
    }
  };

  /**
   * Get tag suggestions for autocomplete
   * GET /api/tags/suggestions
   */
  getTagSuggestions = async (req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> => {
    try {
      const input = req.query.input as string;
      const organizationId = req.user?.organizationId;
      const limit = parseInt(req.query.limit as string) || 10;

      const tags = await this.tagService.getTagSuggestions(input || '', organizationId, limit);

      res.json({
        success: true,
        message: 'Tag suggestions retrieved successfully',
        data: tags
      });
    } catch (error) {
      next(error);
    }
  };

  /**
   * Get tag by ID
   * GET /api/tags/:id
   */
  getTagById = async (req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> => {
    try {
      const tagId = req.params.id;
      if (!tagId) {
        throw AppError.badRequest('Tag ID is required');
      }

      const organizationId = req.user?.organizationId;
      const tag = await this.tagService.getTagById(tagId, organizationId);

      if (!tag) {
        throw AppError.notFound('Tag not found');
      }

      res.json({
        success: true,
        message: 'Tag retrieved successfully',
        data: tag
      });
    } catch (error) {
      next(error);
    }
  };

  /**
   * Get tag by slug
   * GET /api/tags/slug/:slug
   */
  getTagBySlug = async (req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> => {
    try {
      const slug = req.params.slug;
      if (!slug) {
        throw AppError.badRequest('Tag slug is required');
      }

      const organizationId = req.user?.organizationId;
      const tag = await this.tagService.getTagBySlug(slug, organizationId);

      if (!tag) {
        throw AppError.notFound('Tag not found');
      }

      res.json({
        success: true,
        message: 'Tag retrieved successfully',
        data: tag
      });
    } catch (error) {
      next(error);
    }
  };

  /**
   * Update tag
   * PUT /api/tags/:id
   */
  updateTag = async (req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> => {
    try {
      const tagId = req.params.id;
      if (!tagId) {
        throw AppError.badRequest('Tag ID is required');
      }

      const organizationId = req.user?.organizationId;
      const updateData = req.body;

      const tag = await this.tagService.updateTag(tagId, updateData, organizationId);

      if (!tag) {
        throw AppError.notFound('Tag not found');
      }

      res.json({
        success: true,
        message: 'Tag updated successfully',
        data: tag
      });
    } catch (error) {
      next(error);
    }
  };

  /**
   * Delete tag
   * DELETE /api/tags/:id
   */
  deleteTag = async (req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> => {
    try {
      const tagId = req.params.id;
      if (!tagId) {
        throw AppError.badRequest('Tag ID is required');
      }

      const organizationId = req.user?.organizationId;
      const success = await this.tagService.deleteTag(tagId, organizationId);

      if (!success) {
        throw AppError.notFound('Tag not found');
      }

      res.json({
        success: true,
        message: 'Tag deleted successfully'
      });
    } catch (error) {
      next(error);
    }
  };

  /**
   * Find or create tag
   * POST /api/tags/find-or-create
   */
  findOrCreateTag = async (req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { name } = req.body;
      const userId = req.user?.id;
      const organizationId = req.user?.organizationId;

      if (!name) {
        throw AppError.badRequest('Tag name is required');
      }

      const tag = await this.tagService.findOrCreateTag(name, organizationId, userId);

      res.json({
        success: true,
        message: 'Tag found or created successfully',
        data: tag
      });
    } catch (error) {
      next(error);
    }
  };

  /**
   * Get tags by blog ID
   * GET /api/tags/blog/:blogId
   */
  getTagsByBlogId = async (req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> => {
    try {
      const blogId = req.params.blogId;
      if (!blogId) {
        throw AppError.badRequest('Blog ID is required');
      }

      const tags = await this.tagService.getTagsByBlogId(blogId);

      res.json({
        success: true,
        message: 'Tags retrieved successfully',
        data: tags
      });
    } catch (error) {
      next(error);
    }
  };

  /**
   * Assign tags to blog
   * POST /api/tags/assign
   */
  assignTagsToBlog = async (req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { blogId, tagIds } = req.body;

      if (!blogId) {
        throw AppError.badRequest('Blog ID is required');
      }

      if (!Array.isArray(tagIds)) {
        throw AppError.badRequest('Tag IDs must be an array');
      }

      await this.tagService.assignTagsToBlog(blogId, tagIds);

      res.json({
        success: true,
        message: 'Tags assigned to blog successfully'
      });
    } catch (error) {
      next(error);
    }
  };

  /**
   * Create and assign tags to blog
   * POST /api/tags/create-and-assign
   */
  createAndAssignTags = async (req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { blogId, tagNames } = req.body;
      const userId = req.user?.id;
      const organizationId = req.user?.organizationId;

      if (!blogId) {
        throw AppError.badRequest('Blog ID is required');
      }

      if (!Array.isArray(tagNames)) {
        throw AppError.badRequest('Tag names must be an array');
      }

      const tags = await this.tagService.createAndAssignTagsToBlog(
        blogId,
        tagNames,
        organizationId,
        userId
      );

      res.json({
        success: true,
        message: 'Tags created and assigned successfully',
        data: tags
      });
    } catch (error) {
      next(error);
    }
  };

  /**
   * Toggle tag trending status
   * POST /api/tags/:id/toggle-trending
   */
  toggleTrendingStatus = async (req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> => {
    try {
      const tagId = req.params.id;
      if (!tagId) {
        throw AppError.badRequest('Tag ID is required');
      }

      const organizationId = req.user?.organizationId;
      const tag = await this.tagService.toggleTrendingStatus(tagId, organizationId);

      if (!tag) {
        throw AppError.notFound('Tag not found');
      }

      res.json({
        success: true,
        message: `Tag ${tag.isTrending ? 'marked as trending' : 'unmarked as trending'} successfully`,
        data: tag
      });
    } catch (error) {
      next(error);
    }
  };

  /**
   * Update tag usage counts (maintenance)
   * POST /api/tags/update-usage-counts
   */
  updateUsageCounts = async (req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> => {
    try {
      const organizationId = req.user?.organizationId;
      await this.tagService.updateTagUsageCounts(organizationId);

      res.json({
        success: true,
        message: 'Tag usage counts updated successfully'
      });
    } catch (error) {
      next(error);
    }
  };

  /**
   * Update trending status (maintenance)
   * POST /api/tags/update-trending
   */
  updateTrendingStatus = async (req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> => {
    try {
      await this.tagService.updateTrendingStatus();

      res.json({
        success: true,
        message: 'Trending status updated successfully'
      });
    } catch (error) {
      next(error);
    }
  };

  /**
   * Delete unused tags
   * DELETE /api/tags/unused
   */
  deleteUnusedTags = async (req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> => {
    try {
      const organizationId = req.user?.organizationId;
      const dryRun = req.query.dryRun === 'true';

      const result = await this.tagService.deleteUnusedTags(organizationId, dryRun);

      res.json({
        success: true,
        message: dryRun 
          ? `Found ${result.count} unused tags (dry run)`
          : `Deleted ${result.count} unused tags`,
        data: {
          count: result.count,
          deleted: result.deleted,
          tags: dryRun ? result.tags : undefined
        }
      });
    } catch (error) {
      next(error);
    }
  };

  /**
   * Merge tags
   * POST /api/tags/merge
   */
  mergeTags = async (req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { sourceTagId, targetTagId } = req.body;
      const organizationId = req.user?.organizationId;

      if (!sourceTagId || !targetTagId) {
        throw AppError.badRequest('Source and target tag IDs are required');
      }

      if (sourceTagId === targetTagId) {
        throw AppError.badRequest('Source and target tags must be different');
      }

      const tag = await this.tagService.mergeTags(sourceTagId, targetTagId, organizationId);

      res.json({
        success: true,
        message: 'Tags merged successfully',
        data: tag
      });
    } catch (error) {
      next(error);
    }
  };

  /**
   * Get tag statistics
   * GET /api/tags/stats
   */
  getTagStatistics = async (req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> => {
    try {
      const organizationId = req.user?.organizationId;
      const stats = await this.tagService.getTagStatistics(organizationId);

      res.json({
        success: true,
        message: 'Tag statistics retrieved successfully',
        data: stats
      });
    } catch (error) {
      next(error);
    }
  };

  // =============================================
  // PUBLIC ENDPOINTS (No authentication required)
  // =============================================

  /**
   * Get public trending tags
   * GET /api/tags/public/trending
   */
  getPublicTrendingTags = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const organizationId = req.query.organizationId as string;
      const limit = parseInt(req.query.limit as string) || 20;
      
      const tags = await this.tagService.getTrendingTags(organizationId, limit);

      res.json({
        success: true,
        message: 'Public trending tags retrieved successfully',
        data: tags
      });
    } catch (error) {
      next(error);
    }
  };

  /**
   * Get public popular tags
   * GET /api/tags/public/popular
   */
  getPublicPopularTags = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const organizationId = req.query.organizationId as string;
      const limit = parseInt(req.query.limit as string) || 20;
      
      const tags = await this.tagService.getPopularTags(organizationId, limit);

      res.json({
        success: true,
        message: 'Public popular tags retrieved successfully',
        data: tags
      });
    } catch (error) {
      next(error);
    }
  };

  /**
   * Get public tag by slug
   * GET /api/tags/public/slug/:slug
   */
  getPublicTagBySlug = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const slug = req.params.slug;
      if (!slug) {
        throw AppError.badRequest('Tag slug is required');
      }

      const organizationId = req.query.organizationId as string;
      const tag = await this.tagService.getTagBySlug(slug, organizationId);

      if (!tag) {
        throw AppError.notFound('Tag not found');
      }

      res.json({
        success: true,
        message: 'Tag retrieved successfully',
        data: tag
      });
    } catch (error) {
      next(error);
    }
  };

  /**
   * Search public tags
   * GET /api/tags/public/search
   */
  searchPublicTags = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const query = req.query.q as string;
      const organizationId = req.query.organizationId as string;
      const limit = parseInt(req.query.limit as string) || 30;

      if (!query) {
        throw AppError.badRequest('Search query is required');
      }

      const tags = await this.tagService.searchTags(query, organizationId, limit);

      res.json({
        success: true,
        message: 'Search completed successfully',
        data: tags,
        query
      });
    } catch (error) {
      next(error);
    }
  };
}

export default TagController;