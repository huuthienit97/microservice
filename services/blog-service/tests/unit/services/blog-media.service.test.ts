/**
 * Unit Tests - BlogMediaService
 * 
 * MEDIUM PRIORITY - Media Management
 * Tests media upload, visibility, reordering, và storage integration
 */

import { BlogMediaService } from '../../../src/services/blog-media.service';
import { BlogMediaRepository } from '../../../src/repositories/blog-media.repository';
import { StorageIntegration } from '../../../src/integrations/storage.integration';
import { MediaType, UsageType } from '../../../prisma/generated/client';

// Mock dependencies
jest.mock('../../../src/repositories/blog-media.repository');
jest.mock('../../../src/integrations/storage.integration');

describe('BlogMediaService', () => {
  let service: BlogMediaService;
  let mockRepository: jest.Mocked<BlogMediaRepository>;
  let mockStorage: jest.Mocked<StorageIntegration>;

  const mockFile = {
    originalname: 'test-image.jpg',
    mimetype: 'image/jpeg',
    size: 1024,
    buffer: Buffer.from('test')
  } as Express.Multer.File;

  const mockBlogMedia = {
    id: 'media-1',
    blogId: 'blog-1',
    storageFileId: 'file-1',
    mediaType: MediaType.IMAGE,
    usageType: UsageType.FEATURED,
    position: 1,
    altText: 'Test image',
    caption: 'Test caption',
    title: 'Test title',
    description: 'Test description',
    sizes: null,
    width: null,
    height: null,
    duration: null,
    fileSize: 1024,
    isActive: true,
    isFeatured: false,
    viewCount: 0,
    createdAt: new Date(),
    updatedAt: new Date()
  };

  beforeEach(() => {
    jest.clearAllMocks();

    mockRepository = {
      create: jest.fn(),
      findById: jest.fn(),
      findMany: jest.fn(),
      update: jest.fn(),
      updateMany: jest.fn(),
      delete: jest.fn()
    } as any;

    mockStorage = {
      uploadFile: jest.fn(),
      deleteFile: jest.fn(),
      createPublicShare: jest.fn(),
      setUserToken: jest.fn()
    } as any;

    service = new BlogMediaService(mockRepository, mockStorage);
  });

  describe('uploadMedia', () => {
    const uploadData = {
      blogId: 'blog-1',
      file: mockFile,
      mediaType: MediaType.IMAGE,
      usageType: UsageType.FEATURED,
      position: 1,
      altText: 'Test alt',
      caption: 'Test caption',
      title: 'Test title',
      description: 'Test description'
    };

    it('should upload media successfully', async () => {
      const uploadResult = {
        id: 'file-1',
        originalUrl: 'https://storage.example.com/file-1.jpg',
        thumbnails: {
          large: 'https://storage.example.com/file-1-large.jpg',
          medium: 'https://storage.example.com/file-1-medium.jpg',
          small: 'https://storage.example.com/file-1-small.jpg',
          thumbnail: 'https://storage.example.com/file-1-thumb.jpg'
        }
      };

      mockStorage.uploadFile.mockResolvedValue(uploadResult);
      mockRepository.create.mockResolvedValue(mockBlogMedia);

      const result = await service.uploadMedia(uploadData, 'user-1');

      expect(mockStorage.uploadFile).toHaveBeenCalledWith({
        file: mockFile,
        folderPath: 'blog/blog-1/media/image',
        userId: 'user-1',
        metadata: expect.objectContaining({
          blogId: 'blog-1',
          mediaType: MediaType.IMAGE,
          usageType: UsageType.FEATURED
        }),
        publicShare: true
      });

      expect(mockRepository.create).toHaveBeenCalledWith({
        blogId: 'blog-1',
        storageFileId: 'file-1',
        mediaType: MediaType.IMAGE,
        usageType: UsageType.FEATURED,
        position: 1,
        altText: 'Test alt',
        caption: 'Test caption',
        title: 'Test title',
        description: 'Test description',
        sizes: expect.objectContaining({
          original: uploadResult.originalUrl,
          large: uploadResult.thumbnails.large,
          medium: uploadResult.thumbnails.medium,
          small: uploadResult.thumbnails.small,
          thumbnail: uploadResult.thumbnails.thumbnail
        })
      });

      expect(result).toEqual(mockBlogMedia);
    });

    it('should set user token when provided', async () => {
      mockStorage.uploadFile.mockResolvedValue({ id: 'file-1', originalUrl: 'url' });
      mockRepository.create.mockResolvedValue(mockBlogMedia);

      await service.uploadMedia(uploadData, 'user-1', undefined, 'test-token');

      expect(mockStorage.setUserToken).toHaveBeenCalledWith('test-token');
    });

    it('should handle blog service integration', async () => {
      const mockBlogService = {
        getBlogById: jest.fn().mockResolvedValue({
          id: 'blog-1',
          status: 'PUBLISHED',
          visibility: 'PUBLIC'
        })
      };

      mockStorage.uploadFile.mockResolvedValue({ id: 'file-1', originalUrl: 'url' });
      mockRepository.create.mockResolvedValue(mockBlogMedia);

      await service.uploadMedia(uploadData, 'user-1', mockBlogService);

      expect(mockBlogService.getBlogById).toHaveBeenCalledWith('blog-1');
    });

    it('should handle storage upload errors', async () => {
      mockStorage.uploadFile.mockRejectedValue(new Error('Storage error'));

      await expect(service.uploadMedia(uploadData, 'user-1')).rejects.toThrow('Failed to upload blog media');
    });

    it('should handle null values correctly', async () => {
      const uploadDataWithNulls = {
        ...uploadData,
        altText: undefined,
        caption: undefined,
        title: undefined,
        description: undefined
      };

      mockStorage.uploadFile.mockResolvedValue({ id: 'file-1', originalUrl: 'url' });
      mockRepository.create.mockResolvedValue(mockBlogMedia);

      await service.uploadMedia(uploadDataWithNulls, 'user-1');

      expect(mockRepository.create).toHaveBeenCalledWith(
        expect.objectContaining({
          altText: null,
          caption: null,
          title: null,
          description: null
        })
      );
    });
  });

  describe('getBlogMedia', () => {
    it('should get all media for a blog', async () => {
      mockRepository.findMany.mockResolvedValue([mockBlogMedia]);

      const result = await service.getBlogMedia('blog-1');

      expect(mockRepository.findMany).toHaveBeenCalledWith(
        { blogId: 'blog-1' },
        expect.objectContaining({
          orderBy: expect.arrayContaining([
            { isFeatured: 'desc' },
            { position: 'asc' },
            { createdAt: 'asc' }
          ])
        })
      );

      expect(result).toEqual([mockBlogMedia]);
    });

    it('should filter by media type', async () => {
      mockRepository.findMany.mockResolvedValue([mockBlogMedia]);

      await service.getBlogMedia('blog-1', { mediaType: MediaType.IMAGE });

      expect(mockRepository.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          blogId: 'blog-1',
          mediaType: MediaType.IMAGE
        }),
        expect.any(Object)
      );
    });

    it('should filter by usage type', async () => {
      mockRepository.findMany.mockResolvedValue([mockBlogMedia]);

      await service.getBlogMedia('blog-1', { usageType: UsageType.GALLERY });

      expect(mockRepository.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          blogId: 'blog-1',
          usageType: UsageType.GALLERY
        }),
        expect.any(Object)
      );
    });

    it('should filter by active status', async () => {
      mockRepository.findMany.mockResolvedValue([mockBlogMedia]);

      await service.getBlogMedia('blog-1', { isActive: true });

      expect(mockRepository.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          blogId: 'blog-1',
          isActive: true
        }),
        expect.any(Object)
      );
    });
  });

  describe('getFeaturedImage', () => {
    it('should get featured image', async () => {
      mockRepository.findMany.mockResolvedValue([mockBlogMedia]);

      const result = await service.getFeaturedImage('blog-1');

      expect(mockRepository.findMany).toHaveBeenCalledWith(
        {
          blogId: 'blog-1',
          mediaType: MediaType.IMAGE,
          usageType: UsageType.FEATURED,
          isActive: true
        },
        {
          orderBy: [{ createdAt: 'desc' }],
          take: 1
        }
      );

      expect(result).toEqual(mockBlogMedia);
    });

    it('should return null when no featured image exists', async () => {
      mockRepository.findMany.mockResolvedValue([]);

      const result = await service.getFeaturedImage('blog-1');

      expect(result).toBeNull();
    });
  });

  describe('getGalleryImages', () => {
    it('should get gallery images ordered by position', async () => {
      mockRepository.findMany.mockResolvedValue([mockBlogMedia]);

      const result = await service.getGalleryImages('blog-1');

      expect(mockRepository.findMany).toHaveBeenCalledWith(
        {
          blogId: 'blog-1',
          mediaType: MediaType.IMAGE,
          usageType: UsageType.GALLERY,
          isActive: true
        },
        {
          orderBy: [
            { position: 'asc' },
            { createdAt: 'asc' }
          ]
        }
      );

      expect(result).toEqual([mockBlogMedia]);
    });
  });

  describe('getContentMedia', () => {
    it('should get content media', async () => {
      mockRepository.findMany.mockResolvedValue([mockBlogMedia]);

      const result = await service.getContentMedia('blog-1');

      expect(mockRepository.findMany).toHaveBeenCalledWith(
        {
          blogId: 'blog-1',
          usageType: UsageType.CONTENT,
          isActive: true
        },
        expect.any(Object)
      );

      expect(result).toEqual([mockBlogMedia]);
    });
  });

  describe('updateMedia', () => {
    it('should update media metadata', async () => {
      const updateData = {
        altText: 'New alt text',
        caption: 'New caption',
        position: 2,
        isFeatured: true
      };

      mockRepository.update.mockResolvedValue({ ...mockBlogMedia, ...updateData });

      const result = await service.updateMedia('media-1', updateData);

      expect(mockRepository.update).toHaveBeenCalledWith('media-1', updateData);
      expect(result.altText).toBe('New alt text');
    });
  });

  describe('deleteMedia', () => {
    it('should delete media from storage and database', async () => {
      mockRepository.findById.mockResolvedValue(mockBlogMedia);
      mockStorage.deleteFile.mockResolvedValue(undefined);
      mockRepository.delete.mockResolvedValue(undefined);

      const result = await service.deleteMedia('media-1', 'user-1');

      expect(mockRepository.findById).toHaveBeenCalledWith('media-1');
      expect(mockStorage.deleteFile).toHaveBeenCalledWith('file-1', 'user-1');
      expect(mockRepository.delete).toHaveBeenCalledWith('media-1');
      expect(result).toBe(true);
    });

    it('should throw error when media not found', async () => {
      mockRepository.findById.mockResolvedValue(null);

      await expect(service.deleteMedia('media-1', 'user-1')).rejects.toThrow('Failed to delete blog media');
    });

    it('should handle storage deletion errors', async () => {
      mockRepository.findById.mockResolvedValue(mockBlogMedia);
      mockStorage.deleteFile.mockRejectedValue(new Error('Storage error'));

      await expect(service.deleteMedia('media-1', 'user-1')).rejects.toThrow('Failed to delete blog media');
    });
  });

  describe('setFeaturedImage', () => {
    it('should set media as featured image', async () => {
      mockRepository.updateMany.mockResolvedValue(undefined);
      mockRepository.update.mockResolvedValue({ ...mockBlogMedia, isFeatured: true });

      const result = await service.setFeaturedImage('blog-1', 'media-1');

      expect(mockRepository.updateMany).toHaveBeenCalledWith(
        { blogId: 'blog-1', isFeatured: true },
        { isFeatured: false }
      );

      expect(mockRepository.update).toHaveBeenCalledWith('media-1', {
        isFeatured: true,
        usageType: UsageType.FEATURED
      });

      expect(result.isFeatured).toBe(true);
    });
  });

  describe('reorderMedia', () => {
    it('should reorder media positions', async () => {
      const mediaIds = ['media-1', 'media-2', 'media-3'];
      mockRepository.update.mockResolvedValue(mockBlogMedia);

      const result = await service.reorderMedia('blog-1', mediaIds);

      expect(mockRepository.update).toHaveBeenCalledTimes(3);
      expect(mockRepository.update).toHaveBeenCalledWith('media-1', { position: 1 });
      expect(mockRepository.update).toHaveBeenCalledWith('media-2', { position: 2 });
      expect(mockRepository.update).toHaveBeenCalledWith('media-3', { position: 3 });
      expect(result).toBe(true);
    });

    it('should handle empty array', async () => {
      const result = await service.reorderMedia('blog-1', []);

      expect(mockRepository.update).not.toHaveBeenCalled();
      expect(result).toBe(true);
    });

    it('should handle update errors', async () => {
      mockRepository.update.mockRejectedValue(new Error('Update error'));

      await expect(service.reorderMedia('blog-1', ['media-1'])).rejects.toThrow('Failed to reorder media');
    });
  });

  describe('updateMediaVisibilityForBlog', () => {
    it('should update visibility for published public blog', async () => {
      mockRepository.findMany.mockResolvedValue([mockBlogMedia]);
      mockStorage.createPublicShare.mockResolvedValue(undefined);

      await service.updateMediaVisibilityForBlog('blog-1', 'PUBLISHED', 'PUBLIC', 'user-1');

      expect(mockStorage.createPublicShare).toHaveBeenCalledWith('file-1', 'user-1');
    });

    it('should not create public share for draft blogs', async () => {
      mockRepository.findMany.mockResolvedValue([mockBlogMedia]);

      await service.updateMediaVisibilityForBlog('blog-1', 'DRAFT', 'PRIVATE', 'user-1');

      expect(mockStorage.createPublicShare).not.toHaveBeenCalled();
    });

    it('should handle multiple media files', async () => {
      const multipleMedia = [
        mockBlogMedia,
        { ...mockBlogMedia, id: 'media-2', storageFileId: 'file-2' }
      ];

      mockRepository.findMany.mockResolvedValue(multipleMedia);
      mockStorage.createPublicShare.mockResolvedValue(undefined);

      await service.updateMediaVisibilityForBlog('blog-1', 'PUBLISHED', 'PUBLIC', 'user-1');

      expect(mockStorage.createPublicShare).toHaveBeenCalledTimes(2);
    });

    it('should continue on individual media errors', async () => {
      mockRepository.findMany.mockResolvedValue([mockBlogMedia]);
      mockStorage.createPublicShare.mockRejectedValue(new Error('Storage error'));

      // Should not throw
      await service.updateMediaVisibilityForBlog('blog-1', 'PUBLISHED', 'PUBLIC', 'user-1');

      expect(mockStorage.createPublicShare).toHaveBeenCalled();
    });

    it('should handle getBlogMedia errors', async () => {
      mockRepository.findMany.mockRejectedValue(new Error('Database error'));

      await expect(
        service.updateMediaVisibilityForBlog('blog-1', 'PUBLISHED', 'PUBLIC', 'user-1')
      ).rejects.toThrow('Failed to update media visibility');
    });
  });
});



