import { PrismaClient, CommentStatus } from '../../prisma/generated/client';
import { AppError } from '../utils/AppError';

/**
 * Comment creation data
 */
export interface CreateCommentData {
  blogId: string;
  authorId: string;
  content: string;
  parentId?: string;
  ipAddress?: string | undefined;
  userAgent?: string | undefined;
}

/**
 * Comment update data
 */
export interface UpdateCommentData {
  content?: string;
  status?: CommentStatus;
  moderatedBy?: string;
  moderationReason?: string | undefined;
}

/**
 * Comment filters for listing
 */
export interface CommentFilters {
  blogId?: string;
  authorId?: string;
  status?: CommentStatus;
  parentId?: string | null; // null for root comments only
  searchTerm?: string;
  limit?: number;
  offset?: number;
  sortBy?: 'createdAt' | 'likeCount' | 'replyCount';
  sortOrder?: 'asc' | 'desc';
}

/**
 * Comment with threading info
 */
export interface CommentWithReplies {
  id: string;
  blogId: string;
  authorId: string;
  content: string;
  contentHtml?: string;
  parentId?: string;
  threadDepth: number;
  status: CommentStatus;
  moderatedBy?: string;
  moderatedAt?: Date;
  moderationReason?: string;
  likeCount: number;
  replyCount: number;
  ipAddress?: string;
  userAgent?: string;
  createdAt: Date;
  updatedAt: Date;
  deletedAt?: Date;
  replies?: CommentWithReplies[];
  author?: {
    id: string;
    firstName?: string;
    lastName?: string;
    email: string;
  };
}

/**
 * Moderation action types
 */
export enum ModerationAction {
  APPROVE = 'APPROVE',
  REJECT = 'REJECT',
  MARK_SPAM = 'MARK_SPAM',
  HIDE = 'HIDE',
  RESTORE = 'RESTORE'
}

/**
 * Comment Service
 * Handles all comment operations including threading, moderation, and analytics
 */
export class CommentService {
  constructor(private prisma: PrismaClient) {}

  /**
   * Create a new comment
   */
  async createComment(data: CreateCommentData): Promise<CommentWithReplies> {
    // Validate blog exists
    const blog = await this.prisma.blog.findUnique({
      where: { id: data.blogId },
      select: { id: true, status: true },
    });

    if (!blog) {
      throw AppError.notFound('Blog not found');
    }

    if (blog.status !== 'PUBLISHED') {
      throw AppError.badRequest('Cannot comment on unpublished blog');
    }

    // Calculate thread depth if this is a reply
    let threadDepth = 0;
    let parentComment = null;

    if (data.parentId) {
      parentComment = await this.prisma.blogComment.findUnique({
        where: { id: data.parentId },
        select: { id: true, threadDepth: true, blogId: true },
      });

      if (!parentComment) {
        throw AppError.notFound('Parent comment not found');
      }

      if (parentComment.blogId !== data.blogId) {
        throw AppError.badRequest('Parent comment belongs to different blog');
      }

      threadDepth = parentComment.threadDepth + 1;

      // Limit thread depth to prevent infinite nesting
      if (threadDepth > 5) {
        throw AppError.badRequest('Maximum thread depth exceeded');
      }
    }

    // Create comment with automatic moderation
    const status = await this.determineCommentStatus(data);

    const comment = await this.prisma.blogComment.create({
      data: {
        blogId: data.blogId,
        authorId: data.authorId,
        content: data.content.trim(),
        contentHtml: await this.processCommentContent(data.content),
        parentId: data.parentId || null,
        threadDepth,
        status,
        ...(data.ipAddress && { ipAddress: data.ipAddress }),
        ...(data.userAgent && { userAgent: data.userAgent }),
      },
    });

    // Update parent comment reply count
    if (parentComment) {
      await this.prisma.blogComment.update({
        where: { id: parentComment.id },
        data: { replyCount: { increment: 1 } },
      });
    }

    // Update blog comment count
    await this.prisma.blog.update({
      where: { id: data.blogId },
      data: { commentCount: { increment: 1 } },
    });

    return this.getCommentById(comment.id);
  }

  /**
   * Get comment by ID
   */
  async getCommentById(id: string): Promise<CommentWithReplies> {
    const comment = await this.prisma.blogComment.findUnique({
      where: { id },
      include: {
        replies: {
          where: { deletedAt: null },
          orderBy: { createdAt: 'asc' },
        },
      },
    });

    if (!comment) {
      throw AppError.notFound('Comment not found');
    }

    return this.mapCommentWithReplies(comment);
  }

