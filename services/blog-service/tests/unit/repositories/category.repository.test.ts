/**
 * Unit Tests - CategoryRepository
 * 
 * MEDIUM PRIORITY - Data Access Layer
 * Tests category CRUD, hierarchy management, và tree building
 */

import { CategoryRepository } from '../../../src/repositories/category.repository';
import { PrismaClient, Prisma } from '../../../prisma/generated/client';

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

describe('CategoryRepository', () => {
  let repository: CategoryRepository;
  let mockPrisma: any;

  const mockCategory = {
    id: 'cat-1',
    name: 'Technology',
    slug: 'technology',
    description: 'Tech category',
    organizationId: 'org-1',
    parentId: null,
    level: 0,
    path: '/technology/',
    color: '#0000ff',
    icon: 'tech-icon',
    coverImageId: null,
    isActive: true,
    sortOrder: 0,
    blogCount: 5,
    metaTitle: null,
    metaDescription: null,
    createdBy: 'user-1',
    createdAt: new Date(),
    updatedAt: new Date()
  };

  beforeEach(() => {
    jest.clearAllMocks();

    mockPrisma = {
      category: {
        create: jest.fn(),
        findUnique: jest.fn(),
        findFirst: jest.fn(),
        findMany: jest.fn(),
        update: jest.fn(),
        updateMany: jest.fn(),
        delete: jest.fn(),
        count: jest.fn(),
        groupBy: jest.fn()
      },
      blog: {
        count: jest.fn()
      }
    };

    repository = new CategoryRepository(mockPrisma);
  });

  describe('create', () => {
    it('should create root category', async () => {
      const createData = {
        name: 'Technology',
        slug: 'technology',
        description: 'Tech category',
        organizationId: 'org-1',
        createdBy: 'user-1'
      };

      mockPrisma.category.create.mockResolvedValue(mockCategory);

      const result = await repository.create(createData);

      expect(mockPrisma.category.create).toHaveBeenCalledWith({
        data: expect.objectContaining({
          name: 'Technology',
          slug: 'technology',
          level: 0,
          path: '/technology/',
          isActive: true,
          sortOrder: 0
        }),
        include: expect.any(Object)
      });

      expect(result).toEqual(mockCategory);
    });

    it('should create subcategory with parent', async () => {
      const parentCategory = {
        id: 'parent-1',
        level: 0,
        path: '/parent/'
      };

      mockPrisma.category.findUnique.mockResolvedValue(parentCategory);
      mockPrisma.category.create.mockResolvedValue({
        ...mockCategory,
        parentId: 'parent-1',
        level: 1,
        path: '/parent/child/'
      });

      const result = await repository.create({
        name: 'Child',
        slug: 'child',
        parentId: 'parent-1',
        createdBy: 'user-1'
      });

      expect(mockPrisma.category.findUnique).toHaveBeenCalledWith({
        where: { id: 'parent-1' }
      });

      expect(mockPrisma.category.create).toHaveBeenCalledWith({
        data: expect.objectContaining({
          level: 1,
          path: '/parent/child/'
        }),
        include: expect.any(Object)
      });
    });

    it('should handle missing parent gracefully', async () => {
      mockPrisma.category.findUnique.mockResolvedValue(null);
      mockPrisma.category.create.mockResolvedValue(mockCategory);

      await repository.create({
        name: 'Child',
        slug: 'child',
        parentId: 'non-existent',
        createdBy: 'user-1'
      });

      expect(mockPrisma.category.create).toHaveBeenCalledWith({
        data: expect.objectContaining({
          level: 0,
          path: '/child/'
        }),
        include: expect.any(Object)
      });
    });
  });

  describe('findById', () => {
    it('should find category by ID', async () => {
      mockPrisma.category.findUnique.mockResolvedValue(mockCategory);

      const result = await repository.findById('cat-1');

      expect(result).toEqual(mockCategory);
    });

    it('should return null for non-existent category', async () => {
      mockPrisma.category.findUnique.mockResolvedValue(null);

      const result = await repository.findById('non-existent');

      expect(result).toBeNull();
    });
  });

  describe('findBySlug', () => {
    it('should find category by slug', async () => {
      mockPrisma.category.findFirst.mockResolvedValue(mockCategory);

      const result = await repository.findBySlug('technology');

      expect(result).toEqual(mockCategory);
    });

    it('should filter by organizationId', async () => {
      mockPrisma.category.findFirst.mockResolvedValue(mockCategory);

      await repository.findBySlug('technology', 'org-1');

      expect(mockPrisma.category.findFirst).toHaveBeenCalledWith({
        where: expect.objectContaining({
          slug: 'technology',
          organizationId: 'org-1'
        }),
        include: expect.any(Object)
      });
    });
  });

  describe('findMany', () => {
    it('should find categories with filters', async () => {
      mockPrisma.category.findMany.mockResolvedValue([mockCategory]);

      const result = await repository.findMany({
        organizationId: 'org-1',
        isActive: true
      });

      expect(mockPrisma.category.findMany).toHaveBeenCalledWith({
        where: expect.objectContaining({
          organizationId: 'org-1',
          isActive: true
        }),
        orderBy: [
          { level: 'asc' },
          { sortOrder: 'asc' },
          { name: 'asc' }
        ],
        include: expect.any(Object)
      });

      expect(result).toEqual([mockCategory]);
    });

    it('should search categories', async () => {
      mockPrisma.category.findMany.mockResolvedValue([mockCategory]);

      await repository.findMany({ search: 'tech' });

      expect(mockPrisma.category.findMany).toHaveBeenCalledWith({
        where: {
          OR: [
            { name: { contains: 'tech', mode: 'insensitive' } },
            { description: { contains: 'tech', mode: 'insensitive' } }
          ]
        },
        orderBy: expect.any(Array),
        include: expect.any(Object)
      });
    });
  });

  describe('getTree', () => {
    it('should build category tree', async () => {
      const categories = [
        { id: 'root-1', name: 'Root 1', parentId: null, level: 0 },
        { id: 'child-1', name: 'Child 1', parentId: 'root-1', level: 1 },
        { id: 'child-2', name: 'Child 2', parentId: 'root-1', level: 1 }
      ];

      mockPrisma.category.findMany.mockResolvedValue(categories);

      const result = await repository.getTree();

      expect(result).toHaveLength(1);
      expect(result[0].id).toBe('root-1');
      expect(result[0].children).toHaveLength(2);
    });
  });

  describe('update', () => {
    it('should update category', async () => {
      mockPrisma.category.update.mockResolvedValue({
        ...mockCategory,
        name: 'Updated'
      });

      const result = await repository.update('cat-1', { name: 'Updated' });

      expect(result?.name).toBe('Updated');
    });

    it('should return null for non-existent category', async () => {
      const error = new Prisma.PrismaClientKnownRequestError('Not found', { code: 'P2025', clientVersion: '5.0.0' });
      mockPrisma.category.update.mockRejectedValue(error);

      const result = await repository.update('non-existent', { name: 'Test' });

      expect(result).toBeNull();
    });
  });

  describe('delete', () => {
    it('should delete category and move children', async () => {
      const categoryWithChildren = {
        ...mockCategory,
        children: [{ id: 'child-1' }]
      };

      mockPrisma.category.findUnique.mockResolvedValue(categoryWithChildren);
      mockPrisma.category.updateMany.mockResolvedValue({ count: 1 });
      mockPrisma.category.delete.mockResolvedValue(mockCategory);

      const result = await repository.delete('cat-1');

      expect(mockPrisma.category.updateMany).toHaveBeenCalled();
      expect(mockPrisma.category.delete).toHaveBeenCalled();
      expect(result).toEqual(mockCategory);
    });
  });

  describe('updateBlogCount', () => {
    it('should update blog count', async () => {
      mockPrisma.blog.count.mockResolvedValue(10);
      mockPrisma.category.update.mockResolvedValue(mockCategory);

      await repository.updateBlogCount('cat-1');

      expect(mockPrisma.blog.count).toHaveBeenCalledWith({
        where: {
          categoryId: 'cat-1',
          status: 'PUBLISHED',
          deletedAt: null
        }
      });

      expect(mockPrisma.category.update).toHaveBeenCalledWith({
        where: { id: 'cat-1' },
        data: { blogCount: 10 }
      });
    });
  });
});
