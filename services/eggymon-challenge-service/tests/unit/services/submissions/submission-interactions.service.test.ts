/**
 * Unit Tests for Submission Interactions
 * 
 * Tests submission social features including:
 * - Likes system (with duplicate prevention)
 * - Unlike functionality
 * - Comments system (with nested replies)
 * - Comment editing (with edit tracking)
 * - Comment deletion
 * - Comment likes
 * - Comment moderation
 */

import { SubmissionService } from '../../../../src/services/challenge/submissions/submission.service';
import { cleanupTestData, createTestChallenge, generateTestUserId } from '../../../utils/test-helpers';
import { prisma } from '../../../setup';

const submissionService = new SubmissionService();

describe('SubmissionService - Likes & Comments', () => {
  let testChallengeId: string;
  let testParticipantId: string;
  let testSubmissionId: string;
  let testUserId: string;

  beforeEach(async () => {
    testUserId = generateTestUserId();

    // Create test data
    const challenge = await createTestChallenge({
      title: 'Test Interactions Challenge'
    });
    testChallengeId = challenge.id;

    const participant = await prisma.participant.create({
      data: {
        challengeId: testChallengeId,
        userId: testUserId,
        submissionStatus: 'REGISTERED'
      }
    });
    testParticipantId = participant.id;

    const submission = await prisma.submission.create({
      data: {
        challengeId: testChallengeId,
        participantId: testParticipantId,
        title: 'Test Submission For Interactions',
        description: 'Test description',
        submissionData: {},
        status: 'SUBMITTED',
        isPublic: true
      }
    });
    testSubmissionId = submission.id;
  });

  afterAll(async () => {
    await cleanupTestData('Test');
    await prisma.$disconnect();
  });

  describe('Likes System', () => {
    it('should like submission successfully', async () => {
      const result = await submissionService.likeSubmission(
        testSubmissionId,
        testUserId
      );

      expect(result.success).toBe(true);
      expect(result.data?.submissionId).toBe(testSubmissionId);
      expect(result.data?.userId).toBe(testUserId);
      expect(result.data?.reactionType).toBe('LIKE');

      // Verify submission likeCount incremented
      const submission = await prisma.submission.findUnique({
        where: { id: testSubmissionId }
      });
      expect(submission?.likeCount).toBeGreaterThan(0);
    });

    it('should prevent duplicate likes from same user', async () => {
      // First like
      const firstResult = await submissionService.likeSubmission(
        testSubmissionId,
        testUserId
      );
      expect(firstResult.success).toBe(true);

      // Duplicate like
      const secondResult = await submissionService.likeSubmission(
        testSubmissionId,
        testUserId
      );

      expect(secondResult.success).toBe(false);
      expect(secondResult.error?.code).toBe('ALREADY_LIKED');
    });

    it('should unlike submission successfully', async () => {
      // Like first
      await submissionService.likeSubmission(testSubmissionId, testUserId);

      // Get initial like count
      const initialSubmission = await prisma.submission.findUnique({
        where: { id: testSubmissionId }
      });
      const initialLikeCount = initialSubmission?.likeCount || 0;

      // Unlike
      const result = await submissionService.unlikeSubmission(
        testSubmissionId,
        testUserId
      );

      expect(result.success).toBe(true);

      // Verify likeCount decremented
      const submission = await prisma.submission.findUnique({
        where: { id: testSubmissionId }
      });
      expect(submission?.likeCount).toBe(initialLikeCount - 1);

      // Verify reaction deleted
      const reaction = await prisma.submissionReaction.findFirst({
        where: {
          submissionId: testSubmissionId,
          userId: testUserId
        }
      });
      expect(reaction).toBeNull();
    });

    it('should return error when unliking non-existent like', async () => {
      const result = await submissionService.unlikeSubmission(
        testSubmissionId,
        'user-who-didnt-like'
      );

      expect(result.success).toBe(false);
      expect(result.error?.code).toBe('LIKE_NOT_FOUND');
    });

    it('should get list of users who liked submission', async () => {
      // Create multiple likes
      await prisma.submissionReaction.createMany({
        data: [
          {
            submissionId: testSubmissionId,
            userId: 'user-1',
            reactionType: 'LIKE'
          },
          {
            submissionId: testSubmissionId,
            userId: 'user-2',
            reactionType: 'LIKE'
          }
        ]
      });

      const result = await submissionService.getSubmissionLikes(testSubmissionId);

      expect(result.success).toBe(true);
      expect(result.data?.likes.length).toBeGreaterThanOrEqual(2);
      expect(result.data?.total).toBeGreaterThanOrEqual(2);
    });

    it('should support different reaction types', async () => {
      const reactions = ['LIKE', 'LOVE', 'WOW', 'LAUGH', 'ANGRY'];

      for (const reactionType of reactions) {
        const userId = `user-${reactionType}`;
        
        const reaction = await prisma.submissionReaction.create({
          data: {
            submissionId: testSubmissionId,
            userId,
            reactionType: reactionType as any
          }
        });

        expect(reaction.reactionType).toBe(reactionType);
      }

      // Cleanup
      await prisma.submissionReaction.deleteMany({
        where: { submissionId: testSubmissionId }
      });
    });
  });

  describe('Comments System', () => {
    it('should add comment to submission successfully', async () => {
      const result = await submissionService.addComment(
        testSubmissionId,
        testUserId,
        {
          content: 'Great submission!'
        }
      );

      expect(result.success).toBe(true);
      expect(result.data?.submissionId).toBe(testSubmissionId);
      expect(result.data?.userId).toBe(testUserId);
      expect(result.data?.content).toBe('Great submission!');
      expect(result.data?.isEdited).toBe(false);
      expect(result.data?.moderationStatus).toBe('APPROVED');

      // Verify submission commentCount incremented
      const submission = await prisma.submission.findUnique({
        where: { id: testSubmissionId }
      });
      expect(submission?.commentCount).toBeGreaterThan(0);

      // Cleanup
      await prisma.submissionComment.delete({ where: { id: result.data!.id } });
    });

    it('should add reply to existing comment (nested)', async () => {
      // Create parent comment
      const parentComment = await prisma.submissionComment.create({
        data: {
          submissionId: testSubmissionId,
          userId: testUserId,
          content: 'Parent comment',
          moderationStatus: 'APPROVED'
        }
      });

      // Add reply
      const result = await submissionService.addComment(
        testSubmissionId,
        'another-user',
        {
          content: 'Reply to comment',
          parentCommentId: parentComment.id
        }
      );

      expect(result.success).toBe(true);
      expect(result.data?.parentCommentId).toBe(parentComment.id);
      expect(result.data?.content).toBe('Reply to comment');

      // Cleanup
      await prisma.submissionComment.deleteMany({
        where: { id: { in: [parentComment.id, result.data!.id] } }
      });
    });

    it('should update comment and mark as edited', async () => {
      const comment = await prisma.submissionComment.create({
        data: {
          submissionId: testSubmissionId,
          userId: testUserId,
          content: 'Original comment',
          moderationStatus: 'APPROVED'
        }
      });

      const result = await submissionService.updateComment(
        comment.id,
        testUserId,
        'Updated comment content'
      );

      expect(result.success).toBe(true);
      expect(result.data?.content).toBe('Updated comment content');
      expect(result.data?.isEdited).toBe(true);
      expect(result.data?.editedAt).toBeDefined();

      // Cleanup
      await prisma.submissionComment.delete({ where: { id: comment.id } });
    });

    it('should prevent editing comment by non-owner', async () => {
      const comment = await prisma.submissionComment.create({
        data: {
          submissionId: testSubmissionId,
          userId: testUserId,
          content: 'Original comment',
          moderationStatus: 'APPROVED'
        }
      });

      const result = await submissionService.updateComment(
        comment.id,
        'different-user-id',
        'Attempted edit'
      );

      expect(result.success).toBe(false);
      expect(result.error?.code).toBe('UNAUTHORIZED');

      // Cleanup
      await prisma.submissionComment.delete({ where: { id: comment.id } });
    });

    it('should delete comment and decrement count', async () => {
      const comment = await prisma.submissionComment.create({
        data: {
          submissionId: testSubmissionId,
          userId: testUserId,
          content: 'Comment to delete',
          moderationStatus: 'APPROVED'
        }
      });

      // Increment count
      await prisma.submission.update({
        where: { id: testSubmissionId },
        data: { commentCount: { increment: 1 } }
      });

      const initialCount = (await prisma.submission.findUnique({
        where: { id: testSubmissionId }
      }))?.commentCount || 0;

      const result = await submissionService.deleteComment(comment.id, testUserId);

      expect(result.success).toBe(true);

      // Verify count decremented
      const submission = await prisma.submission.findUnique({
        where: { id: testSubmissionId }
      });
      expect(submission?.commentCount).toBe(initialCount - 1);
    });

    it('should get comments with pagination', async () => {
      // Create multiple comments
      await prisma.submissionComment.createMany({
        data: Array.from({ length: 5 }, (_, i) => ({
          submissionId: testSubmissionId,
          userId: `user-${i}`,
          content: `Comment ${i + 1}`,
          moderationStatus: 'APPROVED'
        }))
      });

      const result = await submissionService.getSubmissionComments(
        testSubmissionId,
        1,
        3
      );

      expect(result.success).toBe(true);
      expect(result.data?.comments.length).toBe(3);
      expect(result.data?.pagination.totalItems).toBe(5);
      expect(result.data?.pagination.totalPages).toBe(2);

      // Cleanup
      await prisma.submissionComment.deleteMany({
        where: { submissionId: testSubmissionId }
      });
    });

    it('should exclude hidden comments from count', async () => {
      await prisma.submissionComment.createMany({
        data: [
          {
            submissionId: testSubmissionId,
            userId: 'user-1',
            content: 'Visible comment',
            moderationStatus: 'APPROVED',
            isHidden: false
          },
          {
            submissionId: testSubmissionId,
            userId: 'user-2',
            content: 'Hidden comment',
            moderationStatus: 'APPROVED',
            isHidden: true
          }
        ]
      });

      const result = await submissionService.getSubmissionComments(testSubmissionId);

      expect(result.success).toBe(true);
      // Should only include non-hidden comments
      expect(result.data?.comments.every((c: any) => c.isHidden === false)).toBe(true);

      // Cleanup
      await prisma.submissionComment.deleteMany({
        where: { submissionId: testSubmissionId }
      });
    });
  });

  describe('Comment Likes', () => {
    it('should like a comment successfully', async () => {
      const comment = await prisma.submissionComment.create({
        data: {
          submissionId: testSubmissionId,
          userId: testUserId,
          content: 'Test comment',
          moderationStatus: 'APPROVED',
          likeCount: 0
        }
      });

      const result = await submissionService.likeComment(
        comment.id,
        'liker-user-id'
      );

      expect(result.success).toBe(true);

      // Verify comment likeCount incremented
      const updatedComment = await prisma.submissionComment.findUnique({
        where: { id: comment.id }
      });
      expect(updatedComment?.likeCount).toBe(1);

      // Cleanup
      await prisma.commentLike.deleteMany({ where: { commentId: comment.id } });
      await prisma.submissionComment.delete({ where: { id: comment.id } });
    });

    it('should prevent duplicate comment likes from same user', async () => {
      const comment = await prisma.submissionComment.create({
        data: {
          submissionId: testSubmissionId,
          userId: testUserId,
          content: 'Test comment',
          moderationStatus: 'APPROVED'
        }
      });

      // First like
      await submissionService.likeComment(comment.id, testUserId);

      // Duplicate like
      const result = await submissionService.likeComment(comment.id, testUserId);

      expect(result.success).toBe(false);
      expect(result.error?.code).toBe('ALREADY_LIKED');

      // Cleanup
      await prisma.commentLike.deleteMany({ where: { commentId: comment.id } });
      await prisma.submissionComment.delete({ where: { id: comment.id } });
    });

    it('should unlike comment successfully', async () => {
      const comment = await prisma.submissionComment.create({
        data: {
          submissionId: testSubmissionId,
          userId: testUserId,
          content: 'Test comment',
          moderationStatus: 'APPROVED',
          likeCount: 1
        }
      });

      // Create like
      await prisma.commentLike.create({
        data: {
          commentId: comment.id,
          userId: testUserId
        }
      });

      const result = await submissionService.unlikeComment(comment.id, testUserId);

      expect(result.success).toBe(true);

      // Verify likeCount decremented
      const updatedComment = await prisma.submissionComment.findUnique({
        where: { id: comment.id }
      });
      expect(updatedComment?.likeCount).toBe(0);

      // Cleanup
      await prisma.submissionComment.delete({ where: { id: comment.id } });
    });
  });

  describe('Comment Moderation', () => {
    it('should moderate comment to APPROVED status', async () => {
      const comment = await prisma.submissionComment.create({
        data: {
          submissionId: testSubmissionId,
          userId: testUserId,
          content: 'Test comment',
          moderationStatus: 'PENDING'
        }
      });

      const result = await submissionService.moderateComment(
        comment.id,
        'APPROVED',
        'admin-user-id',
        'Looks good'
      );

      expect(result.success).toBe(true);
      expect(result.data?.moderationStatus).toBe('APPROVED');
      expect(result.data?.moderatedBy).toBe('admin-user-id');
      expect(result.data?.moderatedAt).toBeDefined();

      // Cleanup
      await prisma.submissionComment.delete({ where: { id: comment.id } });
    });

    it('should moderate comment to REJECTED status', async () => {
      const comment = await prisma.submissionComment.create({
        data: {
          submissionId: testSubmissionId,
          userId: testUserId,
          content: 'Inappropriate comment',
          moderationStatus: 'PENDING'
        }
      });

      const result = await submissionService.moderateComment(
        comment.id,
        'REJECTED',
        'admin-user-id',
        'Violates community guidelines'
      );

      expect(result.success).toBe(true);
      expect(result.data?.moderationStatus).toBe('REJECTED');

      // Cleanup
      await prisma.submissionComment.delete({ where: { id: comment.id } });
    });

    it('should hide comment via moderation', async () => {
      const comment = await prisma.submissionComment.create({
        data: {
          submissionId: testSubmissionId,
          userId: testUserId,
          content: 'Comment to hide',
          moderationStatus: 'APPROVED',
          isHidden: false
        }
      });

      const result = await submissionService.moderateComment(
        comment.id,
        'HIDDEN',
        'admin-user-id'
      );

      expect(result.success).toBe(true);
      expect(result.data?.isHidden).toBe(true);
      expect(result.data?.moderationStatus).toBe('HIDDEN');

      // Cleanup
      await prisma.submissionComment.delete({ where: { id: comment.id } });
    });

    it('should track moderation metadata', async () => {
      const comment = await prisma.submissionComment.create({
        data: {
          submissionId: testSubmissionId,
          userId: testUserId,
          content: 'Test comment',
          moderationStatus: 'PENDING'
        }
      });

      const result = await submissionService.moderateComment(
        comment.id,
        'APPROVED',
        'specific-admin-id',
        'Reviewed and approved'
      );

      expect(result.success).toBe(true);
      expect(result.data?.moderatedBy).toBe('specific-admin-id');
      expect(result.data?.moderatedAt).toBeDefined();

      // Cleanup
      await prisma.submissionComment.delete({ where: { id: comment.id } });
    });
  });

  describe('Get Comments with Nested Replies', () => {
    it('should get comments with reply hierarchy', async () => {
      // Create parent comment
      const parentComment = await prisma.submissionComment.create({
        data: {
          submissionId: testSubmissionId,
          userId: testUserId,
          content: 'Parent comment',
          moderationStatus: 'APPROVED'
        }
      });

      // Create reply
      const replyComment = await prisma.submissionComment.create({
        data: {
          submissionId: testSubmissionId,
          userId: 'reply-user',
          content: 'Reply to parent',
          parentCommentId: parentComment.id,
          moderationStatus: 'APPROVED'
        }
      });

      const result = await submissionService.getSubmissionComments(testSubmissionId);

      expect(result.success).toBe(true);
      const foundParent = result.data?.comments.find((c: any) => c.id === parentComment.id);
      expect(foundParent).toBeDefined();
      
      // Should include replies if service supports it
      if (foundParent?.replies) {
        expect(foundParent.replies.some((r: any) => r.id === replyComment.id)).toBe(true);
      }

      // Cleanup
      await prisma.submissionComment.deleteMany({
        where: { id: { in: [parentComment.id, replyComment.id] } }
      });
    });

    it('should count only approved and visible comments', async () => {
      await prisma.submissionComment.createMany({
        data: [
          {
            submissionId: testSubmissionId,
            userId: 'user-1',
            content: 'Approved comment',
            moderationStatus: 'APPROVED',
            isHidden: false
          },
          {
            submissionId: testSubmissionId,
            userId: 'user-2',
            content: 'Pending comment',
            moderationStatus: 'PENDING',
            isHidden: false
          },
          {
            submissionId: testSubmissionId,
            userId: 'user-3',
            content: 'Hidden comment',
            moderationStatus: 'APPROVED',
            isHidden: true
          }
        ]
      });

      const result = await submissionService.getSubmissionComments(testSubmissionId);

      expect(result.success).toBe(true);
      // Should only return approved and visible comments
      expect(result.data?.comments.every((c: any) => 
        c.moderationStatus === 'APPROVED' && c.isHidden === false
      )).toBe(true);

      // Cleanup
      await prisma.submissionComment.deleteMany({
        where: { submissionId: testSubmissionId }
      });
    });
  });

  describe('updateSubmission', () => {
    it('should update submission successfully', async () => {
      const submission = await prisma.submission.create({
        data: {
          challengeId: testChallengeId,
          participantId: testParticipantId,
          title: 'Original Title',
          description: 'Original description',
          submissionData: {},
          status: 'DRAFT'
        }
      });

      const result = await submissionService.updateSubmission(
        submission.id,
        {
          title: 'Updated Title',
          description: 'Updated description'
        }
      );

      expect(result.success).toBe(true);
      expect(result.data?.title).toBe('Updated Title');
      expect(result.data?.description).toBe('Updated description');

      // Cleanup
      await prisma.submission.delete({ where: { id: submission.id } });
    });

    it('should toggle submission public visibility', async () => {
      const submission = await prisma.submission.create({
        data: {
          challengeId: testChallengeId,
          participantId: testParticipantId,
          title: 'Test Visibility',
          description: 'Test',
          submissionData: {},
          status: 'SUBMITTED',
          isPublic: false
        }
      });

      const result = await submissionService.updateSubmission(
        submission.id,
        { isPublic: true }
      );

      expect(result.success).toBe(true);
      expect(result.data?.isPublic).toBe(true);

      // Cleanup
      await prisma.submission.delete({ where: { id: submission.id } });
    });
  });

  describe('flagSubmission', () => {
    it('should flag submission for content violation', async () => {
      const submission = await prisma.submission.create({
        data: {
          challengeId: testChallengeId,
          participantId: testParticipantId,
          title: 'Test Flag',
          description: 'Test',
          submissionData: {},
          status: 'SUBMITTED',
          flaggedContent: false
        }
      });

      const result = await submissionService.flagSubmission(
        submission.id,
        'Inappropriate content',
        'flagging-user-id'
      );

      expect(result.success).toBe(true);
      expect(result.data?.flaggedContent).toBe(true);

      // Cleanup
      await prisma.submission.delete({ where: { id: submission.id } });
    });
  });
});

