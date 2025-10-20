import { PrismaClient, CommentStatus } from '../../prisma/generated/client';

/**
 * Comment engagement metrics
 */
export interface CommentEngagementMetrics {
  totalComments: number;
  totalReplies: number;
  averageCommentsPerBlog: number;
  averageRepliesPerComment: number;
  engagementRate: number; // Comments + likes per blog view
  responseRate: number; // Percentage of comments that get replies
}

/**
 * Comment moderation metrics  
 */
export interface CommentModerationMetrics {
  totalModerated: number;
  byStatus: Record<CommentStatus, number>;
  moderationRate: number; // Percentage of comments moderated
  averageModerationTime: number; // Minutes
  spamDetectionRate: number;
  falsePositiveRate: number;
}

/**
 * Comment activity trends
 */
export interface CommentActivityTrends {
  period: string; // daily, weekly, monthly
  data: Array<{
    date: string;
    comments: number;
    replies: number;
    likes: number;
    moderated: number;
    spam: number;
  }>;
}

/**
 * Top commenters statistics
 */
export interface TopCommentersStats {
  userId: string;
  userName: string;
  totalComments: number;
  totalLikes: number;
  averageLikesPerComment: number;
  engagementScore: number;
  moderationScore: number; // Percentage of approved comments
}

/**
 * Comment quality metrics
 */
export interface CommentQualityMetrics {
  averageLength: number;
  averageLikes: number;
  threadingDepthDistribution: Record<number, number>;
  mostEngagingTopics: Array<{
    topic: string;
    commentCount: number;
    averageLikes: number;
  }>;
}

/**
 * Comment Analytics Service
 * Provides advanced analytics for comment system
 */
export class CommentAnalyticsService {
  constructor(private prisma: PrismaClient) {}

  /**
   * Get comment engagement metrics
   */
  async getEngagementMetrics(
    blogId?: string,
    organizationId?: string,
    startDate?: Date,
    endDate?: Date
  ): Promise<CommentEngagementMetrics> {
    const whereClause = this.buildWhereClause(blogId, organizationId, startDate, endDate);

    const [
      totalComments,
      totalReplies,
      blogCount,
      totalLikes,
      blogViews,
      commentsWithReplies
    ] = await Promise.all([
      // Total comments
      this.prisma.blogComment.count({ where: whereClause }),
      
      // Total replies
      this.prisma.blogComment.count({
        where: { ...whereClause, parentId: { not: null } }
      }),
      
      // Number of blogs (for average calculation)
      this.prisma.blog.count({
        where: blogId ? { id: blogId } : organizationId ? { organizationId } : {}
      }),
      
      // Total likes on comments
      this.prisma.commentLike.count({
        where: {
          comment: whereClause
        }
      }),
      
      // Total blog views for engagement rate
      this.prisma.blogView.count({
        where: blogId ? { blogId } : organizationId ? { blog: { organizationId } } : {}
      }),
      
      // Comments that have at least one reply
      this.prisma.blogComment.count({
        where: { ...whereClause, replyCount: { gt: 0 } }
      })
    ]);

    return {
      totalComments,
      totalReplies,
      averageCommentsPerBlog: blogCount > 0 ? totalComments / blogCount : 0,
      averageRepliesPerComment: totalComments > 0 ? totalReplies / totalComments : 0,
      engagementRate: blogViews > 0 ? (totalComments + totalLikes) / blogViews : 0,
      responseRate: totalComments > 0 ? (commentsWithReplies / totalComments) * 100 : 0
    };
  }