  /**
   * Get comments for a blog with threading
   */
  async getBlogComments(
    blogId: string,
    filters: CommentFilters = {}
  ): Promise<{ comments: CommentWithReplies[]; total: number }> {
    // Build where clause
    const where: any = {
      blogId,
      deletedAt: null,
      ...(filters.status && { status: filters.status }),
      ...(filters.authorId && { authorId: filters.authorId }),
      ...(filters.parentId !== undefined && { parentId: filters.parentId }),
      ...(filters.searchTerm && {
        content: {
          contains: filters.searchTerm,
          mode: 'insensitive',
        },
      }),
    };

    // Get root comments only by default
    if (filters.parentId === undefined) {
      where.parentId = null;
    }

    const [comments, total] = await Promise.all([
      this.prisma.blogComment.findMany({
        where,
        include: {
          replies: {
            where: { deletedAt: null, status: { not: CommentStatus.REJECTED } },
            orderBy: { createdAt: 'asc' },
            include: {
              replies: {
                where: { deletedAt: null, status: { not: CommentStatus.REJECTED } },
                orderBy: { createdAt: 'asc' },
                take: 5, // Limit nested replies
              },
            },
          },
        },
        orderBy: this.buildOrderBy(filters.sortBy, filters.sortOrder),
        skip: filters.offset || 0,
        take: filters.limit || 20,
      }),
      this.prisma.blogComment.count({ where }),
    ]);

    return {
      comments: comments.map(comment => this.mapCommentWithReplies(comment)),
      total,
    };
  }

  /**
   * Update comment
   */
  async updateComment(
    id: string,
    data: UpdateCommentData,
    updatedBy: string
  ): Promise<CommentWithReplies> {
    const existingComment = await this.prisma.blogComment.findUnique({
      where: { id },
    });

    if (!existingComment) {
      throw AppError.notFound('Comment not found');
    }

    // Check if user can update this comment
    if (data.content && existingComment.authorId !== updatedBy) {
      throw AppError.forbidden('You can only edit your own comments');
    }

    const updateData: any = {
      updatedAt: new Date(),
    };

    if (data.content) {
      updateData.content = data.content.trim();
      updateData.contentHtml = await this.processCommentContent(data.content);
    }

    if (data.status) {
      updateData.status = data.status;
      updateData.moderatedBy = updatedBy;
      updateData.moderatedAt = new Date();
      if (data.moderationReason) {
        updateData.moderationReason = data.moderationReason;
      }
    }

    const updatedComment = await this.prisma.blogComment.update({
      where: { id },
      data: updateData,
    });

    return this.getCommentById(updatedComment.id);
  }

  /**
   * Delete comment (soft delete)
   */
  async deleteComment(id: string, deletedBy: string): Promise<void> {
    const comment = await this.prisma.blogComment.findUnique({
      where: { id },
      select: { id: true, authorId: true, blogId: true, parentId: true },
    });

    if (!comment) {
      throw AppError.notFound('Comment not found');
    }

    // Check if user can delete this comment
    if (comment.authorId !== deletedBy) {
      // TODO: Add RBAC check for moderators/admins
      throw AppError.forbidden('You can only delete your own comments');
    }

    // Soft delete the comment
    await this.prisma.blogComment.update({
      where: { id },
      data: {
        deletedAt: new Date(),
        content: '[Deleted]',
        contentHtml: '<p>[Deleted]</p>',
      },
    });

    // Update parent comment reply count
    if (comment.parentId) {
      await this.prisma.blogComment.update({
        where: { id: comment.parentId },
        data: { replyCount: { decrement: 1 } },
      });
    }

    // Update blog comment count
    await this.prisma.blog.update({
      where: { id: comment.blogId },
      data: { commentCount: { decrement: 1 } },
    });
  }

  /**
   * Moderate comment (admin/moderator action)
   */
  async moderateComment(
    id: string,
    action: ModerationAction,
    moderatorId: string,
    reason?: string
  ): Promise<CommentWithReplies> {
    const comment = await this.prisma.blogComment.findUnique({
      where: { id },
    });

    if (!comment) {
      throw AppError.notFound('Comment not found');
    }

    let newStatus: CommentStatus;

    switch (action) {
      case ModerationAction.APPROVE:
        newStatus = CommentStatus.APPROVED;
        break;
      case ModerationAction.REJECT:
        newStatus = CommentStatus.REJECTED;
        break;
      case ModerationAction.MARK_SPAM:
        newStatus = CommentStatus.SPAM;
        break;
      case ModerationAction.HIDE:
        newStatus = CommentStatus.HIDDEN;
        break;
      case ModerationAction.RESTORE:
        newStatus = CommentStatus.APPROVED;
        break;
      default:
        throw AppError.badRequest('Invalid moderation action');
    }

    return this.updateComment(
      id,
      {
        status: newStatus,
        ...(reason && { moderationReason: reason }),
      },
      moderatorId
    );
  }

