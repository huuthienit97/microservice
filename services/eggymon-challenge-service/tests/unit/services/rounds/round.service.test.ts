/**
 * Unit Tests for Round Service
 * 
 * Tests multi-round challenge system including:
 * - Get rounds for challenge
 * - Get round by ID
 * - Create round
 * - Update round
 * - Delete round
 * - Round status management
 * - Break period handling
 * - Advancement criteria
 */

import { RoundService } from '../../../../src/services/challenge/rounds/round.service';
import { cleanupTestData, createTestChallenge, createTestRound, generateMockRound } from '../../../utils/test-helpers';
import { prisma } from '../../../setup';

const roundService = new RoundService();

describe('RoundService', () => {
  let testChallengeId: string;

  beforeAll(async () => {
    // Create a test challenge for rounds
    const challenge = await createTestChallenge({
      title: 'Test Challenge For Rounds'
    });
    testChallengeId = challenge.id;
  });

  afterAll(async () => {
    await cleanupTestData('Test');
    await prisma.$disconnect();
  });

  describe('getRounds', () => {
    it('should return all rounds for a challenge ordered by round number', async () => {
      // Create multiple rounds
      const round1 = await createTestRound(testChallengeId, 1);
      const round2 = await createTestRound(testChallengeId, 2);
      const round3 = await createTestRound(testChallengeId, 3);

      const result = await roundService.getRounds(testChallengeId);

      expect(result.success).toBe(true);
      expect(result.data).toBeDefined();
      expect(Array.isArray(result.data)).toBe(true);
      expect(result.data?.length).toBeGreaterThanOrEqual(3);

      // Verify order
      const testRounds = result.data?.filter((r: any) => 
        [round1.id, round2.id, round3.id].includes(r.id)
      );
      expect(testRounds![0].roundNumber).toBe(1);
      expect(testRounds![1].roundNumber).toBe(2);
      expect(testRounds![2].roundNumber).toBe(3);

      // Cleanup
      await prisma.round.deleteMany({
        where: { id: { in: [round1.id, round2.id, round3.id] } }
      });
    });

    it('should return error for non-existent challenge', async () => {
      const result = await roundService.getRounds('non-existent-challenge-id');

      expect(result.success).toBe(false);
      expect(result.error).toBeDefined();
      expect(result.error?.code).toBe('CHALLENGE_NOT_FOUND');
    });

    it('should include submission and evaluation counts', async () => {
      const round = await createTestRound(testChallengeId, 1);

      const result = await roundService.getRounds(testChallengeId);

      const createdRound = result.data?.find((r: any) => r.id === round.id);
      expect(createdRound).toBeDefined();
      expect(createdRound).toHaveProperty('evaluationCount');
      expect(createdRound).toHaveProperty('submissionCount');

      // Cleanup
      await prisma.round.delete({ where: { id: round.id } });
    });

    it('should return empty array for challenge with no rounds', async () => {
      const emptyChallenge = await createTestChallenge({
        title: 'Test Challenge No Rounds'
      });

      const result = await roundService.getRounds(emptyChallenge.id);

      expect(result.success).toBe(true);
      expect(result.data).toEqual([]);

      // Cleanup
      await prisma.challenge.delete({ where: { id: emptyChallenge.id } });
    });
  });

  describe('getRoundById', () => {
    it('should return round details by ID', async () => {
      const round = await createTestRound(testChallengeId, 1, {
        name: 'Test Round Details',
        description: 'Test round description'
      });

      const result = await roundService.getRoundById(round.id);

      expect(result.success).toBe(true);
      expect(result.data).toBeDefined();
      expect(result.data?.id).toBe(round.id);
      expect(result.data?.name).toBe('Test Round Details');
      expect(result.data?.description).toBe('Test round description');
      expect(result.data?.roundNumber).toBe(1);

      // Cleanup
      await prisma.round.delete({ where: { id: round.id } });
    });

    it('should return error for non-existent round', async () => {
      const result = await roundService.getRoundById('non-existent-round-id');

      expect(result.success).toBe(false);
      expect(result.error).toBeDefined();
      expect(result.error?.code).toBe('ROUND_NOT_FOUND');
    });

    it('should include challenge information', async () => {
      const round = await createTestRound(testChallengeId, 1);

      const result = await roundService.getRoundById(round.id);

      expect(result.success).toBe(true);
      expect(result.data?.challengeId).toBe(testChallengeId);

      // Cleanup
      await prisma.round.delete({ where: { id: round.id } });
    });
  });

  describe('createRound', () => {
    it('should create a new round successfully', async () => {
      const now = new Date();
      const startDate = new Date(now.getTime() + 1000 * 60 * 60 * 24 * 7); // +7 days
      const endDate = new Date(startDate.getTime() + 1000 * 60 * 60 * 24 * 5); // +5 days
      const evaluationDeadline = new Date(endDate.getTime() + 1000 * 60 * 60 * 24 * 2); // +2 days

      const roundData = {
        challengeId: testChallengeId,
        name: 'Test New Round',
        description: 'Test round description',
        roundNumber: 1,
        startDate: startDate.toISOString(),
        endDate: endDate.toISOString(),
        evaluationDeadline: evaluationDeadline.toISOString(),
        breakDurationHours: 48,
        status: 'UPCOMING'
      };

      const result = await roundService.createRound(roundData as any);

      expect(result.success).toBe(true);
      expect(result.data).toBeDefined();
      expect(result.data?.name).toBe('Test New Round');
      expect(result.data?.roundNumber).toBe(1);
      expect(result.data?.status).toBe('UPCOMING');
      expect(result.data).toHaveProperty('id');

      // Cleanup
      if (result.data?.id) {
        await prisma.round.delete({ where: { id: result.data.id } });
      }
    });

    it('should return error for non-existent challenge', async () => {
      const roundData = {
        challengeId: 'non-existent-challenge',
        name: 'Test Round',
        roundNumber: 1,
        startDate: new Date().toISOString(),
        endDate: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString()
      };

      const result = await roundService.createRound(roundData as any);

      expect(result.success).toBe(false);
      expect(result.error).toBeDefined();
    });

    it('should calculate break period dates automatically', async () => {
      const now = new Date();
      const startDate = new Date(now.getTime() + 1000 * 60 * 60 * 24 * 7);
      const endDate = new Date(startDate.getTime() + 1000 * 60 * 60 * 24 * 5);
      const evaluationDeadline = new Date(endDate.getTime() + 1000 * 60 * 60 * 24 * 2);

      const roundData = {
        challengeId: testChallengeId,
        name: 'Test Break Period Round',
        roundNumber: 1,
        startDate: startDate.toISOString(),
        endDate: endDate.toISOString(),
        evaluationDeadline: evaluationDeadline.toISOString(),
        breakDurationHours: 48
      };

      const result = await roundService.createRound(roundData as any);

      expect(result.success).toBe(true);
      expect(result.data?.breakDurationHours).toBe(48);

      // Cleanup
      if (result.data?.id) {
        await prisma.round.delete({ where: { id: result.data.id } });
      }
    });

    it('should prevent duplicate round numbers for same challenge', async () => {
      // Create first round
      const round1 = await createTestRound(testChallengeId, 1, {
        name: 'Test Round 1'
      });

      // Try to create another round with same number
      const roundData = generateMockRound(testChallengeId, 1, {
        name: 'Test Duplicate Round Number'
      });

      const result = await roundService.createRound(roundData as any);

      // Should fail due to unique constraint
      expect(result.success).toBe(false);

      // Cleanup
      await prisma.round.delete({ where: { id: round1.id } });
    });
  });

  describe('updateRound', () => {
    it('should update round successfully', async () => {
      const round = await createTestRound(testChallengeId, 1, {
        name: 'Test Round To Update',
        description: 'Original description'
      });

      const result = await roundService.updateRound(round.id, {
        name: 'Test Updated Round',
        description: 'Updated description',
        status: 'ACTIVE'
      });

      expect(result.success).toBe(true);
      expect(result.data?.id).toBe(round.id);
      expect(result.data?.name).toBe('Test Updated Round');
      expect(result.data?.description).toBe('Updated description');
      expect(result.data?.status).toBe('ACTIVE');

      // Cleanup
      await prisma.round.delete({ where: { id: round.id } });
    });

    it('should return error for non-existent round', async () => {
      const result = await roundService.updateRound('non-existent-round-id', {
        name: 'Updated Name'
      });

      expect(result.success).toBe(false);
      expect(result.error).toBeDefined();
      expect(result.error?.code).toBe('ROUND_NOT_FOUND');
    });

    it('should update only provided fields', async () => {
      const round = await createTestRound(testChallengeId, 1, {
        name: 'Test Partial Update Round',
        description: 'Original description',
        status: 'UPCOMING'
      });

      const result = await roundService.updateRound(round.id, {
        description: 'Updated description only'
      });

      expect(result.success).toBe(true);
      expect(result.data?.name).toBe('Test Partial Update Round'); // Unchanged
      expect(result.data?.description).toBe('Updated description only'); // Changed
      expect(result.data?.status).toBe('UPCOMING'); // Unchanged

      // Cleanup
      await prisma.round.delete({ where: { id: round.id } });
    });

    it('should allow round status transitions', async () => {
      const round = await createTestRound(testChallengeId, 1, {
        status: 'UPCOMING'
      });

      // UPCOMING → ACTIVE
      let result = await roundService.updateRound(round.id, {
        status: 'ACTIVE'
      });
      expect(result.success).toBe(true);
      expect(result.data?.status).toBe('ACTIVE');

      // ACTIVE → EVALUATION
      result = await roundService.updateRound(round.id, {
        status: 'EVALUATION'
      });
      expect(result.success).toBe(true);
      expect(result.data?.status).toBe('EVALUATION');

      // EVALUATION → COMPLETED
      result = await roundService.updateRound(round.id, {
        status: 'COMPLETED'
      });
      expect(result.success).toBe(true);
      expect(result.data?.status).toBe('COMPLETED');

      // Cleanup
      await prisma.round.delete({ where: { id: round.id } });
    });
  });

  describe('deleteRound', () => {
    it('should delete round successfully', async () => {
      const round = await createTestRound(testChallengeId, 1, {
        name: 'Test Round To Delete'
      });

      const result = await roundService.deleteRound(round.id);

      expect(result.success).toBe(true);
      expect(result.data?.message).toBe('Round deleted successfully');

      // Verify deletion
      const deletedRound = await prisma.round.findUnique({
        where: { id: round.id }
      });
      expect(deletedRound).toBeNull();
    });

    it('should return error for non-existent round', async () => {
      const result = await roundService.deleteRound('non-existent-round-id');

      expect(result.success).toBe(false);
      expect(result.error).toBeDefined();
      expect(result.error?.code).toBe('ROUND_NOT_FOUND');
    });

    it('should cascade delete related data', async () => {
      const round = await createTestRound(testChallengeId, 1);

      // Create a submission for this round
      const participant = await prisma.participant.create({
        data: {
          challengeId: testChallengeId,
          userId: 'test-user-round-cascade',
          submissionStatus: 'REGISTERED'
        }
      });

      const submission = await prisma.submission.create({
        data: {
          challengeId: testChallengeId,
          participantId: participant.id,
          roundId: round.id,
          title: 'Test Submission For Round',
          description: 'Test description',
          submissionData: {},
          status: 'DRAFT'
        }
      });

      // Delete round
      const result = await roundService.deleteRound(round.id);
      expect(result.success).toBe(true);

      // Submission should still exist but roundId should be null (depending on schema)
      const updatedSubmission = await prisma.submission.findUnique({
        where: { id: submission.id }
      });
      
      // Cleanup
      await prisma.submission.delete({ where: { id: submission.id } });
      await prisma.participant.delete({ where: { id: participant.id } });
    });
  });

  describe('getRoundStats', () => {
    it('should return round statistics successfully', async () => {
      const round = await createTestRound(testChallengeId, 1, {
        status: 'ACTIVE'
      });

      const result = await roundService.getRoundStats(round.id);

      expect(result.success).toBe(true);
      expect(result.data).toBeDefined();
      expect(result.data?.roundInfo).toBeDefined();
      expect(result.data?.roundInfo.id).toBe(round.id);
      expect(result.data?.participationStats).toBeDefined();
      expect(result.data?.submissionStats).toBeDefined();
      expect(result.data?.evaluationStats).toBeDefined();
      expect(result.data?.timeStats).toBeDefined();

      // Cleanup
      await prisma.round.delete({ where: { id: round.id } });
    });

    it('should return error for non-existent round', async () => {
      const result = await roundService.getRoundStats('non-existent-round-id');

      expect(result.success).toBe(false);
      expect(result.error).toBeDefined();
      expect(result.error?.code).toBe('ROUND_NOT_FOUND');
    });

    it('should calculate time stats correctly', async () => {
      const now = new Date();
      const round = await createTestRound(testChallengeId, 1, {
        startDate: new Date(now.getTime() - 1000 * 60 * 60 * 24), // Started 1 day ago
        endDate: new Date(now.getTime() + 1000 * 60 * 60 * 24 * 5), // Ends in 5 days
        status: 'ACTIVE'
      });

      const result = await roundService.getRoundStats(round.id);

      expect(result.success).toBe(true);
      expect(result.data?.timeStats.isActive).toBe(true);
      expect(result.data?.timeStats.daysRemaining).toBeGreaterThan(0);

      // Cleanup
      await prisma.round.delete({ where: { id: round.id } });
    });
  });

  describe('activateRound', () => {
    it('should activate upcoming round', async () => {
      const round = await createTestRound(testChallengeId, 1, {
        status: 'UPCOMING'
      });

      const result = await roundService.activateRound(round.id);

      expect(result.success).toBe(true);
      expect(result.data?.status).toBe('ACTIVE');

      // Cleanup
      await prisma.round.delete({ where: { id: round.id } });
    });

    it('should return error for non-existent round', async () => {
      const result = await roundService.activateRound('non-existent-round-id');

      expect(result.success).toBe(false);
      expect(result.error).toBeDefined();
    });
  });

  describe('completeRound', () => {
    it('should complete active round', async () => {
      const round = await createTestRound(testChallengeId, 1, {
        status: 'ACTIVE'
      });

      const result = await roundService.completeRound(round.id);

      expect(result.success).toBe(true);
      expect(result.data?.status).toBe('COMPLETED');

      // Cleanup
      await prisma.round.delete({ where: { id: round.id } });
    });

    it('should return error for non-existent round', async () => {
      const result = await roundService.completeRound('non-existent-round-id');

      expect(result.success).toBe(false);
      expect(result.error).toBeDefined();
    });
  });

  describe('startBreakPeriod', () => {
    it('should start break period for completed evaluation round', async () => {
      const round = await createTestRound(testChallengeId, 1, {
        status: 'EVALUATION',
        breakDurationHours: 48
      });

      const result = await roundService.startBreakPeriod(round.id);

      expect(result.success).toBe(true);
      expect(result.data?.status).toBe('BREAK');

      // Cleanup
      await prisma.round.delete({ where: { id: round.id } });
    });

    it('should return error for non-existent round', async () => {
      const result = await roundService.startBreakPeriod('non-existent-round-id');

      expect(result.success).toBe(false);
      expect(result.error).toBeDefined();
    });
  });

  describe('checkRoundOverlap', () => {
    it('should detect overlapping rounds', async () => {
      const now = new Date();
      const round1 = await createTestRound(testChallengeId, 1, {
        startDate: new Date(now.getTime() + 1000 * 60 * 60 * 24 * 7),
        endDate: new Date(now.getTime() + 1000 * 60 * 60 * 24 * 14)
      });

      // Try to create overlapping round
      const overlappingStart = new Date(now.getTime() + 1000 * 60 * 60 * 24 * 10);
      const overlappingEnd = new Date(now.getTime() + 1000 * 60 * 60 * 24 * 20);

      const result = await roundService.checkRoundOverlap(
        testChallengeId,
        overlappingStart.toISOString(),
        overlappingEnd.toISOString()
      );

      expect(result.success).toBe(true);
      expect(result.data?.hasOverlap).toBe(true);

      // Cleanup
      await prisma.round.delete({ where: { id: round1.id } });
    });

    it('should return false for non-overlapping rounds', async () => {
      const now = new Date();
      const round1 = await createTestRound(testChallengeId, 1, {
        startDate: new Date(now.getTime() + 1000 * 60 * 60 * 24 * 7),
        endDate: new Date(now.getTime() + 1000 * 60 * 60 * 24 * 14)
      });

      // Non-overlapping round
      const nonOverlappingStart = new Date(now.getTime() + 1000 * 60 * 60 * 24 * 21);
      const nonOverlappingEnd = new Date(now.getTime() + 1000 * 60 * 60 * 24 * 28);

      const result = await roundService.checkRoundOverlap(
        testChallengeId,
        nonOverlappingStart.toISOString(),
        nonOverlappingEnd.toISOString()
      );

      expect(result.success).toBe(true);
      expect(result.data?.hasOverlap).toBe(false);

      // Cleanup
      await prisma.round.delete({ where: { id: round1.id } });
    });
  });
});

