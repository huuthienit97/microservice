/**
 * Unit Tests - CommentService
 * 
 * CRITICAL BUSINESS LOGIC TESTS
 * Tests comment threading, moderation, và auto-moderation logic
 */

import { CommentService, ModerationAction } from '../../../src/services/comment.service';
import { PrismaClient, CommentStatus, BlogStatus } from '../../../prisma/generated/client';
import { AppError } from '../../../src/utils/AppError';

// Mock Prisma
jest.mock('../../../prisma/generated/client', () => ({
  PrismaClient: jest.fn(),
  CommentStatus: {
    PENDING: 'PENDING',
    APPROVED: 'APPROVED',
    REJECTED: 'REJECTED',
    SPAM: 'SPAM',
    HIDDEN: 'HIDDEN'
  },
  BlogStatus: {
    PUBLISHED: 'PUBLISHED',
    DRAFT: 'DRAFT'
  }
}));

describe('CommentService - Threading & Moderation', () => {
  let commentService: CommentService;
  let mockPrisma: any;

  beforeEach(() => {
    jest.clearAllMocks();

    // Create mock Prisma client
    mockPrisma = {
      blog: {
        findUnique: jest.fn(),
        update: jest.fn()
      },
      blogComment: {
        create: jest.fn(),
        findUnique: jest.fn(),
        findMany: jest.fn(),
        update: jest.fn(),
        count: jest.fn(),
        groupBy: jest.fn(),
        aggregate: jest.fn()
      },
      commentLike: {
        create: jest.fn(),
        delete: jest.fn(),
        findUnique: jest.fn()
      }
    };

    commentService = new CommentService(mockPrisma);
  });

  describe('createComment - Basic Creation', () => {
    const publishedBlog = {
      id: 'blog-123',
      status: 'PUBLISHED'
    };

    it('should create comment on published blog', async () => {
      mockPrisma.blog.findUnique.mockResolvedValue(publishedBlog);
      mockPrisma.blogComment.create.mockResolvedValue({
        id: 'comment-123',
        blogId: 'blog-123',
        authorId: 'user-123',
        content: 'Test comment',
        threadDepth: 0,
        status: CommentStatus.APPROVED
      });
      mockPrisma.blogComment.findUnique.mockResolvedValue({
        id: 'comment-123',
        replies: []
      });
      mockPrisma.blog.update.mockResolvedValue({});

      const result = await commentService.createComment({
        blogId: 'blog-123',
        authorId: 'user-123',
        content: 'Test comment'
      });

      expect(result).toBeDefined();
      expect(mockPrisma.blogComment.create).toHaveBeenCalled();
    });

    it('should throw error if blog not found', async () => {
      mockPrisma.blog.findUnique.mockResolvedValue(null);

      await expect(
        commentService.createComment({
          blogId: 'non-existent',
          authorId: 'user-123',
          content: 'Test comment'
        })
      ).rejects.toThrow('Blog not found');
    });

    it('should throw error if blog not published', async () => {
      mockPrisma.blog.findUnique.mockResolvedValue({
        id: 'blog-123',
        status: 'DRAFT'
      });

      await expect(
        commentService.createComment({
          blogId: 'blog-123',
          authorId: 'user-123',
          content: 'Test comment'
        })
      ).rejects.toThrow('Cannot comment on unpublished blog');
    });

    it('should trim comment content', async () => {
      mockPrisma.blog.findUnique.mockResolvedValue(publishedBlog);
      mockPrisma.blogComment.create.mockResolvedValue({
        id: 'comment-123',
        content: 'Test comment'
      });
      mockPrisma.blogComment.findUnique.mockResolvedValue({
        id: 'comment-123',
        replies: []
      });
      mockPrisma.blog.update.mockResolvedValue({});

      await commentService.createComment({
        blogId: 'blog-123',
        authorId: 'user-123',
        content: '  Test comment  '
      });

      expect(mockPrisma.blogComment.create).toHaveBeenCalledWith({
        data: expect.objectContaining({
          content: 'Test comment'
        })
      });
    });

    it('should update blog comment count', async () => {
      mockPrisma.blog.findUnique.mockResolvedValue(publishedBlog);
      mockPrisma.blogComment.create.mockResolvedValue({
        id: 'comment-123'
      });
      mockPrisma.blogComment.findUnique.mockResolvedValue({
        id: 'comment-123',
        replies: []
      });
      mockPrisma.blog.update.mockResolvedValue({});

      await commentService.createComment({
        blogId: 'blog-123',
        authorId: 'user-123',
        content: 'Test'
      });

      expect(mockPrisma.blog.update).toHaveBeenCalledWith({
        where: { id: 'blog-123' },
        data: { commentCount: { increment: 1 } }
      });
    });
  });

  describe('createComment - Threading Logic', () => {
    const publishedBlog = { id: 'blog-123', status: 'PUBLISHED' };

    beforeEach(() => {
      mockPrisma.blog.findUnique.mockResolvedValue(publishedBlog);
      mockPrisma.blog.update.mockResolvedValue({});
    });

    it('should create root comment với threadDepth = 0', async () => {
      mockPrisma.blogComment.create.mockResolvedValue({
        id: 'comment-123',
        threadDepth: 0
      });
      mockPrisma.blogComment.findUnique.mockResolvedValue({
        id: 'comment-123',
        replies: []
      });

      await commentService.createComment({
        blogId: 'blog-123',
        authorId: 'user-123',
        content: 'Root comment'
      });

      expect(mockPrisma.blogComment.create).toHaveBeenCalledWith({
        data: expect.objectContaining({
          threadDepth: 0,
          parentId: null
        })
      });
    });

    it('should calculate threadDepth from parent', async () => {
      const parentComment = {
        id: 'parent-123',
        threadDepth: 2,
        blogId: 'blog-123'
      };

      mockPrisma.blogComment.findUnique
        .mockResolvedValueOnce(parentComment) // For parent lookup
        .mockResolvedValueOnce({ id: 'reply-123', replies: [] }); // For getCommentById
      
      mockPrisma.blogComment.create.mockResolvedValue({
        id: 'reply-123',
        threadDepth: 3
      });
      mockPrisma.blogComment.update.mockResolvedValue({});

      await commentService.createComment({
        blogId: 'blog-123',
        authorId: 'user-123',
        content: 'Reply',
        parentId: 'parent-123'
      });

      expect(mockPrisma.blogComment.create).toHaveBeenCalledWith({
        data: expect.objectContaining({
          threadDepth: 3,
          parentId: 'parent-123'
        })
      });
    });

    it('should throw error if parent comment not found', async () => {
      mockPrisma.blogComment.findUnique.mockResolvedValue(null);

      await expect(
        commentService.createComment({
          blogId: 'blog-123',
          authorId: 'user-123',
          content: 'Reply',
          parentId: 'non-existent'
        })
      ).rejects.toThrow('Parent comment not found');
    });

    it('should throw error if parent belongs to different blog', async () => {
      mockPrisma.blogComment.findUnique.mockResolvedValue({
        id: 'parent-123',
        threadDepth: 0,
        blogId: 'different-blog'
      });

      await expect(
        commentService.createComment({
          blogId: 'blog-123',
          authorId: 'user-123',
          content: 'Reply',
          parentId: 'parent-123'
        })
      ).rejects.toThrow('Parent comment belongs to different blog');
    });

    it('should throw error if thread depth exceeds 5', async () => {
      mockPrisma.blogComment.findUnique.mockResolvedValue({
        id: 'parent-123',
        threadDepth: 5,
        blogId: 'blog-123'
      });

      await expect(
        commentService.createComment({
          blogId: 'blog-123',
          authorId: 'user-123',
          content: 'Deep reply',
          parentId: 'parent-123'
        })
      ).rejects.toThrow('Maximum thread depth exceeded');
    });

    it('should update parent reply count', async () => {
      mockPrisma.blogComment.findUnique
        .mockResolvedValueOnce({
          id: 'parent-123',
          threadDepth: 0,
          blogId: 'blog-123'
        })
        .mockResolvedValueOnce({ id: 'reply-123', replies: [] });
      
      mockPrisma.blogComment.create.mockResolvedValue({
        id: 'reply-123',
        parentId: 'parent-123'
      });
      mockPrisma.blogComment.update.mockResolvedValue({});

      await commentService.createComment({
        blogId: 'blog-123',
        authorId: 'user-123',
        content: 'Reply',
        parentId: 'parent-123'
      });

      expect(mockPrisma.blogComment.update).toHaveBeenCalledWith({
        where: { id: 'parent-123' },
        data: { replyCount: { increment: 1 } }
      });
    });
  });

  describe('createComment - Auto-moderation', () => {
    const publishedBlog = { id: 'blog-123', status: 'PUBLISHED' };

    beforeEach(() => {
      mockPrisma.blog.findUnique.mockResolvedValue(publishedBlog);
      mockPrisma.blog.update.mockResolvedValue({});
    });

    it('should mark as SPAM if spam keywords detected', async () => {
      const spamContents = [
        'This is spam content',
        'This is a bot comment',
        'Fake news here',
        'This is a scam'
      ];

      for (const content of spamContents) {
        mockPrisma.blogComment.create.mockResolvedValue({
          id: 'comment-123',
          status: CommentStatus.SPAM
        });
        mockPrisma.blogComment.findUnique.mockResolvedValue({
          id: 'comment-123',
          replies: []
        });

        await commentService.createComment({
          blogId: 'blog-123',
          authorId: 'user-123',
          content
        });

        expect(mockPrisma.blogComment.create).toHaveBeenCalledWith({
          data: expect.objectContaining({
            status: CommentStatus.SPAM
          })
        });
      }
    });

    it('should mark as PENDING if inappropriate keywords detected', async () => {
      const inappropriateContents = [
        'I hate this',
        'This is abuse',
        'Offensive content here'
      ];

      for (const content of inappropriateContents) {
        mockPrisma.blogComment.create.mockResolvedValue({
          id: 'comment-123',
          status: CommentStatus.PENDING
        });
        mockPrisma.blogComment.findUnique.mockResolvedValue({
          id: 'comment-123',
          replies: []
        });

        await commentService.createComment({
          blogId: 'blog-123',
          authorId: 'user-123',
          content
        });

        expect(mockPrisma.blogComment.create).toHaveBeenCalledWith({
          data: expect.objectContaining({
            status: CommentStatus.PENDING
          })
        });
      }
    });

    it('should auto-approve normal comments', async () => {
      mockPrisma.blogComment.create.mockResolvedValue({
        id: 'comment-123',
        status: CommentStatus.APPROVED
      });
      mockPrisma.blogComment.findUnique.mockResolvedValue({
        id: 'comment-123',
        replies: []
      });

      await commentService.createComment({
        blogId: 'blog-123',
        authorId: 'user-123',
        content: 'This is a normal comment without any issues'
      });

      expect(mockPrisma.blogComment.create).toHaveBeenCalledWith({
        data: expect.objectContaining({
          status: CommentStatus.APPROVED
        })
      });
    });

    it('should be case-insensitive for spam detection', async () => {
      mockPrisma.blogComment.create.mockResolvedValue({
        id: 'comment-123',
        status: CommentStatus.SPAM
      });
      mockPrisma.blogComment.findUnique.mockResolvedValue({
        id: 'comment-123',
        replies: []
      });

      await commentService.createComment({
        blogId: 'blog-123',
        authorId: 'user-123',
        content: 'This is SPAM content in UPPERCASE'
      });

      expect(mockPrisma.blogComment.create).toHaveBeenCalledWith({
        data: expect.objectContaining({
          status: CommentStatus.SPAM
        })
      });
    });
  });

  describe('moderateComment', () => {
    const existingComment = {
      id: 'comment-123',
      blogId: 'blog-123',
      content: 'Test comment',
      status: CommentStatus.PENDING
    };

    beforeEach(() => {
      mockPrisma.blogComment.findUnique.mockResolvedValue(existingComment);
      mockPrisma.blogComment.update.mockResolvedValue({
        ...existingComment,
        status: CommentStatus.APPROVED
      });
    });

    it('should approve comment', async () => {
      await commentService.moderateComment(
        'comment-123',
        ModerationAction.APPROVE,
        'moderator-123'
      );

      expect(mockPrisma.blogComment.update).toHaveBeenCalledWith({
        where: { id: 'comment-123' },
        data: expect.objectContaining({
          status: CommentStatus.APPROVED,
          moderatedBy: 'moderator-123',
          moderatedAt: expect.any(Date)
        })
      });
    });

    it('should reject comment', async () => {
      await commentService.moderateComment(
        'comment-123',
        ModerationAction.REJECT,
        'moderator-123',
        'Inappropriate content'
      );

      expect(mockPrisma.blogComment.update).toHaveBeenCalledWith({
        where: { id: 'comment-123' },
        data: expect.objectContaining({
          status: CommentStatus.REJECTED,
          moderatedBy: 'moderator-123',
          moderatedAt: expect.any(Date),
          moderationReason: 'Inappropriate content'
        })
      });
    });

    it('should mark as spam', async () => {
      await commentService.moderateComment(
        'comment-123',
        ModerationAction.MARK_SPAM,
        'moderator-123'
      );

      expect(mockPrisma.blogComment.update).toHaveBeenCalledWith({
        where: { id: 'comment-123' },
        data: expect.objectContaining({
          status: CommentStatus.SPAM
        })
      });
    });

    it('should hide comment', async () => {
      await commentService.moderateComment(
        'comment-123',
        ModerationAction.HIDE,
        'moderator-123'
      );

      expect(mockPrisma.blogComment.update).toHaveBeenCalledWith({
        where: { id: 'comment-123' },
        data: expect.objectContaining({
          status: CommentStatus.HIDDEN
        })
      });
    });

    it('should restore comment', async () => {
      await commentService.moderateComment(
        'comment-123',
        ModerationAction.RESTORE,
        'moderator-123'
      );

      expect(mockPrisma.blogComment.update).toHaveBeenCalledWith({
        where: { id: 'comment-123' },
        data: expect.objectContaining({
          status: CommentStatus.APPROVED
        })
      });
    });

    it('should throw error for invalid moderation action', async () => {
      await expect(
        commentService.moderateComment(
          'comment-123',
          'INVALID_ACTION' as any,
          'moderator-123'
        )
      ).rejects.toThrow('Invalid moderation action');
    });

    it('should throw error if comment not found', async () => {
      mockPrisma.blogComment.findUnique.mockResolvedValue(null);

      await expect(
        commentService.moderateComment(
          'non-existent',
          ModerationAction.APPROVE,
          'moderator-123'
        )
      ).rejects.toThrow('Comment not found');
    });
  });

  describe('toggleCommentLike', () => {
    const testComment = {
      id: 'comment-123',
      likeCount: 5
    };

    it('should like comment if not already liked', async () => {
      mockPrisma.blogComment.findUnique.mockResolvedValue(testComment);
      mockPrisma.commentLike.findUnique.mockResolvedValue(null);
      mockPrisma.commentLike.create.mockResolvedValue({});
      mockPrisma.blogComment.update.mockResolvedValue({
        likeCount: 6
      });

      const result = await commentService.toggleCommentLike('comment-123', 'user-123');

      expect(result.liked).toBe(true);
      expect(result.likeCount).toBe(6);
      expect(mockPrisma.commentLike.create).toHaveBeenCalledWith({
        data: { commentId: 'comment-123', userId: 'user-123' }
      });
      expect(mockPrisma.blogComment.update).toHaveBeenCalledWith({
        where: { id: 'comment-123' },
        data: { likeCount: { increment: 1 } },
        select: { likeCount: true }
      });
    });

    it('should unlike comment if already liked', async () => {
      const existingLike = {
        id: 'like-123',
        commentId: 'comment-123',
        userId: 'user-123'
      };

      mockPrisma.blogComment.findUnique.mockResolvedValue(testComment);
      mockPrisma.commentLike.findUnique.mockResolvedValue(existingLike);
      mockPrisma.commentLike.delete.mockResolvedValue({});
      mockPrisma.blogComment.update.mockResolvedValue({
        likeCount: 4
      });

      const result = await commentService.toggleCommentLike('comment-123', 'user-123');

      expect(result.liked).toBe(false);
      expect(result.likeCount).toBe(4);
      expect(mockPrisma.commentLike.delete).toHaveBeenCalledWith({
        where: { id: 'like-123' }
      });
      expect(mockPrisma.blogComment.update).toHaveBeenCalledWith({
        where: { id: 'comment-123' },
        data: { likeCount: { decrement: 1 } },
        select: { likeCount: true }
      });
    });

    it('should throw error if comment not found', async () => {
      mockPrisma.blogComment.findUnique.mockResolvedValue(null);

      await expect(
        commentService.toggleCommentLike('non-existent', 'user-123')
      ).rejects.toThrow('Comment not found');
    });
  });

  describe('deleteComment - Soft Delete', () => {
    const testComment = {
      id: 'comment-123',
      blogId: 'blog-123',
      authorId: 'author-123',
      parentId: 'parent-123'
    };

    it('should soft delete comment', async () => {
      mockPrisma.blogComment.findUnique.mockResolvedValue(testComment);
      mockPrisma.blogComment.update.mockResolvedValue({});
      mockPrisma.blog.update.mockResolvedValue({});

      await commentService.deleteComment('comment-123', 'author-123');

      expect(mockPrisma.blogComment.update).toHaveBeenCalledWith({
        where: { id: 'comment-123' },
        data: {
          deletedAt: expect.any(Date),
          content: '[Deleted]',
          contentHtml: '<p>[Deleted]</p>'
        }
      });
    });

    it('should update parent reply count', async () => {
      mockPrisma.blogComment.findUnique.mockResolvedValue(testComment);
      mockPrisma.blogComment.update.mockResolvedValue({});
      mockPrisma.blog.update.mockResolvedValue({});

      await commentService.deleteComment('comment-123', 'author-123');

      const calls = mockPrisma.blogComment.update.mock.calls;
      expect(calls).toContainEqual([{
        where: { id: 'parent-123' },
        data: { replyCount: { decrement: 1 } }
      }]);
    });

    it('should update blog comment count', async () => {
      mockPrisma.blogComment.findUnique.mockResolvedValue(testComment);
      mockPrisma.blogComment.update.mockResolvedValue({});
      mockPrisma.blog.update.mockResolvedValue({});

      await commentService.deleteComment('comment-123', 'author-123');

      expect(mockPrisma.blog.update).toHaveBeenCalledWith({
        where: { id: 'blog-123' },
        data: { commentCount: { decrement: 1 } }
      });
    });

    it('should only allow author to delete own comment', async () => {
      mockPrisma.blogComment.findUnique.mockResolvedValue(testComment);

      await expect(
        commentService.deleteComment('comment-123', 'other-user-id')
      ).rejects.toThrow('You can only delete your own comments');
    });

    it('should throw error if comment not found', async () => {
      mockPrisma.blogComment.findUnique.mockResolvedValue(null);

      await expect(
        commentService.deleteComment('non-existent', 'user-123')
      ).rejects.toThrow('Comment not found');
    });
  });

  describe('getBlogComments - Query Building', () => {
    it('should return root comments by default', async () => {
      mockPrisma.blogComment.findMany.mockResolvedValue([]);
      mockPrisma.blogComment.count.mockResolvedValue(0);

      await commentService.getBlogComments('blog-123');

      expect(mockPrisma.blogComment.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({
            blogId: 'blog-123',
            parentId: null,
            deletedAt: null
          })
        })
      );
    });

    it('should filter by status', async () => {
      mockPrisma.blogComment.findMany.mockResolvedValue([]);
      mockPrisma.blogComment.count.mockResolvedValue(0);

      await commentService.getBlogComments('blog-123', {
        status: CommentStatus.APPROVED
      });

      expect(mockPrisma.blogComment.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({
            status: CommentStatus.APPROVED
          })
        })
      );
    });

    it('should search by content', async () => {
      mockPrisma.blogComment.findMany.mockResolvedValue([]);
      mockPrisma.blogComment.count.mockResolvedValue(0);

      await commentService.getBlogComments('blog-123', {
        searchTerm: 'javascript'
      });

      expect(mockPrisma.blogComment.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({
            content: {
              contains: 'javascript',
              mode: 'insensitive'
            }
          })
        })
      );
    });

    it('should include nested replies', async () => {
      mockPrisma.blogComment.findMany.mockResolvedValue([]);
      mockPrisma.blogComment.count.mockResolvedValue(0);

      await commentService.getBlogComments('blog-123');

      expect(mockPrisma.blogComment.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          include: expect.objectContaining({
            replies: expect.any(Object)
          })
        })
      );
    });

    it('should exclude rejected comments from replies', async () => {
      mockPrisma.blogComment.findMany.mockResolvedValue([]);
      mockPrisma.blogComment.count.mockResolvedValue(0);

      await commentService.getBlogComments('blog-123');

      const call = mockPrisma.blogComment.findMany.mock.calls[0];
      const repliesInclude = call?.[0]?.include?.replies;

      expect(repliesInclude?.where).toMatchObject({
        status: { not: CommentStatus.REJECTED }
      });
    });

    it('should limit nested replies to 5', async () => {
      mockPrisma.blogComment.findMany.mockResolvedValue([]);
      mockPrisma.blogComment.count.mockResolvedValue(0);

      await commentService.getBlogComments('blog-123');

      const call = mockPrisma.blogComment.findMany.mock.calls[0];
      const nestedReplies = call?.[0]?.include?.replies?.include?.replies;

      expect(nestedReplies?.take).toBe(5);
    });
  });

  describe('getCommentStats', () => {
    it('should return comment statistics', async () => {
      mockPrisma.blogComment.groupBy.mockResolvedValue([
        { status: CommentStatus.APPROVED, _count: { id: 10 } },
        { status: CommentStatus.PENDING, _count: { id: 5 } },
        { status: CommentStatus.SPAM, _count: { id: 2 } }
      ]);
      mockPrisma.blogComment.aggregate.mockResolvedValue({
        _avg: { threadDepth: 1.5 }
      });
      mockPrisma.blogComment.count
        .mockResolvedValueOnce(12) // topLevelComments
        .mockResolvedValueOnce(5);  // repliesCount

      const stats = await commentService.getCommentStats();

      expect(stats.total).toBe(17);
      expect(stats.byStatus[CommentStatus.APPROVED]).toBe(10);
      expect(stats.byStatus[CommentStatus.PENDING]).toBe(5);
      expect(stats.byStatus[CommentStatus.SPAM]).toBe(2);
      expect(stats.averageThreadDepth).toBe(1.5);
      expect(stats.topLevelComments).toBe(12);
      expect(stats.repliesCount).toBe(5);
    });

    it('should filter by blogId if provided', async () => {
      mockPrisma.blogComment.groupBy.mockResolvedValue([]);
      mockPrisma.blogComment.aggregate.mockResolvedValue({ _avg: { threadDepth: 0 } });
      mockPrisma.blogComment.count.mockResolvedValue(0);

      await commentService.getCommentStats('blog-123');

      expect(mockPrisma.blogComment.groupBy).toHaveBeenCalledWith({
        by: ['status'],
        where: { blogId: 'blog-123' },
        _count: { id: true }
      });
    });

    it('should initialize all status counts to 0', async () => {
      mockPrisma.blogComment.groupBy.mockResolvedValue([]);
      mockPrisma.blogComment.aggregate.mockResolvedValue({ _avg: { threadDepth: 0 } });
      mockPrisma.blogComment.count.mockResolvedValue(0);

      const stats = await commentService.getCommentStats();

      expect(stats.byStatus[CommentStatus.APPROVED]).toBe(0);
      expect(stats.byStatus[CommentStatus.PENDING]).toBe(0);
      expect(stats.byStatus[CommentStatus.REJECTED]).toBe(0);
      expect(stats.byStatus[CommentStatus.SPAM]).toBe(0);
      expect(stats.byStatus[CommentStatus.HIDDEN]).toBe(0);
    });
  });

  describe('updateComment - Author Ownership', () => {
    const existingComment = {
      id: 'comment-123',
      authorId: 'author-123',
      content: 'Original content'
    };

    beforeEach(() => {
      mockPrisma.blogComment.findUnique.mockResolvedValue(existingComment);
      mockPrisma.blogComment.update.mockResolvedValue({
        ...existingComment,
        content: 'Updated content'
      });
    });

    it('should allow author to edit own comment content', async () => {
      await commentService.updateComment(
        'comment-123',
        { content: 'Updated content' },
        'author-123'
      );

      expect(mockPrisma.blogComment.update).toHaveBeenCalledWith({
        where: { id: 'comment-123' },
        data: expect.objectContaining({
          content: 'Updated content'
        })
      });
    });

    it('should deny other users from editing comment content', async () => {
      await expect(
        commentService.updateComment(
          'comment-123',
          { content: 'Updated' },
          'other-user-id'
        )
      ).rejects.toThrow('You can only edit your own comments');
    });

    it('should allow moderator to update status without being author', async () => {
      await commentService.updateComment(
        'comment-123',
        { status: CommentStatus.APPROVED },
        'moderator-123'
      );

      expect(mockPrisma.blogComment.update).toHaveBeenCalledWith({
        where: { id: 'comment-123' },
        data: expect.objectContaining({
          status: CommentStatus.APPROVED,
          moderatedBy: 'moderator-123',
          moderatedAt: expect.any(Date)
        })
      });
    });
  });

  describe('Edge Cases', () => {
    it('should handle thread depth exactly at limit (5)', async () => {
      mockPrisma.blog.findUnique.mockResolvedValue({
        id: 'blog-123',
        status: 'PUBLISHED'
      });
      mockPrisma.blogComment.findUnique
        .mockResolvedValueOnce({
          id: 'parent-123',
          threadDepth: 4,
          blogId: 'blog-123'
        })
        .mockResolvedValueOnce({ id: 'reply-123', replies: [] });
      
      mockPrisma.blogComment.create.mockResolvedValue({
        id: 'reply-123',
        threadDepth: 5
      });
      mockPrisma.blogComment.update.mockResolvedValue({});
      mockPrisma.blog.update.mockResolvedValue({});

      // threadDepth 4 → 5 should work
      await expect(
        commentService.createComment({
          blogId: 'blog-123',
          authorId: 'user-123',
          content: 'Reply at depth 5',
          parentId: 'parent-123'
        })
      ).resolves.toBeDefined();
    });

    it('should reject thread depth beyond limit (6)', async () => {
      mockPrisma.blog.findUnique.mockResolvedValue({
        id: 'blog-123',
        status: 'PUBLISHED'
      });
      mockPrisma.blogComment.findUnique.mockResolvedValue({
        id: 'parent-123',
        threadDepth: 5,
        blogId: 'blog-123'
      });

      // threadDepth 5 → 6 should fail
      await expect(
        commentService.createComment({
          blogId: 'blog-123',
          authorId: 'user-123',
          content: 'Too deep',
          parentId: 'parent-123'
        })
      ).rejects.toThrow('Maximum thread depth exceeded');
    });

    it('should handle null parentId correctly', async () => {
      mockPrisma.blog.findUnique.mockResolvedValue({
        id: 'blog-123',
        status: 'PUBLISHED'
      });
      mockPrisma.blogComment.create.mockResolvedValue({
        id: 'comment-123',
        threadDepth: 0,
        parentId: null
      });
      mockPrisma.blogComment.findUnique.mockResolvedValue({
        id: 'comment-123',
        replies: []
      });
      mockPrisma.blog.update.mockResolvedValue({});

      await commentService.createComment({
        blogId: 'blog-123',
        authorId: 'user-123',
        content: 'Root comment',
        parentId: undefined
      });

      expect(mockPrisma.blogComment.create).toHaveBeenCalledWith({
        data: expect.objectContaining({
          parentId: null,
          threadDepth: 0
        })
      });
    });
  });
});

