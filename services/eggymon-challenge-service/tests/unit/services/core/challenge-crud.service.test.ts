/**
 * Unit Tests for Challenge CRUD Service
 * 
 * Tests challenge CRUD operations including:
 * - Create challenge
 * - Update challenge
 * - Delete challenge
 * - Get challenge by ID
 * - Date parsing
 * - Status transitions
 * - Validation
 */

import { ChallengeCrudService } from '../../../../src/services/challenge/core/challenge-crud.service';
import { cleanupTestData, createTestCategory, generateMockChallenge } from '../../../utils/test-helpers';
import { prisma } from '../../../setup';

const challengeCrudService = new ChallengeCrudService();

describe('ChallengeCrudService', () => {
  let testCategoryId: string;

  beforeAll(async () => {
    // Create a test category for challenges
    const category = await createTestCategory({ name: 'Test CRUD Category' });
    testCategoryId = category.id;
  });

  afterAll(async () => {
    await cleanupTestData('Test');
    await prisma.$disconnect();
  });

  describe('create', () => {
    it('should create a new challenge with required fields', async () => {
      const challengeData = generateMockChallenge(testCategoryId, {
        title: 'Test Challenge Create',
        description: 'Test description',
        categoryId: testCategoryId
      });

      const result = await challengeCrudService.create(challengeData, 'test-admin-id');

      expect(result.success).toBe(true);
      expect(result.data).toBeDefined();
      expect(result.data?.title).toBe('Test Challenge Create');
      expect(result.data?.description).toBe('Test description');
      expect(result.data?.categoryId).toBe(testCategoryId);
      expect(result.data?.status).toBe('DRAFT');
      expect(result.data).toHaveProperty('id');
      expect(result.data).toHaveProperty('createdAt');

      // Cleanup
      if (result.data?.id) {
        await prisma.challenge.delete({ where: { id: result.data.id } });
      }
    });

    it('should auto-calculate isFreeContest based on entryFee', async () => {
      // Free contest
      const freeChallenge = generateMockChallenge(testCategoryId, {
        title: 'Test Free Challenge',
        entryFee: 0
      });

      const freeResult = await challengeCrudService.create(freeChallenge, 'test-admin-id');
      expect(freeResult.success).toBe(true);
      expect(freeResult.data?.isFreeContest).toBe(true);

      // Paid contest
      const paidChallenge = generateMockChallenge(testCategoryId, {
        title: 'Test Paid Challenge',
        entryFee: 50
      });

      const paidResult = await challengeCrudService.create(paidChallenge, 'test-admin-id');
      expect(paidResult.success).toBe(true);
      expect(paidResult.data?.isFreeContest).toBe(false);

      // Cleanup
      await prisma.challenge.deleteMany({
        where: {
          id: { in: [freeResult.data?.id, paidResult.data?.id] }
        }
      });
    });

    it('should set default values for optional fields', async () => {
      const minimalChallenge = {
        title: 'Test Minimal Challenge',
        description: 'Minimal description',
        registrationStartDate: new Date(),
        registrationEndDate: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
        submissionRequirements: {},
        judgingCriteria: [],
        rulesAndGuidelines: 'Test rules'
      };

      const result = await challengeCrudService.create(minimalChallenge as any, 'test-admin-id');

      expect(result.success).toBe(true);
      expect(result.data?.difficultyLevel).toBe(3); // Default
      expect(result.data?.maxParticipants).toBe(1000); // Default
      expect(result.data?.minParticipants).toBe(1); // Default
      expect(result.data?.entryFee).toBe(0); // Default
      expect(result.data?.status).toBe('DRAFT'); // Default
      expect(result.data?.visibility).toBe('PUBLIC'); // Default
      expect(result.data?.nftRewards).toBe(false); // Default
      expect(result.data?.pointRewards).toBe(0); // Default
      expect(result.data?.featured).toBe(false); // Default

      // Cleanup
      if (result.data?.id) {
        await prisma.challenge.delete({ where: { id: result.data.id } });
      }
    });

    it('should include category relationship when provided', async () => {
      const challengeData = generateMockChallenge(testCategoryId, {
        title: 'Test Challenge With Category',
        categoryId: testCategoryId
      });

      const result = await challengeCrudService.create(challengeData, 'test-admin-id');

      expect(result.success).toBe(true);
      expect(result.data?.category).toBeDefined();
      expect(result.data?.category?.id).toBe(testCategoryId);

      // Cleanup
      if (result.data?.id) {
        await prisma.challenge.delete({ where: { id: result.data.id } });
      }
    });

    it('should handle different date input formats', async () => {
      const now = new Date();
      const challengeData = {
        title: 'Test Date Formats',
        description: 'Testing date parsing',
        registrationStartDate: now.toISOString(), // ISO string
        registrationEndDate: new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000), // Date object
        submissionRequirements: {},
        judgingCriteria: [],
        rulesAndGuidelines: 'Test rules'
      };

      const result = await challengeCrudService.create(challengeData as any, 'test-admin-id');

      expect(result.success).toBe(true);
      expect(result.data?.registrationStartDate).toBeDefined();
      expect(result.data?.registrationEndDate).toBeDefined();

      // Cleanup
      if (result.data?.id) {
        await prisma.challenge.delete({ where: { id: result.data.id } });
      }
    });
  });

  describe('update', () => {
    it('should update challenge successfully', async () => {
      // Create a test challenge first
      const challengeData = generateMockChallenge(testCategoryId, {
        title: 'Test Challenge To Update',
        description: 'Original description'
      });

      const createResult = await challengeCrudService.create(challengeData, 'test-admin-id');
      expect(createResult.success).toBe(true);
      const challengeId = createResult.data?.id;

      // Update the challenge
      const updateResult = await challengeCrudService.update(challengeId!, {
        title: 'Test Updated Challenge',
        description: 'Updated description',
        difficultyLevel: 5
      });

      expect(updateResult.success).toBe(true);
      expect(updateResult.data?.title).toBe('Test Updated Challenge');
      expect(updateResult.data?.description).toBe('Updated description');
      expect(updateResult.data?.difficultyLevel).toBe(5);

      // Cleanup
      await prisma.challenge.delete({ where: { id: challengeId! } });
    });

    it('should return error for non-existent challenge', async () => {
      const result = await challengeCrudService.update('non-existent-id', {
        title: 'Updated Title'
      });

      expect(result.success).toBe(false);
      expect(result.error).toBeDefined();
      expect(result.error?.code).toBe('CHALLENGE_NOT_FOUND');
    });

    it('should update only provided fields', async () => {
      const challengeData = generateMockChallenge(testCategoryId, {
        title: 'Test Partial Update',
        description: 'Original description',
        difficultyLevel: 2
      });

      const createResult = await challengeCrudService.create(challengeData, 'test-admin-id');
      const challengeId = createResult.data?.id;

      // Update only description
      const updateResult = await challengeCrudService.update(challengeId!, {
        description: 'Updated description only'
      });

      expect(updateResult.success).toBe(true);
      expect(updateResult.data?.title).toBe('Test Partial Update'); // Unchanged
      expect(updateResult.data?.description).toBe('Updated description only'); // Changed
      expect(updateResult.data?.difficultyLevel).toBe(2); // Unchanged

      // Cleanup
      await prisma.challenge.delete({ where: { id: challengeId! } });
    });

    it('should allow status transitions', async () => {
      const challengeData = generateMockChallenge(testCategoryId, {
        title: 'Test Status Transitions',
        status: 'DRAFT'
      });

      const createResult = await challengeCrudService.create(challengeData, 'test-admin-id');
      const challengeId = createResult.data?.id;

      // DRAFT → PUBLISHED
      const publishResult = await challengeCrudService.update(challengeId!, {
        status: 'PUBLISHED'
      });
      expect(publishResult.success).toBe(true);
      expect(publishResult.data?.status).toBe('PUBLISHED');

      // PUBLISHED → REGISTRATION_OPEN
      const openResult = await challengeCrudService.update(challengeId!, {
        status: 'REGISTRATION_OPEN'
      });
      expect(openResult.success).toBe(true);
      expect(openResult.data?.status).toBe('REGISTRATION_OPEN');

      // Cleanup
      await prisma.challenge.delete({ where: { id: challengeId! } });
    });
  });

  describe('delete', () => {
    it('should delete challenge successfully', async () => {
      const challengeData = generateMockChallenge(testCategoryId, {
        title: 'Test Challenge To Delete'
      });

      const createResult = await challengeCrudService.create(challengeData, 'test-admin-id');
      const challengeId = createResult.data?.id;

      const deleteResult = await challengeCrudService.delete(challengeId!);

      expect(deleteResult.success).toBe(true);
      expect(deleteResult.data?.message).toBe('Challenge deleted successfully');

      // Verify deletion (cascade should handle related data)
      const deletedChallenge = await prisma.challenge.findUnique({
        where: { id: challengeId! }
      });
      expect(deletedChallenge).toBeNull();
    });

    it('should return error for non-existent challenge', async () => {
      const result = await challengeCrudService.delete('non-existent-id');

      expect(result.success).toBe(false);
      expect(result.error).toBeDefined();
      expect(result.error?.code).toBe('CHALLENGE_NOT_FOUND');
    });

    it('should cascade delete related data', async () => {
      // Create challenge
      const challengeData = generateMockChallenge(testCategoryId, {
        title: 'Test Cascade Delete'
      });

      const createResult = await challengeCrudService.create(challengeData, 'test-admin-id');
      const challengeId = createResult.data?.id;

      // Create participant
      const participant = await prisma.participant.create({
        data: {
          challengeId: challengeId!,
          userId: 'test-user-cascade',
          submissionStatus: 'REGISTERED'
        }
      });

      // Delete challenge
      const deleteResult = await challengeCrudService.delete(challengeId!);
      expect(deleteResult.success).toBe(true);

      // Verify participant was also deleted (cascade)
      const deletedParticipant = await prisma.participant.findUnique({
        where: { id: participant.id }
      });
      expect(deletedParticipant).toBeNull();
    });
  });

  describe('getById', () => {
    it('should get challenge by ID with all details', async () => {
      const challengeData = generateMockChallenge(testCategoryId, {
        title: 'Test Get By ID',
        categoryId: testCategoryId
      });

      const createResult = await challengeCrudService.create(challengeData, 'test-admin-id');
      const challengeId = createResult.data?.id;

      const getResult = await challengeCrudService.getById(challengeId!);

      expect(getResult.success).toBe(true);
      expect(getResult.data?.id).toBe(challengeId);
      expect(getResult.data?.title).toBe('Test Get By ID');
      expect(getResult.data?.category).toBeDefined();
      expect(getResult.data).toHaveProperty('createdAt');
      expect(getResult.data).toHaveProperty('updatedAt');

      // Cleanup
      await prisma.challenge.delete({ where: { id: challengeId! } });
    });

    it('should return error for non-existent challenge', async () => {
      const result = await challengeCrudService.getById('non-existent-id');

      expect(result.success).toBe(false);
      expect(result.error).toBeDefined();
      expect(result.error?.code).toBe('CHALLENGE_NOT_FOUND');
    });

    it('should include category relationship', async () => {
      const challengeData = generateMockChallenge(testCategoryId, {
        title: 'Test Get With Category',
        categoryId: testCategoryId
      });

      const createResult = await challengeCrudService.create(challengeData, 'test-admin-id');
      const challengeId = createResult.data?.id;

      const getResult = await challengeCrudService.getById(challengeId!);

      expect(getResult.success).toBe(true);
      expect(getResult.data?.category).toBeDefined();
      expect(getResult.data?.category?.id).toBe(testCategoryId);
      expect(getResult.data?.category).toHaveProperty('name');

      // Cleanup
      await prisma.challenge.delete({ where: { id: challengeId! } });
    });
  });

  describe('duplicate', () => {
    it('should duplicate challenge successfully', async () => {
      const challengeData = generateMockChallenge(testCategoryId, {
        title: 'Test Original Challenge',
        description: 'Original description',
        difficultyLevel: 3
      });

      const createResult = await challengeCrudService.create(challengeData, 'test-admin-id');
      const originalId = createResult.data?.id;

      const duplicateResult = await challengeCrudService.duplicate(originalId!, 'test-admin-id');

      expect(duplicateResult.success).toBe(true);
      expect(duplicateResult.data?.title).toContain('Copy of Test Original Challenge');
      expect(duplicateResult.data?.description).toBe('Original description');
      expect(duplicateResult.data?.difficultyLevel).toBe(3);
      expect(duplicateResult.data?.status).toBe('DRAFT'); // Should reset to DRAFT
      expect(duplicateResult.data?.id).not.toBe(originalId); // Should be new ID

      // Cleanup
      await prisma.challenge.deleteMany({
        where: { id: { in: [originalId!, duplicateResult.data?.id!] } }
      });
    });

    it('should return error for non-existent challenge', async () => {
      const result = await challengeCrudService.duplicate('non-existent-id', 'test-admin-id');

      expect(result.success).toBe(false);
      expect(result.error).toBeDefined();
      expect(result.error?.code).toBe('CHALLENGE_NOT_FOUND');
    });

    it('should reset participant and submission counts in duplicate', async () => {
      const challengeData = generateMockChallenge(testCategoryId, {
        title: 'Test Challenge With Counts',
        participantCount: 10,
        submissionCount: 8
      });

      const createResult = await challengeCrudService.create(challengeData, 'test-admin-id');
      const originalId = createResult.data?.id;

      const duplicateResult = await challengeCrudService.duplicate(originalId!, 'test-admin-id');

      expect(duplicateResult.success).toBe(true);
      expect(duplicateResult.data?.participantCount).toBe(0);
      expect(duplicateResult.data?.submissionCount).toBe(0);

      // Cleanup
      await prisma.challenge.deleteMany({
        where: { id: { in: [originalId!, duplicateResult.data?.id!] } }
      });
    });
  });

  describe('publishChallenge', () => {
    it('should publish draft challenge', async () => {
      const challengeData = generateMockChallenge(testCategoryId, {
        title: 'Test Challenge To Publish',
        status: 'DRAFT'
      });

      const createResult = await challengeCrudService.create(challengeData, 'test-admin-id');
      const challengeId = createResult.data?.id;

      const publishResult = await challengeCrudService.publishChallenge(challengeId!);

      expect(publishResult.success).toBe(true);
      expect(publishResult.data?.status).toBe('PUBLISHED');

      // Cleanup
      await prisma.challenge.delete({ where: { id: challengeId! } });
    });

    it('should return error for non-existent challenge', async () => {
      const result = await challengeCrudService.publishChallenge('non-existent-id');

      expect(result.success).toBe(false);
      expect(result.error).toBeDefined();
    });
  });

  describe('unpublishChallenge', () => {
    it('should unpublish published challenge', async () => {
      const challengeData = generateMockChallenge(testCategoryId, {
        title: 'Test Challenge To Unpublish',
        status: 'PUBLISHED'
      });

      const createResult = await challengeCrudService.create(challengeData, 'test-admin-id');
      const challengeId = createResult.data?.id;

      const unpublishResult = await challengeCrudService.unpublishChallenge(challengeId!);

      expect(unpublishResult.success).toBe(true);
      expect(unpublishResult.data?.status).toBe('DRAFT');

      // Cleanup
      await prisma.challenge.delete({ where: { id: challengeId! } });
    });
  });
});

