/**
 * Unit Tests - CommentAnalyticsService
 * 
 * MEDIUM PRIORITY - Analytics & Metrics
 * Tests comment engagement, moderation, trends, và quality metrics
 */

import { CommentAnalyticsService } from '../../../src/services/comment-analytics.service';
import { PrismaClient, CommentStatus } from '../../../prisma/generated/client';

// Mock Prisma
jest.mock('../../../prisma/generated/client', () => ({
  PrismaClient: jest.fn(),
  CommentStatus: {
    PENDING: 'PENDING',
    APPROVED: 'APPROVED',
    REJECTED: 'REJECTED',
    SPAM: 'SPAM',
    HIDDEN: 'HIDDEN'
  }
}));

describe('CommentAnalyticsService', () => {
  let service: CommentAnalyticsService;
  let mockPrisma: any;

  beforeEach(() => {
    jest.clearAllMocks();

    mockPrisma = {
      blogComment: {
        count: jest.fn(),
        groupBy: jest.fn(),
        findMany: jest.fn()
      },
      commentLike: {
        count: jest.fn(),
        findMany: jest.fn()
      },
      blog: {
        count: jest.fn()
      },
      blogView: {
        count: jest.fn()
      }
    };

    service = new CommentAnalyticsService(mockPrisma);
  });

  describe('getEngagementMetrics', () => {
    it('should calculate engagement metrics', async () => {
      mockPrisma.blogComment.count
        .mockResolvedValueOnce(100) // total comments
        .mockResolvedValueOnce(60)  // total replies
        .mockResolvedValueOnce(40); // comments with replies

      mockPrisma.blog.count.mockResolvedValue(10); // 10 blogs
      mockPrisma.commentLike.count.mockResolvedValue(150); // total likes
      mockPrisma.blogView.count.mockResolvedValue(1000); // total views

      const result = await service.getEngagementMetrics();

      expect(result.totalComments).toBe(100);
      expect(result.totalReplies).toBe(60);
      expect(result.averageCommentsPerBlog).toBe(10); // 100/10
      expect(result.averageRepliesPerComment).toBe(0.6); // 60/100
      expect(result.engagementRate).toBe(0.25); // (100+150)/1000
      expect(result.responseRate).toBe(40); // (40/100)*100
    });

    it('should filter by blogId', async () => {
      mockPrisma.blogComment.count.mockResolvedValue(0);
      mockPrisma.blog.count.mockResolvedValue(0);
      mockPrisma.commentLike.count.mockResolvedValue(0);
      mockPrisma.blogView.count.mockResolvedValue(0);

      await service.getEngagementMetrics('blog-123');

      expect(mockPrisma.blogComment.count).toHaveBeenCalledWith({
        where: expect.objectContaining({
          blogId: 'blog-123'
        })
      });
    });

    it('should filter by organizationId', async () => {
      mockPrisma.blogComment.count.mockResolvedValue(0);
      mockPrisma.blog.count.mockResolvedValue(0);
      mockPrisma.commentLike.count.mockResolvedValue(0);
      mockPrisma.blogView.count.mockResolvedValue(0);

      await service.getEngagementMetrics(undefined, 'org-123');

      expect(mockPrisma.blogComment.count).toHaveBeenCalledWith({
        where: expect.objectContaining({
          blog: { organizationId: 'org-123' }
        })
      });
    });

    it('should handle zero division gracefully', async () => {
      mockPrisma.blogComment.count.mockResolvedValue(0);
      mockPrisma.blog.count.mockResolvedValue(0);
      mockPrisma.commentLike.count.mockResolvedValue(0);
      mockPrisma.blogView.count.mockResolvedValue(0);

      const result = await service.getEngagementMetrics();

      expect(result.averageCommentsPerBlog).toBe(0);
      expect(result.averageRepliesPerComment).toBe(0);
      expect(result.engagementRate).toBe(0);
      expect(result.responseRate).toBe(0);
    });
  });

  describe('getModerationMetrics', () => {
    it('should calculate moderation metrics', async () => {
      mockPrisma.blogComment.groupBy.mockResolvedValue([
        { status: CommentStatus.APPROVED, _count: { id: 70 } },
        { status: CommentStatus.PENDING, _count: { id: 15 } },
        { status: CommentStatus.SPAM, _count: { id: 10 } },
        { status: CommentStatus.REJECTED, _count: { id: 5 } }
      ]);

      mockPrisma.blogComment.findMany.mockResolvedValue([
        { createdAt: new Date('2024-01-01T10:00:00'), moderatedAt: new Date('2024-01-01T10:30:00') },
        { createdAt: new Date('2024-01-01T11:00:00'), moderatedAt: new Date('2024-01-01T11:15:00') }
      ]);

      const result = await service.getModerationMetrics();

      expect(result.totalModerated).toBe(2);
      expect(result.byStatus[CommentStatus.APPROVED]).toBe(70);
      expect(result.byStatus[CommentStatus.SPAM]).toBe(10);
      expect(result.moderationRate).toBe(2); // (2/100)*100
      expect(result.spamDetectionRate).toBe(10); // (10/100)*100
    });

    it('should calculate average moderation time', async () => {
      mockPrisma.blogComment.groupBy.mockResolvedValue([]);
      
      mockPrisma.blogComment.findMany.mockResolvedValue([
        { createdAt: new Date('2024-01-01T10:00:00'), moderatedAt: new Date('2024-01-01T10:30:00') }, // 30 min
        { createdAt: new Date('2024-01-01T11:00:00'), moderatedAt: new Date('2024-01-01T12:00:00') }  // 60 min
      ]);

      const result = await service.getModerationMetrics();

      expect(result.averageModerationTime).toBe(45); // (30+60)/2
    });

    it('should initialize all status counts to 0', async () => {
      mockPrisma.blogComment.groupBy.mockResolvedValue([]);
      mockPrisma.blogComment.findMany.mockResolvedValue([]);

      const result = await service.getModerationMetrics();

      expect(result.byStatus[CommentStatus.APPROVED]).toBe(0);
      expect(result.byStatus[CommentStatus.PENDING]).toBe(0);
      expect(result.byStatus[CommentStatus.REJECTED]).toBe(0);
      expect(result.byStatus[CommentStatus.SPAM]).toBe(0);
      expect(result.byStatus[CommentStatus.HIDDEN]).toBe(0);
    });
  });

  describe('getActivityTrends', () => {
    it('should return daily trends', async () => {
      const mockComments = [
        {
          createdAt: new Date('2024-01-01'),
          parentId: null,
          status: CommentStatus.APPROVED
        },
        {
          createdAt: new Date('2024-01-01'),
          parentId: 'parent-1',
          status: CommentStatus.SPAM
        }
      ];

      mockPrisma.blogComment.findMany
        .mockResolvedValueOnce(mockComments)
        .mockResolvedValueOnce([]); // For moderated

      mockPrisma.commentLike.findMany.mockResolvedValue([
        { createdAt: new Date('2024-01-01') }
      ]);

      const result = await service.getActivityTrends('daily');

      expect(result.period).toBe('daily');
      expect(result.data).toBeDefined();
      expect(result.data.length).toBeGreaterThan(0);
    });

    it('should group data by date correctly', async () => {
      mockPrisma.blogComment.findMany
        .mockResolvedValueOnce([
          { createdAt: new Date('2024-01-01'), parentId: null, status: CommentStatus.APPROVED },
          { createdAt: new Date('2024-01-02'), parentId: null, status: CommentStatus.APPROVED }
        ])
        .mockResolvedValueOnce([]);

      mockPrisma.commentLike.findMany.mockResolvedValue([]);

      const result = await service.getActivityTrends('daily', undefined, undefined, 30);

      expect(result.data.some(d => d.date === '2024-01-01')).toBe(true);
      expect(result.data.some(d => d.date === '2024-01-02')).toBe(true);
    });

    it('should distinguish comments from replies', async () => {
      mockPrisma.blogComment.findMany
        .mockResolvedValueOnce([
          { createdAt: new Date('2024-01-01'), parentId: null, status: CommentStatus.APPROVED },
          { createdAt: new Date('2024-01-01'), parentId: 'parent-1', status: CommentStatus.APPROVED }
        ])
        .mockResolvedValueOnce([]);

      mockPrisma.commentLike.findMany.mockResolvedValue([]);

      const result = await service.getActivityTrends('daily');

      const jan1Data = result.data.find(d => d.date === '2024-01-01');
      expect(jan1Data?.comments).toBe(1);
      expect(jan1Data?.replies).toBe(1);
    });
  });

  describe('getTopCommenters', () => {
    it('should return top commenters', async () => {
      mockPrisma.blogComment.groupBy.mockResolvedValue([
        { authorId: 'user-1', _count: { id: 50 }, _sum: { likeCount: 100 } },
        { authorId: 'user-2', _count: { id: 30 }, _sum: { likeCount: 50 } }
      ]);

      mockPrisma.blogComment.count
        .mockResolvedValueOnce(45) // approved for user-1
        .mockResolvedValueOnce(50) // total for user-1
        .mockResolvedValueOnce(28) // approved for user-2
        .mockResolvedValueOnce(30); // total for user-2

      const result = await service.getTopCommenters(10);

      expect(result).toHaveLength(2);
      expect(result[0]?.userId).toBe('user-1');
      expect(result[0]?.totalComments).toBe(50);
      expect(result[0]?.totalLikes).toBe(100);
      expect(result[0]?.averageLikesPerComment).toBe(2); // 100/50
    });

    it('should calculate engagement score', async () => {
      mockPrisma.blogComment.groupBy.mockResolvedValue([
        { authorId: 'user-1', _count: { id: 10 }, _sum: { likeCount: 20 } }
      ]);

      mockPrisma.blogComment.count
        .mockResolvedValueOnce(10)
        .mockResolvedValueOnce(10);

      const result = await service.getTopCommenters(1);

      // engagementScore = totalComments * 1 + totalLikes * 0.5
      expect(result[0]?.engagementScore).toBe(20); // 10*1 + 20*0.5
    });

    it('should calculate moderation score', async () => {
      mockPrisma.blogComment.groupBy.mockResolvedValue([
        { authorId: 'user-1', _count: { id: 10 }, _sum: { likeCount: 0 } }
      ]);

      mockPrisma.blogComment.count
        .mockResolvedValueOnce(8)  // 8 approved
        .mockResolvedValueOnce(10); // 10 total

      const result = await service.getTopCommenters(1);

      expect(result[0]?.moderationScore).toBe(80); // (8/10)*100
    });

    it('should limit results', async () => {
      const mockData = Array.from({ length: 20 }, (_, i) => ({
        authorId: `user-${i}`,
        _count: { id: 10 },
        _sum: { likeCount: 5 }
      }));

      mockPrisma.blogComment.groupBy.mockResolvedValue(mockData.slice(0, 5));
      mockPrisma.blogComment.count.mockResolvedValue(10);

      const result = await service.getTopCommenters(5);

      expect(result.length).toBeLessThanOrEqual(5);
    });
  });

  describe('getQualityMetrics', () => {
    it('should calculate quality metrics', async () => {
      mockPrisma.blogComment.findMany.mockResolvedValue([
        { content: 'Short', likeCount: 5, threadDepth: 0 },
        { content: 'Medium length comment', likeCount: 10, threadDepth: 1 },
        { content: 'Very long comment with many words and details', likeCount: 15, threadDepth: 2 }
      ]);

      mockPrisma.blogComment.groupBy.mockResolvedValue([
        { threadDepth: 0, _count: { id: 10 } },
        { threadDepth: 1, _count: { id: 5 } },
        { threadDepth: 2, _count: { id: 2 } }
      ]);

      const result = await service.getQualityMetrics();

      expect(result.averageLength).toBeGreaterThan(0);
      expect(result.averageLikes).toBe(10); // (5+10+15)/3
      expect(result.threadingDepthDistribution[0]).toBe(10);
      expect(result.threadingDepthDistribution[1]).toBe(5);
    });

    it('should handle empty data', async () => {
      mockPrisma.blogComment.findMany.mockResolvedValue([]);
      mockPrisma.blogComment.groupBy.mockResolvedValue([]);

      const result = await service.getQualityMetrics();

      expect(result.averageLength).toBe(0);
      expect(result.averageLikes).toBe(0);
      expect(result.threadingDepthDistribution).toEqual({});
    });
  });

  describe('getSentimentAnalysis', () => {
    it('should return sentiment analysis (placeholder)', async () => {
      const result = await service.getSentimentAnalysis();

      expect(result).toHaveProperty('positive');
      expect(result).toHaveProperty('neutral');
      expect(result).toHaveProperty('negative');
      expect(result).toHaveProperty('overall');
      expect(result.overall).toBe('positive');
    });

    it('should accept blogId parameter', async () => {
      const result = await service.getSentimentAnalysis('blog-123');

      expect(result).toBeDefined();
    });

    it('should accept organizationId parameter', async () => {
      const result = await service.getSentimentAnalysis(undefined, 'org-123');

      expect(result).toBeDefined();
    });
  });

  describe('Date Range Filtering', () => {
    it('should filter by date range', async () => {
      const startDate = new Date('2024-01-01');
      const endDate = new Date('2024-01-31');

      mockPrisma.blogComment.count.mockResolvedValue(0);
      mockPrisma.blog.count.mockResolvedValue(0);
      mockPrisma.commentLike.count.mockResolvedValue(0);
      mockPrisma.blogView.count.mockResolvedValue(0);

      await service.getEngagementMetrics(undefined, undefined, startDate, endDate);

      expect(mockPrisma.blogComment.count).toHaveBeenCalledWith({
        where: expect.objectContaining({
          createdAt: { gte: startDate, lte: endDate }
        })
      });
    });

    it('should filter by startDate only', async () => {
      const startDate = new Date('2024-01-01');

      mockPrisma.blogComment.count.mockResolvedValue(0);
      mockPrisma.blog.count.mockResolvedValue(0);
      mockPrisma.commentLike.count.mockResolvedValue(0);
      mockPrisma.blogView.count.mockResolvedValue(0);

      await service.getEngagementMetrics(undefined, undefined, startDate);

      expect(mockPrisma.blogComment.count).toHaveBeenCalledWith({
        where: expect.objectContaining({
          createdAt: { gte: startDate }
        })
      });
    });

    it('should filter by endDate only', async () => {
      const endDate = new Date('2024-01-31');

      mockPrisma.blogComment.count.mockResolvedValue(0);
      mockPrisma.blog.count.mockResolvedValue(0);
      mockPrisma.commentLike.count.mockResolvedValue(0);
      mockPrisma.blogView.count.mockResolvedValue(0);

      await service.getEngagementMetrics(undefined, undefined, undefined, endDate);

      expect(mockPrisma.blogComment.count).toHaveBeenCalledWith({
        where: expect.objectContaining({
          createdAt: { lte: endDate }
        })
      });
    });
  });
});



