/**
 * Unit Tests - BlogMediaRepository
 * 
 * MEDIUM PRIORITY - Data Access Layer
 * Tests blog media CRUD, filtering, và positioning
 */

import { BlogMediaRepository } from '../../../src/repositories/blog-media.repository';
import { PrismaClient, MediaType, UsageType } from '../../../prisma/generated/client';

// Mock Prisma
jest.mock('../../../prisma/generated/client', () => ({
  PrismaClient: jest.fn(),
  MediaType: {
    IMAGE: 'IMAGE',
    VIDEO: 'VIDEO',
    AUDIO: 'AUDIO',
    DOCUMENT: 'DOCUMENT'
  },
  UsageType: {
    FEATURED: 'FEATURED',
    GALLERY: 'GALLERY',
    CONTENT: 'CONTENT'
  }
}));

describe('BlogMediaRepository', () => {
  let repository: BlogMediaRepository;
  let mockPrisma: any;

  const mockBlogMedia = {
    id: 'media-1',
    blogId: 'blog-1',
    storageFileId: 'file-1',
    mediaType: MediaType.IMAGE,
    usageType: UsageType.FEATURED,
    position: 1,
    altText: 'Alt text',
    caption: 'Caption',
    title: 'Title',
    description: 'Description',
    sizes: null,
    width: 1920,
    height: 1080,
    duration: null,
    fileSize: 1024000,
    isActive: true,
    isFeatured: false,
    viewCount: 0,
    createdAt: new Date(),
    updatedAt: new Date()
  };

  beforeEach(() => {
    jest.clearAllMocks();

    mockPrisma = {
      blogMedia: {
        create: jest.fn(),
        findUnique: jest.fn(),
        findFirst: jest.fn(),
        findMany: jest.fn(),
        update: jest.fn(),
        updateMany: jest.fn(),
        delete: jest.fn(),
        deleteMany: jest.fn(),
        count: jest.fn(),
        groupBy: jest.fn()
      },
      $transaction: jest.fn((operations) => Promise.all(operations))
    };

    repository = new BlogMediaRepository(mockPrisma);
  });

  describe('create', () => {
    it('should create blog media', async () => {
      mockPrisma.blogMedia.create.mockResolvedValue(mockBlogMedia);

      const result = await repository.create({
        blogId: 'blog-1',
        storageFileId: 'file-1',
        mediaType: MediaType.IMAGE,
        usageType: UsageType.FEATURED,
        position: 1,
        altText: 'Alt text'
      });

      expect(mockPrisma.blogMedia.create).toHaveBeenCalledWith({
        data: expect.objectContaining({
          blogId: 'blog-1',
          storageFileId: 'file-1',
          mediaType: MediaType.IMAGE,
          usageType: UsageType.FEATURED,
          position: 1,
          altText: 'Alt text',
          isFeatured: false,
          isActive: true
        }),
        include: expect.any(Object)
      });

      expect(result).toEqual(mockBlogMedia);
    });

    it('should handle null values', async () => {
      mockPrisma.blogMedia.create.mockResolvedValue(mockBlogMedia);

      await repository.create({
        blogId: 'blog-1',
        storageFileId: 'file-1',
        mediaType: MediaType.IMAGE,
        usageType: UsageType.GALLERY,
        position: 1,
        altText: undefined,
        caption: undefined
      });

      expect(mockPrisma.blogMedia.create).toHaveBeenCalledWith({
        data: expect.objectContaining({
          altText: null,
          caption: null
        }),
        include: expect.any(Object)
      });
    });
  });

  describe('findById', () => {
    it('should find media by ID', async () => {
      mockPrisma.blogMedia.findUnique.mockResolvedValue(mockBlogMedia);

      const result = await repository.findById('media-1');

      expect(mockPrisma.blogMedia.findUnique).toHaveBeenCalledWith({
        where: { id: 'media-1' },
        include: expect.any(Object)
      });

      expect(result).toEqual(mockBlogMedia);
    });

    it('should return null for non-existent media', async () => {
      mockPrisma.blogMedia.findUnique.mockResolvedValue(null);

      const result = await repository.findById('non-existent');

      expect(result).toBeNull();
    });
  });

  describe('findByStorageFileId', () => {
    it('should find media by storage file ID', async () => {
      mockPrisma.blogMedia.findFirst.mockResolvedValue(mockBlogMedia);

      const result = await repository.findByStorageFileId('file-1');

      expect(mockPrisma.blogMedia.findFirst).toHaveBeenCalledWith({
        where: { storageFileId: 'file-1' },
        include: expect.any(Object)
      });

      expect(result).toEqual(mockBlogMedia);
    });
  });

  describe('findMany', () => {
    it('should find media with filters', async () => {
      mockPrisma.blogMedia.findMany.mockResolvedValue([mockBlogMedia]);

      const result = await repository.findMany({
        blogId: 'blog-1',
        mediaType: MediaType.IMAGE,
        isActive: true
      });

      expect(mockPrisma.blogMedia.findMany).toHaveBeenCalledWith({
        where: {
          blogId: 'blog-1',
          mediaType: MediaType.IMAGE,
          isActive: true
        },
        orderBy: [
          { isFeatured: 'desc' },
          { position: 'asc' },
          { createdAt: 'asc' }
        ],
        include: expect.any(Object)
      });

      expect(result).toEqual([mockBlogMedia]);
    });

    it('should apply pagination', async () => {
      mockPrisma.blogMedia.findMany.mockResolvedValue([mockBlogMedia]);

      await repository.findMany({}, { skip: 10, take: 20 });

      expect(mockPrisma.blogMedia.findMany).toHaveBeenCalledWith({
        where: {},
        orderBy: expect.any(Array),
        include: expect.any(Object),
        skip: 10,
        take: 20
      });
    });

    it('should not add skip/take if undefined', async () => {
      mockPrisma.blogMedia.findMany.mockResolvedValue([mockBlogMedia]);

      await repository.findMany({}, {});

      const callArgs = mockPrisma.blogMedia.findMany.mock.calls[0][0];
      expect(callArgs.skip).toBeUndefined();
      expect(callArgs.take).toBeUndefined();
    });
  });

  describe('count', () => {
    it('should count media with filters', async () => {
      mockPrisma.blogMedia.count.mockResolvedValue(5);

      const result = await repository.count({
        blogId: 'blog-1',
        isActive: true
      });

      expect(mockPrisma.blogMedia.count).toHaveBeenCalledWith({
        where: {
          blogId: 'blog-1',
          isActive: true
        }
      });

      expect(result).toBe(5);
    });
  });

  describe('update', () => {
    it('should update media', async () => {
      mockPrisma.blogMedia.update.mockResolvedValue({
        ...mockBlogMedia,
        altText: 'New alt text'
      });

      const result = await repository.update('media-1', {
        altText: 'New alt text'
      });

      expect(mockPrisma.blogMedia.update).toHaveBeenCalledWith({
        where: { id: 'media-1' },
        data: expect.objectContaining({
          altText: 'New alt text'
        }),
        include: expect.any(Object)
      });

      expect(result.altText).toBe('New alt text');
    });

    it('should only update provided fields', async () => {
      mockPrisma.blogMedia.update.mockResolvedValue(mockBlogMedia);

      await repository.update('media-1', {
        position: 5
      });

      const callArgs = mockPrisma.blogMedia.update.mock.calls[0][0].data;
      expect(callArgs).toEqual({ position: 5 });
    });
  });

  describe('updateMany', () => {
    it('should update multiple media', async () => {
      mockPrisma.blogMedia.updateMany.mockResolvedValue({ count: 3 });

      const result = await repository.updateMany(
        { blogId: 'blog-1', isFeatured: true },
        { isFeatured: false }
      );

      expect(mockPrisma.blogMedia.updateMany).toHaveBeenCalledWith({
        where: {
          blogId: 'blog-1',
          isFeatured: true
        },
        data: {
          isFeatured: false
        }
      });

      expect(result.count).toBe(3);
    });
  });

  describe('delete', () => {
    it('should delete media', async () => {
      mockPrisma.blogMedia.delete.mockResolvedValue(mockBlogMedia);

      const result = await repository.delete('media-1');

      expect(mockPrisma.blogMedia.delete).toHaveBeenCalledWith({
        where: { id: 'media-1' },
        include: expect.any(Object)
      });

      expect(result).toEqual(mockBlogMedia);
    });
  });

  describe('deleteMany', () => {
    it('should delete multiple media', async () => {
      mockPrisma.blogMedia.deleteMany.mockResolvedValue({ count: 5 });

      const result = await repository.deleteMany({
        blogId: 'blog-1',
        isActive: false
      });

      expect(mockPrisma.blogMedia.deleteMany).toHaveBeenCalledWith({
        where: {
          blogId: 'blog-1',
          isActive: false
        }
      });

      expect(result.count).toBe(5);
    });
  });

  describe('getFeaturedMedia', () => {
    it('should get featured media for blog', async () => {
      mockPrisma.blogMedia.findFirst.mockResolvedValue(mockBlogMedia);

      const result = await repository.getFeaturedMedia('blog-1');

      expect(mockPrisma.blogMedia.findFirst).toHaveBeenCalledWith({
        where: {
          blogId: 'blog-1',
          isFeatured: true,
          isActive: true
        },
        orderBy: { createdAt: 'desc' },
        include: expect.any(Object)
      });

      expect(result).toEqual(mockBlogMedia);
    });

    it('should filter by media type', async () => {
      mockPrisma.blogMedia.findFirst.mockResolvedValue(mockBlogMedia);

      await repository.getFeaturedMedia('blog-1', MediaType.IMAGE);

      expect(mockPrisma.blogMedia.findFirst).toHaveBeenCalledWith({
        where: expect.objectContaining({
          mediaType: MediaType.IMAGE
        }),
        orderBy: { createdAt: 'desc' },
        include: expect.any(Object)
      });
    });
  });

  describe('getByUsageType', () => {
    it('should get media by usage type', async () => {
      mockPrisma.blogMedia.findMany.mockResolvedValue([mockBlogMedia]);

      const result = await repository.getByUsageType('blog-1', UsageType.GALLERY);

      expect(mockPrisma.blogMedia.findMany).toHaveBeenCalledWith({
        where: {
          blogId: 'blog-1',
          usageType: UsageType.GALLERY,
          isActive: true
        },
        orderBy: expect.any(Array),
        include: expect.any(Object)
      });

      expect(result).toEqual([mockBlogMedia]);
    });
  });

  describe('getGallery', () => {
    it('should get gallery media', async () => {
      mockPrisma.blogMedia.findMany.mockResolvedValue([mockBlogMedia]);

      const result = await repository.getGallery('blog-1');

      expect(mockPrisma.blogMedia.findMany).toHaveBeenCalledWith({
        where: {
          blogId: 'blog-1',
          usageType: UsageType.GALLERY,
          isActive: true
        },
        orderBy: [
          { position: 'asc' },
          { createdAt: 'asc' }
        ],
        include: expect.any(Object)
      });

      expect(result).toEqual([mockBlogMedia]);
    });
  });

  describe('getContentMedia', () => {
    it('should get content media', async () => {
      mockPrisma.blogMedia.findMany.mockResolvedValue([mockBlogMedia]);

      const result = await repository.getContentMedia('blog-1');

      expect(mockPrisma.blogMedia.findMany).toHaveBeenCalledWith({
        where: {
          blogId: 'blog-1',
          usageType: UsageType.CONTENT,
          isActive: true
        },
        orderBy: [
          { position: 'asc' },
          { createdAt: 'asc' }
        ],
        include: expect.any(Object)
      });

      expect(result).toEqual([mockBlogMedia]);
    });
  });

  describe('updatePositions', () => {
    it('should update positions in transaction', async () => {
      mockPrisma.blogMedia.update.mockResolvedValue(mockBlogMedia);
      mockPrisma.$transaction.mockImplementation((operations) => 
        Promise.all(operations)
      );

      const updates = [
        { id: 'media-1', position: 1 },
        { id: 'media-2', position: 2 },
        { id: 'media-3', position: 3 }
      ];

      const result = await repository.updatePositions(updates);

      expect(mockPrisma.$transaction).toHaveBeenCalled();
      expect(result).toBe(true);
    });

    it('should throw error on transaction failure', async () => {
      mockPrisma.$transaction.mockRejectedValue(new Error('Transaction error'));

      const updates = [{ id: 'media-1', position: 1 }];

      await expect(repository.updatePositions(updates)).rejects.toThrow('Failed to update media positions');
    });
  });

  describe('getStats', () => {
    it('should get media statistics', async () => {
      mockPrisma.blogMedia.count
        .mockResolvedValueOnce(10)
        .mockResolvedValueOnce(2)
        .mockResolvedValueOnce(8);

      mockPrisma.blogMedia.groupBy
        .mockResolvedValueOnce([
          { mediaType: MediaType.IMAGE, _count: { id: 7 } },
          { mediaType: MediaType.VIDEO, _count: { id: 3 } }
        ])
        .mockResolvedValueOnce([
          { usageType: UsageType.FEATURED, _count: { id: 2 } },
          { usageType: UsageType.GALLERY, _count: { id: 5 } },
          { usageType: UsageType.CONTENT, _count: { id: 3 } }
        ]);

      const result = await repository.getStats('blog-1');

      expect(result).toEqual({
        total: 10,
        byType: {
          [MediaType.IMAGE]: 7,
          [MediaType.VIDEO]: 3
        },
        byUsage: {
          [UsageType.FEATURED]: 2,
          [UsageType.GALLERY]: 5,
          [UsageType.CONTENT]: 3
        },
        featured: 2,
        active: 8
      });
    });
  });
});