  /**
   * Get comment statistics
   */
  async getCommentStats(blogId?: string): Promise<{
    total: number;
    byStatus: Record<CommentStatus, number>;
    averageThreadDepth: number;
    topLevelComments: number;
    repliesCount: number;
  }> {
    const where = blogId ? { blogId } : {};

    const [stats, avgDepthResult] = await Promise.all([
      this.prisma.blogComment.groupBy({
        by: ['status'],
        where,
        _count: { id: true },
      }),
      this.prisma.blogComment.aggregate({
        where,
        _avg: { threadDepth: true },
      }),
    ]);

    const [topLevelCount, repliesCount] = await Promise.all([
      this.prisma.blogComment.count({
        where: { ...where, parentId: null },
      }),
      this.prisma.blogComment.count({
        where: { ...where, parentId: { not: null } },
      }),
    ]);

    const result = {
      total: 0,
      byStatus: {} as Record<CommentStatus, number>,
      averageThreadDepth: avgDepthResult._avg.threadDepth || 0,
      topLevelComments: topLevelCount,
      repliesCount,
    };

    // Initialize all status counts to 0
    Object.values(CommentStatus).forEach(status => {
      result.byStatus[status] = 0;
    });

    // Fill in actual counts
    stats.forEach(stat => {
      result.total += stat._count.id;
      result.byStatus[stat.status] = stat._count.id;
    });

    return result;
  }

  /**
   * Get user's comments
   */
  async getUserComments(
    userId: string,
    filters: Omit<CommentFilters, 'authorId'> = {}
  ): Promise<{ comments: CommentWithReplies[]; total: number }> {
    return this.getBlogComments('', { ...filters, authorId: userId });
  }

  /**
   * Like/unlike comment
   */
  async toggleCommentLike(commentId: string, userId: string): Promise<{ liked: boolean; likeCount: number }> {
    const comment = await this.prisma.blogComment.findUnique({
      where: { id: commentId },
      select: { id: true, likeCount: true },
    });

    if (!comment) {
      throw AppError.notFound('Comment not found');
    }

    // Check if user already liked this comment
    const existingLike = await this.prisma.commentLike?.findUnique({
      where: {
        commentId_userId: {
          commentId,
          userId,
        },
      },
    });

    let liked: boolean;
    let likeCount: number;

    if (existingLike) {
      // Unlike
      await this.prisma.commentLike.delete({
        where: { id: existingLike.id },
      });
      
      const updatedComment = await this.prisma.blogComment.update({
        where: { id: commentId },
        data: { likeCount: { decrement: 1 } },
        select: { likeCount: true },
      });

      liked = false;
      likeCount = updatedComment.likeCount;
    } else {
      // Like
      await this.prisma.commentLike.create({
        data: { commentId, userId },
      });

      const updatedComment = await this.prisma.blogComment.update({
        where: { id: commentId },
        data: { likeCount: { increment: 1 } },
        select: { likeCount: true },
      });

      liked = true;
      likeCount = updatedComment.likeCount;
    }

    return { liked, likeCount };
  }

  // Private helper methods

  private async determineCommentStatus(data: CreateCommentData): Promise<CommentStatus> {
    // Auto-moderation rules
    const content = data.content.toLowerCase();

    // Check for spam keywords
    const spamKeywords = ['spam', 'bot', 'fake', 'scam'];
    if (spamKeywords.some(keyword => content.includes(keyword))) {
      return CommentStatus.SPAM;
    }

    // Check for inappropriate content
    const inappropriateKeywords = ['hate', 'abuse', 'offensive'];
    if (inappropriateKeywords.some(keyword => content.includes(keyword))) {
      return CommentStatus.PENDING;
    }

    // Auto-approve for now (in production, you might want PENDING by default)
    return CommentStatus.APPROVED;
  }

  private async processCommentContent(content: string): Promise<string> {
    // Basic HTML processing - in production, use a proper HTML sanitizer
    return `<p>${content.replace(/\n/g, '</p><p>')}</p>`;
  }

  private mapCommentWithReplies(comment: any): CommentWithReplies {
    return {
      id: comment.id,
      blogId: comment.blogId,
      authorId: comment.authorId,
      content: comment.content,
      contentHtml: comment.contentHtml,
      parentId: comment.parentId,
      threadDepth: comment.threadDepth,
      status: comment.status,
      moderatedBy: comment.moderatedBy,
      moderatedAt: comment.moderatedAt,
      moderationReason: comment.moderationReason,
      likeCount: comment.likeCount,
      replyCount: comment.replyCount,
      ipAddress: comment.ipAddress,
      userAgent: comment.userAgent,
      createdAt: comment.createdAt,
      updatedAt: comment.updatedAt,
      deletedAt: comment.deletedAt,
      replies: comment.replies?.map((reply: any) => this.mapCommentWithReplies(reply)) || [],
      author: comment.author,
    };
  }

  private buildOrderBy(sortBy?: string, sortOrder?: string) {
    const order = sortOrder === 'asc' ? 'asc' as const : 'desc' as const;

    switch (sortBy) {
      case 'likeCount':
        return { likeCount: order };
      case 'replyCount':
        return { replyCount: order };
      case 'createdAt':
      default:
        return { createdAt: order };
    }
  }
}