/**
 * Unit Tests - BlogRepository
 * 
 * MEDIUM PRIORITY - Data Access Layer
 * Tests blog CRUD operations, complex queries, slug generation, và relations
 */

import { BlogRepository } from '../../../src/repositories/blog.repository';
import { PrismaClient, BlogStatus, BlogVisibility, Prisma } from '../../../prisma/generated/client';

// Mock Prisma
jest.mock('../../../prisma/generated/client', () => ({
  PrismaClient: jest.fn(),
  BlogStatus: {
    DRAFT: 'DRAFT',
    PENDING: 'PENDING',
    PUBLISHED: 'PUBLISHED',
    ARCHIVED: 'ARCHIVED'
  },
  BlogVisibility: {
    PUBLIC: 'PUBLIC',
    PRIVATE: 'PRIVATE',
    ORGANIZATION: 'ORGANIZATION'
  },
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

// Mock utils
jest.mock('../../../src/utils/blog.utils', () => ({
  generateSlug: jest.fn((title: string) => title.toLowerCase().replace(/\s+/g, '-')),
  calculateReadingTime: jest.fn((content: string) => Math.ceil(content.split(' ').length / 200))
}));

describe('BlogRepository', () => {
  let repository: BlogRepository;
  let mockPrisma: any;

  const mockBlog = {
    id: 'blog-1',
    title: 'Test Blog',
    slug: 'test-blog',
    content: '<p>Test content</p>',
    excerpt: 'Test excerpt',
    categoryId: 'cat-1',
    authorId: 'user-1',
    organizationId: 'org-1',
    status: BlogStatus.DRAFT,
    visibility: BlogVisibility.PRIVATE,
    metaTitle: 'Meta Title',
    metaDescription: 'Meta Description',
    metaKeywords: ['test', 'blog'],
    canonicalUrl: null,
    readingTime: 5,
    isFeatured: false,
    isPinned: false,
    publishedAt: null,
    scheduledAt: null,
    createdAt: new Date(),
    updatedAt: new Date(),
    deletedAt: null,
    viewCount: 0,
    likeCount: 0,
    commentCount: 0,
    shareCount: 0
  };

  beforeEach(() => {
    jest.clearAllMocks();

    mockPrisma = {
      blog: {
        create: jest.fn(),
        findUnique: jest.fn(),
        findMany: jest.fn(),
        findFirst: jest.fn(),
        update: jest.fn(),
        delete: jest.fn(),
        count: jest.fn(),
        updateMany: jest.fn()
      }
    };

    repository = new BlogRepository(mockPrisma);
  });

  describe('create', () => {
    it('should create blog with minimal data', async () => {
      const createData = {
        title: 'Test Blog',
        content: 'Test content with multiple words for reading time calculation.',
        authorId: 'user-1'
      };

      mockPrisma.blog.create.mockResolvedValue(mockBlog);

      const result = await repository.create(createData);

      expect(mockPrisma.blog.create).toHaveBeenCalledWith({
        data: expect.objectContaining({
          title: 'Test Blog',
          slug: 'test-blog',
          content: createData.content,
          authorId: 'user-1',
          status: BlogStatus.DRAFT,
          visibility: BlogVisibility.PRIVATE,
          readingTime: expect.any(Number)
        }),
        include: expect.any(Object)
      });

      expect(result).toEqual(mockBlog);
    });

    it('should handle full blog data with tags', async () => {
      const createData = {
        title: 'Complete Blog',
        content: 'Full content',
        excerpt: 'Excerpt',
        authorId: 'user-1',
        organizationId: 'org-1',
        categoryId: 'cat-1',
        status: BlogStatus.PUBLISHED,
        visibility: BlogVisibility.PUBLIC,
        metaTitle: 'Meta Title',
        metaDescription: 'Meta Description',
        metaKeywords: ['test', 'blog', 'post'],
        canonicalUrl: 'https://example.com/blog/post',
        isFeatured: true,
        isPinned: true,
        tagIds: ['tag-1', 'tag-2', 'tag-3']
      };

      mockPrisma.blog.create.mockResolvedValue(mockBlog);

      const result = await repository.create(createData);

      expect(mockPrisma.blog.create).toHaveBeenCalledWith({
        data: expect.objectContaining({
          title: 'Complete Blog',
          slug: 'complete-blog',
          content: 'Full content',
          excerpt: 'Excerpt',
          authorId: 'user-1',
          categoryId: 'cat-1',
          status: BlogStatus.PUBLISHED,
          visibility: BlogVisibility.PUBLIC,
          metaTitle: 'Meta Title',
          metaDescription: 'Meta Description',
          metaKeywords: ['test', 'blog', 'post'],
          canonicalUrl: 'https://example.com/blog/post',
          isFeatured: true,
          isPinned: true,
          tags: {
            create: [
              { tagId: 'tag-1' },
              { tagId: 'tag-2' },
              { tagId: 'tag-3' }
            ]
          }
        }),
        include: expect.any(Object)
      });

      expect(result).toEqual(mockBlog);
    });

    it('should handle empty scheduledAt string', async () => {
      const createData = {
        title: 'Test',
        content: 'Content',
        authorId: 'user-1',
        scheduledAt: ''
      };

      mockPrisma.blog.create.mockResolvedValue(mockBlog);

      await repository.create(createData);

      expect(mockPrisma.blog.create).toHaveBeenCalledWith({
        data: expect.objectContaining({
          scheduledAt: null
        }),
        include: expect.any(Object)
      });
    });

    it('should handle valid scheduledAt date string', async () => {
      const scheduleDate = '2024-12-31T10:00:00Z';
      const createData = {
        title: 'Test',
        content: 'Content',
        authorId: 'user-1',
        scheduledAt: scheduleDate
      };

      mockPrisma.blog.create.mockResolvedValue(mockBlog);

      await repository.create(createData);

      expect(mockPrisma.blog.create).toHaveBeenCalledWith({
        data: expect.objectContaining({
          scheduledAt: new Date(scheduleDate)
        }),
        include: expect.any(Object)
      });
    });

    it('should handle scheduledAt as Date object', async () => {
      const scheduleDate = new Date('2024-12-31');
      const createData = {
        title: 'Test',
        content: 'Content',
        authorId: 'user-1',
        scheduledAt: scheduleDate
      };

      mockPrisma.blog.create.mockResolvedValue(mockBlog);

      await repository.create(createData);

      expect(mockPrisma.blog.create).toHaveBeenCalledWith({
        data: expect.objectContaining({
          scheduledAt: scheduleDate
        }),
        include: expect.any(Object)
      });
    });

    it('should handle empty canonicalUrl', async () => {
      const createData = {
        title: 'Test',
        content: 'Content',
        authorId: 'user-1',
        canonicalUrl: '  '
      };

      mockPrisma.blog.create.mockResolvedValue(mockBlog);

      await repository.create(createData);

      expect(mockPrisma.blog.create).toHaveBeenCalledWith({
        data: expect.objectContaining({
          canonicalUrl: null
        }),
        include: expect.any(Object)
      });
    });

    it('should filter out empty keywords', async () => {
      const createData = {
        title: 'Test',
        content: 'Content',
        authorId: 'user-1',
        metaKeywords: ['valid', '', '  ', 'another']
      };

      mockPrisma.blog.create.mockResolvedValue(mockBlog);

      await repository.create(createData);

      expect(mockPrisma.blog.create).toHaveBeenCalledWith({
        data: expect.objectContaining({
          metaKeywords: ['valid', 'another']
        }),
        include: expect.any(Object)
      });
    });

    it('should not add tags object when no tagIds provided', async () => {
      const createData = {
        title: 'Test',
        content: 'Content',
        authorId: 'user-1'
      };

      mockPrisma.blog.create.mockResolvedValue(mockBlog);

      await repository.create(createData);

      const callArgs = mockPrisma.blog.create.mock.calls[0][0];
      expect(callArgs.data.tags).toBeUndefined();
    });

    it('should not add tags object when empty tagIds array', async () => {
      const createData = {
        title: 'Test',
        content: 'Content',
        authorId: 'user-1',
        tagIds: []
      };

      mockPrisma.blog.create.mockResolvedValue(mockBlog);

      await repository.create(createData);

      const callArgs = mockPrisma.blog.create.mock.calls[0][0];
      expect(callArgs.data.tags).toBeUndefined();
    });
  });

  describe('findById', () => {
    it('should find blog by ID with default includes', async () => {
      mockPrisma.blog.findUnique.mockResolvedValue(mockBlog);

      const result = await repository.findById('blog-1');

      expect(mockPrisma.blog.findUnique).toHaveBeenCalledWith({
        where: { id: 'blog-1', deletedAt: null },
        include: expect.objectContaining({
          category: true,
          media: true,
          _count: expect.any(Object)
        })
      });

      expect(result).toEqual(mockBlog);
    });

    it('should return null for non-existent blog', async () => {
      mockPrisma.blog.findUnique.mockResolvedValue(null);

      const result = await repository.findById('non-existent');

      expect(result).toBeNull();
    });

    it('should respect custom include options', async () => {
      const customInclude = {
        category: false,
        tags: { include: { tag: true } }
      };

      mockPrisma.blog.findUnique.mockResolvedValue(mockBlog);

      await repository.findById('blog-1', customInclude);

      expect(mockPrisma.blog.findUnique).toHaveBeenCalledWith({
        where: { id: 'blog-1', deletedAt: null },
        include: customInclude
      });
    });
  });

  describe('findBySlug', () => {
    it('should find blog by slug', async () => {
      mockPrisma.blog.findFirst.mockResolvedValue(mockBlog);

      const result = await repository.findBySlug('test-blog');

      expect(mockPrisma.blog.findFirst).toHaveBeenCalledWith({
        where: {
          slug: 'test-blog',
          deletedAt: null
        },
        include: expect.any(Object)
      });

      expect(result).toEqual(mockBlog);
    });

    it('should filter by organizationId when provided', async () => {
      mockPrisma.blog.findFirst.mockResolvedValue(mockBlog);

      await repository.findBySlug('test-blog', 'org-1');

      expect(mockPrisma.blog.findFirst).toHaveBeenCalledWith({
        where: {
          slug: 'test-blog',
          organizationId: 'org-1',
          deletedAt: null
        },
        include: expect.any(Object)
      });
    });

    it('should return null when blog not found', async () => {
      mockPrisma.blog.findFirst.mockResolvedValue(null);

      const result = await repository.findBySlug('non-existent');

      expect(result).toBeNull();
    });
  });

  describe('findMany', () => {
    it('should find blogs with default options', async () => {
      mockPrisma.blog.findMany.mockResolvedValue([mockBlog]);

      const result = await repository.findMany();

      expect(mockPrisma.blog.findMany).toHaveBeenCalledWith({
        where: { deletedAt: null },
        skip: undefined,
        take: undefined,
        orderBy: [{ createdAt: 'desc' }],
        include: expect.any(Object)
      });

      expect(result).toEqual([mockBlog]);
    });

    it('should apply filters correctly', async () => {
      const filters = {
        authorId: 'user-1',
        organizationId: 'org-1',
        categoryId: 'cat-1',
        status: BlogStatus.PUBLISHED,
        visibility: BlogVisibility.PUBLIC,
        isFeatured: true,
        isPinned: false
      };

      mockPrisma.blog.findMany.mockResolvedValue([mockBlog]);

      await repository.findMany(filters);

      expect(mockPrisma.blog.findMany).toHaveBeenCalledWith({
        where: expect.objectContaining({
          authorId: 'user-1',
          organizationId: 'org-1',
          categoryId: 'cat-1',
          status: BlogStatus.PUBLISHED,
          visibility: BlogVisibility.PUBLIC,
          isFeatured: true,
          isPinned: false,
          deletedAt: null
        }),
        skip: undefined,
        take: undefined,
        orderBy: [{ createdAt: 'desc' }],
        include: expect.any(Object)
      });
    });

    it('should apply search filter', async () => {
      mockPrisma.blog.findMany.mockResolvedValue([mockBlog]);

      await repository.findMany({ search: 'test query' });

      expect(mockPrisma.blog.findMany).toHaveBeenCalledWith({
        where: {
          deletedAt: null,
          OR: [
            { title: { contains: 'test query', mode: 'insensitive' } },
            { content: { contains: 'test query', mode: 'insensitive' } },
            { excerpt: { contains: 'test query', mode: 'insensitive' } }
          ]
        },
        skip: undefined,
        take: undefined,
        orderBy: [{ createdAt: 'desc' }],
        include: expect.any(Object)
      });
    });

    it('should apply date range filters', async () => {
      const publishedAfter = new Date('2024-01-01');
      const publishedBefore = new Date('2024-12-31');

      mockPrisma.blog.findMany.mockResolvedValue([mockBlog]);

      await repository.findMany({ publishedAfter, publishedBefore });

      expect(mockPrisma.blog.findMany).toHaveBeenCalledWith({
        where: {
          deletedAt: null,
          publishedAt: {
            gte: publishedAfter,
            lte: publishedBefore
          }
        },
        skip: undefined,
        take: undefined,
        orderBy: [{ createdAt: 'desc' }],
        include: expect.any(Object)
      });
    });

    it('should apply pagination', async () => {
      mockPrisma.blog.findMany.mockResolvedValue([mockBlog]);

      await repository.findMany({}, { skip: 10, take: 20 });

      expect(mockPrisma.blog.findMany).toHaveBeenCalledWith({
        where: { deletedAt: null },
        skip: 10,
        take: 20,
        orderBy: [{ createdAt: 'desc' }],
        include: expect.any(Object)
      });
    });

    it('should apply custom orderBy', async () => {
      const orderBy = [
        { publishedAt: 'desc' as const },
        { title: 'asc' as const }
      ];

      mockPrisma.blog.findMany.mockResolvedValue([mockBlog]);

      await repository.findMany({}, { orderBy });

      expect(mockPrisma.blog.findMany).toHaveBeenCalledWith({
        where: { deletedAt: null },
        skip: undefined,
        take: undefined,
        orderBy,
        include: expect.any(Object)
      });
    });
  });

  describe('count', () => {
    it('should count blogs with default filters', async () => {
      mockPrisma.blog.count.mockResolvedValue(10);

      const result = await repository.count();

      expect(mockPrisma.blog.count).toHaveBeenCalledWith({
        where: { deletedAt: null }
      });

      expect(result).toBe(10);
    });

    it('should count with filters', async () => {
      mockPrisma.blog.count.mockResolvedValue(5);

      const result = await repository.count({
        status: BlogStatus.PUBLISHED,
        authorId: 'user-1'
      });

      expect(mockPrisma.blog.count).toHaveBeenCalledWith({
        where: {
          deletedAt: null,
          status: BlogStatus.PUBLISHED,
          authorId: 'user-1'
        }
      });

      expect(result).toBe(5);
    });
  });

  describe('update', () => {
    it('should update blog successfully', async () => {
      const updateData = {
        title: 'Updated Title',
        content: 'Updated Content',
        status: BlogStatus.PUBLISHED
      };

      mockPrisma.blog.update.mockResolvedValue({ ...mockBlog, ...updateData });

      const result = await repository.update('blog-1', updateData);

      expect(mockPrisma.blog.update).toHaveBeenCalledWith({
        where: { id: 'blog-1' },
        data: expect.objectContaining(updateData),
        include: expect.any(Object)
      });

      expect(result).toBeDefined();
    });

    it('should return null for non-existent blog', async () => {
      const error = new Prisma.PrismaClientKnownRequestError('Not found', { code: 'P2025', clientVersion: '5.0.0' });
      mockPrisma.blog.update.mockRejectedValue(error);

      const result = await repository.update('non-existent', { title: 'Test' });

      expect(result).toBeNull();
    });

    it('should throw other errors', async () => {
      mockPrisma.blog.update.mockRejectedValue(new Error('Database error'));

      await expect(repository.update('blog-1', { title: 'Test' })).rejects.toThrow('Database error');
    });
  });

  describe('delete', () => {
    it('should soft delete blog', async () => {
      mockPrisma.blog.update.mockResolvedValue({ ...mockBlog, deletedAt: new Date() });

      const result = await repository.delete('blog-1');

      expect(mockPrisma.blog.update).toHaveBeenCalledWith({
        where: { id: 'blog-1' },
        data: { deletedAt: expect.any(Date) },
        include: expect.any(Object)
      });

      expect(result).toBeDefined();
    });

    it('should return null for non-existent blog', async () => {
      const error = new Prisma.PrismaClientKnownRequestError('Not found', { code: 'P2025', clientVersion: '5.0.0' });
      mockPrisma.blog.update.mockRejectedValue(error);

      const result = await repository.delete('non-existent');

      expect(result).toBeNull();
    });
  });

  describe('Edge Cases', () => {
    it('should handle undefined filters', async () => {
      mockPrisma.blog.findMany.mockResolvedValue([]);

      await repository.findMany(undefined);

      expect(mockPrisma.blog.findMany).toHaveBeenCalledWith({
        where: { deletedAt: null },
        skip: undefined,
        take: undefined,
        orderBy: [{ createdAt: 'desc' }],
        include: expect.any(Object)
      });
    });

    it('should handle empty object filters', async () => {
      mockPrisma.blog.findMany.mockResolvedValue([]);

      await repository.findMany({});

      expect(mockPrisma.blog.findMany).toHaveBeenCalledWith({
        where: { deletedAt: null },
        skip: undefined,
        take: undefined,
        orderBy: [{ createdAt: 'desc' }],
        include: expect.any(Object)
      });
    });

    it('should handle null values in create data', async () => {
      const createData = {
        title: 'Test',
        content: 'Content',
        authorId: 'user-1',
        excerpt: undefined,
        categoryId: undefined
      };

      mockPrisma.blog.create.mockResolvedValue(mockBlog);

      await repository.create(createData);

      expect(mockPrisma.blog.create).toHaveBeenCalledWith({
        data: expect.objectContaining({
          excerpt: null,
          categoryId: null
        }),
        include: expect.any(Object)
      });
    });
  });
});



