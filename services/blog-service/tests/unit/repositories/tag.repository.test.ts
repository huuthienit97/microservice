/**
 * Unit Tests - TagRepository
 * 
 * MEDIUM PRIORITY - Data Access Layer
 * Tests tag CRUD, find-or-create, usage tracking, và trending detection
 */

import { TagRepository } from '../../../src/repositories/tag.repository';
import { PrismaClient } from '../../../prisma/generated/client';

// Mock Prisma
jest.mock('../../../prisma/generated/client', () => ({
  PrismaClient: jest.fn(),
  Prisma: {
    PrismaClientKnownRequestError: class extends Error {
      code: string;
      clientVersion: string;
      constructor(message: string, { code, clientVersion }: { code: string; clientVersion: string }) {
        super(message);
        this.code = code;
        this.clientVersion = clientVersion;
        this.name = 'PrismaClientKnownRequestError';
      }
    }
  }
}));

const { Prisma } = require('../../../prisma/generated/client');

describe('TagRepository', () => {
  let repository: TagRepository;
  let mockPrisma: any;

  const mockTag = {
    id: 'tag-1',
    name: 'JavaScript',
    slug: 'javascript',
    description: 'JS tag',
    organizationId: 'org-1',
    color: '#f7df1e',
    usageCount: 10,
    isTrending: false,
    createdBy: 'user-1',
    createdAt: new Date(),
    updatedAt: new Date()
  };

  beforeEach(() => {
    jest.clearAllMocks();

    mockPrisma = {
      tag: {
        create: jest.fn(),
        findUnique: jest.fn(),
        findFirst: jest.fn(),
        findMany: jest.fn(),
        update: jest.fn(),
        updateMany: jest.fn(),
        delete: jest.fn(),
        count: jest.fn(),
        aggregate: jest.fn()
      },
      blogTag: {
        deleteMany: jest.fn(),
        createMany: jest.fn(),
        findMany: jest.fn(),
        count: jest.fn()
      }
    };

    repository = new TagRepository(mockPrisma);
  });

  describe('create', () => {
    it('should create tag with defaults', async () => {
      mockPrisma.tag.create.mockResolvedValue(mockTag);

      const result = await repository.create({
        name: 'JavaScript',
        slug: 'javascript'
      });

      expect(mockPrisma.tag.create).toHaveBeenCalledWith({
        data: expect.objectContaining({
          name: 'JavaScript',
          slug: 'javascript',
          usageCount: 0,
          isTrending: false
        }),
        include: expect.any(Object)
      });

      expect(result).toEqual(mockTag);
    });
  });

  describe('findById', () => {
    it('should find tag by ID', async () => {
      mockPrisma.tag.findUnique.mockResolvedValue(mockTag);

      const result = await repository.findById('tag-1');

      expect(result).toEqual(mockTag);
    });
  });

  describe('findBySlug', () => {
    it('should find tag by slug', async () => {
      mockPrisma.tag.findFirst.mockResolvedValue(mockTag);

      const result = await repository.findBySlug('javascript');

      expect(mockPrisma.tag.findFirst).toHaveBeenCalledWith({
        where: {
          slug: 'javascript',
          organizationId: null
        },
        include: expect.any(Object)
      });

      expect(result).toEqual(mockTag);
    });

    it('should filter by organizationId', async () => {
      mockPrisma.tag.findFirst.mockResolvedValue(mockTag);

      await repository.findBySlug('javascript', 'org-1');

      expect(mockPrisma.tag.findFirst).toHaveBeenCalledWith({
        where: {
          slug: 'javascript',
          organizationId: 'org-1'
        },
        include: expect.any(Object)
      });
    });
  });

  describe('findOrCreate', () => {
    it('should return existing tag', async () => {
      mockPrisma.tag.findFirst.mockResolvedValue(mockTag);

      const result = await repository.findOrCreate('JavaScript');

      expect(mockPrisma.tag.create).not.toHaveBeenCalled();
      expect(result).toEqual(mockTag);
    });

    it('should create new tag if not exists', async () => {
      mockPrisma.tag.findFirst.mockResolvedValue(null);
      mockPrisma.tag.create.mockResolvedValue(mockTag);

      const result = await repository.findOrCreate('JavaScript');

      expect(mockPrisma.tag.create).toHaveBeenCalled();
      expect(result).toEqual(mockTag);
    });

    it('should generate slug from name', async () => {
      mockPrisma.tag.findFirst.mockResolvedValue(null);
      mockPrisma.tag.create.mockResolvedValue(mockTag);

      await repository.findOrCreate('React & Redux!');

      expect(mockPrisma.tag.create).toHaveBeenCalledWith({
        data: expect.objectContaining({
          name: 'React & Redux!',
          slug: 'react-redux'
        }),
        include: expect.any(Object)
      });
    });
  });

  describe('incrementUsageCount', () => {
    it('should increment usage count', async () => {
      mockPrisma.tag.update.mockResolvedValue({
        ...mockTag,
        usageCount: 11
      });

      const result = await repository.incrementUsageCount('tag-1');

      expect(mockPrisma.tag.update).toHaveBeenCalledWith({
        where: { id: 'tag-1' },
        data: {
          usageCount: { increment: 1 }
        },
        include: expect.any(Object)
      });

      expect(result?.usageCount).toBe(11);
    });

    it('should return null for non-existent tag', async () => {
      const error = new Prisma.PrismaClientKnownRequestError('Not found', { code: 'P2025', clientVersion: '5.0.0' });
      mockPrisma.tag.update.mockRejectedValue(error);

      const result = await repository.incrementUsageCount('non-existent');

      expect(result).toBeNull();
    });
  });

  describe('decrementUsageCount', () => {
    it('should decrement usage count', async () => {
      mockPrisma.tag.update.mockResolvedValue({
        ...mockTag,
        usageCount: 9
      });

      const result = await repository.decrementUsageCount('tag-1');

      expect(mockPrisma.tag.update).toHaveBeenCalledWith({
        where: { id: 'tag-1' },
        data: {
          usageCount: { decrement: 1 }
        },
        include: expect.any(Object)
      });

      expect(result?.usageCount).toBe(9);
    });
  });

  describe('updateUsageCount', () => {
    it('should update usage count based on published blogs', async () => {
      mockPrisma.blogTag.count.mockResolvedValue(15);
      mockPrisma.tag.update.mockResolvedValue(mockTag);

      await repository.updateUsageCount('tag-1');

      expect(mockPrisma.blogTag.count).toHaveBeenCalledWith({
        where: {
          tagId: 'tag-1',
          blog: {
            status: 'PUBLISHED',
            deletedAt: null
          }
        }
      });

      expect(mockPrisma.tag.update).toHaveBeenCalledWith({
        where: { id: 'tag-1' },
        data: { usageCount: 15 }
      });
    });
  });

  describe('getTrending', () => {
    it('should get trending tags', async () => {
      mockPrisma.tag.findMany.mockResolvedValue([mockTag]);

      const result = await repository.getTrending();

      expect(mockPrisma.tag.findMany).toHaveBeenCalledWith({
        where: {
          OR: [
            { isTrending: true },
            { usageCount: { gte: 5 } }
          ]
        },
        orderBy: [
          { isTrending: 'desc' },
          { usageCount: 'desc' },
          { updatedAt: 'desc' }
        ],
        take: 20,
        include: expect.any(Object)
      });

      expect(result).toEqual([mockTag]);
    });
  });

  describe('getPopular', () => {
    it('should get popular tags', async () => {
      mockPrisma.tag.findMany.mockResolvedValue([mockTag]);

      const result = await repository.getPopular('org-1', 10);

      expect(mockPrisma.tag.findMany).toHaveBeenCalledWith({
        where: {
          organizationId: 'org-1',
          usageCount: { gt: 0 }
        },
        orderBy: [
          { usageCount: 'desc' },
          { name: 'asc' }
        ],
        take: 10,
        include: expect.any(Object)
      });

      expect(result).toEqual([mockTag]);
    });
  });

  describe('assignToBlog', () => {
    it('should remove and add tag associations', async () => {
      mockPrisma.blogTag.deleteMany.mockResolvedValue({ count: 2 });
      mockPrisma.blogTag.createMany.mockResolvedValue({ count: 3 });
      mockPrisma.blogTag.count.mockResolvedValue(1);
      mockPrisma.tag.update.mockResolvedValue(mockTag);

      await repository.assignToBlog('blog-1', ['tag-1', 'tag-2', 'tag-3']);

      expect(mockPrisma.blogTag.deleteMany).toHaveBeenCalledWith({
        where: { blogId: 'blog-1' }
      });

      expect(mockPrisma.blogTag.createMany).toHaveBeenCalledWith({
        data: [
          { blogId: 'blog-1', tagId: 'tag-1' },
          { blogId: 'blog-1', tagId: 'tag-2' },
          { blogId: 'blog-1', tagId: 'tag-3' }
        ]
      });
    });
  });

  describe('getSuggestions', () => {
    it('should get tag suggestions', async () => {
      mockPrisma.tag.findMany.mockResolvedValue([mockTag]);

      const result = await repository.getSuggestions('java');

      expect(mockPrisma.tag.findMany).toHaveBeenCalledWith({
        where: {
          name: {
            startsWith: 'java',
            mode: 'insensitive'
          }
        },
        orderBy: [
          { usageCount: 'desc' },
          { name: 'asc' }
        ],
        take: 10,
        select: expect.any(Object)
      });

      expect(result).toEqual([mockTag]);
    });
  });

  describe('updateTrendingStatus', () => {
    it('should update trending tags', async () => {
      const recentTags = [
        { id: 'tag-1', usageCount: 5 },
        { id: 'tag-2', usageCount: 10 }
      ];

      mockPrisma.tag.updateMany.mockResolvedValue({ count: 20 });
      mockPrisma.tag.findMany.mockResolvedValue(recentTags);

      await repository.updateTrendingStatus();

      expect(mockPrisma.tag.updateMany).toHaveBeenCalledTimes(2);
    });
  });

  describe('getStatistics', () => {
    it('should get tag statistics', async () => {
      mockPrisma.tag.count
        .mockResolvedValueOnce(100)
        .mockResolvedValueOnce(15);
      mockPrisma.tag.aggregate.mockResolvedValue({
        _avg: { usageCount: 5.5 }
      });
      mockPrisma.tag.findMany.mockResolvedValue([mockTag]);

      const result = await repository.getStatistics('org-1');

      expect(result).toEqual({
        total: 100,
        trending: 15,
        averageUsage: 5.5,
        topUsed: [mockTag]
      });
    });
  });
});