  /**
   * Get comment moderation metrics
   */
  async getModerationMetrics(
    blogId?: string,
    organizationId?: string,
    startDate?: Date,
    endDate?: Date
  ): Promise<CommentModerationMetrics> {
    const whereClause = this.buildWhereClause(blogId, organizationId, startDate, endDate);

    const [statusCounts, moderationTimeData] = await Promise.all([
      // Count by status
      this.prisma.blogComment.groupBy({
        by: ['status'],
        where: whereClause,
        _count: { id: true }
      }),
      
      // Moderation time calculation
      this.prisma.blogComment.findMany({
        where: {
          ...whereClause,
          moderatedAt: { not: null }
        },
        select: {
          createdAt: true,
          moderatedAt: true,
          status: true
        }
      })
    ]);

    const totalComments = statusCounts.reduce((sum, item) => sum + item._count.id, 0);
    const totalModerated = moderationTimeData.length;

    // Calculate average moderation time in minutes
    const totalModerationTime = moderationTimeData.reduce((sum, comment) => {
      if (comment.moderatedAt) {
        const timeDiff = comment.moderatedAt.getTime() - comment.createdAt.getTime();
        return sum + (timeDiff / (1000 * 60)); // Convert to minutes
      }
      return sum;
    }, 0);

    const averageModerationTime = totalModerated > 0 ? totalModerationTime / totalModerated : 0;

    // Build status counts
    const byStatus = {} as Record<CommentStatus, number>;
    Object.values(CommentStatus).forEach(status => {
      byStatus[status] = 0;
    });

    statusCounts.forEach(item => {
      byStatus[item.status] = item._count.id;
    });

    const spamCount = byStatus[CommentStatus.SPAM] || 0;
    const rejectedCount = byStatus[CommentStatus.REJECTED] || 0;

    return {
      totalModerated,
      byStatus,
      moderationRate: totalComments > 0 ? (totalModerated / totalComments) * 100 : 0,
      averageModerationTime,
      spamDetectionRate: totalComments > 0 ? (spamCount / totalComments) * 100 : 0,
      falsePositiveRate: totalModerated > 0 ? (rejectedCount / totalModerated) * 100 : 0
    };
  }

  /**
   * Get comment activity trends
   */
  async getActivityTrends(
    period: 'daily' | 'weekly' | 'monthly',
    blogId?: string,
    organizationId?: string,
    days = 30
  ): Promise<CommentActivityTrends> {
    const endDate = new Date();
    const startDate = new Date();
    startDate.setDate(endDate.getDate() - days);

    const whereClause = this.buildWhereClause(blogId, organizationId, startDate, endDate);

    // Get raw data
    const [comments, likes, moderatedComments] = await Promise.all([
      this.prisma.blogComment.findMany({
        where: whereClause,
        select: {
          createdAt: true,
          parentId: true,
          status: true
        }
      }),
      
      this.prisma.commentLike.findMany({
        where: {
          createdAt: { gte: startDate, lte: endDate },
          comment: this.buildWhereClause(blogId, organizationId)
        },
        select: { createdAt: true }
      }),
      
      this.prisma.blogComment.findMany({
        where: {
          ...whereClause,
          moderatedAt: { not: null }
        },
        select: {
          moderatedAt: true,
          status: true
        }
      })
    ]);

    // Group data by period
    const groupedData = new Map<string, {
      comments: number;
      replies: number;
      likes: number;
      moderated: number;
      spam: number;
    }>();

    const formatDate = (date: Date): string => {
      switch (period) {
        case 'daily':
          return date.toISOString().split('T')[0];
        case 'weekly':
          const weekStart = new Date(date);
          weekStart.setDate(date.getDate() - date.getDay());
          return weekStart.toISOString().split('T')[0];
        case 'monthly':
          return `${date.getFullYear()}-${(date.getMonth() + 1).toString().padStart(2, '0')}`;
        default:
          return date.toISOString().split('T')[0];
      }
    };

    // Process comments
    comments.forEach(comment => {
      const key = formatDate(comment.createdAt);
      if (!groupedData.has(key)) {
        groupedData.set(key, { comments: 0, replies: 0, likes: 0, moderated: 0, spam: 0 });
      }
      const data = groupedData.get(key)!;
      
      if (comment.parentId) {
        data.replies++;
      } else {
        data.comments++;
      }
      
      if (comment.status === CommentStatus.SPAM) {
        data.spam++;
      }
    });

    // Process likes
    likes.forEach(like => {
      const key = formatDate(like.createdAt);
      if (!groupedData.has(key)) {
        groupedData.set(key, { comments: 0, replies: 0, likes: 0, moderated: 0, spam: 0 });
      }
      groupedData.get(key)!.likes++;
    });

    // Process moderated comments
    moderatedComments.forEach(comment => {
      if (comment.moderatedAt) {
        const key = formatDate(comment.moderatedAt);
        if (!groupedData.has(key)) {
          groupedData.set(key, { comments: 0, replies: 0, likes: 0, moderated: 0, spam: 0 });
        }
        groupedData.get(key)!.moderated++;
      }
    });

    // Convert to array and sort
    const data = Array.from(groupedData.entries())
      .map(([date, metrics]) => ({ date, ...metrics }))
      .sort((a, b) => a.date.localeCompare(b.date));

    return { period, data };
  }

