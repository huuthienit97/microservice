/**
 * Unit Tests for Challenge Service (Legacy Facade)
 * 
 * Tests that the legacy facade correctly delegates to modular services:
 * - Challenge CRUD operations
 * - Category operations
 * - Round operations
 * - Participant operations
 * - Bulk operations
 */

import { ChallengeService } from '../../../src/services/challenge.service';
import { cleanupTestData, createTestChallenge, createTestCategory } from '../../utils/test-helpers';
import { prisma } from '../../setup';

const challengeService = new ChallengeService();

describe('ChallengeService - Legacy Facade', () => {
  let testCategoryId: string;

  beforeAll(async () => {
    const category = await createTestCategory({ name: 'Test Facade Category' });
    testCategoryId = category.id;
  });

  afterAll(async () => {
    await cleanupTestData('Test');
    await prisma.$disconnect();
  });

  describe('Challenge Operations Delegation', () => {
    it('should delegate create to modular service', async () => {
      const challengeData = {
        title: 'Test Facade Challenge',
        description: 'Test description',
        categoryId: testCategoryId,
        registrationStartDate: new Date(),
        registrationEndDate: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
        submissionRequirements: {},
        judgingCriteria: [],
        rulesAndGuidelines: 'Test rules'
      };

      const result = await challengeService.create(challengeData as any, 'test-user');

      expect(result.success).toBe(true);
      expect(result.data?.title).toBe('Test Facade Challenge');

      // Cleanup
      if (result.data?.id) {
        await prisma.challenge.delete({ where: { id: result.data.id } });
      }
    });

    it('should delegate list to modular service', async () => {
      const result = await challengeService.list({ page: 1, limit: 10 });

      expect(result.success).toBe(true);
      expect(result.data).toBeDefined();
      expect(result.data?.challenges).toBeDefined();
      expect(result.data?.pagination).toBeDefined();
    });

    it('should delegate getPublicChallenges to modular service', async () => {
      const result = await challengeService.getPublicChallenges();

      expect(result.success).toBe(true);
      expect(result.data?.challenges).toBeDefined();
    });

    it('should delegate update to modular service', async () => {
      const challenge = await createTestChallenge(testCategoryId, {
        title: 'Test Update Delegation'
      });

      const result = await challengeService.update(challenge.id, {
        title: 'Updated Title'
      });

      expect(result.success).toBe(true);
      expect(result.data?.title).toBe('Updated Title');

      // Cleanup
      await prisma.challenge.delete({ where: { id: challenge.id } });
    });

    it('should delegate delete to modular service', async () => {
      const challenge = await createTestChallenge(testCategoryId, {
        title: 'Test Delete Delegation'
      });

      const result = await challengeService.delete(challenge.id);

      expect(result.success).toBe(true);

      // Verify deletion
      const deleted = await prisma.challenge.findUnique({
        where: { id: challenge.id }
      });
      expect(deleted).toBeNull();
    });
  });

  describe('Category Operations Delegation', () => {
    it('should delegate getActiveCategories', async () => {
      const result = await challengeService.getActiveCategories();

      expect(result.success).toBe(true);
      expect(Array.isArray(result.data)).toBe(true);
    });

    it('should delegate getCategoryById', async () => {
      const result = await challengeService.getCategoryById(testCategoryId);

      expect(result.success).toBe(true);
      expect(result.data?.id).toBe(testCategoryId);
    });

    it('should delegate createCategory', async () => {
      const result = await challengeService.createCategory({
        name: 'Test Facade Category Create'
      });

      expect(result.success).toBe(true);

      // Cleanup
      if (result.data?.id) {
        await prisma.challengeCategory.delete({ where: { id: result.data.id } });
      }
    });
  });

  describe('Round Operations Delegation', () => {
    it('should delegate getRounds', async () => {
      const challenge = await createTestChallenge(testCategoryId, {
        title: 'Test Rounds Delegation'
      });

      const result = await challengeService.getRounds(challenge.id);

      expect(result.success).toBe(true);

      // Cleanup
      await prisma.challenge.delete({ where: { id: challenge.id } });
    });
  });

  describe('Bulk Operations', () => {
    it('should delegate bulkDelete', async () => {
      const c1 = await createTestChallenge(testCategoryId, { title: 'Test Bulk 1' });
      const c2 = await createTestChallenge(testCategoryId, { title: 'Test Bulk 2' });

      const result = await challengeService.bulkDelete([c1.id, c2.id]);

      expect(result.success).toBe(true);
      expect(result.data?.deletedCount).toBe(2);
    });

    it('should delegate bulkUpdateStatus', async () => {
      const c1 = await createTestChallenge(testCategoryId, {
        title: 'Test Bulk Status 1',
        status: 'DRAFT'
      });
      const c2 = await createTestChallenge(testCategoryId, {
        title: 'Test Bulk Status 2',
        status: 'DRAFT'
      });

      const result = await challengeService.bulkUpdateStatus([c1.id, c2.id], 'PUBLISHED');

      expect(result.success).toBe(true);
      expect(result.data?.updatedCount).toBe(2);

      // Cleanup
      await prisma.challenge.deleteMany({
        where: { id: { in: [c1.id, c2.id] } }
      });
    });
  });
});

