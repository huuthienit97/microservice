/**
 * Comment Test Data Factory
 * 
 * Generate test data cho comments và moderation scenarios
 */

import { CommentStatus } from '../../prisma/generated/client';

/**
 * Comment creation data
 */
export interface CommentFactoryData {
  blogId?: string;
  authorId?: string;
  content?: string;
  contentHtml?: string;
  parentId?: string;
  threadDepth?: number;
  status?: CommentStatus;
  ipAddress?: string;
  userAgent?: string;
}

/**
 * Generate comment test data
 * 
 * @param overrides - Optional overrides for default values
 * @returns Comment creation data
 */
export function generateCommentData(overrides?: Partial<CommentFactoryData>): CommentFactoryData {
  const content = overrides?.content || `This is a test comment created at ${Date.now()}`;
  
  return {
    blogId: overrides?.blogId || 'test-blog-id',
    authorId: overrides?.authorId || 'test-user-id',
    content,
    contentHtml: overrides?.contentHtml || `<p>${content}</p>`,
    parentId: overrides?.parentId,
    threadDepth: overrides?.threadDepth || 0,
    status: overrides?.status || CommentStatus.PENDING,
    ipAddress: overrides?.ipAddress || '127.0.0.1',
    userAgent: overrides?.userAgent || 'Mozilla/5.0 Test Browser',
    ...overrides
  };
}

/**
 * Generate pending comment
 * 
 * @param overrides - Optional overrides
 * @returns Pending comment data
 */
export function generatePendingComment(overrides?: Partial<CommentFactoryData>): CommentFactoryData {
  return generateCommentData({
    status: CommentStatus.PENDING,
    ...overrides
  });
}

/**
 * Generate approved comment
 * 
 * @param overrides - Optional overrides
 * @returns Approved comment data
 */
export function generateApprovedComment(overrides?: Partial<CommentFactoryData>): CommentFactoryData {
  return generateCommentData({
    status: CommentStatus.APPROVED,
    ...overrides
  });
}

/**
 * Generate rejected comment
 * 
 * @param overrides - Optional overrides
 * @returns Rejected comment data
 */
export function generateRejectedComment(overrides?: Partial<CommentFactoryData>): CommentFactoryData {
  return generateCommentData({
    status: CommentStatus.REJECTED,
    content: 'This comment was rejected due to policy violation',
    ...overrides
  });
}

/**
 * Generate spam comment
 * 
 * @param overrides - Optional overrides
 * @returns Spam comment data
 */
export function generateSpamComment(overrides?: Partial<CommentFactoryData>): CommentFactoryData {
  return generateCommentData({
    status: CommentStatus.SPAM,
    content: 'BUY NOW! CLICK HERE! FREE MONEY! Visit my website at spam-site.com',
    ...overrides
  });
}

/**
 * Generate reply comment (threaded)
 * 
 * @param parentCommentId - Parent comment ID
 * @param threadDepth - Thread depth level
 * @param overrides - Optional overrides
 * @returns Reply comment data
 */
export function generateReplyComment(
  parentCommentId: string,
  threadDepth: number = 1,
  overrides?: Partial<CommentFactoryData>
): CommentFactoryData {
  return generateCommentData({
    parentId: parentCommentId,
    threadDepth,
    content: `Reply at depth ${threadDepth}: ${Date.now()}`,
    ...overrides
  });
}

/**
 * Generate comment thread (nested replies)
 * 
 * @param blogId - Blog ID
 * @param depth - Maximum thread depth
 * @returns Array of comment data (parent + replies)
 */
export function generateCommentThread(blogId: string, depth: number = 3): CommentFactoryData[] {
  const comments: CommentFactoryData[] = [];
  
  // Parent comment
  const parentComment = generateApprovedComment({
    blogId,
    content: 'This is the parent comment'
  });
  comments.push(parentComment);
  
  // Generate nested replies
  let currentParentId = 'parent-comment-id';
  for (let i = 1; i <= depth; i++) {
    const reply = generateReplyComment(currentParentId, i, {
      blogId,
      content: `Reply at level ${i}`
    });
    comments.push(reply);
    currentParentId = `reply-${i}-id`;
  }
  
  return comments;
}

/**
 * Generate multiple comments for a blog
 * 
 * @param blogId - Blog ID
 * @param count - Number of comments
 * @param overrides - Optional overrides
 * @returns Array of comment data
 */
export function generateMultipleComments(
  blogId: string,
  count: number,
  overrides?: Partial<CommentFactoryData>
): CommentFactoryData[] {
  return Array.from({ length: count }, (_, index) => 
    generateCommentData({
      blogId,
      content: `Test comment ${index + 1} for blog ${blogId}`,
      authorId: `user-${index + 1}`,
      ...overrides
    })
  );
}

/**
 * Generate comment with moderation info
 * 
 * @param status - Comment status after moderation
 * @param moderatorId - Moderator user ID
 * @param reason - Moderation reason
 * @param overrides - Optional overrides
 * @returns Comment data with moderation info
 */
export function generateModeratedComment(
  status: CommentStatus,
  moderatorId: string,
  reason?: string,
  overrides?: Partial<CommentFactoryData & { moderatedBy?: string; moderationReason?: string }>
): CommentFactoryData & { moderatedBy?: string; moderationReason?: string } {
  return {
    ...generateCommentData({
      status,
      ...overrides
    }),
    moderatedBy: moderatorId,
    moderationReason: reason || `Comment ${status.toLowerCase()} by moderator`
  };
}

/**
 * Generate comment with likes
 * 
 * @param likeCount - Number of likes
 * @param overrides - Optional overrides
 * @returns Comment data with like count
 */
export function generateCommentWithLikes(
  likeCount: number,
  overrides?: Partial<CommentFactoryData>
): CommentFactoryData & { likeCount: number } {
  return {
    ...generateApprovedComment(overrides),
    likeCount
  };
}

/**
 * Generate comments by different users
 * 
 * @param blogId - Blog ID
 * @param userIds - Array of user IDs
 * @returns Array of comments from different users
 */
export function generateCommentsByUsers(blogId: string, userIds: string[]): CommentFactoryData[] {
  return userIds.map((userId, index) => 
    generateApprovedComment({
      blogId,
      authorId: userId,
      content: `Comment from user ${userId} - ${index + 1}`
    })
  );
}

/**
 * Check if comment content is spam-like
 * 
 * @param content - Comment content
 * @returns Boolean indicating if content looks like spam
 */
export function isSpamLikeContent(content: string): boolean {
  const spamKeywords = [
    'buy now', 'click here', 'free money', 'winner', 'congratulations',
    'limited time', 'act now', 'special offer', 'visit my website'
  ];
  
  const lowerContent = content.toLowerCase();
  return spamKeywords.some(keyword => lowerContent.includes(keyword));
}

/**
 * Generate comment with excessive capitalization (spam indicator)
 * 
 * @param overrides - Optional overrides
 * @returns Comment data that looks spammy
 */
export function generateSpammyComment(overrides?: Partial<CommentFactoryData>): CommentFactoryData {
  return generateCommentData({
    content: 'CHECK THIS OUT!!! AMAZING OFFER!!! CLICK NOW!!!',
    status: CommentStatus.PENDING,
    ...overrides
  });
}

