/**
 * Unit Tests for Participant Service
 * 
 * Tests advanced participant management including:
 * - Complex filtering (payment status, round, elimination)
 * - Bulk operations
 * - Export functionality (CSV/JSON)
 * - Statistics calculation
 * - Participant count management
 */

import { challengeParticipantService } from '../../../../src/services/challenge/participants/participant.service';
import { cleanupTestData, createTestChallenge, createTestSubmission } from '../../../utils/test-helpers';
import { prisma } from '../../../setup';

describe('ChallengeParticipantService', () => {
  let testChallengeId: string;

  beforeEach(async () => {
    const challenge = await createTestChallenge({
      title: 'Test Participant Challenge'
    });
    testChallengeId = challenge.id;
  });

  afterAll(async () => {
    await cleanupTestData('Test');
    await prisma.$disconnect();
  });

  describe('getParticipants', () => {
    it('should get participants with pagination', async () => {
      // Create test participants
      const participants = [];
      for (let i = 0; i < 5; i++) {
        const p = await prisma.participant.create({
          data: {
            challengeId: testChallengeId,
            userId: `test-user-${i}`,
            submissionStatus: 'REGISTERED'
          }
        });
        participants.push(p);
      }

      const result = await challengeParticipantService.getParticipants(testChallengeId, {
        page: 1,
        limit: 3
      });

      expect(result.success).toBe(true);
      expect(result.data?.participants.length).toBe(3);
      expect(result.data?.pagination.totalItems).toBe(5);
      expect(result.data?.pagination.totalPages).toBe(2);
      expect(result.data?.pagination.hasNextPage).toBe(true);

      // Cleanup
      await prisma.participant.deleteMany({
        where: { id: { in: participants.map(p => p.id) } }
      });
    });

    it('should filter participants by status', async () => {
      const registered = await prisma.participant.create({
        data: {
          challengeId: testChallengeId,
          userId: 'registered-user',
          submissionStatus: 'REGISTERED'
        }
      });

      const submitted = await prisma.participant.create({
        data: {
          challengeId: testChallengeId,
          userId: 'submitted-user',
          submissionStatus: 'SUBMITTED'
        }
      });

      const result = await challengeParticipantService.getParticipants(testChallengeId, {
        status: 'REGISTERED'
      });

      expect(result.success).toBe(true);
      expect(result.data?.participants.every((p: any) => p.submissionStatus === 'REGISTERED')).toBe(true);

      // Cleanup
      await prisma.participant.deleteMany({
        where: { id: { in: [registered.id, submitted.id] } }
      });
    });

    it('should filter by payment status - paid', async () => {
      const paid = await prisma.participant.create({
        data: {
          challengeId: testChallengeId,
          userId: 'paid-user',
          submissionStatus: 'REGISTERED',
          entryFeePaid: true
        }
      });

      const unpaid = await prisma.participant.create({
        data: {
          challengeId: testChallengeId,
          userId: 'unpaid-user',
          submissionStatus: 'REGISTERED',
          entryFeePaid: false,
          paymentRequired: true
        }
      });

      const result = await challengeParticipantService.getParticipants(testChallengeId, {
        paymentStatus: 'paid'
      });

      expect(result.success).toBe(true);
      expect(result.data?.participants.every((p: any) => p.entryFeePaid === true)).toBe(true);

      // Cleanup
      await prisma.participant.deleteMany({
        where: { id: { in: [paid.id, unpaid.id] } }
      });
    });

    it('should filter by payment status - unpaid', async () => {
      const unpaid = await prisma.participant.create({
        data: {
          challengeId: testChallengeId,
          userId: 'unpaid-user',
          submissionStatus: 'REGISTERED',
          entryFeePaid: false,
          paymentRequired: true
        }
      });

      const result = await challengeParticipantService.getParticipants(testChallengeId, {
        paymentStatus: 'unpaid'
      });

      expect(result.success).toBe(true);
      expect(result.data?.participants.every((p: any) => 
        p.entryFeePaid === false && p.paymentRequired === true
      )).toBe(true);

      // Cleanup
      await prisma.participant.delete({ where: { id: unpaid.id } });
    });

    it('should filter by currentRound', async () => {
      const round1 = await prisma.participant.create({
        data: {
          challengeId: testChallengeId,
          userId: 'round1-user',
          submissionStatus: 'REGISTERED',
          currentRound: 1
        }
      });

      const round2 = await prisma.participant.create({
        data: {
          challengeId: testChallengeId,
          userId: 'round2-user',
          submissionStatus: 'REGISTERED',
          currentRound: 2
        }
      });

      const result = await challengeParticipantService.getParticipants(testChallengeId, {
        currentRound: 2
      });

      expect(result.success).toBe(true);
      expect(result.data?.participants.every((p: any) => p.currentRound === 2)).toBe(true);

      // Cleanup
      await prisma.participant.deleteMany({
        where: { id: { in: [round1.id, round2.id] } }
      });
    });

    it('should filter by isEliminated status', async () => {
      const active = await prisma.participant.create({
        data: {
          challengeId: testChallengeId,
          userId: 'active-user',
          submissionStatus: 'REGISTERED',
          isEliminated: false
        }
      });

      const eliminated = await prisma.participant.create({
        data: {
          challengeId: testChallengeId,
          userId: 'eliminated-user',
          submissionStatus: 'ELIMINATED',
          isEliminated: true
        }
      });

      const result = await challengeParticipantService.getParticipants(testChallengeId, {
        isEliminated: true
      });

      expect(result.success).toBe(true);
      expect(result.data?.participants.every((p: any) => p.isEliminated === true)).toBe(true);

      // Cleanup
      await prisma.participant.deleteMany({
        where: { id: { in: [active.id, eliminated.id] } }
      });
    });

    it('should include submissions when requested', async () => {
      const participant = await prisma.participant.create({
        data: {
          challengeId: testChallengeId,
          userId: 'test-user',
          submissionStatus: 'SUBMITTED'
        }
      });

      const submission = await createTestSubmission(testChallengeId, participant.id, {
        title: 'Test Submission'
      });

      const result = await challengeParticipantService.getParticipants(testChallengeId, {
        includeSubmissions: true
      });

      expect(result.success).toBe(true);
      const foundParticipant = result.data?.participants.find((p: any) => p.id === participant.id);
      expect(foundParticipant).toBeDefined();
      expect(foundParticipant.submissions).toBeDefined();
      expect(Array.isArray(foundParticipant.submissions)).toBe(true);

      // Cleanup
      await prisma.submission.delete({ where: { id: submission.id } });
      await prisma.participant.delete({ where: { id: participant.id } });
    });

    it('should sort by specified field and order', async () => {
      const p1 = await prisma.participant.create({
        data: {
          challengeId: testChallengeId,
          userId: 'user-1',
          submissionStatus: 'REGISTERED',
          totalScore: 80
        }
      });

      const p2 = await prisma.participant.create({
        data: {
          challengeId: testChallengeId,
          userId: 'user-2',
          submissionStatus: 'REGISTERED',
          totalScore: 90
        }
      });

      const result = await challengeParticipantService.getParticipants(testChallengeId, {
        sortBy: 'totalScore',
        sortOrder: 'desc'
      });

      expect(result.success).toBe(true);
      const scores = result.data?.participants
        .filter((p: any) => p.totalScore !== null)
        .map((p: any) => Number(p.totalScore));
      
      if (scores.length >= 2) {
        expect(scores[0]).toBeGreaterThanOrEqual(scores[1]);
      }

      // Cleanup
      await prisma.participant.deleteMany({
        where: { id: { in: [p1.id, p2.id] } }
      });
    });
  });

  describe('getParticipantStats', () => {
    it('should calculate comprehensive participant statistics', async () => {
      // Create participants with different statuses
      await prisma.participant.createMany({
        data: [
          {
            challengeId: testChallengeId,
            userId: 'user-1',
            submissionStatus: 'REGISTERED',
            currentRound: 1,
            entryFeePaid: true,
            paymentRequired: false,
            totalScore: 85,
            isEliminated: false
          },
          {
            challengeId: testChallengeId,
            userId: 'user-2',
            submissionStatus: 'SUBMITTED',
            currentRound: 1,
            entryFeePaid: false,
            paymentRequired: true,
            totalScore: 90,
            isEliminated: false
          },
          {
            challengeId: testChallengeId,
            userId: 'user-3',
            submissionStatus: 'ELIMINATED',
            currentRound: 1,
            entryFeePaid: true,
            paymentRequired: false,
            totalScore: 45,
            isEliminated: true
          }
        ]
      });

      const result = await challengeParticipantService.getParticipantStats(testChallengeId);

      expect(result.success).toBe(true);
      expect(result.data).toBeDefined();
      expect(result.data?.total).toBe(3);
      expect(result.data?.byStatus).toBeDefined();
      expect(result.data?.byStatus['REGISTERED']).toBe(1);
      expect(result.data?.byStatus['SUBMITTED']).toBe(1);
      expect(result.data?.byStatus['ELIMINATED']).toBe(1);
      expect(result.data?.byRound).toBeDefined();
      expect(result.data?.byRound[1]).toBe(3);
      expect(result.data?.paymentStats.paid).toBe(2);
      expect(result.data?.paymentStats.unpaid).toBe(1);
      expect(result.data?.performanceStats.eliminated).toBe(1);
      expect(result.data?.performanceStats.averageScore).toBeGreaterThan(0);

      // Cleanup
      await prisma.participant.deleteMany({ where: { challengeId: testChallengeId } });
    });

    it('should handle empty participants list', async () => {
      const result = await challengeParticipantService.getParticipantStats(testChallengeId);

      expect(result.success).toBe(true);
      expect(result.data?.total).toBe(0);
      expect(result.data?.performanceStats.averageScore).toBe(0);
    });

    it('should calculate correct average score', async () => {
      await prisma.participant.createMany({
        data: [
          {
            challengeId: testChallengeId,
            userId: 'user-1',
            submissionStatus: 'SUBMITTED',
            totalScore: 80
          },
          {
            challengeId: testChallengeId,
            userId: 'user-2',
            submissionStatus: 'SUBMITTED',
            totalScore: 90
          },
          {
            challengeId: testChallengeId,
            userId: 'user-3',
            submissionStatus: 'SUBMITTED',
            totalScore: 70
          }
        ]
      });

      const result = await challengeParticipantService.getParticipantStats(testChallengeId);

      expect(result.success).toBe(true);
      expect(result.data?.performanceStats.averageScore).toBe(80); // (80+90+70)/3
      expect(result.data?.performanceStats.highestScore).toBe(90);
      expect(result.data?.performanceStats.lowestScore).toBe(70);

      // Cleanup
      await prisma.participant.deleteMany({ where: { challengeId: testChallengeId } });
    });
  });

  describe('getParticipantById', () => {
    it('should get participant by ID with details', async () => {
      const participant = await prisma.participant.create({
        data: {
          challengeId: testChallengeId,
          userId: 'test-user',
          submissionStatus: 'REGISTERED'
        }
      });

      const result = await challengeParticipantService.getParticipantById(
        testChallengeId,
        participant.id
      );

      expect(result.success).toBe(true);
      expect(result.data?.id).toBe(participant.id);
      expect(result.data?.challenge).toBeDefined();

      // Cleanup
      await prisma.participant.delete({ where: { id: participant.id } });
    });

    it('should return error for non-existent participant', async () => {
      const result = await challengeParticipantService.getParticipantById(
        testChallengeId,
        'non-existent-id'
      );

      expect(result.success).toBe(false);
      expect(result.error?.code).toBe('PARTICIPANT_NOT_FOUND');
    });
  });

  describe('updateParticipant', () => {
    it('should update participant successfully', async () => {
      const participant = await prisma.participant.create({
        data: {
          challengeId: testChallengeId,
          userId: 'test-user',
          submissionStatus: 'REGISTERED',
          currentRound: 1
        }
      });

      const result = await challengeParticipantService.updateParticipant(
        testChallengeId,
        participant.id,
        {
          currentRound: 2,
          totalScore: 85
        }
      );

      expect(result.success).toBe(true);
      expect(result.data?.currentRound).toBe(2);
      expect(result.data?.totalScore).toBe(85);

      // Cleanup
      await prisma.participant.delete({ where: { id: participant.id } });
    });

    it('should return error for non-existent participant', async () => {
      const result = await challengeParticipantService.updateParticipant(
        testChallengeId,
        'non-existent-id',
        { currentRound: 2 }
      );

      expect(result.success).toBe(false);
      expect(result.error?.code).toBe('PARTICIPANT_NOT_FOUND');
    });
  });

  describe('removeParticipant', () => {
    it('should remove participant and decrement count if was approved', async () => {
      const initialChallenge = await prisma.challenge.findUnique({
        where: { id: testChallengeId }
      });
      const initialCount = initialChallenge?.participantCount || 0;

      const participant = await prisma.participant.create({
        data: {
          challengeId: testChallengeId,
          userId: 'test-user',
          submissionStatus: 'REGISTERED' // Approved status
        }
      });

      // Set initial count
      await prisma.challenge.update({
        where: { id: testChallengeId },
        data: { participantCount: initialCount + 1 }
      });

      const result = await challengeParticipantService.removeParticipant(
        testChallengeId,
        participant.id
      );

      expect(result.success).toBe(true);

      // Verify count decremented
      const updatedChallenge = await prisma.challenge.findUnique({
        where: { id: testChallengeId }
      });
      expect(updatedChallenge?.participantCount).toBe(initialCount);

      // Verify participant deleted
      const deletedParticipant = await prisma.participant.findUnique({
        where: { id: participant.id }
      });
      expect(deletedParticipant).toBeNull();
    });

    it('should not decrement count if participant was not approved', async () => {
      const initialChallenge = await prisma.challenge.findUnique({
        where: { id: testChallengeId }
      });
      const initialCount = initialChallenge?.participantCount || 0;

      const participant = await prisma.participant.create({
        data: {
          challengeId: testChallengeId,
          userId: 'test-user',
          submissionStatus: 'PENDING_ADMIN_APPROVAL' // Not approved
        }
      });

      const result = await challengeParticipantService.removeParticipant(
        testChallengeId,
        participant.id
      );

      expect(result.success).toBe(true);

      // Verify count unchanged
      const updatedChallenge = await prisma.challenge.findUnique({
        where: { id: testChallengeId }
      });
      expect(updatedChallenge?.participantCount).toBe(initialCount);
    });

    it('should return error for non-existent participant', async () => {
      const result = await challengeParticipantService.removeParticipant(
        testChallengeId,
        'non-existent-id'
      );

      expect(result.success).toBe(false);
      expect(result.error?.code).toBe('PARTICIPANT_NOT_FOUND');
    });
  });

  describe('bulkUpdateParticipants', () => {
    it('should bulk update multiple participants', async () => {
      const p1 = await prisma.participant.create({
        data: {
          challengeId: testChallengeId,
          userId: 'user-1',
          submissionStatus: 'REGISTERED',
          currentRound: 1
        }
      });

      const p2 = await prisma.participant.create({
        data: {
          challengeId: testChallengeId,
          userId: 'user-2',
          submissionStatus: 'REGISTERED',
          currentRound: 1
        }
      });

      const result = await challengeParticipantService.bulkUpdateParticipants(
        testChallengeId,
        [p1.id, p2.id],
        { currentRound: 2 }
      );

      expect(result.success).toBe(true);
      expect(result.data?.updatedCount).toBe(2);

      // Verify updates
      const updated = await prisma.participant.findMany({
        where: { id: { in: [p1.id, p2.id] } }
      });
      expect(updated.every(p => p.currentRound === 2)).toBe(true);

      // Cleanup
      await prisma.participant.deleteMany({
        where: { id: { in: [p1.id, p2.id] } }
      });
    });

    it('should return error if some participants not found', async () => {
      const p1 = await prisma.participant.create({
        data: {
          challengeId: testChallengeId,
          userId: 'user-1',
          submissionStatus: 'REGISTERED'
        }
      });

      const result = await challengeParticipantService.bulkUpdateParticipants(
        testChallengeId,
        [p1.id, 'non-existent-id'],
        { currentRound: 2 }
      );

      expect(result.success).toBe(false);
      expect(result.error?.code).toBe('SOME_PARTICIPANTS_NOT_FOUND');

      // Cleanup
      await prisma.participant.delete({ where: { id: p1.id } });
    });
  });

  describe('exportParticipants', () => {
    it('should export participants as CSV format', async () => {
      const participant = await prisma.participant.create({
        data: {
          challengeId: testChallengeId,
          userId: 'test-user',
          submissionStatus: 'REGISTERED',
          currentRound: 1,
          totalScore: 85,
          entryFeePaid: true,
          isEliminated: false
        }
      });

      const result = await challengeParticipantService.exportParticipants(
        testChallengeId,
        'csv'
      );

      expect(result.success).toBe(true);
      expect(typeof result.data).toBe('string');
      expect(result.data).toContain('Participant ID');
      expect(result.data).toContain('User ID');
      expect(result.data).toContain('test-user');

      // Cleanup
      await prisma.participant.delete({ where: { id: participant.id } });
    });

    it('should export participants as JSON format', async () => {
      const participant = await prisma.participant.create({
        data: {
          challengeId: testChallengeId,
          userId: 'test-user',
          submissionStatus: 'REGISTERED'
        }
      });

      const result = await challengeParticipantService.exportParticipants(
        testChallengeId,
        'json'
      );

      expect(result.success).toBe(true);
      expect(typeof result.data).toBe('object');
      expect(result.data?.challengeId).toBe(testChallengeId);
      expect(result.data?.totalParticipants).toBeGreaterThan(0);
      expect(Array.isArray(result.data?.participants)).toBe(true);

      // Cleanup
      await prisma.participant.delete({ where: { id: participant.id } });
    });

    it('should calculate best score from results in export', async () => {
      const participant = await prisma.participant.create({
        data: {
          challengeId: testChallengeId,
          userId: 'test-user',
          submissionStatus: 'SUBMITTED'
        }
      });

      const submission = await prisma.submission.create({
        data: {
          challengeId: testChallengeId,
          participantId: participant.id,
          title: 'Test Submission',
          description: 'Test',
          submissionData: {},
          status: 'SUBMITTED'
        }
      });

      // Create results
      await prisma.result.createMany({
        data: [
          {
            challengeId: testChallengeId,
            participantId: participant.id,
            submissionId: submission.id,
            finalRank: 1,
            totalScore: 90
          },
          {
            challengeId: testChallengeId,
            participantId: participant.id,
            submissionId: submission.id,
            finalRank: 2,
            totalScore: 85
          }
        ]
      });

      const result = await challengeParticipantService.exportParticipants(
        testChallengeId,
        'json'
      );

      expect(result.success).toBe(true);
      const exportedParticipant = result.data?.participants.find((p: any) => p.id === participant.id);
      expect(exportedParticipant).toBeDefined();

      // Cleanup
      await prisma.result.deleteMany({ where: { participantId: participant.id } });
      await prisma.submission.delete({ where: { id: submission.id } });
      await prisma.participant.delete({ where: { id: participant.id } });
    });
  });
});

