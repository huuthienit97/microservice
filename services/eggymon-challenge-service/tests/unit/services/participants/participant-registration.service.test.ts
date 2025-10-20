/**
 * Unit Tests for Participant Registration Service
 * 
 * Tests participant registration với admin approval workflow including:
 * - Registration với PENDING_ADMIN_APPROVAL status
 * - Admin approval/rejection workflow
 * - Email notifications (with graceful failure handling)
 * - Payment request emails for paid challenges
 * - Registration timing validation
 * - Cancellation workflow
 */

import { ParticipantRegistrationService } from '../../../../src/services/challenge/participants/participant-registration.service';
import { cleanupTestData, createTestChallenge, generateTestUserId } from '../../../utils/test-helpers';
import { prisma } from '../../../setup';

const registrationService = new ParticipantRegistrationService();

// Mock email service
jest.mock('../../../../src/services/email.service', () => ({
  emailService: {
    sendRegistrationApprovalEmail: jest.fn().mockResolvedValue({ success: true }),
    sendRegistrationRejectionEmail: jest.fn().mockResolvedValue({ success: true }),
    sendPaymentRequestEmail: jest.fn().mockResolvedValue({ success: true })
  }
}));

describe('ParticipantRegistrationService', () => {
  let testChallengeId: string;
  let testUserId: string;

  beforeAll(async () => {
    testUserId = generateTestUserId();
  });

  beforeEach(async () => {
    // Create test challenge with valid registration window
    const now = new Date();
    const challenge = await createTestChallenge({
      title: 'Test Registration Challenge',
      registrationStartDate: new Date(now.getTime() - 1000 * 60 * 60 * 24), // Started 1 day ago
      registrationEndDate: new Date(now.getTime() + 1000 * 60 * 60 * 24 * 7), // Ends in 7 days
      entryFee: 0
    });
    testChallengeId = challenge.id;
  });

  afterAll(async () => {
    await cleanupTestData('Test');
    await prisma.$disconnect();
  });

  describe('registerForChallenge', () => {
    it('should create participant with PENDING_ADMIN_APPROVAL status', async () => {
      const registrationData = {
        challengeId: testChallengeId,
        userId: testUserId,
        userEmail: 'test@example.com',
        userName: 'testuser',
        fullName: 'Test User',
        introduction: 'I am interested in this challenge'
      };

      const result = await registrationService.registerForChallenge(registrationData);

      expect(result.success).toBe(true);
      expect(result.data).toBeDefined();
      expect(result.data?.participant).toBeDefined();
      expect(result.data?.participant.submissionStatus).toBe('PENDING_ADMIN_APPROVAL');
      expect(result.data?.participant.challengeId).toBe(testChallengeId);
      expect(result.data?.participant.userId).toBe(testUserId);

      // Cleanup
      await prisma.participant.delete({ where: { id: result.data!.participant.id } });
    });

    it('should store user info in notificationPrefs', async () => {
      const registrationData = {
        challengeId: testChallengeId,
        userId: testUserId,
        userEmail: 'test@example.com',
        userName: 'testuser',
        fullName: 'Test User Full Name',
        introduction: 'My introduction text',
        referralCode: 'REF123'
      };

      const result = await registrationService.registerForChallenge(registrationData);

      expect(result.success).toBe(true);
      const notificationPrefs = result.data?.participant.notificationPrefs as any;
      expect(notificationPrefs.fullName).toBe('Test User Full Name');
      expect(notificationPrefs.email).toBe('test@example.com');
      expect(notificationPrefs.userName).toBe('testuser');
      expect(notificationPrefs.introduction).toBe('My introduction text');
      expect(notificationPrefs.referralCode).toBe('REF123');
      expect(notificationPrefs.adminApprovalStatus).toBe('PENDING');

      // Cleanup
      await prisma.participant.delete({ where: { id: result.data!.participant.id } });
    });

    it('should create registration request object', async () => {
      const registrationData = {
        challengeId: testChallengeId,
        userId: testUserId,
        userEmail: 'test@example.com',
        userName: 'testuser',
        fullName: 'Test User',
        introduction: 'Test intro'
      };

      const result = await registrationService.registerForChallenge(registrationData);

      expect(result.success).toBe(true);
      expect(result.data?.registrationRequest).toBeDefined();
      expect(result.data?.registrationRequest.status).toBe('PENDING');
      expect(result.data?.registrationRequest.fullName).toBe('Test User');
      expect(result.data?.registrationRequest.email).toBe('test@example.com');
      expect(result.data?.registrationRequest.introduction).toBe('Test intro');

      // Cleanup
      await prisma.participant.delete({ where: { id: result.data!.participant.id } });
    });

    it('should return error if challenge not found', async () => {
      const result = await registrationService.registerForChallenge({
        challengeId: 'non-existent-challenge',
        userId: testUserId,
        userEmail: 'test@example.com',
        userName: 'testuser',
        fullName: 'Test User',
        introduction: 'Test'
      });

      expect(result.success).toBe(false);
      expect(result.error).toBeDefined();
      expect(result.error?.code).toBe('CHALLENGE_NOT_FOUND');
    });

    it('should return error if registration not started yet', async () => {
      const now = new Date();
      const futureChallenge = await createTestChallenge({
        title: 'Test Future Challenge',
        registrationStartDate: new Date(now.getTime() + 1000 * 60 * 60 * 24 * 7), // Starts in 7 days
        registrationEndDate: new Date(now.getTime() + 1000 * 60 * 60 * 24 * 14)
      });

      const result = await registrationService.registerForChallenge({
        challengeId: futureChallenge.id,
        userId: testUserId,
        userEmail: 'test@example.com',
        userName: 'testuser',
        fullName: 'Test User',
        introduction: 'Test'
      });

      expect(result.success).toBe(false);
      expect(result.error?.code).toBe('REGISTRATION_NOT_STARTED');

      // Cleanup
      await prisma.challenge.delete({ where: { id: futureChallenge.id } });
    });

    it('should return error if registration has ended', async () => {
      const now = new Date();
      const pastChallenge = await createTestChallenge({
        title: 'Test Past Challenge',
        registrationStartDate: new Date(now.getTime() - 1000 * 60 * 60 * 24 * 14), // Started 14 days ago
        registrationEndDate: new Date(now.getTime() - 1000 * 60 * 60 * 24 * 7) // Ended 7 days ago
      });

      const result = await registrationService.registerForChallenge({
        challengeId: pastChallenge.id,
        userId: testUserId,
        userEmail: 'test@example.com',
        userName: 'testuser',
        fullName: 'Test User',
        introduction: 'Test'
      });

      expect(result.success).toBe(false);
      expect(result.error?.code).toBe('REGISTRATION_CLOSED');

      // Cleanup
      await prisma.challenge.delete({ where: { id: pastChallenge.id } });
    });

    it('should return error if user already registered', async () => {
      const registrationData = {
        challengeId: testChallengeId,
        userId: testUserId,
        userEmail: 'test@example.com',
        userName: 'testuser',
        fullName: 'Test User',
        introduction: 'Test'
      };

      // First registration
      const firstResult = await registrationService.registerForChallenge(registrationData);
      expect(firstResult.success).toBe(true);

      // Duplicate registration
      const secondResult = await registrationService.registerForChallenge(registrationData);
      expect(secondResult.success).toBe(false);
      expect(secondResult.error?.code).toBe('ALREADY_REGISTERED');

      // Cleanup
      await prisma.participant.delete({ where: { id: firstResult.data!.participant.id } });
    });

    it('should set paymentRequired for paid challenges', async () => {
      const paidChallenge = await createTestChallenge({
        title: 'Test Paid Challenge',
        entryFee: 50.00,
        isFreeContest: false
      });

      const result = await registrationService.registerForChallenge({
        challengeId: paidChallenge.id,
        userId: testUserId,
        userEmail: 'test@example.com',
        userName: 'testuser',
        fullName: 'Test User',
        introduction: 'Test'
      });

      expect(result.success).toBe(true);
      expect(result.data?.participant.paymentRequired).toBe(true);
      expect(result.data?.participant.entryFeePaid).toBe(false);

      // Cleanup
      await prisma.participant.delete({ where: { id: result.data!.participant.id } });
      await prisma.challenge.delete({ where: { id: paidChallenge.id } });
    });
  });

  describe('getRegistrationStatus', () => {
    it('should return not registered status for non-registered user', async () => {
      const result = await registrationService.getRegistrationStatus(
        testChallengeId,
        'non-registered-user'
      );

      expect(result.success).toBe(true);
      expect(result.data?.isRegistered).toBe(false);
      expect(result.data?.status).toBeNull();
      expect(result.data?.participant).toBeNull();
    });

    it('should return PENDING_ADMIN_APPROVAL status for pending participant', async () => {
      // Register user
      const registrationData = {
        challengeId: testChallengeId,
        userId: testUserId,
        userEmail: 'test@example.com',
        userName: 'testuser',
        fullName: 'Test User',
        introduction: 'Test'
      };

      const registerResult = await registrationService.registerForChallenge(registrationData);
      
      // Check status
      const statusResult = await registrationService.getRegistrationStatus(
        testChallengeId,
        testUserId
      );

      expect(statusResult.success).toBe(true);
      expect(statusResult.data?.isRegistered).toBe(true);
      expect(statusResult.data?.status).toBe('PENDING_ADMIN_APPROVAL');

      // Cleanup
      await prisma.participant.delete({ where: { id: registerResult.data!.participant.id } });
    });

    it('should return QUALIFIED status for paid participant', async () => {
      const participant = await prisma.participant.create({
        data: {
          challengeId: testChallengeId,
          userId: testUserId,
          submissionStatus: 'REGISTERED',
          entryFeePaid: true,
          paymentRequired: true
        }
      });

      const result = await registrationService.getRegistrationStatus(
        testChallengeId,
        testUserId
      );

      expect(result.success).toBe(true);
      expect(result.data?.status).toBe('QUALIFIED');

      // Cleanup
      await prisma.participant.delete({ where: { id: participant.id } });
    });
  });

  describe('getPendingRegistrationRequests', () => {
    it('should get pending registration requests with pagination', async () => {
      // Create multiple pending participants
      const participants = [];
      for (let i = 0; i < 5; i++) {
        const participant = await prisma.participant.create({
          data: {
            challengeId: testChallengeId,
            userId: `test-user-${i}`,
            submissionStatus: 'PENDING_ADMIN_APPROVAL',
            notificationPrefs: {
              fullName: `Test User ${i}`,
              email: `test${i}@example.com`,
              introduction: `Introduction ${i}`
            }
          }
        });
        participants.push(participant);
      }

      const result = await registrationService.getPendingRegistrationRequests(
        testChallengeId,
        1,
        3
      );

      expect(result.success).toBe(true);
      expect(result.data?.requests).toBeDefined();
      expect(result.data?.requests.length).toBe(3); // Limit = 3
      expect(result.data?.pagination.total).toBe(5);
      expect(result.data?.pagination.totalPages).toBe(2);
      expect(result.data?.pagination.hasMore).toBe(true);

      // Cleanup
      await prisma.participant.deleteMany({
        where: { id: { in: participants.map(p => p.id) } }
      });
    });

    it('should filter by challengeId', async () => {
      const challenge2 = await createTestChallenge({
        title: 'Test Challenge 2'
      });

      // Create participants for both challenges
      const p1 = await prisma.participant.create({
        data: {
          challengeId: testChallengeId,
          userId: 'user-1',
          submissionStatus: 'PENDING_ADMIN_APPROVAL',
          notificationPrefs: { fullName: 'User 1' }
        }
      });

      const p2 = await prisma.participant.create({
        data: {
          challengeId: challenge2.id,
          userId: 'user-2',
          submissionStatus: 'PENDING_ADMIN_APPROVAL',
          notificationPrefs: { fullName: 'User 2' }
        }
      });

      // Get requests for specific challenge
      const result = await registrationService.getPendingRegistrationRequests(
        testChallengeId
      );

      expect(result.success).toBe(true);
      expect(result.data?.requests.every(r => r.challengeId === testChallengeId)).toBe(true);

      // Cleanup
      await prisma.participant.deleteMany({ where: { id: { in: [p1.id, p2.id] } } });
      await prisma.challenge.delete({ where: { id: challenge2.id } });
    });

    it('should not return non-pending participants', async () => {
      const pending = await prisma.participant.create({
        data: {
          challengeId: testChallengeId,
          userId: 'pending-user',
          submissionStatus: 'PENDING_ADMIN_APPROVAL',
          notificationPrefs: { fullName: 'Pending' }
        }
      });

      const approved = await prisma.participant.create({
        data: {
          challengeId: testChallengeId,
          userId: 'approved-user',
          submissionStatus: 'REGISTERED',
          notificationPrefs: { fullName: 'Approved' }
        }
      });

      const result = await registrationService.getPendingRegistrationRequests(
        testChallengeId
      );

      expect(result.success).toBe(true);
      expect(result.data?.requests.some(r => r.participantId === pending.id)).toBe(true);
      expect(result.data?.requests.some(r => r.participantId === approved.id)).toBe(false);

      // Cleanup
      await prisma.participant.deleteMany({ where: { id: { in: [pending.id, approved.id] } } });
    });
  });

  describe('processRegistrationRequest - Approval', () => {
    it('should approve registration and change status to REGISTERED', async () => {
      const participant = await prisma.participant.create({
        data: {
          challengeId: testChallengeId,
          userId: testUserId,
          submissionStatus: 'PENDING_ADMIN_APPROVAL',
          notificationPrefs: {
            fullName: 'Test User',
            email: 'test@example.com'
          }
        }
      });

      const result = await registrationService.processRegistrationRequest(
        participant.id,
        'approve',
        'Approved based on qualifications',
        'admin-user-id'
      );

      expect(result.success).toBe(true);
      expect(result.data?.participant.submissionStatus).toBe('REGISTERED');
      expect(result.data?.action).toBe('approve');

      // Verify notificationPrefs updated
      const updated = await prisma.participant.findUnique({ where: { id: participant.id } });
      const prefs = updated?.notificationPrefs as any;
      expect(prefs.adminApprovalStatus).toBe('APPROVE');
      expect(prefs.adminNotes).toBe('Approved based on qualifications');

      // Cleanup
      await prisma.participant.delete({ where: { id: participant.id } });
    });

    it('should increment challenge participantCount on approval', async () => {
      const initialChallenge = await prisma.challenge.findUnique({
        where: { id: testChallengeId }
      });
      const initialCount = initialChallenge?.participantCount || 0;

      const participant = await prisma.participant.create({
        data: {
          challengeId: testChallengeId,
          userId: testUserId,
          submissionStatus: 'PENDING_ADMIN_APPROVAL',
          notificationPrefs: {
            fullName: 'Test User',
            email: 'test@example.com'
          }
        }
      });

      await registrationService.processRegistrationRequest(
        participant.id,
        'approve'
      );

      const updatedChallenge = await prisma.challenge.findUnique({
        where: { id: testChallengeId }
      });

      expect(updatedChallenge?.participantCount).toBe(initialCount + 1);

      // Cleanup
      await prisma.participant.delete({ where: { id: participant.id } });
      await prisma.challenge.update({
        where: { id: testChallengeId },
        data: { participantCount: initialCount }
      });
    });

    it('should return error if participant not found', async () => {
      const result = await registrationService.processRegistrationRequest(
        'non-existent-participant',
        'approve'
      );

      expect(result.success).toBe(false);
      expect(result.error?.code).toBe('PARTICIPANT_NOT_FOUND');
    });

    it('should return error if participant not in PENDING_ADMIN_APPROVAL status', async () => {
      const participant = await prisma.participant.create({
        data: {
          challengeId: testChallengeId,
          userId: testUserId,
          submissionStatus: 'REGISTERED' // Already approved
        }
      });

      const result = await registrationService.processRegistrationRequest(
        participant.id,
        'approve'
      );

      expect(result.success).toBe(false);
      expect(result.error?.code).toBe('INVALID_STATUS');

      // Cleanup
      await prisma.participant.delete({ where: { id: participant.id } });
    });
  });

  describe('processRegistrationRequest - Rejection', () => {
    it('should reject registration and change status to DISQUALIFIED', async () => {
      const participant = await prisma.participant.create({
        data: {
          challengeId: testChallengeId,
          userId: testUserId,
          submissionStatus: 'PENDING_ADMIN_APPROVAL',
          notificationPrefs: {
            fullName: 'Test User',
            email: 'test@example.com'
          }
        }
      });

      const result = await registrationService.processRegistrationRequest(
        participant.id,
        'reject',
        'Does not meet requirements',
        'admin-user-id'
      );

      expect(result.success).toBe(true);
      expect(result.data?.participant.submissionStatus).toBe('DISQUALIFIED');
      expect(result.data?.action).toBe('reject');

      // Cleanup
      await prisma.participant.delete({ where: { id: participant.id } });
    });

    it('should not increment participantCount on rejection', async () => {
      const initialChallenge = await prisma.challenge.findUnique({
        where: { id: testChallengeId }
      });
      const initialCount = initialChallenge?.participantCount || 0;

      const participant = await prisma.participant.create({
        data: {
          challengeId: testChallengeId,
          userId: testUserId,
          submissionStatus: 'PENDING_ADMIN_APPROVAL',
          notificationPrefs: { fullName: 'Test', email: 'test@example.com' }
        }
      });

      await registrationService.processRegistrationRequest(
        participant.id,
        'reject'
      );

      const updatedChallenge = await prisma.challenge.findUnique({
        where: { id: testChallengeId }
      });

      expect(updatedChallenge?.participantCount).toBe(initialCount);

      // Cleanup
      await prisma.participant.delete({ where: { id: participant.id } });
    });
  });

  describe('cancelRegistration', () => {
    it('should cancel registration with reason', async () => {
      const participant = await prisma.participant.create({
        data: {
          challengeId: testChallengeId,
          userId: testUserId,
          submissionStatus: 'REGISTERED'
        }
      });

      const result = await registrationService.cancelRegistration(
        participant.id,
        'Changed my mind'
      );

      expect(result.success).toBe(true);
      expect(result.data?.submissionStatus).toBe('DISQUALIFIED');

      const updated = await prisma.participant.findUnique({ where: { id: participant.id } });
      const prefs = updated?.notificationPrefs as any;
      expect(prefs.cancellationReason).toBe('Changed my mind');
      expect(prefs.cancelledAt).toBeDefined();

      // Cleanup
      await prisma.participant.delete({ where: { id: participant.id } });
    });

    it('should return error if participant not found', async () => {
      const result = await registrationService.cancelRegistration('non-existent-id');

      expect(result.success).toBe(false);
      expect(result.error?.code).toBe('PARTICIPANT_NOT_FOUND');
    });
  });
});

