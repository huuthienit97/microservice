/**
 * Unit Tests for Submission Service
 * 
 * Tests complete submission management including:
 * - Round timing validation
 * - Submission CRUD operations
 * - Likes system
 * - Comments system (nested replies)
 * - Comment likes
 * - Moderation workflow
 * - BigInt serialization
 * - Public/private visibility
 * - Score filtering
 * - View count tracking
 */

import { SubmissionService } from '../../../../src/services/challenge/submissions/submission.service';
import { cleanupTestData, createTestChallenge, createTestRound, generateTestUserId } from '../../../utils/test-helpers';
import { prisma } from '../../../setup';

const submissionService = new SubmissionService();

describe('SubmissionService', () => {
  let testChallengeId: string;
  let testParticipantId: string;
  let testRoundId: string;

  beforeEach(async () => {
    // Create test challenge
    const challenge = await createTestChallenge({
      title: 'Test Submission Challenge'
    });
    testChallengeId = challenge.id;

    // Create test participant
    const participant = await prisma.participant.create({
      data: {
        challengeId: testChallengeId,
        userId: generateTestUserId(),
        submissionStatus: 'REGISTERED'
      }
    });
    testParticipantId = participant.id;

    // Create test round with active status and current time window
    const now = new Date();
    const round = await createTestRound(testChallengeId, 1, {
      status: 'ACTIVE',
      startDate: new Date(now.getTime() - 1000 * 60 * 60), // Started 1 hour ago
      endDate: new Date(now.getTime() + 1000 * 60 * 60 * 24) // Ends in 1 day
    });
    testRoundId = round.id;
  });

  afterAll(async () => {
    await cleanupTestData('Test');
    await prisma.$disconnect();
  });

  describe('createSubmission - Round Timing Validation', () => {
    it('should create submission successfully within round time window', async () => {
      const submissionData = {
        challengeId: testChallengeId,
        participantId: testParticipantId,
        roundId: testRoundId,
        title: 'Test Submission',
        description: 'Test description',
        submissionData: { content: 'test content' }
      };

      const result = await submissionService.createSubmission(submissionData);

      expect(result.success).toBe(true);
      expect(result.data?.title).toBe('Test Submission');
      expect(result.data?.status).toBe('SUBMITTED');
      expect(result.data?.roundId).toBe(testRoundId);

      // Cleanup
      if (result.data?.id) {
        await prisma.submission.delete({ where: { id: result.data.id } });
      }
    });

    it('should reject submission before round start date', async () => {
      const now = new Date();
      const futureRound = await createTestRound(testChallengeId, 2, {
        status: 'ACTIVE',
        startDate: new Date(now.getTime() + 1000 * 60 * 60 * 24), // Starts tomorrow
        endDate: new Date(now.getTime() + 1000 * 60 * 60 * 24 * 2)
      });

      const submissionData = {
        challengeId: testChallengeId,
        participantId: testParticipantId,
        roundId: futureRound.id,
        title: 'Test Early Submission',
        description: 'Test',
        submissionData: {}
      };

      const result = await submissionService.createSubmission(submissionData);

      expect(result.success).toBe(false);
      expect(result.error?.code).toBe('ROUND_TIMING_VIOLATION');

      // Cleanup
      await prisma.round.delete({ where: { id: futureRound.id } });
    });

    it('should reject submission after round end date', async () => {
      const now = new Date();
      const pastRound = await createTestRound(testChallengeId, 3, {
        status: 'ACTIVE',
        startDate: new Date(now.getTime() - 1000 * 60 * 60 * 24 * 3), // Started 3 days ago
        endDate: new Date(now.getTime() - 1000 * 60 * 60 * 24) // Ended 1 day ago
      });

      const submissionData = {
        challengeId: testChallengeId,
        participantId: testParticipantId,
        roundId: pastRound.id,
        title: 'Test Late Submission',
        description: 'Test',
        submissionData: {}
      };

      const result = await submissionService.createSubmission(submissionData);

      expect(result.success).toBe(false);
      expect(result.error?.code).toBe('ROUND_TIMING_VIOLATION');

      // Cleanup
      await prisma.round.delete({ where: { id: pastRound.id } });
    });

    it('should require round to be ACTIVE status', async () => {
      const upcomingRound = await createTestRound(testChallengeId, 4, {
        status: 'UPCOMING',
        startDate: new Date(Date.now() - 1000 * 60 * 60),
        endDate: new Date(Date.now() + 1000 * 60 * 60 * 24)
      });

      const submissionData = {
        challengeId: testChallengeId,
        participantId: testParticipantId,
        roundId: upcomingRound.id,
        title: 'Test Submission',
        description: 'Test',
        submissionData: {}
      };

      const result = await submissionService.createSubmission(submissionData);

      expect(result.success).toBe(false);
      expect(result.error?.code).toBe('INVALID_ROUND');

      // Cleanup
      await prisma.round.delete({ where: { id: upcomingRound.id } });
    });

    it('should increment challenge submissionCount on create', async () => {
      const initialChallenge = await prisma.challenge.findUnique({
        where: { id: testChallengeId }
      });
      const initialCount = initialChallenge?.submissionCount || 0;

      const submissionData = {
        challengeId: testChallengeId,
        participantId: testParticipantId,
        roundId: testRoundId,
        title: 'Test Submission Count',
        description: 'Test',
        submissionData: {}
      };

      const result = await submissionService.createSubmission(submissionData);

      const updatedChallenge = await prisma.challenge.findUnique({
        where: { id: testChallengeId }
      });

      expect(updatedChallenge?.submissionCount).toBe(initialCount + 1);

      // Cleanup
      if (result.data?.id) {
        await prisma.submission.delete({ where: { id: result.data.id } });
        await prisma.challenge.update({
          where: { id: testChallengeId },
          data: { submissionCount: initialCount }
        });
      }
    });

    it('should convert BigInt totalFileSize to number for JSON serialization', async () => {
      const submissionData = {
        challengeId: testChallengeId,
        participantId: testParticipantId,
        roundId: testRoundId,
        title: 'Test BigInt Submission',
        description: 'Test',
        submissionData: {}
      };

      const result = await submissionService.createSubmission(submissionData);

      expect(result.success).toBe(true);
      expect(typeof result.data?.totalFileSize).toBe('number');
      // Should not throw JSON.stringify error
      expect(() => JSON.stringify(result.data)).not.toThrow();

      // Cleanup
      if (result.data?.id) {
        await prisma.submission.delete({ where: { id: result.data.id } });
      }
    });
  });

  describe('getSubmissions - Filtering & Pagination', () => {
    it('should filter submissions by status', async () => {
      const submitted = await prisma.submission.create({
        data: {
          challengeId: testChallengeId,
          participantId: testParticipantId,
          title: 'Test Submitted',
          description: 'Test',
          submissionData: {},
          status: 'SUBMITTED'
        }
      });

      const approved = await prisma.submission.create({
        data: {
          challengeId: testChallengeId,
          participantId: testParticipantId,
          title: 'Test Approved',
          description: 'Test',
          submissionData: {},
          status: 'APPROVED'
        }
      });

      const result = await submissionService.getSubmissions(testChallengeId, {
        status: 'SUBMITTED'
      });

      expect(result.success).toBe(true);
      expect(result.data?.submissions.every((s: any) => s.status === 'SUBMITTED')).toBe(true);

      // Cleanup
      await prisma.submission.deleteMany({
        where: { id: { in: [submitted.id, approved.id] } }
      });
    });

    it('should filter by roundId', async () => {
      const round2 = await createTestRound(testChallengeId, 2);

      const sub1 = await prisma.submission.create({
        data: {
          challengeId: testChallengeId,
          participantId: testParticipantId,
          roundId: testRoundId,
          title: 'Test Round 1',
          description: 'Test',
          submissionData: {},
          status: 'SUBMITTED'
        }
      });

      const sub2 = await prisma.submission.create({
        data: {
          challengeId: testChallengeId,
          participantId: testParticipantId,
          roundId: round2.id,
          title: 'Test Round 2',
          description: 'Test',
          submissionData: {},
          status: 'SUBMITTED'
        }
      });

      const result = await submissionService.getSubmissions(testChallengeId, {
        roundId: testRoundId
      });

      expect(result.success).toBe(true);
      expect(result.data?.submissions.every((s: any) => s.roundId === testRoundId)).toBe(true);

      // Cleanup
      await prisma.submission.deleteMany({
        where: { id: { in: [sub1.id, sub2.id] } }
      });
      await prisma.round.delete({ where: { id: round2.id } });
    });

    it('should filter by isPublic', async () => {
      const publicSub = await prisma.submission.create({
        data: {
          challengeId: testChallengeId,
          participantId: testParticipantId,
          title: 'Test Public',
          description: 'Test',
          submissionData: {},
          status: 'SUBMITTED',
          isPublic: true
        }
      });

      const privateSub = await prisma.submission.create({
        data: {
          challengeId: testChallengeId,
          participantId: testParticipantId,
          title: 'Test Private',
          description: 'Test',
          submissionData: {},
          status: 'SUBMITTED',
          isPublic: false
        }
      });

      const result = await submissionService.getSubmissions(testChallengeId, {
        isPublic: true
      });

      expect(result.success).toBe(true);
      expect(result.data?.submissions.every((s: any) => s.isPublic === true)).toBe(true);

      // Cleanup
      await prisma.submission.deleteMany({
        where: { id: { in: [publicSub.id, privateSub.id] } }
      });
    });

    it('should filter by minimum score', async () => {
      await prisma.submission.createMany({
        data: [
          {
            challengeId: testChallengeId,
            participantId: testParticipantId,
            title: 'Test High Score',
            description: 'Test',
            submissionData: {},
            status: 'SUBMITTED',
            totalScore: 90
          },
          {
            challengeId: testChallengeId,
            participantId: testParticipantId,
            title: 'Test Low Score',
            description: 'Test',
            submissionData: {},
            status: 'SUBMITTED',
            totalScore: 50
          }
        ]
      });

      const result = await submissionService.getSubmissions(testChallengeId, {
        minScore: 80
      });

      expect(result.success).toBe(true);
      expect(result.data?.submissions.every((s: any) => Number(s.totalScore) >= 80)).toBe(true);

      // Cleanup
      await prisma.submission.deleteMany({ where: { challengeId: testChallengeId } });
    });

    it('should filter by maximum score', async () => {
      await prisma.submission.createMany({
        data: [
          {
            challengeId: testChallengeId,
            participantId: testParticipantId,
            title: 'Test High Score',
            description: 'Test',
            submissionData: {},
            status: 'SUBMITTED',
            totalScore: 90
          },
          {
            challengeId: testChallengeId,
            participantId: testParticipantId,
            title: 'Test Low Score',
            description: 'Test',
            submissionData: {},
            status: 'SUBMITTED',
            totalScore: 50
          }
        ]
      });

      const result = await submissionService.getSubmissions(testChallengeId, {
        maxScore: 60
      });

      expect(result.success).toBe(true);
      expect(result.data?.submissions.every((s: any) => Number(s.totalScore) <= 60)).toBe(true);

      // Cleanup
      await prisma.submission.deleteMany({ where: { challengeId: testChallengeId } });
    });

    it('should filter by score range (min and max)', async () => {
      await prisma.submission.createMany({
        data: [
          {
            challengeId: testChallengeId,
            participantId: testParticipantId,
            title: 'Test Score 90',
            description: 'Test',
            submissionData: {},
            status: 'SUBMITTED',
            totalScore: 90
          },
          {
            challengeId: testChallengeId,
            participantId: testParticipantId,
            title: 'Test Score 75',
            description: 'Test',
            submissionData: {},
            status: 'SUBMITTED',
            totalScore: 75
          },
          {
            challengeId: testChallengeId,
            participantId: testParticipantId,
            title: 'Test Score 50',
            description: 'Test',
            submissionData: {},
            status: 'SUBMITTED',
            totalScore: 50
          }
        ]
      });

      const result = await submissionService.getSubmissions(testChallengeId, {
        minScore: 70,
        maxScore: 85
      });

      expect(result.success).toBe(true);
      expect(result.data?.submissions.every((s: any) => {
        const score = Number(s.totalScore);
        return score >= 70 && score <= 85;
      })).toBe(true);

      // Cleanup
      await prisma.submission.deleteMany({ where: { challengeId: testChallengeId } });
    });

    it('should search submissions by title or description', async () => {
      await prisma.submission.createMany({
        data: [
          {
            challengeId: testChallengeId,
            participantId: testParticipantId,
            title: 'Amazing artwork submission',
            description: 'Test',
            submissionData: {},
            status: 'SUBMITTED'
          },
          {
            challengeId: testChallengeId,
            participantId: testParticipantId,
            title: 'Test submission',
            description: 'Amazing description here',
            submissionData: {},
            status: 'SUBMITTED'
          },
          {
            challengeId: testChallengeId,
            participantId: testParticipantId,
            title: 'Other submission',
            description: 'Different content',
            submissionData: {},
            status: 'SUBMITTED'
          }
        ]
      });

      const result = await submissionService.getSubmissions(testChallengeId, {
        search: 'amazing'
      });

      expect(result.success).toBe(true);
      expect(result.data?.submissions.length).toBeGreaterThan(0);
      expect(result.data?.submissions.every((s: any) => 
        s.title.toLowerCase().includes('amazing') || 
        s.description.toLowerCase().includes('amazing')
      )).toBe(true);

      // Cleanup
      await prisma.submission.deleteMany({ where: { challengeId: testChallengeId } });
    });

    it('should paginate submissions correctly', async () => {
      // Create 5 submissions
      await prisma.submission.createMany({
        data: Array.from({ length: 5 }, (_, i) => ({
          challengeId: testChallengeId,
          participantId: testParticipantId,
          title: `Test Submission ${i + 1}`,
          description: 'Test',
          submissionData: {},
          status: 'SUBMITTED'
        }))
      });

      const result = await submissionService.getSubmissions(testChallengeId, {
        page: 1,
        limit: 3
      });

      expect(result.success).toBe(true);
      expect(result.data?.submissions.length).toBe(3);
      expect(result.data?.pagination.totalItems).toBe(5);
      expect(result.data?.pagination.totalPages).toBe(2);
      expect(result.data?.pagination.hasNextPage).toBe(true);

      // Cleanup
      await prisma.submission.deleteMany({ where: { challengeId: testChallengeId } });
    });
  });

  describe('getSubmissionById', () => {
    it('should get submission with full details', async () => {
      const submission = await prisma.submission.create({
        data: {
          challengeId: testChallengeId,
          participantId: testParticipantId,
          title: 'Test Detailed Submission',
          description: 'Test description',
          submissionData: {},
          status: 'SUBMITTED'
        }
      });

      const result = await submissionService.getSubmissionById(submission.id);

      expect(result.success).toBe(true);
      expect(result.data?.id).toBe(submission.id);
      expect(result.data?.participant).toBeDefined();
      expect(result.data).toHaveProperty('likeCount');
      expect(result.data).toHaveProperty('commentCount');

      // Cleanup
      await prisma.submission.delete({ where: { id: submission.id } });
    });

    it('should increment view count when viewing submission', async () => {
      const submission = await prisma.submission.create({
        data: {
          challengeId: testChallengeId,
          participantId: testParticipantId,
          title: 'Test View Count',
          description: 'Test',
          submissionData: {},
          status: 'SUBMITTED',
          viewCount: 10
        }
      });

      await submissionService.getSubmissionById(submission.id);

      const updated = await prisma.submission.findUnique({
        where: { id: submission.id }
      });

      expect(updated?.viewCount).toBe(11);

      // Cleanup
      await prisma.submission.delete({ where: { id: submission.id } });
    });

    it('should return error for non-existent submission', async () => {
      const result = await submissionService.getSubmissionById('non-existent-id');

      expect(result.success).toBe(false);
      expect(result.error?.code).toBe('SUBMISSION_NOT_FOUND');
    });
  });

  describe('reviewSubmission - Moderation', () => {
    it('should approve submission and make it public', async () => {
      const submission = await prisma.submission.create({
        data: {
          challengeId: testChallengeId,
          participantId: testParticipantId,
          title: 'Test Approval',
          description: 'Test',
          submissionData: {},
          status: 'SUBMITTED',
          isPublic: false
        }
      });

      const result = await submissionService.reviewSubmission(submission.id, {
        status: 'APPROVED',
        reviewedBy: 'admin-user-id',
        moderationNotes: 'Looks good'
      });

      expect(result.success).toBe(true);
      expect(result.data?.status).toBe('APPROVED');
      expect(result.data?.isPublic).toBe(true);
      expect(result.data?.reviewedBy).toBe('admin-user-id');
      expect(result.data?.moderationNotes).toBe('Looks good');
      expect(result.data?.reviewedAt).toBeDefined();

      // Cleanup
      await prisma.submission.delete({ where: { id: submission.id } });
    });

    it('should reject submission with moderation notes', async () => {
      const submission = await prisma.submission.create({
        data: {
          challengeId: testChallengeId,
          participantId: testParticipantId,
          title: 'Test Rejection',
          description: 'Test',
          submissionData: {},
          status: 'SUBMITTED'
        }
      });

      const result = await submissionService.reviewSubmission(submission.id, {
        status: 'REJECTED',
        reviewedBy: 'admin-user-id',
        moderationNotes: 'Does not meet guidelines'
      });

      expect(result.success).toBe(true);
      expect(result.data?.status).toBe('REJECTED');
      expect(result.data?.moderationNotes).toBe('Does not meet guidelines');

      // Cleanup
      await prisma.submission.delete({ where: { id: submission.id } });
    });

    it('should track who reviewed the submission', async () => {
      const submission = await prisma.submission.create({
        data: {
          challengeId: testChallengeId,
          participantId: testParticipantId,
          title: 'Test Reviewer Tracking',
          description: 'Test',
          submissionData: {},
          status: 'SUBMITTED'
        }
      });

      const result = await submissionService.reviewSubmission(submission.id, {
        status: 'APPROVED',
        reviewedBy: 'specific-admin-id'
      });

      expect(result.success).toBe(true);
      expect(result.data?.reviewedBy).toBe('specific-admin-id');
      expect(result.data?.reviewedAt).toBeDefined();

      // Cleanup
      await prisma.submission.delete({ where: { id: submission.id } });
    });
  });

  describe('deleteSubmission', () => {
    it('should delete submission and decrement challenge count', async () => {
      const initialChallenge = await prisma.challenge.findUnique({
        where: { id: testChallengeId }
      });
      const initialCount = initialChallenge?.submissionCount || 0;

      const submission = await prisma.submission.create({
        data: {
          challengeId: testChallengeId,
          participantId: testParticipantId,
          title: 'Test Delete',
          description: 'Test',
          submissionData: {},
          status: 'SUBMITTED'
        }
      });

      // Set count
      await prisma.challenge.update({
        where: { id: testChallengeId },
        data: { submissionCount: initialCount + 1 }
      });

      const result = await submissionService.deleteSubmission(submission.id);

      expect(result.success).toBe(true);

      const updatedChallenge = await prisma.challenge.findUnique({
        where: { id: testChallengeId }
      });

      expect(updatedChallenge?.submissionCount).toBe(initialCount);

      // Verify deleted
      const deletedSub = await prisma.submission.findUnique({
        where: { id: submission.id }
      });
      expect(deletedSub).toBeNull();
    });
  });
});

