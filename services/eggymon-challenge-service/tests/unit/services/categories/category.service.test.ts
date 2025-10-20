/**
 * Unit Tests for Category Service
 * 
 * Tests all category management operations including:
 * - Get all categories (active and all)
 * - Get category by ID
 * - Create category
 * - Update category
 * - Delete category
 * - Get category statistics
 * - Reorder categories
 * - Initialize default categories
 */

import { CategoryService } from '../../../../src/services/challenge/categories/category.service';
import { cleanupTestData, createTestCategory, createTestChallenge } from '../../../utils/test-helpers';
import { prisma } from '../../../setup';

const categoryService = new CategoryService();

describe('CategoryService', () => {
  // Cleanup after all tests
  afterAll(async () => {
    await cleanupTestData('Test');
    await prisma.$disconnect();
  });

  describe('getActiveCategories', () => {
    it('should return only active categories with challenge counts', async () => {
      // Create test categories
      const activeCategory = await createTestCategory({
        name: 'Test Active Category',
        isActive: true
      });
      
      const inactiveCategory = await createTestCategory({
        name: 'Test Inactive Category',
        isActive: false
      });

      const result = await categoryService.getActiveCategories();

      expect(result.success).toBe(true);
      expect(result.data).toBeDefined();
      expect(Array.isArray(result.data)).toBe(true);
      
      // Should include active category
      const foundActive = result.data?.find((c: any) => c.id === activeCategory.id);
      expect(foundActive).toBeDefined();
      expect(foundActive?.name).toBe('Test Active Category');
      expect(foundActive).toHaveProperty('challengeCount');
      
      // Should not include inactive category
      const foundInactive = result.data?.find((c: any) => c.id === inactiveCategory.id);
      expect(foundInactive).toBeUndefined();

      // Cleanup
      await prisma.challengeCategory.deleteMany({
        where: {
          id: { in: [activeCategory.id, inactiveCategory.id] }
        }
      });
    });

    it('should return categories ordered by sortOrder', async () => {
      // Create categories with different sort orders
      const category1 = await createTestCategory({
        name: 'Test Category C',
        sortOrder: 3
      });
      const category2 = await createTestCategory({
        name: 'Test Category A',
        sortOrder: 1
      });
      const category3 = await createTestCategory({
        name: 'Test Category B',
        sortOrder: 2
      });

      const result = await categoryService.getActiveCategories();

      expect(result.success).toBe(true);
      
      const testCategories = result.data?.filter((c: any) => 
        [category1.id, category2.id, category3.id].includes(c.id)
      );
      
      expect(testCategories).toHaveLength(3);
      expect(testCategories![0].sortOrder).toBeLessThanOrEqual(testCategories![1].sortOrder);
      expect(testCategories![1].sortOrder).toBeLessThanOrEqual(testCategories![2].sortOrder);

      // Cleanup
      await prisma.challengeCategory.deleteMany({
        where: {
          id: { in: [category1.id, category2.id, category3.id] }
        }
      });
    });

    it('should count published public challenges only', async () => {
      const category = await createTestCategory({ name: 'Test Category With Challenges' });
      
      // Create challenges with different statuses
      const publishedChallenge = await createTestChallenge(category.id, {
        title: 'Test Published Challenge',
        status: 'PUBLISHED',
        visibility: 'PUBLIC'
      });
      
      const draftChallenge = await createTestChallenge(category.id, {
        title: 'Test Draft Challenge',
        status: 'DRAFT',
        visibility: 'PUBLIC'
      });
      
      const privateChallenge = await createTestChallenge(category.id, {
        title: 'Test Private Challenge',
        status: 'PUBLISHED',
        visibility: 'PRIVATE'
      });

      const result = await categoryService.getActiveCategories();

      const foundCategory = result.data?.find((c: any) => c.id === category.id);
      expect(foundCategory).toBeDefined();
      expect(foundCategory?.challengeCount).toBe(1); // Only published + public

      // Cleanup
      await prisma.challenge.deleteMany({
        where: { id: { in: [publishedChallenge.id, draftChallenge.id, privateChallenge.id] } }
      });
      await prisma.challengeCategory.delete({ where: { id: category.id } });
    });
  });

  describe('getAllCategories', () => {
    it('should return all categories including inactive ones', async () => {
      const activeCategory = await createTestCategory({
        name: 'Test Active For All',
        isActive: true
      });
      
      const inactiveCategory = await createTestCategory({
        name: 'Test Inactive For All',
        isActive: false
      });

      const result = await categoryService.getAllCategories();

      expect(result.success).toBe(true);
      expect(result.data).toBeDefined();
      
      const foundActive = result.data?.find((c: any) => c.id === activeCategory.id);
      const foundInactive = result.data?.find((c: any) => c.id === inactiveCategory.id);
      
      expect(foundActive).toBeDefined();
      expect(foundInactive).toBeDefined();

      // Cleanup
      await prisma.challengeCategory.deleteMany({
        where: { id: { in: [activeCategory.id, inactiveCategory.id] } }
      });
    });

    it('should include total challenge count for each category', async () => {
      const category = await createTestCategory({ name: 'Test Category Total Count' });
      
      // Create multiple challenges regardless of status
      const challenge1 = await createTestChallenge(category.id, {
        title: 'Test Challenge 1',
        status: 'DRAFT'
      });
      const challenge2 = await createTestChallenge(category.id, {
        title: 'Test Challenge 2',
        status: 'PUBLISHED'
      });

      const result = await categoryService.getAllCategories();

      const foundCategory = result.data?.find((c: any) => c.id === category.id);
      expect(foundCategory).toBeDefined();
      expect(foundCategory?.challengeCount).toBe(2);

      // Cleanup
      await prisma.challenge.deleteMany({
        where: { id: { in: [challenge1.id, challenge2.id] } }
      });
      await prisma.challengeCategory.delete({ where: { id: category.id } });
    });
  });

  describe('getCategoryById', () => {
    it('should return category with recent challenges', async () => {
      const category = await createTestCategory({ name: 'Test Category By ID' });
      
      const challenge = await createTestChallenge(category.id, {
        title: 'Test Recent Challenge',
        status: 'PUBLISHED',
        visibility: 'PUBLIC'
      });

      const result = await categoryService.getCategoryById(category.id);

      expect(result.success).toBe(true);
      expect(result.data).toBeDefined();
      expect(result.data?.id).toBe(category.id);
      expect(result.data?.name).toBe('Test Category By ID');
      expect(result.data).toHaveProperty('recentChallenges');
      expect(Array.isArray(result.data?.recentChallenges)).toBe(true);

      // Cleanup
      await prisma.challenge.delete({ where: { id: challenge.id } });
      await prisma.challengeCategory.delete({ where: { id: category.id } });
    });

    it('should return error for non-existent category', async () => {
      const result = await categoryService.getCategoryById('non-existent-id');

      expect(result.success).toBe(false);
      expect(result.error).toBeDefined();
      expect(result.error?.code).toBe('CATEGORY_NOT_FOUND');
      expect(result.error?.message).toBe('Category not found');
    });

    it('should return recent challenges ordered by creation date', async () => {
      const category = await createTestCategory({ name: 'Test Category Recent' });

      // Create challenges at different times
      const challenge1 = await createTestChallenge(category.id, {
        title: 'Test Challenge Old',
        status: 'PUBLISHED',
        visibility: 'PUBLIC'
      });

      // Wait a bit to ensure different timestamps
      await new Promise(resolve => setTimeout(resolve, 100));

      const challenge2 = await createTestChallenge(category.id, {
        title: 'Test Challenge New',
        status: 'PUBLISHED',
        visibility: 'PUBLIC'
      });

      const result = await categoryService.getCategoryById(category.id);

      expect(result.success).toBe(true);
      const recentChallenges = result.data?.recentChallenges;
      expect(recentChallenges).toBeDefined();
      
      if (recentChallenges && recentChallenges.length >= 2) {
        // Newest should be first (desc order)
        expect(recentChallenges[0].title).toContain('New');
      }

      // Cleanup
      await prisma.challenge.deleteMany({
        where: { id: { in: [challenge1.id, challenge2.id] } }
      });
      await prisma.challengeCategory.delete({ where: { id: category.id } });
    });
  });

  describe('createCategory', () => {
    it('should create a new category successfully', async () => {
      const categoryData = {
        name: 'Test New Category',
        description: 'Test description',
        iconUrl: 'https://example.com/icon.png',
        color: '#FF5733',
        sortOrder: 10
      };

      const result = await categoryService.createCategory(categoryData);

      expect(result.success).toBe(true);
      expect(result.data).toBeDefined();
      expect(result.data?.name).toBe('Test New Category');
      expect(result.data?.description).toBe('Test description');
      expect(result.data?.iconUrl).toBe('https://example.com/icon.png');
      expect(result.data?.color).toBe('#FF5733');
      expect(result.data?.sortOrder).toBe(10);
      expect(result.data?.isActive).toBe(true);
      expect(result.data?.challengeCount).toBe(0);

      // Cleanup
      if (result.data?.id) {
        await prisma.challengeCategory.delete({ where: { id: result.data.id } });
      }
    });

    it('should auto-assign sortOrder if not provided', async () => {
      // Create a category with specific sortOrder
      const existing = await createTestCategory({
        name: 'Test Existing Category',
        sortOrder: 5
      });

      // Create new category without sortOrder
      const result = await categoryService.createCategory({
        name: 'Test Auto Sort Category'
      });

      expect(result.success).toBe(true);
      expect(result.data?.sortOrder).toBeGreaterThan(5);

      // Cleanup
      await prisma.challengeCategory.deleteMany({
        where: { id: { in: [existing.id, result.data?.id] } }
      });
    });

    it('should create category with minimal required fields', async () => {
      const result = await categoryService.createCategory({
        name: 'Test Minimal Category'
      });

      expect(result.success).toBe(true);
      expect(result.data?.name).toBe('Test Minimal Category');
      expect(result.data?.isActive).toBe(true);
      expect(result.data).toHaveProperty('id');
      expect(result.data).toHaveProperty('createdAt');

      // Cleanup
      if (result.data?.id) {
        await prisma.challengeCategory.delete({ where: { id: result.data.id } });
      }
    });
  });

  describe('updateCategory', () => {
    it('should update category successfully', async () => {
      const category = await createTestCategory({
        name: 'Test Category To Update',
        description: 'Old description'
      });

      const result = await categoryService.updateCategory(category.id, {
        name: 'Test Updated Category',
        description: 'New description',
        color: '#00FF00'
      });

      expect(result.success).toBe(true);
      expect(result.data?.id).toBe(category.id);
      expect(result.data?.name).toBe('Test Updated Category');
      expect(result.data?.description).toBe('New description');
      expect(result.data?.color).toBe('#00FF00');

      // Cleanup
      await prisma.challengeCategory.delete({ where: { id: category.id } });
    });

    it('should return error for non-existent category', async () => {
      const result = await categoryService.updateCategory('non-existent-id', {
        name: 'Updated Name'
      });

      expect(result.success).toBe(false);
      expect(result.error).toBeDefined();
      expect(result.error?.code).toBe('CATEGORY_NOT_FOUND');
    });

    it('should update only provided fields', async () => {
      const category = await createTestCategory({
        name: 'Test Partial Update',
        description: 'Original description',
        color: '#FF0000'
      });

      const result = await categoryService.updateCategory(category.id, {
        description: 'Updated description'
        // name and color should remain unchanged
      });

      expect(result.success).toBe(true);
      expect(result.data?.name).toBe('Test Partial Update');
      expect(result.data?.description).toBe('Updated description');
      expect(result.data?.color).toBe('#FF0000');

      // Cleanup
      await prisma.challengeCategory.delete({ where: { id: category.id } });
    });

    it('should toggle isActive status', async () => {
      const category = await createTestCategory({
        name: 'Test Toggle Active',
        isActive: true
      });

      const result = await categoryService.updateCategory(category.id, {
        isActive: false
      });

      expect(result.success).toBe(true);
      expect(result.data?.isActive).toBe(false);

      // Cleanup
      await prisma.challengeCategory.delete({ where: { id: category.id } });
    });
  });

  describe('deleteCategory', () => {
    it('should delete category successfully when it has no challenges', async () => {
      const category = await createTestCategory({
        name: 'Test Category To Delete'
      });

      const result = await categoryService.deleteCategory(category.id);

      expect(result.success).toBe(true);
      expect(result.data?.message).toBe('Category deleted successfully');

      // Verify deletion
      const deletedCategory = await prisma.challengeCategory.findUnique({
        where: { id: category.id }
      });
      expect(deletedCategory).toBeNull();
    });

    it('should return error for non-existent category', async () => {
      const result = await categoryService.deleteCategory('non-existent-id');

      expect(result.success).toBe(false);
      expect(result.error).toBeDefined();
      expect(result.error?.code).toBe('CATEGORY_NOT_FOUND');
    });

    it('should prevent deletion of category with challenges', async () => {
      const category = await createTestCategory({
        name: 'Test Category With Challenges'
      });
      
      const challenge = await createTestChallenge(category.id, {
        title: 'Test Challenge Preventing Deletion'
      });

      const result = await categoryService.deleteCategory(category.id);

      expect(result.success).toBe(false);
      expect(result.error).toBeDefined();
      expect(result.error?.code).toBe('CATEGORY_HAS_CHALLENGES');
      expect(result.error?.message).toContain('Cannot delete category with');

      // Cleanup
      await prisma.challenge.delete({ where: { id: challenge.id } });
      await prisma.challengeCategory.delete({ where: { id: category.id } });
    });
  });

  describe('getCategoryStats', () => {
    it('should return category statistics successfully', async () => {
      const category = await createTestCategory({
        name: 'Test Category Stats'
      });

      // Create test challenges
      await createTestChallenge(category.id, {
        title: 'Test Challenge 1',
        status: 'PUBLISHED',
        participantCount: 10,
        submissionCount: 8,
        totalPrizePool: 1000,
        entryFee: 50
      });

      await createTestChallenge(category.id, {
        title: 'Test Challenge 2',
        status: 'DRAFT',
        participantCount: 5,
        submissionCount: 3,
        totalPrizePool: 500,
        entryFee: 0
      });

      const result = await categoryService.getCategoryStats(category.id);

      expect(result.success).toBe(true);
      expect(result.data).toBeDefined();
      expect(result.data?.categoryInfo).toBeDefined();
      expect(result.data?.categoryInfo.id).toBe(category.id);
      expect(result.data?.challengeStats).toBeDefined();
      expect(result.data?.challengeStats.total).toBe(2);
      expect(result.data?.challengeStats.published).toBe(1);
      expect(result.data?.challengeStats.draft).toBe(1);
      expect(result.data?.participantStats).toBeDefined();
      expect(result.data?.participantStats.total).toBe(15);
      expect(result.data?.submissionStats).toBeDefined();
      expect(result.data?.submissionStats.total).toBe(11);
      expect(result.data?.financialStats).toBeDefined();

      // Cleanup
      await prisma.challenge.deleteMany({ where: { categoryId: category.id } });
      await prisma.challengeCategory.delete({ where: { id: category.id } });
    });

    it('should return error for non-existent category', async () => {
      const result = await categoryService.getCategoryStats('non-existent-id');

      expect(result.success).toBe(false);
      expect(result.error).toBeDefined();
      expect(result.error?.code).toBe('CATEGORY_NOT_FOUND');
    });

    it('should return zero stats for category with no challenges', async () => {
      const category = await createTestCategory({
        name: 'Test Empty Category Stats'
      });

      const result = await categoryService.getCategoryStats(category.id);

      expect(result.success).toBe(true);
      expect(result.data?.challengeStats.total).toBe(0);
      expect(result.data?.participantStats.total).toBe(0);
      expect(result.data?.submissionStats.total).toBe(0);

      // Cleanup
      await prisma.challengeCategory.delete({ where: { id: category.id } });
    });
  });

  describe('reorderCategories', () => {
    it('should reorder multiple categories successfully', async () => {
      const category1 = await createTestCategory({
        name: 'Test Reorder 1',
        sortOrder: 1
      });
      const category2 = await createTestCategory({
        name: 'Test Reorder 2',
        sortOrder: 2
      });
      const category3 = await createTestCategory({
        name: 'Test Reorder 3',
        sortOrder: 3
      });

      const newOrder = [
        { id: category1.id, sortOrder: 3 },
        { id: category2.id, sortOrder: 1 },
        { id: category3.id, sortOrder: 2 }
      ];

      const result = await categoryService.reorderCategories(newOrder);

      expect(result.success).toBe(true);
      expect(result.data?.message).toBe('Categories reordered successfully');

      // Verify new order
      const updated1 = await prisma.challengeCategory.findUnique({ where: { id: category1.id } });
      const updated2 = await prisma.challengeCategory.findUnique({ where: { id: category2.id } });
      const updated3 = await prisma.challengeCategory.findUnique({ where: { id: category3.id } });

      expect(updated1?.sortOrder).toBe(3);
      expect(updated2?.sortOrder).toBe(1);
      expect(updated3?.sortOrder).toBe(2);

      // Cleanup
      await prisma.challengeCategory.deleteMany({
        where: { id: { in: [category1.id, category2.id, category3.id] } }
      });
    });
  });

  describe('initializeDefaultCategories', () => {
    it('should create default categories when none exist', async () => {
      // Clean all categories first
      await prisma.challengeCategory.deleteMany({});

      const result = await categoryService.initializeDefaultCategories();

      expect(result.success).toBe(true);
      expect(result.data).toBeDefined();
      expect(Array.isArray(result.data)).toBe(true);
      expect(result.data?.length).toBe(8); // 8 default categories
      
      // Verify categories have required fields
      result.data?.forEach((category: any) => {
        expect(category).toHaveProperty('id');
        expect(category).toHaveProperty('name');
        expect(category).toHaveProperty('description');
        expect(category).toHaveProperty('iconUrl');
        expect(category).toHaveProperty('color');
        expect(category).toHaveProperty('sortOrder');
        expect(category.isActive).toBe(true);
      });

      // Cleanup
      await prisma.challengeCategory.deleteMany({});
    });

    it('should return error if categories already exist', async () => {
      const existing = await createTestCategory({
        name: 'Test Existing Category'
      });

      const result = await categoryService.initializeDefaultCategories();

      expect(result.success).toBe(false);
      expect(result.error).toBeDefined();
      expect(result.error?.code).toBe('CATEGORIES_EXIST');

      // Cleanup
      await prisma.challengeCategory.delete({ where: { id: existing.id } });
    });
  });
});