  /**
   * Get top commenters statistics
   */
  async getTopCommenters(
    limit = 10,
    blogId?: string,
    organizationId?: string,
    startDate?: Date,
    endDate?: Date
  ): Promise<TopCommentersStats[]> {
    const whereClause = this.buildWhereClause(blogId, organizationId, startDate, endDate);

    const commenters = await this.prisma.blogComment.groupBy({
      by: ['authorId'],
      where: whereClause,
      _count: { id: true },
      _sum: { likeCount: true },
      orderBy: { _count: { id: 'desc' } },
      take: limit
    });

    const topCommenters: TopCommentersStats[] = await Promise.all(
      commenters.map(async (commenter) => {
        // Get moderation stats for this user
        const [approvedCount, totalUserComments] = await Promise.all([
          this.prisma.blogComment.count({
            where: {
              authorId: commenter.authorId,
              status: CommentStatus.APPROVED
            }
          }),
          this.prisma.blogComment.count({
            where: { authorId: commenter.authorId }
          })
        ]);

        const totalComments = commenter._count.id;
        const totalLikes = commenter._sum.likeCount || 0;

        return {
          userId: commenter.authorId,
          userName: `User ${commenter.authorId.slice(-6)}`, // Placeholder
          totalComments,
          totalLikes,
          averageLikesPerComment: totalComments > 0 ? totalLikes / totalComments : 0,
          engagementScore: totalComments * 1 + totalLikes * 0.5, // Weighted engagement
          moderationScore: totalUserComments > 0 ? (approvedCount / totalUserComments) * 100 : 0
        };
      })
    );

    return topCommenters;
  }

  /**
   * Get comment quality metrics
   */
  async getQualityMetrics(
    blogId?: string,
    organizationId?: string,
    startDate?: Date,
    endDate?: Date
  ): Promise<CommentQualityMetrics> {
    const whereClause = this.buildWhereClause(blogId, organizationId, startDate, endDate);

    const [comments, threadDepthStats] = await Promise.all([
      this.prisma.blogComment.findMany({
        where: whereClause,
        select: {
          content: true,
          likeCount: true,
          threadDepth: true
        }
      }),
      
      this.prisma.blogComment.groupBy({
        by: ['threadDepth'],
        where: whereClause,
        _count: { id: true }
      })
    ]);

    // Calculate averages
    const totalComments = comments.length;
    const averageLength = totalComments > 0
      ? comments.reduce((sum, comment) => sum + comment.content.length, 0) / totalComments
      : 0;

    const averageLikes = totalComments > 0
      ? comments.reduce((sum, comment) => sum + comment.likeCount, 0) / totalComments
      : 0;

    // Build thread depth distribution
    const threadingDepthDistribution: Record<number, number> = {};
    threadDepthStats.forEach(stat => {
      threadingDepthDistribution[stat.threadDepth] = stat._count.id;
    });

    return {
      averageLength,
      averageLikes,
      threadingDepthDistribution,
      mostEngagingTopics: [] // Placeholder - would need blog topic analysis
    };
  }

  /**
   * Get comment sentiment analysis (placeholder for future ML integration)
   */
  async getSentimentAnalysis(
    blogId?: string,
    organizationId?: string
  ): Promise<{
    positive: number;
    neutral: number;
    negative: number;
    overall: 'positive' | 'neutral' | 'negative';
  }> {
    // Placeholder implementation
    // In production, this would integrate with sentiment analysis services
    return {
      positive: 60,
      neutral: 30,
      negative: 10,
      overall: 'positive'
    };
  }

  // Private helper methods

  private buildWhereClause(
    blogId?: string,
    organizationId?: string,
    startDate?: Date,
    endDate?: Date
  ) {
    const where: any = {};

    if (blogId) {
      where.blogId = blogId;
    } else if (organizationId) {
      where.blog = { organizationId };
    }

    if (startDate && endDate) {
      where.createdAt = { gte: startDate, lte: endDate };
    } else if (startDate) {
      where.createdAt = { gte: startDate };
    } else if (endDate) {
      where.createdAt = { lte: endDate };
    }

    return where;
  }
}