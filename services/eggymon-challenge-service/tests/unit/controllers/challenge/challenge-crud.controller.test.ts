/**
 * Unit Tests for Challenge CRUD Controller
 * 
 * Tests challenge CRUD HTTP endpoints including:
 * - Create challenge (POST)
 * - Get challenge by ID (GET)
 * - List challenges (GET)
 * - Update challenge (PUT)
 * - Delete challenge (DELETE)
 * - Quick create (POST)
 * - Duplicate challenge (POST)
 * - Request validation
 */

import request from 'supertest';
import { createApp } from '../../../../src/app';
import { getAuthHeaders, cleanupTestData, createTestChallenge, createTestCategory } from '../../../utils/test-helpers';
import { prisma } from '../../../setup';

const app = createApp();

describe('ChallengeCrudController', () => {
  let authHeaders: any;
  let testCategoryId: string;

  beforeAll(async () => {
    authHeaders = await getAuthHeaders();
    const category = await createTestCategory({ name: 'Test CRUD Controller Category' });
    testCategoryId = category.id;
  });

  afterAll(async () => {
    await cleanupTestData('Test');
    await prisma.$disconnect();
  });

  describe('POST /api/v1/challenges', () => {
    it('should create challenge successfully with authentication', async () => {
      const now = new Date();
      const challengeData = {
        title: 'Test API Create Challenge',
        description: 'Test description for API',
        categoryId: testCategoryId,
        registrationStartDate: new Date(now.getTime() + 1000 * 60 * 60 * 24),
        registrationEndDate: new Date(now.getTime() + 1000 * 60 * 60 * 24 * 7),
        submissionRequirements: { fileTypes: ['image/*'] },
        judgingCriteria: [{ name: 'Creativity', weight: 100 }],
        rulesAndGuidelines: 'Follow the rules'
      };

      const response = await request(app)
        .post('/api/v1/challenges')
        .set(authHeaders)
        .send(challengeData);

      expect(response.status).toBe(201);
      expect(response.body.success).toBe(true);
      expect(response.body.data.title).toBe('Test API Create Challenge');

      // Cleanup
      if (response.body.data?.id) {
        await prisma.challenge.delete({ where: { id: response.body.data.id } });
      }
    });

    it('should return validation error for missing required fields', async () => {
      const response = await request(app)
        .post('/api/v1/challenges')
        .set(authHeaders)
        .send({ title: 'Only title' }); // Missing required fields

      expect(response.status).toBe(400);
      expect(response.body.success).toBe(false);
    });

    it('should return 401 without authentication', async () => {
      const response = await request(app)
        .post('/api/v1/challenges')
        .send({
          title: 'Test',
          description: 'Test'
        });

      expect(response.status).toBe(401);
    });
  });

  describe('GET /api/v1/challenges/:id', () => {
    it('should get challenge by ID', async () => {
      const challenge = await createTestChallenge(testCategoryId, {
        title: 'Test Get Challenge By ID API'
      });

      const response = await request(app)
        .get(`/api/v1/challenges/${challenge.id}`);

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.data.id).toBe(challenge.id);
      expect(response.body.data.title).toBe('Test Get Challenge By ID API');

      // Cleanup
      await prisma.challenge.delete({ where: { id: challenge.id } });
    });

    it('should return 404 for non-existent challenge', async () => {
      const response = await request(app)
        .get('/api/v1/challenges/non-existent-id');

      expect(response.status).toBe(404);
      expect(response.body.success).toBe(false);
    });

    it('should support include query parameters', async () => {
      const challenge = await createTestChallenge(testCategoryId, {
        title: 'Test Include Params'
      });

      const response = await request(app)
        .get(`/api/v1/challenges/${challenge.id}`)
        .query({
          includeCategory: 'true',
          includeRounds: 'true'
        });

      expect(response.status).toBe(200);
      expect(response.body.data).toBeDefined();

      // Cleanup
      await prisma.challenge.delete({ where: { id: challenge.id } });
    });
  });

  describe('GET /api/v1/challenges', () => {
    it('should list challenges with pagination', async () => {
      const response = await request(app)
        .get('/api/v1/challenges')
        .query({ page: 1, limit: 10 });

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.data.challenges).toBeDefined();
      expect(response.body.data.pagination).toBeDefined();
    });

    it('should filter challenges by status', async () => {
      const response = await request(app)
        .get('/api/v1/challenges')
        .query({ status: 'PUBLISHED' });

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
    });

    it('should filter challenges by categoryId', async () => {
      const response = await request(app)
        .get('/api/v1/challenges')
        .query({ categoryId: testCategoryId });

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
    });
  });

  describe('PUT /api/v1/challenges/:id', () => {
    it('should update challenge with authentication', async () => {
      const challenge = await createTestChallenge(testCategoryId, {
        title: 'Test Update Challenge API',
        description: 'Original description'
      });

      const response = await request(app)
        .put(`/api/v1/challenges/${challenge.id}`)
        .set(authHeaders)
        .send({
          title: 'Updated Title API',
          description: 'Updated description'
        });

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.data.title).toBe('Updated Title API');

      // Cleanup
      await prisma.challenge.delete({ where: { id: challenge.id } });
    });

    it('should return 401 without authentication', async () => {
      const challenge = await createTestChallenge(testCategoryId, {
        title: 'Test No Auth Update'
      });

      const response = await request(app)
        .put(`/api/v1/challenges/${challenge.id}`)
        .send({ title: 'Try to update' });

      expect(response.status).toBe(401);

      // Cleanup
      await prisma.challenge.delete({ where: { id: challenge.id } });
    });
  });

  describe('DELETE /api/v1/challenges/:id', () => {
    it('should delete challenge with authentication', async () => {
      const challenge = await createTestChallenge(testCategoryId, {
        title: 'Test Delete Challenge API'
      });

      const response = await request(app)
        .delete(`/api/v1/challenges/${challenge.id}`)
        .set(authHeaders);

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);

      // Verify deletion
      const deleted = await prisma.challenge.findUnique({
        where: { id: challenge.id }
      });
      expect(deleted).toBeNull();
    });

    it('should return 401 without authentication', async () => {
      const challenge = await createTestChallenge(testCategoryId, {
        title: 'Test No Auth Delete'
      });

      const response = await request(app)
        .delete(`/api/v1/challenges/${challenge.id}`);

      expect(response.status).toBe(401);

      // Cleanup
      await prisma.challenge.delete({ where: { id: challenge.id } });
    });
  });

  describe('POST /api/v1/challenges/:id/duplicate', () => {
    it('should duplicate challenge with authentication', async () => {
      const challenge = await createTestChallenge(testCategoryId, {
        title: 'Test Duplicate Challenge API'
      });

      const response = await request(app)
        .post(`/api/v1/challenges/${challenge.id}/duplicate`)
        .set(authHeaders);

      expect(response.status).toBe(201);
      expect(response.body.success).toBe(true);
      expect(response.body.data.title).toContain('Copy of');

      // Cleanup
      await prisma.challenge.deleteMany({
        where: { id: { in: [challenge.id, response.body.data.id] } }
      });
    });
  });
});

