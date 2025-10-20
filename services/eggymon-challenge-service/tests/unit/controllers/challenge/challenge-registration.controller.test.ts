/**
 * Unit Tests for Challenge Registration Controller
 * 
 * Tests registration endpoints including:
 * - Register for challenge
 * - Get registration status
 * - Get pending registration requests (admin)
 * - Approve/reject registration (admin)
 * - Cancel registration
 * - Request validation
 */

import request from 'supertest';
import { createApp } from '../../../../src/app';
import { getAuthHeaders, cleanupTestData, createTestChallenge, generateTestUserId } from '../../../utils/test-helpers';
import { prisma } from '../../../setup';

const app = createApp();

describe('ChallengeRegistrationController', () => {
  let authHeaders: any;
  let testChallengeId: string;
  let testUserId: string;

  beforeAll(async () => {
    authHeaders = await getAuthHeaders();
    testUserId = generateTestUserId();
  });

  beforeEach(async () => {
    const now = new Date();
    const challenge = await createTestChallenge({
      title: 'Test Registration API Challenge',
      registrationStartDate: new Date(now.getTime() - 1000 * 60 * 60 * 24), // Started yesterday
      registrationEndDate: new Date(now.getTime() + 1000 * 60 * 60 * 24 * 7) // Ends in 7 days
    });
    testChallengeId = challenge.id;
  });

  afterAll(async () => {
    await cleanupTestData('Test');
    await prisma.$disconnect();
  });

  describe('POST /api/v1/challenges/:challengeId/register', () => {
    it('should register user for challenge with valid data', async () => {
      const response = await request(app)
        .post(`/api/v1/challenges/${testChallengeId}/register`)
        .set(authHeaders)
        .send({
          fullName: 'Test User Full Name',
          introduction: 'I am very interested in this challenge and have relevant experience.',
          referralCode: 'REF123'
        });

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.data.participant).toBeDefined();
      expect(response.body.data.participant.submissionStatus).toBe('PENDING_ADMIN_APPROVAL');

      // Cleanup
      if (response.body.data?.participant?.id) {
        await prisma.participant.delete({
          where: { id: response.body.data.participant.id }
        });
      }
    });

    it('should return validation error for missing fullName', async () => {
      const response = await request(app)
        .post(`/api/v1/challenges/${testChallengeId}/register`)
        .set(authHeaders)
        .send({
          introduction: 'Test introduction'
          // Missing fullName
        });

      expect(response.status).toBe(400);
      expect(response.body.success).toBe(false);
      expect(response.body.error.code).toBe('VALIDATION_ERROR');
    });

    it('should return validation error for short introduction', async () => {
      const response = await request(app)
        .post(`/api/v1/challenges/${testChallengeId}/register`)
        .set(authHeaders)
        .send({
          fullName: 'Test User',
          introduction: 'Too short' // Less than 10 characters
        });

      expect(response.status).toBe(400);
      expect(response.body.success).toBe(false);
      expect(response.body.error.details).toContain('at least 10 characters');
    });

    it('should return 401 without authentication', async () => {
      const response = await request(app)
        .post(`/api/v1/challenges/${testChallengeId}/register`)
        .send({
          fullName: 'Test User',
          introduction: 'Test introduction with enough characters'
        });

      expect(response.status).toBe(401);
    });

    it('should return 409 for duplicate registration', async () => {
      // First registration
      const first = await request(app)
        .post(`/api/v1/challenges/${testChallengeId}/register`)
        .set(authHeaders)
        .send({
          fullName: 'Test User',
          introduction: 'Test introduction with enough characters'
        });

      expect(first.status).toBe(200);

      // Duplicate registration
      const second = await request(app)
        .post(`/api/v1/challenges/${testChallengeId}/register`)
        .set(authHeaders)
        .send({
          fullName: 'Test User',
          introduction: 'Another introduction'
        });

      expect(second.status).toBe(409);
      expect(second.body.error.code).toBe('ALREADY_REGISTERED');

      // Cleanup
      if (first.body.data?.participant?.id) {
        await prisma.participant.delete({
          where: { id: first.body.data.participant.id }
        });
      }
    });

    it('should return 404 for non-existent challenge', async () => {
      const response = await request(app)
        .post('/api/v1/challenges/non-existent-id/register')
        .set(authHeaders)
        .send({
          fullName: 'Test User',
          introduction: 'Test introduction with enough characters'
        });

      expect(response.status).toBe(404);
      expect(response.body.error.code).toBe('CHALLENGE_NOT_FOUND');
    });
  });

  describe('GET /api/v1/challenges/:challengeId/registration/status', () => {
    it('should return registration status for authenticated user', async () => {
      // Register first
      const participant = await prisma.participant.create({
        data: {
          challengeId: testChallengeId,
          userId: testUserId,
          submissionStatus: 'PENDING_ADMIN_APPROVAL',
          notificationPrefs: {
            fullName: 'Test User'
          }
        }
      });

      const response = await request(app)
        .get(`/api/v1/challenges/${testChallengeId}/registration/status`)
        .set(authHeaders);

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.data.isRegistered).toBeDefined();

      // Cleanup
      await prisma.participant.delete({ where: { id: participant.id } });
    });

    it('should return not registered for non-registered user', async () => {
      const response = await request(app)
        .get(`/api/v1/challenges/${testChallengeId}/registration/status`)
        .set(authHeaders);

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.data.isRegistered).toBe(false);
    });

    it('should return 401 without authentication', async () => {
      const response = await request(app)
        .get(`/api/v1/challenges/${testChallengeId}/registration/status`);

      expect(response.status).toBe(401);
    });
  });

  describe('GET /api/v1/challenges/:challengeId/registration/pending (Admin)', () => {
    it('should get pending registration requests with admin auth', async () => {
      // Create pending participants
      const p1 = await prisma.participant.create({
        data: {
          challengeId: testChallengeId,
          userId: 'user-1',
          submissionStatus: 'PENDING_ADMIN_APPROVAL',
          notificationPrefs: {
            fullName: 'User 1',
            email: 'user1@example.com'
          }
        }
      });

      const response = await request(app)
        .get(`/api/v1/challenges/${testChallengeId}/registration/pending`)
        .set(authHeaders);

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.data.requests).toBeDefined();
      expect(Array.isArray(response.body.data.requests)).toBe(true);

      // Cleanup
      await prisma.participant.delete({ where: { id: p1.id } });
    });

    it('should support pagination for pending requests', async () => {
      // Create multiple pending participants
      const participants = [];
      for (let i = 0; i < 5; i++) {
        const p = await prisma.participant.create({
          data: {
            challengeId: testChallengeId,
            userId: `user-${i}`,
            submissionStatus: 'PENDING_ADMIN_APPROVAL',
            notificationPrefs: {
              fullName: `User ${i}`,
              email: `user${i}@example.com`
            }
          }
        });
        participants.push(p);
      }

      const response = await request(app)
        .get(`/api/v1/challenges/${testChallengeId}/registration/pending`)
        .set(authHeaders)
        .query({ page: 1, limit: 3 });

      expect(response.status).toBe(200);
      expect(response.body.data.requests.length).toBeLessThanOrEqual(3);
      expect(response.body.data.pagination).toBeDefined();
      expect(response.body.data.pagination.total).toBeGreaterThanOrEqual(5);

      // Cleanup
      await prisma.participant.deleteMany({
        where: { id: { in: participants.map(p => p.id) } }
      });
    });
  });

  describe('POST /api/v1/challenges/:challengeId/registration/:participantId/approve (Admin)', () => {
    it('should approve registration request', async () => {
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

      const response = await request(app)
        .post(`/api/v1/challenges/${testChallengeId}/registration/${participant.id}/approve`)
        .set(authHeaders)
        .send({
          adminNotes: 'Approved based on qualifications'
        });

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.data.participant.submissionStatus).toBe('REGISTERED');

      // Cleanup
      await prisma.participant.delete({ where: { id: participant.id } });
    });

    it('should return error for invalid participant status', async () => {
      const participant = await prisma.participant.create({
        data: {
          challengeId: testChallengeId,
          userId: testUserId,
          submissionStatus: 'REGISTERED' // Already approved
        }
      });

      const response = await request(app)
        .post(`/api/v1/challenges/${testChallengeId}/registration/${participant.id}/approve`)
        .set(authHeaders);

      expect(response.status).toBe(400);
      expect(response.body.error.code).toBe('INVALID_STATUS');

      // Cleanup
      await prisma.participant.delete({ where: { id: participant.id } });
    });
  });

  describe('POST /api/v1/challenges/:challengeId/registration/:participantId/reject (Admin)', () => {
    it('should reject registration request', async () => {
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

      const response = await request(app)
        .post(`/api/v1/challenges/${testChallengeId}/registration/${participant.id}/reject`)
        .set(authHeaders)
        .send({
          adminNotes: 'Does not meet requirements'
        });

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.data.participant.submissionStatus).toBe('DISQUALIFIED');

      // Cleanup
      await prisma.participant.delete({ where: { id: participant.id } });
    });
  });

  describe('DELETE /api/v1/challenges/:challengeId/registration (User)', () => {
    it('should cancel own registration', async () => {
      const participant = await prisma.participant.create({
        data: {
          challengeId: testChallengeId,
          userId: testUserId,
          submissionStatus: 'REGISTERED'
        }
      });

      const response = await request(app)
        .delete(`/api/v1/challenges/${testChallengeId}/registration`)
        .set(authHeaders)
        .send({
          reason: 'Changed my mind'
        });

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);

      // Verify cancellation
      const cancelled = await prisma.participant.findUnique({
        where: { id: participant.id }
      });
      expect(cancelled?.submissionStatus).toBe('DISQUALIFIED');

      // Cleanup
      await prisma.participant.delete({ where: { id: participant.id } });
    });
  });
});

