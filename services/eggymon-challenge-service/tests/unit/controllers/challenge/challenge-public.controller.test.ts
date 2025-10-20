/**
 * Unit Tests for Challenge Public Controller
 * 
 * Tests public endpoints (no authentication required) including:
 * - Get public challenges
 * - Search challenges
 * - Get featured challenges
 * - Get trending challenges
 * - Get challenge details (public view)
 */

import request from 'supertest';
import { createApp } from '../../../../src/app';
import { cleanupTestData, createTestChallenge, createTestCategory } from '../../../utils/test-helpers';
import { prisma } from '../../../setup';

const app = createApp();

describe('ChallengePublicController', () => {
  let testCategoryId: string;

  beforeAll(async () => {
    const category = await createTestCategory({ name: 'Test Public Controller Category' });
    testCategoryId = category.id;
  });

  afterAll(async () => {
    await cleanupTestData('Test');
    await prisma.$disconnect();
  });

  describe('GET /api/v1/challenges/public', () => {
    it('should get public challenges without authentication', async () => {
      await createTestChallenge(testCategoryId, {
        title: 'Test Public Challenge',
        status: 'PUBLISHED',
        visibility: 'PUBLIC'
      });

      const response = await request(app)
        .get('/api/v1/challenges/public');

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.data.challenges).toBeDefined();
      expect(Array.isArray(response.body.data.challenges)).toBe(true);
    });

    it('should not return draft challenges', async () => {
      const draft = await createTestChallenge(testCategoryId, {
        title: 'Test Draft Should Not Appear',
        status: 'DRAFT',
        visibility: 'PUBLIC'
      });

      const response = await request(app)
        .get('/api/v1/challenges/public');

      expect(response.status).toBe(200);
      const foundDraft = response.body.data.challenges.find((c: any) => c.id === draft.id);
      expect(foundDraft).toBeUndefined();

      // Cleanup
      await prisma.challenge.delete({ where: { id: draft.id } });
    });

    it('should not return private challenges', async () => {
      const privateChallenge = await createTestChallenge(testCategoryId, {
        title: 'Test Private Should Not Appear',
        status: 'PUBLISHED',
        visibility: 'PRIVATE'
      });

      const response = await request(app)
        .get('/api/v1/challenges/public');

      expect(response.status).toBe(200);
      const foundPrivate = response.body.data.challenges.find((c: any) => c.id === privateChallenge.id);
      expect(foundPrivate).toBeUndefined();

      // Cleanup
      await prisma.challenge.delete({ where: { id: privateChallenge.id } });
    });

    it('should support pagination', async () => {
      const response = await request(app)
        .get('/api/v1/challenges/public')
        .query({ page: 1, limit: 5 });

      expect(response.status).toBe(200);
      expect(response.body.data.pagination).toBeDefined();
      expect(response.body.data.pagination.page).toBe(1);
    });
  });

  describe('GET /api/v1/challenges/search', () => {
    it('should search challenges by query', async () => {
      await createTestChallenge(testCategoryId, {
        title: 'Test Amazing Design Challenge',
        status: 'PUBLISHED',
        visibility: 'PUBLIC'
      });

      const response = await request(app)
        .get('/api/v1/challenges/search')
        .query({ q: 'amazing' });

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.searchQuery).toBe('amazing');
      expect(response.body.data.challenges).toBeDefined();
    });

    it('should return error for search query too short', async () => {
      const response = await request(app)
        .get('/api/v1/challenges/search')
        .query({ q: 'a' }); // Only 1 character

      expect(response.status).toBe(400);
      expect(response.body.success).toBe(false);
      expect(response.body.error.code).toBe('INVALID_SEARCH_QUERY');
    });

    it('should handle empty search results', async () => {
      const response = await request(app)
        .get('/api/v1/challenges/search')
        .query({ q: 'nonexistent-xyz-term' });

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.data.challenges).toBeDefined();
    });
  });

  describe('GET /api/v1/challenges/featured', () => {
    it('should get featured challenges', async () => {
      await createTestChallenge(testCategoryId, {
        title: 'Test Featured Challenge',
        status: 'PUBLISHED',
        visibility: 'PUBLIC',
        featured: true
      });

      const response = await request(app)
        .get('/api/v1/challenges/featured');

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.data.challenges).toBeDefined();
    });

    it('should limit featured challenges count', async () => {
      const response = await request(app)
        .get('/api/v1/challenges/featured')
        .query({ limit: 5 });

      expect(response.status).toBe(200);
      expect(response.body.data.challenges.length).toBeLessThanOrEqual(5);
    });

    it('should not exceed max limit of 50', async () => {
      const response = await request(app)
        .get('/api/v1/challenges/featured')
        .query({ limit: 100 }); // Request 100

      expect(response.status).toBe(200);
      expect(response.body.data.challenges.length).toBeLessThanOrEqual(50);
    });
  });

  describe('GET /api/v1/challenges/trending', () => {
    it('should get trending challenges', async () => {
      await createTestChallenge(testCategoryId, {
        title: 'Test Trending Challenge',
        status: 'PUBLISHED',
        visibility: 'PUBLIC',
        trendingScore: 9.5
      });

      const response = await request(app)
        .get('/api/v1/challenges/trending');

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.data.challenges).toBeDefined();
    });

    it('should support limit parameter', async () => {
      const response = await request(app)
        .get('/api/v1/challenges/trending')
        .query({ limit: 3 });

      expect(response.status).toBe(200);
      expect(response.body.data.challenges.length).toBeLessThanOrEqual(3);
    });
  });
});

