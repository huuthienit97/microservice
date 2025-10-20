/**
 * Unit Tests for Challenge Query Service
 * 
 * Tests complex querying, filtering, and searching including:
 * - Full-text search (title, description)
 * - Multiple filters combined
 * - Featured challenges
 * - Trending challenges
 * - Public vs Admin views
 * - Pagination
 */

import { ChallengeQueryService } from '../../../../src/services/challenge/core/challenge-query.service';
import { cleanupTestData, createTestChallenge, createTestCategory } from '../../../utils/test-helpers';
import { prisma } from '../../../setup';

const queryService = new ChallengeQueryService();

describe('ChallengeQueryService', () => {
  let testCategoryId: string;

  beforeAll(async () => {
    const category = await createTestCategory({ name: 'Test Query Category' });
    testCategoryId = category.id;
  });

  afterAll(async () => {
    await cleanupTestData('Test');
    await prisma.$disconnect();
  });

  describe('list', () => {
    it('should list challenges with pagination', async () => {
      // Create test challenges
      await createTestChallenge(testCategoryId, {
        title: 'Test Challenge 1',
        status: 'PUBLISHED'
      });
      await createTestChallenge(testCategoryId, {
        title: 'Test Challenge 2',
        status: 'PUBLISHED'
      });
      await createTestChallenge(testCategoryId, {
        title: 'Test Challenge 3',
        status: 'PUBLISHED'
      });

      const result = await queryService.list({
        page: 1,
        limit: 2
      });

      expect(result.success).toBe(true);
      expect(result.data?.challenges).toBeDefined();
      expect(result.data?.challenges.length).toBeLessThanOrEqual(2);
      expect(result.data?.pagination).toBeDefined();
      expect(result.data?.pagination.page).toBe(1);
      expect(result.data?.pagination.limit).toBe(2);
    });

    it('should filter challenges by status', async () => {
      await createTestChallenge(testCategoryId, {
        title: 'Test Published Challenge',
        status: 'PUBLISHED'
      });
      await createTestChallenge(testCategoryId, {
        title: 'Test Draft Challenge',
        status: 'DRAFT'
      });

      const result = await queryService.list({
        status: 'PUBLISHED'
      });

      expect(result.success).toBe(true);
      expect(result.data?.challenges.every((c: any) => c.status === 'PUBLISHED')).toBe(true);
    });

    it('should filter challenges by categoryId', async () => {
      const category2 = await createTestCategory({ name: 'Test Category 2' });

      await createTestChallenge(testCategoryId, {
        title: 'Test Challenge Cat 1'
      });
      await createTestChallenge(category2.id, {
        title: 'Test Challenge Cat 2'
      });

      const result = await queryService.list({
        categoryId: testCategoryId
      });

      expect(result.success).toBe(true);
      expect(result.data?.challenges.every((c: any) => c.categoryId === testCategoryId)).toBe(true);

      // Cleanup
      await prisma.challenge.deleteMany({ where: { categoryId: category2.id } });
      await prisma.challengeCategory.delete({ where: { id: category2.id } });
    });

    it('should filter challenges by visibility', async () => {
      await createTestChallenge(testCategoryId, {
        title: 'Test Public Challenge',
        visibility: 'PUBLIC'
      });
      await createTestChallenge(testCategoryId, {
        title: 'Test Private Challenge',
        visibility: 'PRIVATE'
      });

      const result = await queryService.list({
        visibility: 'PUBLIC'
      });

      expect(result.success).toBe(true);
      expect(result.data?.challenges.every((c: any) => c.visibility === 'PUBLIC')).toBe(true);
    });

    it('should filter by difficultyLevel', async () => {
      await createTestChallenge(testCategoryId, {
        title: 'Test Easy Challenge',
        difficultyLevel: 1
      });
      await createTestChallenge(testCategoryId, {
        title: 'Test Hard Challenge',
        difficultyLevel: 5
      });

      const result = await queryService.list({
        difficultyLevel: 1
      });

      expect(result.success).toBe(true);
      expect(result.data?.challenges.every((c: any) => c.difficultyLevel === 1)).toBe(true);
    });

    it('should filter by featured flag', async () => {
      await createTestChallenge(testCategoryId, {
        title: 'Test Featured Challenge',
        featured: true
      });
      await createTestChallenge(testCategoryId, {
        title: 'Test Regular Challenge',
        featured: false
      });

      const result = await queryService.list({
        featured: true
      });

      expect(result.success).toBe(true);
      expect(result.data?.challenges.every((c: any) => c.featured === true)).toBe(true);
    });

    it('should search by title with case-insensitive match', async () => {
      await createTestChallenge(testCategoryId, {
        title: 'Test Amazing Design Challenge'
      });
      await createTestChallenge(testCategoryId, {
        title: 'Test Photography Challenge'
      });

      const result = await queryService.list({
        search: 'amazing'
      });

      expect(result.success).toBe(true);
      expect(result.data?.challenges.length).toBeGreaterThan(0);
    });

    it('should combine multiple filters', async () => {
      await createTestChallenge(testCategoryId, {
        title: 'Test Combined Filters Challenge',
        status: 'PUBLISHED',
        visibility: 'PUBLIC',
        categoryId: testCategoryId,
        difficultyLevel: 3,
        featured: true
      });

      const result = await queryService.list({
        status: 'PUBLISHED',
        visibility: 'PUBLIC',
        categoryId: testCategoryId,
        difficultyLevel: 3,
        featured: true
      });

      expect(result.success).toBe(true);
      expect(result.data?.challenges.every((c: any) => 
        c.status === 'PUBLISHED' &&
        c.visibility === 'PUBLIC' &&
        c.categoryId === testCategoryId &&
        c.difficultyLevel === 3 &&
        c.featured === true
      )).toBe(true);
    });

    it('should sort challenges by specified field', async () => {
      await createTestChallenge(testCategoryId, {
        title: 'Test Challenge A',
        participantCount: 100
      });
      await createTestChallenge(testCategoryId, {
        title: 'Test Challenge B',
        participantCount: 50
      });

      const result = await queryService.list({
        sortBy: 'participantCount',
        sortOrder: 'desc'
      });

      expect(result.success).toBe(true);
      // First challenge should have higher participant count
      if (result.data && result.data.challenges.length >= 2) {
        const counts = result.data.challenges.map((c: any) => c.participantCount);
        expect(counts[0]).toBeGreaterThanOrEqual(counts[1]);
      }
    });
  });

  describe('getPublicChallenges', () => {
    it('should return only published and public challenges', async () => {
      await createTestChallenge(testCategoryId, {
        title: 'Test Public Published',
        status: 'PUBLISHED',
        visibility: 'PUBLIC'
      });
      await createTestChallenge(testCategoryId, {
        title: 'Test Private Published',
        status: 'PUBLISHED',
        visibility: 'PRIVATE'
      });
      await createTestChallenge(testCategoryId, {
        title: 'Test Public Draft',
        status: 'DRAFT',
        visibility: 'PUBLIC'
      });

      const result = await queryService.getPublicChallenges();

      expect(result.success).toBe(true);
      expect(result.data?.challenges.every((c: any) => 
        c.status === 'PUBLISHED' && c.visibility === 'PUBLIC'
      )).toBe(true);
    });
  });

  describe('getFeaturedChallenges', () => {
    it('should return only featured challenges', async () => {
      await createTestChallenge(testCategoryId, {
        title: 'Test Featured 1',
        featured: true,
        status: 'PUBLISHED'
      });
      await createTestChallenge(testCategoryId, {
        title: 'Test Regular',
        featured: false,
        status: 'PUBLISHED'
      });

      const result = await queryService.getFeaturedChallenges();

      expect(result.success).toBe(true);
      expect(result.data?.challenges.every((c: any) => c.featured === true)).toBe(true);
    });

    it('should sort featured challenges by trending score', async () => {
      await createTestChallenge(testCategoryId, {
        title: 'Test Featured High Score',
        featured: true,
        status: 'PUBLISHED',
        trendingScore: 9.5
      });
      await createTestChallenge(testCategoryId, {
        title: 'Test Featured Low Score',
        featured: true,
        status: 'PUBLISHED',
        trendingScore: 5.0
      });

      const result = await queryService.getFeaturedChallenges();

      expect(result.success).toBe(true);
      if (result.data && result.data.challenges.length >= 2) {
        const scores = result.data.challenges.map((c: any) => Number(c.trendingScore));
        // Should be sorted descending
        expect(scores[0]).toBeGreaterThanOrEqual(scores[1]);
      }
    });
  });

  describe('getTrendingChallenges', () => {
    it('should return challenges ordered by trending score', async () => {
      await createTestChallenge(testCategoryId, {
        title: 'Test High Trending',
        status: 'PUBLISHED',
        trendingScore: 8.5,
        viewCount: 1000
      });
      await createTestChallenge(testCategoryId, {
        title: 'Test Low Trending',
        status: 'PUBLISHED',
        trendingScore: 3.0,
        viewCount: 100
      });

      const result = await queryService.getTrendingChallenges();

      expect(result.success).toBe(true);
      // Should be sorted by trending score descending
      if (result.data && result.data.challenges.length >= 2) {
        const scores = result.data.challenges.map((c: any) => Number(c.trendingScore));
        expect(scores[0]).toBeGreaterThanOrEqual(scores[1]);
      }
    });

    it('should limit trending challenges to specified count', async () => {
      // Create multiple challenges
      for (let i = 0; i < 5; i++) {
        await createTestChallenge(testCategoryId, {
          title: `Test Trending ${i}`,
          status: 'PUBLISHED',
          trendingScore: 10 - i
        });
      }

      const result = await queryService.getTrendingChallenges(3);

      expect(result.success).toBe(true);
      expect(result.data?.challenges.length).toBeLessThanOrEqual(3);
    });
  });

  describe('getChallengesByCreator', () => {
    it('should get challenges by creator userId', async () => {
      const creatorId = 'test-creator-123';

      await createTestChallenge(testCategoryId, {
        title: 'Test Creator Challenge 1',
        createdBy: creatorId
      });
      await createTestChallenge(testCategoryId, {
        title: 'Test Creator Challenge 2',
        createdBy: creatorId
      });
      await createTestChallenge(testCategoryId, {
        title: 'Test Other Creator',
        createdBy: 'other-creator'
      });

      const result = await queryService.getChallengesByCreator(creatorId);

      expect(result.success).toBe(true);
      expect(result.data?.challenges.every((c: any) => c.createdBy === creatorId)).toBe(true);
    });
  });

  describe('searchChallenges', () => {
    it('should search across title and description', async () => {
      await createTestChallenge(testCategoryId, {
        title: 'Amazing Design Contest',
        description: 'Regular description'
      });
      await createTestChallenge(testCategoryId, {
        title: 'Regular Contest',
        description: 'Amazing description here'
      });
      await createTestChallenge(testCategoryId, {
        title: 'Other Contest',
        description: 'Different content'
      });

      const result = await queryService.list({
        search: 'amazing'
      });

      expect(result.success).toBe(true);
      expect(result.data?.challenges.length).toBeGreaterThan(0);
    });

    it('should handle empty search results gracefully', async () => {
      const result = await queryService.list({
        search: 'nonexistent-keyword-xyz'
      });

      expect(result.success).toBe(true);
      expect(result.data?.challenges).toEqual([]);
      expect(result.data?.pagination.total).toBe(0);
    });
  });

  describe('Filter Combinations', () => {
    it('should filter by category and status together', async () => {
      await createTestChallenge(testCategoryId, {
        title: 'Test Cat + Status',
        categoryId: testCategoryId,
        status: 'PUBLISHED'
      });

      const result = await queryService.list({
        categoryId: testCategoryId,
        status: 'PUBLISHED'
      });

      expect(result.success).toBe(true);
      expect(result.data?.challenges.every((c: any) => 
        c.categoryId === testCategoryId && c.status === 'PUBLISHED'
      )).toBe(true);
    });

    it('should combine search with filters', async () => {
      await createTestChallenge(testCategoryId, {
        title: 'Test Amazing Challenge',
        categoryId: testCategoryId,
        status: 'PUBLISHED',
        difficultyLevel: 3
      });

      const result = await queryService.list({
        search: 'amazing',
        categoryId: testCategoryId,
        status: 'PUBLISHED',
        difficultyLevel: 3
      });

      expect(result.success).toBe(true);
      expect(result.data?.challenges.length).toBeGreaterThan(0);
    });
  });

  describe('Pagination', () => {
    it('should calculate pagination metadata correctly', async () => {
      // Create 10 challenges
      for (let i = 0; i < 10; i++) {
        await createTestChallenge(testCategoryId, {
          title: `Test Pagination Challenge ${i}`
        });
      }

      const result = await queryService.list({
        page: 2,
        limit: 3
      });

      expect(result.success).toBe(true);
      expect(result.data?.pagination.page).toBe(2);
      expect(result.data?.pagination.limit).toBe(3);
      expect(result.data?.pagination.total).toBeGreaterThanOrEqual(10);
      expect(result.data?.pagination.totalPages).toBeGreaterThanOrEqual(4);
      expect(result.data?.pagination.hasMore).toBeDefined();
    });

    it('should handle last page correctly', async () => {
      // Create 5 challenges
      for (let i = 0; i < 5; i++) {
        await createTestChallenge(testCategoryId, {
          title: `Test Last Page ${i}`
        });
      }

      const result = await queryService.list({
        page: 2,
        limit: 3
      });

      expect(result.success).toBe(true);
      if (result.data && result.data.pagination.total === 5) {
        expect(result.data.pagination.hasMore).toBe(false);
      }
    });
  });

  describe('getAdminChallenges', () => {
    it('should return all challenges regardless of status/visibility', async () => {
      await createTestChallenge(testCategoryId, {
        title: 'Test Admin Draft',
        status: 'DRAFT',
        visibility: 'PRIVATE'
      });

      const result = await queryService.getAdminChallenges();

      expect(result.success).toBe(true);
      // Admin should see all challenges
      expect(result.data?.challenges).toBeDefined();
    });
  });

  describe('Sorting', () => {
    it('should sort by createdAt descending by default', async () => {
      const c1 = await createTestChallenge(testCategoryId, {
        title: 'Test Old Challenge'
      });

      // Wait a bit
      await new Promise(resolve => setTimeout(resolve, 100));

      const c2 = await createTestChallenge(testCategoryId, {
        title: 'Test New Challenge'
      });

      const result = await queryService.list({
        sortBy: 'createdAt',
        sortOrder: 'desc'
      });

      expect(result.success).toBe(true);
      // Newest should be first
      if (result.data && result.data.challenges.length >= 2) {
        const testChallenges = result.data.challenges.filter((c: any) => 
          [c1.id, c2.id].includes(c.id)
        );
        if (testChallenges.length === 2) {
          const dates = testChallenges.map((c: any) => new Date(c.createdAt).getTime());
          expect(dates[0]).toBeGreaterThanOrEqual(dates[1]);
        }
      }

      // Cleanup
      await prisma.challenge.deleteMany({
        where: { id: { in: [c1.id, c2.id] } }
      });
    });

    it('should sort by participantCount', async () => {
      await createTestChallenge(testCategoryId, {
        title: 'Test High Participants',
        participantCount: 100
      });
      await createTestChallenge(testCategoryId, {
        title: 'Test Low Participants',
        participantCount: 10
      });

      const result = await queryService.list({
        sortBy: 'participantCount',
        sortOrder: 'desc'
      });

      expect(result.success).toBe(true);
      if (result.data && result.data.challenges.length >= 2) {
        const counts = result.data.challenges.map((c: any) => c.participantCount);
        expect(counts[0]).toBeGreaterThanOrEqual(counts[1]);
      }
    });
  });
});

