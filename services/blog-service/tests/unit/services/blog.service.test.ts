/**
 * Unit Tests for BlogService
 * 
 * Tests blog CRUD operations, slug generation, status transitions, và business logic
 */

import { BlogService } from '../../../src/services/blog.service';
import BlogRepository from '../../../src/repositories/blog.repository';
import { BlogStatus, BlogVisibility } from '../../../prisma/generated/client';
import { AppError } from '../../../src/utils/AppError';
import { generateBlogData, generatePublishedBlog, generateDraftBlog } from '../../factories/blog.factory';

// Mock dependencies
jest.mock('../../../src/repositories/blog.repository');
jest.mock('../../../src/services/user-service.client');
jest.mock('../../../src/utils/blog.utils', () => {
  const actual = jest.requireActual('../../../src/utils/blog.utils');
  return {
    ...actual,
    generateSlug: jest.fn((title: string) => title.toLowerCase().replace(/\s+/g, '-')),
    validateSlug: jest.fn((slug: string) => /^[a-z0-9-]+$/.test(slug)),
    calculateReadingTime: jest.fn(() => 5)
  };
});

describe('BlogService', () => {
  let blogService: BlogService;
  let mockBlogRepository: jest.Mocked<BlogRepository>;

  beforeEach(() => {
    // Clear all mocks
    jest.clearAllMocks();

    // Create mock repository
    mockBlogRepository = {
      create: jest.fn(),
      findById: jest.fn(),
      findBySlug: jest.fn(),
      findMany: jest.fn(),
      update: jest.fn(),
      delete: jest.fn(),
      count: jest.fn(),
      countByStatus: jest.fn(),
    } as any;

    // Create service instance
    blogService = new BlogService(mockBlogRepository);
  });

  describe('createBlog', () => {
    it('should create blog với valid data', async () => {
      const blogData = generateBlogData({
        title: 'Test Blog',
        content: '<p>Test content</p>'
      });
      const authorId = 'author-123';

      mockBlogRepository.findBySlug.mockResolvedValue(null);
      mockBlogRepository.create.mockResolvedValue({
        id: 'blog-123',
        ...blogData,
        authorId,
        createdAt: new Date(),
        updatedAt: new Date()
      } as any);

      const result = await blogService.createBlog(blogData, authorId);

      expect(result).toBeDefined();
      expect(result.title).toBe('Test Blog');
      expect(mockBlogRepository.create).toHaveBeenCalled();
    });

    it('should throw error if title is missing', async () => {
      const blogData = { content: '<p>Content</p>' } as any;
      const authorId = 'author-123';

      await expect(blogService.createBlog(blogData, authorId))
        .rejects
        .toThrow('Title is required');
    });

    it('should throw error if content is missing', async () => {
      const blogData = { title: 'Test' } as any;
      const authorId = 'author-123';

      await expect(blogService.createBlog(blogData, authorId))
        .rejects
        .toThrow('Content is required');
    });

    it('should auto-generate slug from title', async () => {
      const blogData = {
        title: 'Test Blog Post',
        content: '<p>Content</p>'
      };
      const authorId = 'author-123';

      mockBlogRepository.findBySlug.mockResolvedValue(null);
      mockBlogRepository.create.mockResolvedValue({
        id: 'blog-123',
        slug: 'test-blog-post',
        ...blogData,
        authorId
      } as any);

      await blogService.createBlog(blogData, authorId);

      expect(mockBlogRepository.create).toHaveBeenCalledWith(
        expect.objectContaining({
          slug: 'test-blog-post'
        })
      );
    });

    it('should throw error if slug already exists', async () => {
      const blogData = {
        title: 'Test Blog',
        content: '<p>Content</p>',
        slug: 'test-blog'
      };

      mockBlogRepository.findBySlug.mockResolvedValue({
        id: 'existing-blog',
        slug: 'test-blog'
      } as any);

      await expect(blogService.createBlog(blogData, 'author-123'))
        .rejects
        .toThrow('A blog with this slug already exists');
    });

    it('should calculate reading time automatically', async () => {
      const blogData = {
        title: 'Test',
        content: '<p>' + 'word '.repeat(500) + '</p>'
      };

      mockBlogRepository.findBySlug.mockResolvedValue(null);
      mockBlogRepository.create.mockResolvedValue({
        id: 'blog-123',
        readingTime: 5,
        ...blogData
      } as any);

      await blogService.createBlog(blogData, 'author-123');

      expect(mockBlogRepository.create).toHaveBeenCalledWith(
        expect.objectContaining({
          readingTime: 5
        })
      );
    });

    it('should handle organization context', async () => {
      const blogData = {
        title: 'Org Blog',
        content: '<p>Content</p>',
        organizationId: 'org-123'
      };

      mockBlogRepository.findBySlug.mockResolvedValue(null);
      mockBlogRepository.create.mockResolvedValue({
        id: 'blog-123',
        ...blogData
      } as any);

      await blogService.createBlog(blogData, 'author-123');

      expect(mockBlogRepository.create).toHaveBeenCalledWith(
        expect.objectContaining({
          organizationId: 'org-123'
        })
      );
    });

    it('should set default status to DRAFT', async () => {
      const blogData = {
        title: 'Test',
        content: '<p>Content</p>'
      };

      mockBlogRepository.findBySlug.mockResolvedValue(null);
      mockBlogRepository.create.mockResolvedValue({
        id: 'blog-123',
        status: BlogStatus.DRAFT,
        ...blogData
      } as any);

      await blogService.createBlog(blogData, 'author-123');

      expect(mockBlogRepository.create).toHaveBeenCalledWith(
        expect.objectContaining({
          status: BlogStatus.DRAFT
        })
      );
    });

    it('should validate slug format', async () => {
      const blogData = {
        title: 'Test',
        content: '<p>Content</p>',
        slug: 'Invalid Slug!'
      };

      const validateSlug = require('../../../src/utils/blog.utils').validateSlug;
      validateSlug.mockReturnValue(false);

      await expect(blogService.createBlog(blogData, 'author-123'))
        .rejects
        .toThrow('Invalid slug format');
    });
  });

  describe('getBlogById', () => {
    it('should return blog by ID', async () => {
      const mockBlog = {
        id: 'blog-123',
        title: 'Test Blog',
        slug: 'test-blog',
        content: '<p>Content</p>',
        status: BlogStatus.PUBLISHED
      };

      mockBlogRepository.findById.mockResolvedValue(mockBlog as any);

      const result = await blogService.getBlogById('blog-123');

      expect(result).toEqual(mockBlog);
      expect(mockBlogRepository.findById).toHaveBeenCalledWith('blog-123', undefined);
    });

    it('should throw error if blog not found', async () => {
      mockBlogRepository.findById.mockResolvedValue(null);

      await expect(blogService.getBlogById('non-existent'))
        .rejects
        .toThrow('Blog not found');
    });

    it('should include author info if requested', async () => {
      const mockBlog = {
        id: 'blog-123',
        authorId: 'author-123'
      };

      mockBlogRepository.findById.mockResolvedValue(mockBlog as any);

      await blogService.getBlogById('blog-123', { includeAuthor: true });

      expect(mockBlogRepository.findById).toHaveBeenCalledWith('blog-123', {
        includeAuthor: true
      });
    });
  });

  describe('getBlogBySlug', () => {
    it('should return blog by slug', async () => {
      const mockBlog = {
        id: 'blog-123',
        slug: 'test-blog',
        title: 'Test Blog'
      };

      mockBlogRepository.findBySlug.mockResolvedValue(mockBlog as any);

      const result = await blogService.getBlogBySlug('test-blog');

      expect(result).toEqual(mockBlog);
      expect(mockBlogRepository.findBySlug).toHaveBeenCalledWith('test-blog', undefined);
    });

    it('should throw error if blog not found', async () => {
      mockBlogRepository.findBySlug.mockResolvedValue(null);

      await expect(blogService.getBlogBySlug('non-existent'))
        .rejects
        .toThrow('Blog not found');
    });
  });

  describe('getBlogs', () => {
    it('should return paginated blogs', async () => {
      const mockBlogs = [
        { id: '1', title: 'Blog 1' },
        { id: '2', title: 'Blog 2' }
      ];

      mockBlogRepository.findMany.mockResolvedValue(mockBlogs as any);
      mockBlogRepository.count.mockResolvedValue(10);

      const result = await blogService.getBlogs({
        page: 1,
        limit: 10
      });

      expect(result.data).toEqual(mockBlogs);
      expect(result.meta.total).toBe(10);
      expect(result.meta.page).toBe(1);
      expect(result.meta.totalPages).toBe(1);
    });

    it('should filter by status', async () => {
      mockBlogRepository.findMany.mockResolvedValue([]);
      mockBlogRepository.count.mockResolvedValue(0);

      await blogService.getBlogs({
        status: BlogStatus.PUBLISHED,
        page: 1,
        limit: 10
      });

      expect(mockBlogRepository.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          status: BlogStatus.PUBLISHED
        }),
        expect.any(Object)
      );
    });

    it('should filter by organization', async () => {
      mockBlogRepository.findMany.mockResolvedValue([]);
      mockBlogRepository.count.mockResolvedValue(0);

      await blogService.getBlogs({
        organizationId: 'org-123',
        page: 1,
        limit: 10
      });

      expect(mockBlogRepository.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          organizationId: 'org-123'
        }),
        expect.any(Object)
      );
    });

    it('should handle pagination correctly', async () => {
      mockBlogRepository.findMany.mockResolvedValue([]);
      mockBlogRepository.count.mockResolvedValue(50);

      const result = await blogService.getBlogs({
        page: 2,
        limit: 10
      });

      expect(result.meta.hasNext).toBe(true);
      expect(result.meta.hasPrev).toBe(true);
      expect(result.meta.totalPages).toBe(5);
    });
  });

  describe('updateBlog', () => {
    it('should update blog với valid data', async () => {
      const existingBlog = {
        id: 'blog-123',
        title: 'Old Title',
        slug: 'old-title',
        status: BlogStatus.DRAFT
      };

      const updateData = {
        title: 'New Title',
        content: '<p>New content</p>'
      };

      mockBlogRepository.findById.mockResolvedValue(existingBlog as any);
      mockBlogRepository.findBySlug.mockResolvedValue(null);
      mockBlogRepository.update.mockResolvedValue({
        ...existingBlog,
        ...updateData
      } as any);

      const result = await blogService.updateBlog('blog-123', updateData, 'author-123');

      expect(result.title).toBe('New Title');
      expect(mockBlogRepository.update).toHaveBeenCalled();
    });

    it('should throw error if blog not found', async () => {
      mockBlogRepository.findById.mockResolvedValue(null);

      await expect(blogService.updateBlog('non-existent', {}, 'author-123'))
        .rejects
        .toThrow('Blog not found');
    });

    it('should update slug if title changes', async () => {
      const existingBlog = {
        id: 'blog-123',
        title: 'Old Title',
        slug: 'old-title'
      };

      mockBlogRepository.findById.mockResolvedValue(existingBlog as any);
      mockBlogRepository.findBySlug.mockResolvedValue(null);
      mockBlogRepository.update.mockResolvedValue({
        ...existingBlog,
        title: 'New Title',
        slug: 'new-title'
      } as any);

      await blogService.updateBlog('blog-123', { title: 'New Title' }, 'author-123');

      expect(mockBlogRepository.update).toHaveBeenCalledWith(
        'blog-123',
        expect.objectContaining({
          slug: 'new-title'
        })
      );
    });

    it('should recalculate reading time if content changes', async () => {
      const existingBlog = {
        id: 'blog-123',
        content: '<p>Old content</p>'
      };

      mockBlogRepository.findById.mockResolvedValue(existingBlog as any);
      mockBlogRepository.update.mockResolvedValue(existingBlog as any);

      await blogService.updateBlog('blog-123', { content: '<p>New longer content</p>' }, 'author-123');

      expect(mockBlogRepository.update).toHaveBeenCalledWith(
        'blog-123',
        expect.objectContaining({
          readingTime: expect.any(Number)
        })
      );
    });

    it('should prevent slug conflicts during update', async () => {
      const existingBlog = {
        id: 'blog-123',
        slug: 'old-slug'
      };

      const conflictingBlog = {
        id: 'blog-456',
        slug: 'new-slug'
      };

      mockBlogRepository.findById.mockResolvedValue(existingBlog as any);
      mockBlogRepository.findBySlug.mockResolvedValue(conflictingBlog as any);

      await expect(
        blogService.updateBlog('blog-123', { slug: 'new-slug' }, 'author-123')
      ).rejects.toThrow('A blog with this slug already exists');
    });
  });

  describe('deleteBlog', () => {
    it('should delete blog successfully', async () => {
      const mockBlog = {
        id: 'blog-123',
        title: 'Test Blog'
      };

      mockBlogRepository.findById.mockResolvedValue(mockBlog as any);
      mockBlogRepository.delete.mockResolvedValue(undefined);

      await blogService.deleteBlog('blog-123', 'author-123');

      expect(mockBlogRepository.delete).toHaveBeenCalledWith('blog-123');
    });

    it('should throw error if blog not found', async () => {
      mockBlogRepository.findById.mockResolvedValue(null);

      await expect(blogService.deleteBlog('non-existent', 'author-123'))
        .rejects
        .toThrow('Blog not found');
    });
  });

  describe('publishBlog', () => {
    it('should publish draft blog', async () => {
      const draftBlog = {
        id: 'blog-123',
        status: BlogStatus.DRAFT,
        title: 'Test Blog'
      };

      mockBlogRepository.findById.mockResolvedValue(draftBlog as any);
      mockBlogRepository.update.mockResolvedValue({
        ...draftBlog,
        status: BlogStatus.PUBLISHED,
        publishedAt: new Date()
      } as any);

      const result = await blogService.publishBlog('blog-123', 'author-123');

      expect(result.status).toBe(BlogStatus.PUBLISHED);
      expect(result.publishedAt).toBeDefined();
    });

    it('should throw error if blog not found', async () => {
      mockBlogRepository.findById.mockResolvedValue(null);

      await expect(blogService.publishBlog('non-existent', 'author-123'))
        .rejects
        .toThrow('Blog not found');
    });

    it('should throw error if blog is already published', async () => {
      const publishedBlog = {
        id: 'blog-123',
        status: BlogStatus.PUBLISHED
      };

      mockBlogRepository.findById.mockResolvedValue(publishedBlog as any);

      await expect(blogService.publishBlog('blog-123', 'author-123'))
        .rejects
        .toThrow('Blog is already published');
    });
  });

  describe('unpublishBlog', () => {
    it('should unpublish published blog', async () => {
      const publishedBlog = {
        id: 'blog-123',
        status: BlogStatus.PUBLISHED
      };

      mockBlogRepository.findById.mockResolvedValue(publishedBlog as any);
      mockBlogRepository.update.mockResolvedValue({
        ...publishedBlog,
        status: BlogStatus.DRAFT
      } as any);

      const result = await blogService.unpublishBlog('blog-123', 'author-123');

      expect(result.status).toBe(BlogStatus.DRAFT);
    });
  });

  describe('getBlogStats', () => {
    it('should return blog statistics', async () => {
      mockBlogRepository.count.mockResolvedValue(100);
      mockBlogRepository.countByStatus.mockImplementation((status) => {
        const counts: any = {
          [BlogStatus.PUBLISHED]: 50,
          [BlogStatus.DRAFT]: 30,
          [BlogStatus.PENDING]: 10,
          [BlogStatus.SCHEDULED]: 5,
          [BlogStatus.ARCHIVED]: 5
        };
        return Promise.resolve(counts[status] || 0);
      });

      const stats = await blogService.getBlogStats();

      expect(stats.total).toBe(100);
      expect(stats.published).toBe(50);
      expect(stats.draft).toBe(30);
      expect(stats.pending).toBe(10);
    });
  });

  describe('searchBlogs', () => {
    it('should search blogs by title and content', async () => {
      const searchResults = [
        { id: '1', title: 'JavaScript Tutorial' },
        { id: '2', title: 'Advanced JavaScript' }
      ];

      mockBlogRepository.findMany.mockResolvedValue(searchResults as any);
      mockBlogRepository.count.mockResolvedValue(2);

      const result = await blogService.searchBlogs('javascript', {
        page: 1,
        limit: 10
      });

      expect(result.data).toHaveLength(2);
      expect(mockBlogRepository.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          search: 'javascript'
        }),
        expect.any(Object)
      );
    });
  });

  describe('getFeaturedBlogs', () => {
    it('should return featured blogs', async () => {
      const featuredBlogs = [
        { id: '1', isFeatured: true },
        { id: '2', isFeatured: true }
      ];

      mockBlogRepository.findMany.mockResolvedValue(featuredBlogs as any);

      const result = await blogService.getFeaturedBlogs(5);

      expect(result).toHaveLength(2);
      expect(mockBlogRepository.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          isFeatured: true
        }),
        expect.objectContaining({
          limit: 5
        })
      );
    });
  });

  describe('Edge Cases', () => {
    it('should handle empty title gracefully', async () => {
      await expect(
        blogService.createBlog({ title: '   ', content: '<p>Content</p>' } as any, 'author-123')
      ).rejects.toThrow('Title is required');
    });

    it('should handle very long titles', async () => {
      const longTitle = 'a'.repeat(300);
      const blogData = {
        title: longTitle,
        content: '<p>Content</p>'
      };

      mockBlogRepository.findBySlug.mockResolvedValue(null);
      mockBlogRepository.create.mockResolvedValue({
        id: 'blog-123',
        ...blogData
      } as any);

      await expect(blogService.createBlog(blogData, 'author-123')).resolves.toBeDefined();
    });

    it('should handle special characters in content', async () => {
      const blogData = {
        title: 'Test',
        content: '<script>alert("xss")</script><p>Normal content</p>'
      };

      mockBlogRepository.findBySlug.mockResolvedValue(null);
      mockBlogRepository.create.mockResolvedValue({
        id: 'blog-123',
        ...blogData
      } as any);

      await expect(blogService.createBlog(blogData, 'author-123')).resolves.toBeDefined();
    });
  });
});

