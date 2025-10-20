/**
 * Unit Tests for CategoryService
 * 
 * Tests category CRUD operations, hierarchy management, và validation
 */

import { CategoryService } from '../../../src/services/category.service';
import CategoryRepository from '../../../src/repositories/category.repository';
import { AppError } from '../../../src/utils/AppError';
import { generateCategoryData, generateRootCategory, generateChildCategory } from '../../factories/category.factory';

// Mock dependencies
jest.mock('../../../src/repositories/category.repository');
jest.mock('../../../src/utils/blog.utils', () => ({
  generateSlug: jest.fn((name: string) => name.toLowerCase().replace(/\s+/g, '-')),
  validateSlug: jest.fn((slug: string) => /^[a-z0-9-]+$/.test(slug))
}));

describe('CategoryService', () => {
  let categoryService: CategoryService;
  let mockCategoryRepository: jest.Mocked<CategoryRepository>;

  beforeEach(() => {
    jest.clearAllMocks();

    mockCategoryRepository = {
      create: jest.fn(),
      findById: jest.fn(),
      findBySlug: jest.fn(),
      findMany: jest.fn(),
      update: jest.fn(),
      delete: jest.fn(),
      count: jest.fn(),
      getTree: jest.fn(),
      updateBlogCount: jest.fn(),
    } as any;

    categoryService = new CategoryService(mockCategoryRepository);
  });

  describe('createCategory', () => {
    it('should create category với valid data', async () => {
      const categoryData = generateRootCategory({
        name: 'Technology'
      });

      mockCategoryRepository.findBySlug.mockResolvedValue(null);
      mockCategoryRepository.create.mockResolvedValue({
        id: 'cat-123',
        ...categoryData,
        createdAt: new Date(),
        updatedAt: new Date()
      } as any);

      const result = await categoryService.createCategory(categoryData, 'user-123');

      expect(result).toBeDefined();
      expect(result.name).toBe('Technology');
      expect(mockCategoryRepository.create).toHaveBeenCalled();
    });

    it('should throw error if name is missing', async () => {
      await expect(
        categoryService.createCategory({ name: '' } as any, 'user-123')
      ).rejects.toThrow('Category name is required');
    });

    it('should auto-generate slug from name', async () => {
      const categoryData = {
        name: 'Web Development',
        createdBy: 'user-123'
      };

      mockCategoryRepository.findBySlug.mockResolvedValue(null);
      mockCategoryRepository.create.mockResolvedValue({
        id: 'cat-123',
        slug: 'web-development',
        ...categoryData
      } as any);

      await categoryService.createCategory(categoryData, 'user-123');

      expect(mockCategoryRepository.create).toHaveBeenCalledWith(
        expect.objectContaining({
          slug: 'web-development'
        })
      );
    });

    it('should throw error if slug already exists', async () => {
      const categoryData = {
        name: 'Technology',
        createdBy: 'user-123'
      };

      mockCategoryRepository.findBySlug.mockResolvedValue({
        id: 'existing-cat',
        slug: 'technology'
      } as any);

      await expect(
        categoryService.createCategory(categoryData, 'user-123')
      ).rejects.toThrow('A category with this slug already exists');
    });

    it('should validate parent category exists', async () => {
      const categoryData = {
        name: 'Subcategory',
        parentId: 'parent-123',
        createdBy: 'user-123'
      };

      mockCategoryRepository.findBySlug.mockResolvedValue(null);
      mockCategoryRepository.findById.mockResolvedValue(null);

      await expect(
        categoryService.createCategory(categoryData, 'user-123')
      ).rejects.toThrow('Parent category not found');
    });

    it('should validate parent belongs to same organization', async () => {
      const parentCategory = {
        id: 'parent-123',
        organizationId: 'org-1'
      };

      const categoryData = {
        name: 'Subcategory',
        parentId: 'parent-123',
        organizationId: 'org-2',
        createdBy: 'user-123'
      };

      mockCategoryRepository.findBySlug.mockResolvedValue(null);
      mockCategoryRepository.findById.mockResolvedValue(parentCategory as any);

      await expect(
        categoryService.createCategory(categoryData, 'user-123')
      ).rejects.toThrow('Parent category must belong to the same organization');
    });

    it('should prevent deep nesting (max 5 levels)', async () => {
      const parentCategory = {
        id: 'parent-123',
        level: 4 // Already at level 4
      };

      const categoryData = {
        name: 'Deep Subcategory',
        parentId: 'parent-123',
        createdBy: 'user-123'
      };

      mockCategoryRepository.findBySlug.mockResolvedValue(null);
      mockCategoryRepository.findById.mockResolvedValue(parentCategory as any);

      await expect(
        categoryService.createCategory(categoryData, 'user-123')
      ).rejects.toThrow('Maximum category nesting level');
    });

    it('should calculate correct level and path for child category', async () => {
      const parentCategory = {
        id: 'parent-123',
        slug: 'parent',
        level: 0,
        path: '/parent'
      };

      const categoryData = {
        name: 'Child Category',
        parentId: 'parent-123',
        createdBy: 'user-123'
      };

      mockCategoryRepository.findBySlug.mockResolvedValue(null);
      mockCategoryRepository.findById.mockResolvedValue(parentCategory as any);
      mockCategoryRepository.create.mockResolvedValue({
        id: 'cat-123',
        level: 1,
        path: '/parent/child-category',
        ...categoryData
      } as any);

      const result = await categoryService.createCategory(categoryData, 'user-123');

      expect(mockCategoryRepository.create).toHaveBeenCalledWith(
        expect.objectContaining({
          level: 1,
          path: expect.stringContaining('/parent/')
        })
      );
    });
  });

  describe('getCategoryById', () => {
    it('should return category by ID', async () => {
      const mockCategory = {
        id: 'cat-123',
        name: 'Technology',
        slug: 'technology'
      };

      mockCategoryRepository.findById.mockResolvedValue(mockCategory as any);

      const result = await categoryService.getCategoryById('cat-123');

      expect(result).toEqual(mockCategory);
    });

    it('should throw error if category not found', async () => {
      mockCategoryRepository.findById.mockResolvedValue(null);

      await expect(
        categoryService.getCategoryById('non-existent')
      ).rejects.toThrow('Category not found');
    });
  });

  describe('getCategories', () => {
    it('should return paginated categories', async () => {
      const mockCategories = [
        { id: '1', name: 'Cat 1' },
        { id: '2', name: 'Cat 2' }
      ];

      mockCategoryRepository.findMany.mockResolvedValue(mockCategories as any);
      mockCategoryRepository.count.mockResolvedValue(10);

      const result = await categoryService.getCategories({
        page: 1,
        limit: 10
      });

      expect(result.data).toEqual(mockCategories);
      expect(result.meta.total).toBe(10);
    });

    it('should filter by organization', async () => {
      mockCategoryRepository.findMany.mockResolvedValue([]);
      mockCategoryRepository.count.mockResolvedValue(0);

      await categoryService.getCategories({
        organizationId: 'org-123',
        page: 1,
        limit: 10
      });

      expect(mockCategoryRepository.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          organizationId: 'org-123'
        }),
        expect.any(Object)
      );
    });

    it('should filter by parent ID', async () => {
      mockCategoryRepository.findMany.mockResolvedValue([]);
      mockCategoryRepository.count.mockResolvedValue(0);

      await categoryService.getCategories({
        parentId: 'parent-123',
        page: 1,
        limit: 10
      });

      expect(mockCategoryRepository.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          parentId: 'parent-123'
        }),
        expect.any(Object)
      );
    });
  });

  describe('updateCategory', () => {
    it('should update category với valid data', async () => {
      const existingCategory = {
        id: 'cat-123',
        name: 'Old Name',
        slug: 'old-name'
      };

      mockCategoryRepository.findById.mockResolvedValue(existingCategory as any);
      mockCategoryRepository.findBySlug.mockResolvedValue(null);
      mockCategoryRepository.update.mockResolvedValue({
        ...existingCategory,
        name: 'New Name'
      } as any);

      const result = await categoryService.updateCategory('cat-123', {
        name: 'New Name'
      }, 'user-123');

      expect(result.name).toBe('New Name');
    });

    it('should throw error if category not found', async () => {
      mockCategoryRepository.findById.mockResolvedValue(null);

      await expect(
        categoryService.updateCategory('non-existent', {}, 'user-123')
      ).rejects.toThrow('Category not found');
    });

    it('should prevent slug conflicts', async () => {
      const existingCategory = {
        id: 'cat-123',
        slug: 'old-slug'
      };

      const conflictingCategory = {
        id: 'cat-456',
        slug: 'new-slug'
      };

      mockCategoryRepository.findById.mockResolvedValue(existingCategory as any);
      mockCategoryRepository.findBySlug.mockResolvedValue(conflictingCategory as any);

      await expect(
        categoryService.updateCategory('cat-123', { slug: 'new-slug' }, 'user-123')
      ).rejects.toThrow('A category with this slug already exists');
    });
  });

  describe('deleteCategory', () => {
    it('should delete category successfully', async () => {
      const mockCategory = {
        id: 'cat-123',
        name: 'Technology'
      };

      mockCategoryRepository.findById.mockResolvedValue(mockCategory as any);
      mockCategoryRepository.findMany.mockResolvedValue([]); // No children
      mockCategoryRepository.delete.mockResolvedValue(undefined);

      await categoryService.deleteCategory('cat-123', 'user-123');

      expect(mockCategoryRepository.delete).toHaveBeenCalledWith('cat-123');
    });

    it('should throw error if category not found', async () => {
      mockCategoryRepository.findById.mockResolvedValue(null);

      await expect(
        categoryService.deleteCategory('non-existent', 'user-123')
      ).rejects.toThrow('Category not found');
    });

    it('should throw error if category has children', async () => {
      const mockCategory = {
        id: 'cat-123'
      };

      const childCategories = [
        { id: 'child-1', parentId: 'cat-123' }
      ];

      mockCategoryRepository.findById.mockResolvedValue(mockCategory as any);
      mockCategoryRepository.findMany.mockResolvedValue(childCategories as any);

      await expect(
        categoryService.deleteCategory('cat-123', 'user-123')
      ).rejects.toThrow('Cannot delete category with subcategories');
    });
  });

  describe('getCategoryTree', () => {
    it('should return category hierarchy tree', async () => {
      const mockTree = [
        {
          id: 'cat-1',
          name: 'Parent',
          children: [
            {
              id: 'cat-2',
              name: 'Child',
              children: []
            }
          ]
        }
      ];

      mockCategoryRepository.getTree.mockResolvedValue(mockTree as any);

      const result = await categoryService.getCategoryTree();

      expect(result).toEqual(mockTree);
      expect(mockCategoryRepository.getTree).toHaveBeenCalled();
    });

    it('should filter tree by organization', async () => {
      mockCategoryRepository.getTree.mockResolvedValue([]);

      await categoryService.getCategoryTree('org-123');

      expect(mockCategoryRepository.getTree).toHaveBeenCalledWith('org-123');
    });
  });

  describe('Edge Cases', () => {
    it('should handle empty category name', async () => {
      await expect(
        categoryService.createCategory({ name: '   ', createdBy: 'user-123' } as any, 'user-123')
      ).rejects.toThrow('Category name is required');
    });

    it('should handle very long category names', async () => {
      const longName = 'a'.repeat(200);
      const categoryData = {
        name: longName,
        createdBy: 'user-123'
      };

      mockCategoryRepository.findBySlug.mockResolvedValue(null);
      mockCategoryRepository.create.mockResolvedValue({
        id: 'cat-123',
        ...categoryData
      } as any);

      await expect(
        categoryService.createCategory(categoryData, 'user-123')
      ).resolves.toBeDefined();
    });

    it('should handle special characters in name', async () => {
      const categoryData = {
        name: 'C++ Programming',
        createdBy: 'user-123'
      };

      mockCategoryRepository.findBySlug.mockResolvedValue(null);
      mockCategoryRepository.create.mockResolvedValue({
        id: 'cat-123',
        ...categoryData
      } as any);

      await expect(
        categoryService.createCategory(categoryData, 'user-123')
      ).resolves.toBeDefined();
    });
  });
});

