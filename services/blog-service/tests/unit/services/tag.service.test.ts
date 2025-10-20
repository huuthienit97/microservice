/**
 * Unit Tests for TagService
 * 
 * Tests tag CRUD operations, trending logic, và validation
 */

import { TagService } from '../../../src/services/tag.service';
import TagRepository from '../../../src/repositories/tag.repository';
import { AppError } from '../../../src/utils/AppError';
import { generateTagData, generatePopularTag, generateTrendingTag } from '../../factories/tag.factory';

// Mock dependencies
jest.mock('../../../src/repositories/tag.repository');
jest.mock('../../../src/utils/blog.utils', () => ({
  generateSlug: jest.fn((name: string) => name.toLowerCase().replace(/\s+/g, '-')),
  validateSlug: jest.fn((slug: string) => /^[a-z0-9-]+$/.test(slug) && slug.length <= 50)
}));

describe('TagService', () => {
  let tagService: TagService;
  let mockTagRepository: jest.Mocked<TagRepository>;

  beforeEach(() => {
    jest.clearAllMocks();

    mockTagRepository = {
      create: jest.fn(),
      findById: jest.fn(),
      findBySlug: jest.fn(),
      findMany: jest.fn(),
      update: jest.fn(),
      delete: jest.fn(),
      count: jest.fn(),
      findOrCreate: jest.fn(),
      incrementUsage: jest.fn(),
      decrementUsage: jest.fn(),
      getTrending: jest.fn(),
      getPopular: jest.fn(),
    } as any;

    tagService = new TagService(mockTagRepository);
  });

  describe('createTag', () => {
    it('should create tag với valid data', async () => {
      const tagData = generateTagData({
        name: 'javascript'
      });

      mockTagRepository.findBySlug.mockResolvedValue(null);
      mockTagRepository.create.mockResolvedValue({
        id: 'tag-123',
        ...tagData,
        createdAt: new Date(),
        updatedAt: new Date()
      } as any);

      const result = await tagService.createTag(tagData, 'user-123');

      expect(result).toBeDefined();
      expect(result.name).toBe('javascript');
      expect(mockTagRepository.create).toHaveBeenCalled();
    });

    it('should throw error if name is missing', async () => {
      await expect(
        tagService.createTag({ name: '' } as any, 'user-123')
      ).rejects.toThrow('Tag name is required');
    });

    it('should throw error if name exceeds 50 characters', async () => {
      const longName = 'a'.repeat(51);

      await expect(
        tagService.createTag({ name: longName } as any, 'user-123')
      ).rejects.toThrow('Tag name cannot exceed 50 characters');
    });

    it('should auto-generate slug from name', async () => {
      const tagData = {
        name: 'Web Development',
        createdBy: 'user-123'
      };

      mockTagRepository.findBySlug.mockResolvedValue(null);
      mockTagRepository.create.mockResolvedValue({
        id: 'tag-123',
        slug: 'web-development',
        ...tagData
      } as any);

      await tagService.createTag(tagData, 'user-123');

      expect(mockTagRepository.create).toHaveBeenCalledWith(
        expect.objectContaining({
          slug: 'web-development'
        })
      );
    });

    it('should throw error if slug exceeds 50 characters', async () => {
      const tagData = {
        name: 'Tag',
        slug: 'a'.repeat(51),
        createdBy: 'user-123'
      };

      const validateSlug = require('../../../src/utils/blog.utils').validateSlug;
      validateSlug.mockReturnValue(false);

      await expect(
        tagService.createTag(tagData, 'user-123')
      ).rejects.toThrow();
    });

    it('should throw error if slug already exists', async () => {
      const tagData = {
        name: 'JavaScript',
        createdBy: 'user-123'
      };

      mockTagRepository.findBySlug.mockResolvedValue({
        id: 'existing-tag',
        slug: 'javascript'
      } as any);

      await expect(
        tagService.createTag(tagData, 'user-123')
      ).rejects.toThrow('A tag with this slug already exists');
    });

    it('should set default usage count to 0', async () => {
      const tagData = {
        name: 'New Tag',
        createdBy: 'user-123'
      };

      mockTagRepository.findBySlug.mockResolvedValue(null);
      mockTagRepository.create.mockResolvedValue({
        id: 'tag-123',
        usageCount: 0,
        ...tagData
      } as any);

      await tagService.createTag(tagData, 'user-123');

      expect(mockTagRepository.create).toHaveBeenCalledWith(
        expect.objectContaining({
          usageCount: 0
        })
      );
    });
  });

  describe('getTagById', () => {
    it('should return tag by ID', async () => {
      const mockTag = {
        id: 'tag-123',
        name: 'javascript',
        slug: 'javascript'
      };

      mockTagRepository.findById.mockResolvedValue(mockTag as any);

      const result = await tagService.getTagById('tag-123');

      expect(result).toEqual(mockTag);
    });

    it('should throw error if tag not found', async () => {
      mockTagRepository.findById.mockResolvedValue(null);

      await expect(
        tagService.getTagById('non-existent')
      ).rejects.toThrow('Tag not found');
    });
  });

  describe('getTags', () => {
    it('should return paginated tags', async () => {
      const mockTags = [
        { id: '1', name: 'tag1' },
        { id: '2', name: 'tag2' }
      ];

      mockTagRepository.findMany.mockResolvedValue(mockTags as any);
      mockTagRepository.count.mockResolvedValue(10);

      const result = await tagService.getTags({
        page: 1,
        limit: 10
      });

      expect(result.data).toEqual(mockTags);
      expect(result.meta.total).toBe(10);
    });

    it('should filter by organization', async () => {
      mockTagRepository.findMany.mockResolvedValue([]);
      mockTagRepository.count.mockResolvedValue(0);

      await tagService.getTags({
        organizationId: 'org-123',
        page: 1,
        limit: 10
      });

      expect(mockTagRepository.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          organizationId: 'org-123'
        }),
        expect.any(Object)
      );
    });

    it('should filter by trending status', async () => {
      mockTagRepository.findMany.mockResolvedValue([]);
      mockTagRepository.count.mockResolvedValue(0);

      await tagService.getTags({
        isTrending: true,
        page: 1,
        limit: 10
      });

      expect(mockTagRepository.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          isTrending: true
        }),
        expect.any(Object)
      );
    });
  });

  describe('updateTag', () => {
    it('should update tag với valid data', async () => {
      const existingTag = {
        id: 'tag-123',
        name: 'old-name',
        slug: 'old-name'
      };

      mockTagRepository.findById.mockResolvedValue(existingTag as any);
      mockTagRepository.findBySlug.mockResolvedValue(null);
      mockTagRepository.update.mockResolvedValue({
        ...existingTag,
        name: 'new-name'
      } as any);

      const result = await tagService.updateTag('tag-123', {
        name: 'new-name'
      }, 'user-123');

      expect(result.name).toBe('new-name');
    });

    it('should throw error if tag not found', async () => {
      mockTagRepository.findById.mockResolvedValue(null);

      await expect(
        tagService.updateTag('non-existent', {}, 'user-123')
      ).rejects.toThrow('Tag not found');
    });

    it('should prevent slug conflicts', async () => {
      const existingTag = {
        id: 'tag-123',
        slug: 'old-slug'
      };

      const conflictingTag = {
        id: 'tag-456',
        slug: 'new-slug'
      };

      mockTagRepository.findById.mockResolvedValue(existingTag as any);
      mockTagRepository.findBySlug.mockResolvedValue(conflictingTag as any);

      await expect(
        tagService.updateTag('tag-123', { slug: 'new-slug' }, 'user-123')
      ).rejects.toThrow('A tag with this slug already exists');
    });
  });

  describe('deleteTag', () => {
    it('should delete tag successfully', async () => {
      const mockTag = {
        id: 'tag-123',
        name: 'javascript'
      };

      mockTagRepository.findById.mockResolvedValue(mockTag as any);
      mockTagRepository.delete.mockResolvedValue(undefined);

      await tagService.deleteTag('tag-123', 'user-123');

      expect(mockTagRepository.delete).toHaveBeenCalledWith('tag-123');
    });

    it('should throw error if tag not found', async () => {
      mockTagRepository.findById.mockResolvedValue(null);

      await expect(
        tagService.deleteTag('non-existent', 'user-123')
      ).rejects.toThrow('Tag not found');
    });
  });

  describe('findOrCreateTag', () => {
    it('should return existing tag if found', async () => {
      const existingTag = {
        id: 'tag-123',
        name: 'javascript',
        slug: 'javascript'
      };

      mockTagRepository.findOrCreate.mockResolvedValue(existingTag as any);

      const result = await tagService.findOrCreateTag('javascript');

      expect(result).toEqual(existingTag);
      expect(mockTagRepository.findOrCreate).toHaveBeenCalledWith(
        'javascript',
        undefined
      );
    });

    it('should create new tag if not found', async () => {
      const newTag = {
        id: 'tag-123',
        name: 'newtag',
        slug: 'newtag'
      };

      mockTagRepository.findOrCreate.mockResolvedValue(newTag as any);

      const result = await tagService.findOrCreateTag('newtag');

      expect(result).toEqual(newTag);
    });

    it('should handle organization context', async () => {
      mockTagRepository.findOrCreate.mockResolvedValue({
        id: 'tag-123',
        organizationId: 'org-123'
      } as any);

      await tagService.findOrCreateTag('tag-name', 'org-123');

      expect(mockTagRepository.findOrCreate).toHaveBeenCalledWith(
        'tag-name',
        'org-123'
      );
    });
  });

  describe('incrementTagUsage', () => {
    it('should increment tag usage count', async () => {
      mockTagRepository.incrementUsage.mockResolvedValue(undefined);

      await tagService.incrementTagUsage('tag-123');

      expect(mockTagRepository.incrementUsage).toHaveBeenCalledWith('tag-123');
    });
  });

  describe('decrementTagUsage', () => {
    it('should decrement tag usage count', async () => {
      mockTagRepository.decrementUsage.mockResolvedValue(undefined);

      await tagService.decrementTagUsage('tag-123');

      expect(mockTagRepository.decrementUsage).toHaveBeenCalledWith('tag-123');
    });
  });

  describe('getTrendingTags', () => {
    it('should return trending tags', async () => {
      const trendingTags = [
        generateTrendingTag({ name: 'tag1' }),
        generateTrendingTag({ name: 'tag2' })
      ];

      mockTagRepository.getTrending.mockResolvedValue(trendingTags as any);

      const result = await tagService.getTrendingTags(10);

      expect(result).toHaveLength(2);
      expect(mockTagRepository.getTrending).toHaveBeenCalledWith(10, undefined);
    });

    it('should filter trending tags by organization', async () => {
      mockTagRepository.getTrending.mockResolvedValue([]);

      await tagService.getTrendingTags(10, 'org-123');

      expect(mockTagRepository.getTrending).toHaveBeenCalledWith(10, 'org-123');
    });
  });

  describe('getPopularTags', () => {
    it('should return popular tags by usage', async () => {
      const popularTags = [
        generatePopularTag(500, { name: 'popular1' }),
        generatePopularTag(300, { name: 'popular2' })
      ];

      mockTagRepository.getPopular.mockResolvedValue(popularTags as any);

      const result = await tagService.getPopularTags(10);

      expect(result).toHaveLength(2);
      expect(mockTagRepository.getPopular).toHaveBeenCalledWith(10, undefined);
    });

    it('should filter popular tags by organization', async () => {
      mockTagRepository.getPopular.mockResolvedValue([]);

      await tagService.getPopularTags(10, 'org-123');

      expect(mockTagRepository.getPopular).toHaveBeenCalledWith(10, 'org-123');
    });
  });

  describe('getTagStatistics', () => {
    it('should return tag statistics', async () => {
      mockTagRepository.count.mockResolvedValue(100);
      mockTagRepository.count.mockImplementation((filters: any) => {
        if (filters?.isTrending) return Promise.resolve(10);
        return Promise.resolve(100);
      });

      mockTagRepository.getPopular.mockResolvedValue([
        { id: '1', usageCount: 100 },
        { id: '2', usageCount: 80 }
      ] as any);

      mockTagRepository.findMany.mockResolvedValue([
        { id: '1', createdAt: new Date() }
      ] as any);

      const stats = await tagService.getTagStatistics();

      expect(stats).toHaveProperty('total');
      expect(stats).toHaveProperty('trending');
      expect(stats).toHaveProperty('topUsed');
      expect(stats).toHaveProperty('recentlyCreated');
    });
  });

  describe('searchTags', () => {
    it('should search tags by name', async () => {
      const searchResults = [
        { id: '1', name: 'javascript' },
        { id: '2', name: 'java' }
      ];

      mockTagRepository.findMany.mockResolvedValue(searchResults as any);
      mockTagRepository.count.mockResolvedValue(2);

      const result = await tagService.searchTags('java', {
        page: 1,
        limit: 10
      });

      expect(result.data).toHaveLength(2);
      expect(mockTagRepository.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          search: 'java'
        }),
        expect.any(Object)
      );
    });
  });

  describe('Edge Cases', () => {
    it('should handle empty tag name', async () => {
      await expect(
        tagService.createTag({ name: '   ', createdBy: 'user-123' } as any, 'user-123')
      ).rejects.toThrow('Tag name is required');
    });

    it('should trim tag names', async () => {
      const tagData = {
        name: '  javascript  ',
        createdBy: 'user-123'
      };

      mockTagRepository.findBySlug.mockResolvedValue(null);
      mockTagRepository.create.mockResolvedValue({
        id: 'tag-123',
        name: 'javascript',
        ...tagData
      } as any);

      await tagService.createTag(tagData, 'user-123');

      expect(mockTagRepository.create).toHaveBeenCalledWith(
        expect.objectContaining({
          name: 'javascript'
        })
      );
    });

    it('should handle special characters in tag names', async () => {
      const tagData = {
        name: 'C#',
        createdBy: 'user-123'
      };

      mockTagRepository.findBySlug.mockResolvedValue(null);
      mockTagRepository.create.mockResolvedValue({
        id: 'tag-123',
        ...tagData
      } as any);

      await expect(
        tagService.createTag(tagData, 'user-123')
      ).resolves.toBeDefined();
    });

    it('should handle tags without user context', async () => {
      const tagData = {
        name: 'anonymous-tag'
      };

      mockTagRepository.findBySlug.mockResolvedValue(null);
      mockTagRepository.create.mockResolvedValue({
        id: 'tag-123',
        ...tagData
      } as any);

      await expect(
        tagService.createTag(tagData)
      ).resolves.toBeDefined();
    });
  });
});
