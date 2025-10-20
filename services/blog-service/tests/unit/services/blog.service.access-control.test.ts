/**
 * Unit Tests - BlogService Access Control
 * 
 * CRITICAL SECURITY TESTS
 * Tests blog access control logic including:
 * - canAccessBlog (read permissions)
 * - canEditBlog (edit permissions)
 * - canPublishBlog (publish permissions)
 * - canDeleteBlog (delete permissions)
 * - canFeatureBlog (feature permissions)
 * - applyAccessControlFilters (filtering logic)
 */

import { BlogService } from '../../../src/services/blog.service';
import BlogRepository from '../../../src/repositories/blog.repository';
import { BlogStatus, BlogVisibility } from '../../../prisma/generated/client';
import { AppError } from '../../../src/utils/AppError';

// Mock repository
jest.mock('../../../src/repositories/blog.repository');

describe('BlogService - Access Control (SECURITY CRITICAL)', () => {
  let blogService: BlogService;
  let mockRepository: jest.Mocked<BlogRepository>;

  beforeEach(() => {
    jest.clearAllMocks();
    
    mockRepository = {
      findById: jest.fn(),
      findBySlug: jest.fn(),
      findMany: jest.fn(),
      count: jest.fn(),
      incrementViewCount: jest.fn()
    } as any;
    
    blogService = new BlogService(mockRepository);
  });

  describe('getBlogById - Access Control', () => {
    const publicPublishedBlog = {
      id: 'blog-1',
      title: 'Public Blog',
      slug: 'public-blog',
      authorId: 'author-123',
      organizationId: null,
      status: BlogStatus.PUBLISHED,
      visibility: BlogVisibility.PUBLIC
    };

    const privateDraftBlog = {
      id: 'blog-2',
      title: 'Private Draft',
      slug: 'private-draft',
      authorId: 'author-123',
      organizationId: null,
      status: BlogStatus.DRAFT,
      visibility: BlogVisibility.PRIVATE
    };

    const organizationBlog = {
      id: 'blog-3',
      title: 'Org Blog',
      slug: 'org-blog',
      authorId: 'author-456',
      organizationId: 'org-123',
      status: BlogStatus.PUBLISHED,
      visibility: BlogVisibility.ORGANIZATION
    };

    describe('Public Published Blogs', () => {
      it('should allow unauthenticated access to public published blogs', async () => {
        mockRepository.findById.mockResolvedValue(publicPublishedBlog as any);

        const result = await blogService.getBlogById('blog-1');

        expect(result).toEqual(publicPublishedBlog);
        expect(mockRepository.findById).toHaveBeenCalledWith('blog-1', undefined);
      });

      it('should allow authenticated users to access public published blogs', async () => {
        mockRepository.findById.mockResolvedValue(publicPublishedBlog as any);

        const result = await blogService.getBlogById('blog-1', 'any-user-id', 'member');

        expect(result).toEqual(publicPublishedBlog);
      });

      it('should increment view count for public published blogs', async () => {
        mockRepository.findById.mockResolvedValue(publicPublishedBlog as any);
        mockRepository.incrementViewCount.mockResolvedValue(undefined);

        await blogService.getBlogBySlug('public-blog');

        expect(mockRepository.incrementViewCount).toHaveBeenCalledWith('blog-1');
      });
    });

    describe('Private/Draft Blogs', () => {
      it('should deny unauthenticated access to private blogs', async () => {
        mockRepository.findById.mockResolvedValue(privateDraftBlog as any);

        await expect(
          blogService.getBlogById('blog-2')
        ).rejects.toThrow('You do not have permission to access this blog');
      });

      it('should allow author to access their own private blog', async () => {
        mockRepository.findById.mockResolvedValue(privateDraftBlog as any);

        const result = await blogService.getBlogById('blog-2', 'author-123', 'member');

        expect(result).toEqual(privateDraftBlog);
      });

      it('should allow Super Admin to access any private blog', async () => {
        mockRepository.findById.mockResolvedValue(privateDraftBlog as any);

        const result = await blogService.getBlogById('blog-2', 'admin-id', 'SUPER_ADMIN');

        expect(result).toEqual(privateDraftBlog);
      });

      it('should deny other users from accessing private blog', async () => {
        mockRepository.findById.mockResolvedValue(privateDraftBlog as any);

        await expect(
          blogService.getBlogById('blog-2', 'other-user-id', 'member')
        ).rejects.toThrow('You do not have permission to access this blog');
      });
    });

    describe('Organization Blogs', () => {
      it('should allow organization members to access org blogs', async () => {
        mockRepository.findById.mockResolvedValue(organizationBlog as any);

        // Placeholder logic - currently allows all authenticated users
        const result = await blogService.getBlogById('blog-3', 'org-member-id', 'member');

        expect(result).toEqual(organizationBlog);
      });

      it('should allow Super Admin to access org blogs', async () => {
        mockRepository.findById.mockResolvedValue(organizationBlog as any);

        const result = await blogService.getBlogById('blog-3', 'admin-id', 'SUPER_ADMIN');

        expect(result).toEqual(organizationBlog);
      });

      it('should allow author to access their org blog', async () => {
        mockRepository.findById.mockResolvedValue(organizationBlog as any);

        const result = await blogService.getBlogById('blog-3', 'author-456', 'member');

        expect(result).toEqual(organizationBlog);
      });
    });

    describe('Not Found Cases', () => {
      it('should return null if blog not found', async () => {
        mockRepository.findById.mockResolvedValue(null);

        const result = await blogService.getBlogById('non-existent');

        expect(result).toBeNull();
      });

      it('should return null via getBlogBySlug if not found', async () => {
        mockRepository.findBySlug.mockResolvedValue(null);

        const result = await blogService.getBlogBySlug('non-existent');

        expect(result).toBeNull();
      });
    });
  });

  describe('updateBlog - Edit Permissions', () => {
    const testBlog = {
      id: 'blog-123',
      title: 'Test Blog',
      authorId: 'author-123',
      organizationId: null,
      status: BlogStatus.DRAFT
    };

    beforeEach(() => {
      mockRepository.findById.mockResolvedValue(testBlog as any);
      mockRepository.update.mockResolvedValue({ ...testBlog, title: 'Updated' } as any);
    });

    it('should allow author to edit their own blog', async () => {
      const result = await blogService.updateBlog(
        'blog-123',
        { title: 'Updated' },
        'author-123',
        'member'
      );

      expect(result).toBeDefined();
      expect(mockRepository.update).toHaveBeenCalled();
    });

    it('should allow Super Admin to edit any blog', async () => {
      const result = await blogService.updateBlog(
        'blog-123',
        { title: 'Updated' },
        'admin-id',
        'SUPER_ADMIN'
      );

      expect(result).toBeDefined();
      expect(mockRepository.update).toHaveBeenCalled();
    });

    it('should normalize "Super Admin" role to SUPER_ADMIN', async () => {
      const result = await blogService.updateBlog(
        'blog-123',
        { title: 'Updated' },
        'admin-id',
        'Super Admin' // Note: space and capitalization
      );

      expect(result).toBeDefined();
      expect(mockRepository.update).toHaveBeenCalled();
    });

    it('should allow Org Admin to edit organization blogs', async () => {
      const orgBlog = {
        ...testBlog,
        organizationId: 'org-123'
      };
      
      mockRepository.findById.mockResolvedValue(orgBlog as any);
      mockRepository.update.mockResolvedValue(orgBlog as any);

      const result = await blogService.updateBlog(
        'blog-123',
        { title: 'Updated' },
        'org-admin-id',
        'ORG_ADMIN'
      );

      expect(result).toBeDefined();
    });

    it('should deny other users from editing blog', async () => {
      await expect(
        blogService.updateBlog(
          'blog-123',
          { title: 'Updated' },
          'other-user-id',
          'member'
        )
      ).rejects.toThrow('You do not have permission to edit this blog');
    });

    it('should throw error if blog not found', async () => {
      mockRepository.findById.mockResolvedValue(null);

      await expect(
        blogService.updateBlog('non-existent', {}, 'user-id', 'member')
      ).rejects.toThrow('Blog not found');
    });
  });

  describe('deleteBlog - Delete Permissions', () => {
    const testBlog = {
      id: 'blog-123',
      authorId: 'author-123',
      organizationId: null
    };

    beforeEach(() => {
      mockRepository.findById.mockResolvedValue(testBlog as any);
      mockRepository.delete.mockResolvedValue(true);
      mockRepository.softDelete = jest.fn().mockResolvedValue(true);
    });

    it('should allow author to delete their own blog', async () => {
      const result = await blogService.deleteBlog('blog-123', 'author-123', 'member');

      expect(result).toBe(true);
      expect(mockRepository.softDelete).toHaveBeenCalledWith('blog-123');
    });

    it('should allow Super Admin to delete any blog', async () => {
      const result = await blogService.deleteBlog('blog-123', 'admin-id', 'SUPER_ADMIN');

      expect(result).toBe(true);
    });

    it('should perform soft delete by default', async () => {
      await blogService.deleteBlog('blog-123', 'author-123', 'member', false);

      expect(mockRepository.softDelete).toHaveBeenCalledWith('blog-123');
      expect(mockRepository.delete).not.toHaveBeenCalled();
    });

    it('should perform permanent delete if requested', async () => {
      await blogService.deleteBlog('blog-123', 'author-123', 'member', true);

      expect(mockRepository.delete).toHaveBeenCalledWith('blog-123');
    });

    it('should deny other users from deleting blog', async () => {
      await expect(
        blogService.deleteBlog('blog-123', 'other-user-id', 'member')
      ).rejects.toThrow('You do not have permission to delete this blog');
    });
  });

  describe('publishBlog - Publish Permissions', () => {
    const draftBlog = {
      id: 'blog-123',
      authorId: 'author-123',
      organizationId: null,
      status: BlogStatus.DRAFT
    };

    beforeEach(() => {
      mockRepository.findById.mockResolvedValue(draftBlog as any);
      mockRepository.publish = jest.fn().mockResolvedValue({
        ...draftBlog,
        status: BlogStatus.PUBLISHED,
        publishedAt: new Date()
      });
    });

    it('should allow author to publish their own blog', async () => {
      const result = await blogService.publishBlog('blog-123', 'author-123', 'member');

      expect(result).toBeDefined();
      expect(mockRepository.publish).toHaveBeenCalledWith('blog-123');
    });

    it('should allow Super Admin to publish any blog', async () => {
      const result = await blogService.publishBlog('blog-123', 'admin-id', 'SUPER_ADMIN');

      expect(result).toBeDefined();
    });

    it('should allow Org Admin to publish organization blog', async () => {
      const orgBlog = { ...draftBlog, organizationId: 'org-123' };
      mockRepository.findById.mockResolvedValue(orgBlog as any);

      const result = await blogService.publishBlog('blog-123', 'org-admin-id', 'ORG_ADMIN');

      expect(result).toBeDefined();
    });

    it('should allow Content Manager to publish organization blog', async () => {
      const orgBlog = { ...draftBlog, organizationId: 'org-123' };
      mockRepository.findById.mockResolvedValue(orgBlog as any);

      const result = await blogService.publishBlog('blog-123', 'manager-id', 'CONTENT_MANAGER');

      expect(result).toBeDefined();
    });

    it('should throw error if blog already published', async () => {
      const publishedBlog = { ...draftBlog, status: BlogStatus.PUBLISHED };
      mockRepository.findById.mockResolvedValue(publishedBlog as any);

      await expect(
        blogService.publishBlog('blog-123', 'author-123', 'member')
      ).rejects.toThrow('Blog is already published');
    });

    it('should throw error if blog not found', async () => {
      mockRepository.findById.mockResolvedValue(null);

      await expect(
        blogService.publishBlog('non-existent', 'user-id', 'member')
      ).rejects.toThrow('Blog not found');
    });

    it('should deny non-author member from publishing', async () => {
      await expect(
        blogService.publishBlog('blog-123', 'other-user-id', 'member')
      ).rejects.toThrow('You do not have permission to publish this blog');
    });
  });

  describe('unpublishBlog - Unpublish Permissions', () => {
    const publishedBlog = {
      id: 'blog-123',
      authorId: 'author-123',
      status: BlogStatus.PUBLISHED
    };

    beforeEach(() => {
      mockRepository.findById.mockResolvedValue(publishedBlog as any);
      mockRepository.unpublish = jest.fn().mockResolvedValue({
        ...publishedBlog,
        status: BlogStatus.DRAFT
      });
    });

    it('should allow author to unpublish their blog', async () => {
      const result = await blogService.unpublishBlog('blog-123', 'author-123', 'member');

      expect(result).toBeDefined();
      expect(mockRepository.unpublish).toHaveBeenCalledWith('blog-123');
    });

    it('should throw error if blog not published', async () => {
      const draftBlog = { ...publishedBlog, status: BlogStatus.DRAFT };
      mockRepository.findById.mockResolvedValue(draftBlog as any);

      await expect(
        blogService.unpublishBlog('blog-123', 'author-123', 'member')
      ).rejects.toThrow('Blog is not published');
    });
  });

  describe('toggleFeatured - Feature Permissions', () => {
    const testBlog = {
      id: 'blog-123',
      isFeatured: false
    };

    beforeEach(() => {
      mockRepository.findById.mockResolvedValue(testBlog as any);
      mockRepository.toggleFeatured = jest.fn().mockResolvedValue({
        ...testBlog,
        isFeatured: true
      });
    });

    it('should allow Super Admin to feature blog', async () => {
      const result = await blogService.toggleFeatured('blog-123', true, 'admin-id', 'SUPER_ADMIN');

      expect(result).toBeDefined();
      expect(mockRepository.toggleFeatured).toHaveBeenCalledWith('blog-123', true);
    });

    it('should allow Org Admin to feature blog', async () => {
      const result = await blogService.toggleFeatured('blog-123', true, 'org-admin-id', 'ORG_ADMIN');

      expect(result).toBeDefined();
    });

    it('should deny author from featuring their own blog', async () => {
      await expect(
        blogService.toggleFeatured('blog-123', true, 'author-id', 'member')
      ).rejects.toThrow('You do not have permission to feature this blog');
    });

    it('should deny Content Manager from featuring blog', async () => {
      await expect(
        blogService.toggleFeatured('blog-123', true, 'manager-id', 'CONTENT_MANAGER')
      ).rejects.toThrow('You do not have permission to feature this blog');
    });
  });

  describe('getBlogs - Access Control Filters', () => {
    beforeEach(() => {
      mockRepository.findMany.mockResolvedValue([]);
      mockRepository.count.mockResolvedValue(0);
    });

    it('should show only PUBLIC + PUBLISHED blogs to unauthenticated users', async () => {
      await blogService.getBlogs({ page: 1, limit: 10 });

      expect(mockRepository.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          visibility: BlogVisibility.PUBLIC,
          status: BlogStatus.PUBLISHED
        }),
        expect.any(Object)
      );
    });

    it('should show all blogs to Super Admin', async () => {
      await blogService.getBlogs(
        { page: 1, limit: 10 },
        'admin-id',
        'SUPER_ADMIN'
      );

      const call = mockRepository.findMany.mock.calls[0];
      const filters = call?.[0];
      
      // Super Admin should not have forced visibility/status filters
      expect(filters).not.toHaveProperty('visibility', BlogVisibility.PUBLIC);
      expect(filters).not.toHaveProperty('status', BlogStatus.PUBLISHED);
    });

    it('should apply default filters for authenticated regular users', async () => {
      await blogService.getBlogs(
        { page: 1, limit: 10 },
        'user-id',
        'member'
      );

      expect(mockRepository.findMany).toHaveBeenCalled();
    });

    it('should preserve explicit filters từ request', async () => {
      await blogService.getBlogs(
        {
          page: 1,
          limit: 10,
          categoryId: 'cat-123',
          isFeatured: true
        },
        'user-id',
        'member'
      );

      expect(mockRepository.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          categoryId: 'cat-123',
          isFeatured: true
        }),
        expect.any(Object)
      );
    });
  });

  describe('Role Normalization Edge Cases', () => {
    const testBlog = {
      id: 'blog-123',
      authorId: 'author-123'
    };

    beforeEach(() => {
      mockRepository.findById.mockResolvedValue(testBlog as any);
      mockRepository.update.mockResolvedValue(testBlog as any);
    });

    it('should handle "SUPER_ADMIN" role string', async () => {
      await expect(
        blogService.updateBlog('blog-123', {}, 'admin-id', 'SUPER_ADMIN')
      ).resolves.toBeDefined();
    });

    it('should handle "Super Admin" role string (with space)', async () => {
      await expect(
        blogService.updateBlog('blog-123', {}, 'admin-id', 'Super Admin')
      ).resolves.toBeDefined();
    });

    it('should handle "ORG_ADMIN" role string', async () => {
      const orgBlog = { ...testBlog, organizationId: 'org-123' };
      mockRepository.findById.mockResolvedValue(orgBlog as any);

      await expect(
        blogService.updateBlog('blog-123', {}, 'org-admin-id', 'ORG_ADMIN')
      ).resolves.toBeDefined();
    });

    it('should handle undefined role gracefully', async () => {
      await expect(
        blogService.updateBlog('blog-123', {}, 'other-user-id', undefined)
      ).rejects.toThrow('You do not have permission to edit this blog');
    });

    it('should handle empty string role', async () => {
      await expect(
        blogService.updateBlog('blog-123', {}, 'other-user-id', '')
      ).rejects.toThrow('You do not have permission to edit this blog');
    });
  });

  describe('scheduleBlog - Schedule Permissions', () => {
    const testBlog = {
      id: 'blog-123',
      authorId: 'author-123',
      status: BlogStatus.DRAFT
    };

    beforeEach(() => {
      mockRepository.findById.mockResolvedValue(testBlog as any);
      mockRepository.schedule = jest.fn().mockResolvedValue({
        ...testBlog,
        status: BlogStatus.SCHEDULED
      });
    });

    it('should allow scheduling for future date', async () => {
      const futureDate = new Date(Date.now() + 24 * 60 * 60 * 1000);

      const result = await blogService.scheduleBlog(
        'blog-123',
        futureDate,
        'author-123',
        'member'
      );

      expect(result).toBeDefined();
      expect(mockRepository.schedule).toHaveBeenCalledWith('blog-123', futureDate);
    });

    it('should throw error for past date', async () => {
      const pastDate = new Date(Date.now() - 24 * 60 * 60 * 1000);

      await expect(
        blogService.scheduleBlog('blog-123', pastDate, 'author-123', 'member')
      ).rejects.toThrow('Scheduled time must be in the future');
    });

    it('should throw error for current time', async () => {
      const now = new Date();

      await expect(
        blogService.scheduleBlog('blog-123', now, 'author-123', 'member')
      ).rejects.toThrow('Scheduled time must be in the future');
    });
  });

  describe('getPublishedBlogs - Public API', () => {
    it('should return only PUBLISHED + PUBLIC blogs', async () => {
      mockRepository.findMany.mockResolvedValue([]);
      mockRepository.count.mockResolvedValue(0);

      await blogService.getPublishedBlogs();

      expect(mockRepository.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          status: BlogStatus.PUBLISHED,
          visibility: BlogVisibility.PUBLIC
        }),
        expect.any(Object)
      );
    });

    it('should not require authentication', async () => {
      mockRepository.findMany.mockResolvedValue([]);
      mockRepository.count.mockResolvedValue(0);

      // Should not throw even without userId
      await expect(blogService.getPublishedBlogs()).resolves.toBeDefined();
    });
  });

  describe('getFeaturedBlogs - Public API', () => {
    it('should return only featured published public blogs', async () => {
      mockRepository.findMany.mockResolvedValue([]);
      mockRepository.count.mockResolvedValue(0);

      await blogService.getFeaturedBlogs();

      expect(mockRepository.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          isFeatured: true,
          status: BlogStatus.PUBLISHED,
          visibility: BlogVisibility.PUBLIC
        }),
        expect.any(Object)
      );
    });
  });

  describe('searchBlogs - Search Validation', () => {
    beforeEach(() => {
      mockRepository.findMany.mockResolvedValue([]);
      mockRepository.count.mockResolvedValue(0);
    });

    it('should throw error if search query is empty', async () => {
      await expect(
        blogService.searchBlogs('', {}, 'user-id', 'member')
      ).rejects.toThrow('Search query is required');
    });

    it('should throw error if search query is whitespace only', async () => {
      await expect(
        blogService.searchBlogs('   ', {}, 'user-id', 'member')
      ).rejects.toThrow('Search query is required');
    });

    it('should trim search query before processing', async () => {
      await blogService.searchBlogs('  javascript  ', {}, 'user-id', 'member');

      expect(mockRepository.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          search: 'javascript'
        }),
        expect.any(Object)
      );
    });

    it('should apply access control to search results', async () => {
      await blogService.searchBlogs('test', {}, undefined, undefined);

      expect(mockRepository.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          search: 'test',
          visibility: BlogVisibility.PUBLIC,
          status: BlogStatus.PUBLISHED
        }),
        expect.any(Object)
      );
    });
  });
});

