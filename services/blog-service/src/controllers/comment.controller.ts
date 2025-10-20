import { Request, Response, NextFunction } from 'express';
import { CommentService, CreateCommentData, UpdateCommentData, CommentFilters, ModerationAction } from '../services/comment.service';
import { AppError } from '../utils/AppError';
import { CommentStatus } from '../../prisma/generated/client';

interface AuthenticatedRequest extends Request {
  user?: {
    id: string;
    email: string;
    firstName?: string;
    lastName?: string;
    role: string;
    permissions?: {
      level: number;
      roles: string[];
      organizationId?: string;
    };
    organizationId?: string;
  };
}

/**
 * Comment Controller
 * Handles HTTP requests for comment operations
 */
export class CommentController {
  constructor(private commentService: CommentService) {}

  /**
   * Create a new comment
   * POST /api/comments/blogs/:blogId
   */
  createComment = async (req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { blogId } = req.params;
      const { content, parentId } = req.body;

      if (!blogId) {
        throw AppError.badRequest('Blog ID is required');
      }

      if (!content || content.trim().length === 0) {
        throw AppError.badRequest('Comment content is required');
      }

      if (content.trim().length > 10000) {
        throw AppError.badRequest('Comment content too long (max 10,000 characters)');
      }

      const commentData: CreateCommentData = {
        blogId,
        authorId: req.user!.id,
        content: content.trim(),
        ...(parentId && { parentId }),
        ...(req.ip && { ipAddress: req.ip }),
        ...(req.headers['user-agent'] && { userAgent: req.headers['user-agent'] }),
      };

      const comment = await this.commentService.createComment(commentData);

      res.status(201).json({
        success: true,
        data: comment,
        message: 'Comment created successfully',
      });
    } catch (error) {
      next(error);
    }
  };

  /**
   * Get comments for a blog
   * GET /api/comments/blogs/:blogId
   */
  getBlogComments = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { blogId } = req.params;
      const {
        status,
        parentId,
        searchTerm,
        limit,
        offset,
        sortBy,
        sortOrder,
      } = req.query;

      if (!blogId) {
        throw AppError.badRequest('Blog ID is required');
      }

      const filters: CommentFilters = {
        blogId,
        ...(status && Object.values(CommentStatus).includes(status as CommentStatus) && {
          status: status as CommentStatus,
        }),
        ...(parentId !== undefined && { parentId: parentId === 'null' ? null : parentId as string }),
        ...(searchTerm && { searchTerm: searchTerm as string }),
        ...(limit && { limit: parseInt(limit as string) }),
        ...(offset && { offset: parseInt(offset as string) }),
        ...(sortBy && { sortBy: sortBy as 'createdAt' | 'likeCount' | 'replyCount' }),
        ...(sortOrder && { sortOrder: sortOrder as 'asc' | 'desc' }),
      };

      // Default to approved comments for public view
      if (!filters.status) {
        filters.status = CommentStatus.APPROVED;
      }

      const result = await this.commentService.getBlogComments(blogId, filters);

      res.json({
        success: true,
        data: result.comments,
        meta: {
          total: result.total,
          limit: filters.limit || 20,
          offset: filters.offset || 0,
        },
        message: 'Comments retrieved successfully',
      });
    } catch (error) {
      next(error);
    }
  };

  /**
   * Get a specific comment
   * GET /api/comments/:commentId
   */
  getComment = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { commentId } = req.params;

      if (!commentId) {
        throw AppError.badRequest('Comment ID is required');
      }

      const comment = await this.commentService.getCommentById(commentId);

      res.json({
        success: true,
        data: comment,
        message: 'Comment retrieved successfully',
      });
    } catch (error) {
      next(error);
    }
  };

  /**
   * Update a comment
   * PUT /api/comments/:commentId
   */
  updateComment = async (req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { commentId } = req.params;
      const { content } = req.body;

      if (!commentId) {
        throw AppError.badRequest('Comment ID is required');
      }

      if (!content || content.trim().length === 0) {
        throw AppError.badRequest('Comment content is required');
      }

      if (content.trim().length > 10000) {
        throw AppError.badRequest('Comment content too long (max 10,000 characters)');
      }

      const updateData: UpdateCommentData = {
        content: content.trim(),
      };

      const comment = await this.commentService.updateComment(
        commentId,
        updateData,
        req.user!.id
      );

      res.json({
        success: true,
        data: comment,
        message: 'Comment updated successfully',
      });
    } catch (error) {
      next(error);
    }
  };

  /**
   * Delete a comment
   * DELETE /api/comments/:commentId
   */
  deleteComment = async (req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { commentId } = req.params;

      if (!commentId) {
        throw AppError.badRequest('Comment ID is required');
      }

      await this.commentService.deleteComment(commentId, req.user!.id);

      res.json({
        success: true,
        message: 'Comment deleted successfully',
      });
    } catch (error) {
      next(error);
    }
  };

  /**
   * Moderate a comment (admin/moderator only)
   * PATCH /api/comments/:commentId/moderate
   */
  moderateComment = async (req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { commentId } = req.params;
      const { action, reason } = req.body;

      if (!commentId) {
        throw AppError.badRequest('Comment ID is required');
      }

      if (!action || !Object.values(ModerationAction).includes(action)) {
        throw AppError.badRequest('Valid moderation action is required');
      }

      // Check if user has moderation permissions
      const userLevel = req.user?.permissions?.level || 0;
      if (userLevel < 70) { // Content Manager level or higher
        throw AppError.forbidden('Insufficient permissions for comment moderation');
      }

      const comment = await this.commentService.moderateComment(
        commentId,
        action as ModerationAction,
        req.user!.id,
        reason
      );

      res.json({
        success: true,
        data: comment,
        message: `Comment ${action.toLowerCase()}d successfully`,
      });
    } catch (error) {
      next(error);
    }
  };

  /**
   * Like/unlike a comment
   * POST /api/comments/:commentId/like
   */
  toggleCommentLike = async (req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { commentId } = req.params;

      if (!commentId) {
        throw AppError.badRequest('Comment ID is required');
      }

      const result = await this.commentService.toggleCommentLike(commentId, req.user!.id);

      res.json({
        success: true,
        data: result,
        message: result.liked ? 'Comment liked successfully' : 'Comment unliked successfully',
      });
    } catch (error) {
      next(error);
    }
  };

  /**
   * Get user's comments
   * GET /api/comments/users/:userId
   */
  getUserComments = async (req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { userId } = req.params;
      const { limit, offset, sortBy, sortOrder, status } = req.query;

      if (!userId) {
        throw AppError.badRequest('User ID is required');
      }

      // Users can only view their own comments unless they're moderators
      const userLevel = req.user?.permissions?.level || 0;
      if (userId !== req.user!.id && userLevel < 70) {
        throw AppError.forbidden('You can only view your own comments');
      }

      const filters: Omit<CommentFilters, 'authorId'> = {
        ...(limit && { limit: parseInt(limit as string) }),
        ...(offset && { offset: parseInt(offset as string) }),
        ...(sortBy && { sortBy: sortBy as 'createdAt' | 'likeCount' | 'replyCount' }),
        ...(sortOrder && { sortOrder: sortOrder as 'asc' | 'desc' }),
        ...(status && Object.values(CommentStatus).includes(status as CommentStatus) && {
          status: status as CommentStatus,
        }),
      };

      const result = await this.commentService.getUserComments(userId, filters);

      res.json({
        success: true,
        data: result.comments,
        meta: {
          total: result.total,
          limit: filters.limit || 20,
          offset: filters.offset || 0,
        },
        message: 'User comments retrieved successfully',
      });
    } catch (error) {
      next(error);
    }
  };

  /**
   * Get comment statistics
   * GET /api/comments/stats
   */
  getCommentStats = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { blogId } = req.query;

      const stats = await this.commentService.getCommentStats(blogId as string);

      res.json({
        success: true,
        data: stats,
        message: 'Comment statistics retrieved successfully',
      });
    } catch (error) {
      next(error);
    }
  };

  /**
   * Bulk moderate comments (admin only)
   * POST /api/comments/bulk-moderate
   */
  bulkModerateComments = async (req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { commentIds, action, reason } = req.body;

      if (!commentIds || !Array.isArray(commentIds) || commentIds.length === 0) {
        throw AppError.badRequest('Comment IDs array is required');
      }

      if (!action || !Object.values(ModerationAction).includes(action)) {
        throw AppError.badRequest('Valid moderation action is required');
      }

      // Check if user has admin permissions
      const userLevel = req.user?.permissions?.level || 0;
      if (userLevel < 85) { // Org Admin level or higher
        throw AppError.forbidden('Insufficient permissions for bulk comment moderation');
      }

      const results = [];

      for (const commentId of commentIds) {
        try {
          const comment = await this.commentService.moderateComment(
            commentId,
            action as ModerationAction,
            req.user!.id,
            reason
          );
          results.push({ commentId, success: true, comment });
        } catch (error) {
          results.push({ 
            commentId, 
            success: false, 
            error: error instanceof Error ? error.message : 'Unknown error'
          });
        }
      }

      const successful = results.filter(r => r.success).length;
      const failed = results.filter(r => !r.success).length;

      res.json({
        success: true,
        data: results,
        meta: {
          total: commentIds.length,
          successful,
          failed,
        },
        message: `Bulk moderation completed: ${successful} successful, ${failed} failed`,
      });
    } catch (error) {
      next(error);
    }
  };

  /**
   * Get pending comments for moderation
   * GET /api/comments/moderation/pending
   */
  getPendingComments = async (req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> => {
    try {
      // Check moderation permissions
      const userLevel = req.user?.permissions?.level || 0;
      if (userLevel < 70) {
        throw AppError.forbidden('Insufficient permissions for comment moderation');
      }

      const { limit, offset, blogId } = req.query;

      const filters: CommentFilters = {
        status: CommentStatus.PENDING,
        ...(blogId && { blogId: blogId as string }),
        ...(limit && { limit: parseInt(limit as string) }),
        ...(offset && { offset: parseInt(offset as string) }),
        sortBy: 'createdAt',
        sortOrder: 'asc', // Oldest first for moderation queue
      };

      const result = await this.commentService.getBlogComments('', filters);

      res.json({
        success: true,
        data: result.comments,
        meta: {
          total: result.total,
          limit: filters.limit || 20,
          offset: filters.offset || 0,
        },
        message: 'Pending comments retrieved successfully',
      });
    } catch (error) {
      next(error);
    }
  };

  /**
   * Get moderation history
   * GET /api/comments/moderation/history
   */
  getModerationHistory = async (req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> => {
    try {
      // Check moderation permissions
      const userLevel = req.user?.permissions?.level || 0;
      if (userLevel < 70) {
        throw AppError.forbidden('Insufficient permissions to view moderation history');
      }

      const { limit, offset, moderatorId } = req.query;

      const filters: CommentFilters = {
        ...(moderatorId && { /* TODO: Add moderatorId filter */ }),
        ...(limit && { limit: parseInt(limit as string) }),
        ...(offset && { offset: parseInt(offset as string) }),
        sortBy: 'createdAt',
        sortOrder: 'desc',
      };

      // Get recently moderated comments - get all statuses except pending
      const result = await this.commentService.getBlogComments('', filters);

      // Filter out pending comments
      const moderatedComments = result.comments.filter(
        comment => comment.status !== CommentStatus.PENDING && comment.moderatedAt
      );

      res.json({
        success: true,
        data: moderatedComments,
        meta: {
          total: moderatedComments.length,
          limit: filters.limit || 20,
          offset: filters.offset || 0,
        },
        message: 'Moderation history retrieved successfully',
      });
    } catch (error) {
      next(error);
    }
  };
}