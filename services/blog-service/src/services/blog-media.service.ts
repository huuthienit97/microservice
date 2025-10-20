/**
 * Blog Media Service
 * Manages media files (images, videos) for blog posts
 * Integrates with Storage Service for file management
 */

import { BlogMediaRepository } from '../repositories/blog-media.repository';
import { StorageIntegration } from '../integrations/storage.integration';
import { BlogMedia, MediaType, UsageType } from '../../prisma/generated/client';

export interface CreateBlogMediaData {
  blogId: string;
  file: Express.Multer.File;
  mediaType: MediaType;
  usageType: UsageType;
  position: number;
  altText?: string | null;
  caption?: string | null;
  title?: string | null;
  description?: string | null;
}

export interface UpdateBlogMediaData {
  position?: number;
  altText?: string;
  caption?: string;
  title?: string;
  description?: string;
  isActive?: boolean;
  isFeatured?: boolean;
}

export interface BlogMediaFilters {
  blogId?: string;
  mediaType?: MediaType;
  usageType?: UsageType;
  isActive?: boolean;
  isFeatured?: boolean;
}

export class BlogMediaService {
  constructor(
    private blogMediaRepository: BlogMediaRepository,
    private storageIntegration: StorageIntegration
  ) {}

  /**
   * Upload and create blog media
   */
  async uploadMedia(data: CreateBlogMediaData, userId: string, blogService?: any, userToken?: string): Promise<BlogMedia> {
    try {
      // Get blog information to determine media visibility
      let blogInfo = null;
      if (blogService) {
        try {
          blogInfo = await blogService.getBlogById(data.blogId);
        } catch (error) {
          console.warn('Could not fetch blog info for media visibility:', error);
        }
      }

      // Determine if media should be public based on blog status and visibility
      const shouldBePublic = this.determineMediaVisibility(blogInfo);
      
      console.log(`Blog media upload - Blog ID: ${data.blogId}, Should be public: ${shouldBePublic}`, {
        blogStatus: blogInfo?.status,
        blogVisibility: blogInfo?.visibility,
        hasBlogInfo: !!blogInfo
      });

      // Create folder structure: blog/[blogId]/media/[mediaType]/
      const folderPath = `blog/${data.blogId}/media/${data.mediaType.toLowerCase()}`;
      
      // Set user token for storage service authentication
      if (userToken) {
        this.storageIntegration.setUserToken(userToken);
      }
      
      // Upload file to storage service with appropriate public share setting
      const uploadResult = await this.storageIntegration.uploadFile({
        file: data.file,
        folderPath,
        userId,
        metadata: {
          blogId: data.blogId,
          mediaType: data.mediaType,
          usageType: data.usageType,
          altText: data.altText,
          caption: data.caption,
          blogStatus: blogInfo?.status,
          blogVisibility: blogInfo?.visibility,
        },
        publicShare: true // Temporarily force all blog media to be public for testing
      });

      // Create blog media record
      const blogMedia = await this.blogMediaRepository.create({
        blogId: data.blogId,
        storageFileId: uploadResult.id,
        mediaType: data.mediaType,
        usageType: data.usageType,
        position: data.position,
        altText: data.altText || null,
        caption: data.caption || null,
        title: data.title || null,
        description: data.description || null,
        // Store responsive image sizes if it's an image
        sizes: uploadResult.thumbnails ? {
          original: uploadResult.originalUrl,
          large: uploadResult.thumbnails.large || uploadResult.originalUrl,
          medium: uploadResult.thumbnails.medium || uploadResult.originalUrl,
          small: uploadResult.thumbnails.small || uploadResult.originalUrl,
          thumbnail: uploadResult.thumbnails.thumbnail || uploadResult.originalUrl,
        } : null,
      });

      console.log(`Blog media created:`, {
        blogMediaId: blogMedia.id,
        storageFileId: blogMedia.storageFileId,
        blogId: blogMedia.blogId,
        mediaType: blogMedia.mediaType
      });

      return blogMedia;
    } catch (error) {
      console.error('Error uploading blog media:', error);
      throw new Error('Failed to upload blog media');
    }
  }

  /**
   * Update media visibility based on blog status changes
   */
  async updateMediaVisibilityForBlog(blogId: string, blogStatus: string, blogVisibility: string, userId: string): Promise<void> {
    try {
      // Get all media for the blog
      const blogMedia = await this.getBlogMedia(blogId);
      
      // Determine if media should be public
      const shouldBePublic = this.determineMediaVisibility({ status: blogStatus, visibility: blogVisibility });

      // Update visibility for each media file in storage service
      for (const media of blogMedia) {
        try {
          if (shouldBePublic) {
            // Create public share if blog is now public and published
            await this.storageIntegration.createPublicShare(media.storageFileId, userId);
          }
          // Note: We don't remove public shares when blog becomes private
          // This is to maintain existing shared links until they expire
        } catch (error) {
          console.error(`Failed to update media visibility for ${media.id}:`, error);
        }
      }
    } catch (error) {
      console.error('Error updating media visibility for blog:', error);
      throw new Error('Failed to update media visibility');
    }
  }

  /**
   * Get media for a specific blog
   */
  async getBlogMedia(blogId: string, filters: Omit<BlogMediaFilters, 'blogId'> = {}): Promise<BlogMedia[]> {
    return this.blogMediaRepository.findMany({
      ...filters,
      blogId,
    }, {
      orderBy: [
        { isFeatured: 'desc' },
        { position: 'asc' },
        { createdAt: 'asc' }
      ]
    });
  }

  /**
   * Get featured image for blog
   */
  async getFeaturedImage(blogId: string): Promise<BlogMedia | null> {
    const media = await this.blogMediaRepository.findMany({
      blogId,
      mediaType: MediaType.IMAGE,
      usageType: UsageType.FEATURED,
      isActive: true,
    }, {
      orderBy: [{ createdAt: 'desc' }],
      take: 1
    });

    return media[0] || null;
  }

  /**
   * Get gallery images for blog
   */
  async getGalleryImages(blogId: string): Promise<BlogMedia[]> {
    return this.blogMediaRepository.findMany({
      blogId,
      mediaType: MediaType.IMAGE,
      usageType: UsageType.GALLERY,
      isActive: true,
    }, {
      orderBy: [
        { position: 'asc' },
        { createdAt: 'asc' }
      ]
    });
  }

  /**
   * Get content media (embedded in blog content)
   */
  async getContentMedia(blogId: string): Promise<BlogMedia[]> {
    return this.blogMediaRepository.findMany({
      blogId,
      usageType: UsageType.CONTENT,
      isActive: true,
    }, {
      orderBy: [
        { position: 'asc' },
        { createdAt: 'asc' }
      ]
    });
  }

  /**
   * Update blog media
   */
  async updateMedia(id: string, data: UpdateBlogMediaData): Promise<BlogMedia> {
    return this.blogMediaRepository.update(id, data);
  }

  /**
   * Delete blog media
   */
  async deleteMedia(id: string, userId: string): Promise<boolean> {
    try {
      // Get media record first
      const media = await this.blogMediaRepository.findById(id);
      if (!media) {
        throw new Error('Media not found');
      }

      // Delete file from storage service
      await this.storageIntegration.deleteFile(media.storageFileId, userId);

      // Delete media record
      await this.blogMediaRepository.delete(id);

      return true;
    } catch (error) {
      console.error('Error deleting blog media:', error);
      throw new Error('Failed to delete blog media');
    }
  }

  /**
   * Set featured image for blog
   */
  async setFeaturedImage(blogId: string, mediaId: string): Promise<BlogMedia> {
    // Remove featured flag from other media
    await this.blogMediaRepository.updateMany(
      { blogId, isFeatured: true },
      { isFeatured: false }
    );

    // Set this media as featured
    return this.blogMediaRepository.update(mediaId, {
      isFeatured: true,
      usageType: UsageType.FEATURED,
    });
  }

  /**
   * Reorder media positions
   */
  async reorderMedia(blogId: string, mediaIds: string[]): Promise<boolean> {
    try {
      // Update positions for each media
      for (let i = 0; i < mediaIds.length; i++) {
        const mediaId = mediaIds[i];
        if (mediaId) {
          await this.blogMediaRepository.update(mediaId, {
            position: i + 1,
          });
        }
      }

      return true;
    } catch (error) {
      console.error('Error reordering media:', error);
      throw new Error('Failed to reorder media');
    }
  }

  /**
   * Determine if media should be public based on blog status and visibility
   */
  private determineMediaVisibility(blogInfo?: any): boolean {
    try {
      // If no blog info, default to false (private)
      if (!blogInfo) {
        console.log('No blog info available, defaulting to private media');
        return false;
      }

      // Check blog status - published blogs should have public media
      if (blogInfo.status === 'PUBLISHED' || blogInfo.status === 'published') {
        console.log('Blog is published, making media public');
        return true;
      }

      // Check blog visibility - public blogs should have public media
      if (blogInfo.visibility === 'PUBLIC' || blogInfo.visibility === 'public') {
        console.log('Blog is public, making media public');
        return true;
      }

      // For draft or private blogs, media should be private
      console.log(`Blog status: ${blogInfo.status}, visibility: ${blogInfo.visibility}, making media private`);
      return false;
    } catch (error) {
      console.error('Error determining media visibility:', error);
      // Default to private on error
      return false;
    }
  }

  /**
   * Get media URL with responsive sizes
   */
  async getMediaUrl(mediaId: string, size: 'original' | 'large' | 'medium' | 'small' | 'thumbnail' = 'original'): Promise<string | null> {
    const media = await this.blogMediaRepository.findById(mediaId);
    if (!media) {
      return null;
    }

    // Always prefer preview URL first (now uses public shares instead of signed URLs)
    const previewUrl = await this.storageIntegration.getPreviewUrl(media.storageFileId, size);

    // Return preview URL if it's a public share URL (not a signed URL)
    if (previewUrl && !previewUrl.includes('OSSAccessKeyId') && !previewUrl.includes('/api/files/')) {
      return previewUrl;
    }

    // Fallback to stored sizes in database (for backward compatibility)
    if (media.sizes && typeof media.sizes === 'object' && !Array.isArray(media.sizes)) {
      const sizesObj = media.sizes as Record<string, string>;
      if (sizesObj[size]) {
        return sizesObj[size];
      }
    }

    // Final fallback to preview URL (even if it's signed)
    return previewUrl;
  }

  /**
   * Process CKEditor image upload
   */
  async uploadCKEditorImage(blogId: string, file: Express.Multer.File, userId: string, blogService?: any, userToken?: string): Promise<{
    url: string;
    alt?: string;
    width?: number;
    height?: number;
  }> {
    try {
      // Upload image with CONTENT usage type for CKEditor
      const mediaResult = await this.uploadMedia({
        blogId,
        file,
        mediaType: MediaType.IMAGE,
        usageType: UsageType.CONTENT,
        position: 0,
        altText: file.originalname,
      }, userId, blogService, userToken);

      // Get the medium size URL for CKEditor
      const imageUrl = await this.getMediaUrl(mediaResult.id, 'medium');

      return {
        url: imageUrl || '',
        alt: mediaResult.altText || file.originalname,
        // Add width/height if available from storage metadata
      };
    } catch (error) {
      console.error('Error uploading CKEditor image:', error);
      throw new Error('Failed to upload image for CKEditor');
    }
  }

  /**
   * Get media statistics for blog
   */
  async getMediaStats(blogId: string): Promise<{
    totalMedia: number;
    imageCount: number;
    videoCount: number;
    audioCount: number;
    documentCount: number;
    totalSize: number;
  }> {
    const media = await this.getBlogMedia(blogId);
    
    const stats = {
      totalMedia: media.length,
      imageCount: media.filter(m => m.mediaType === MediaType.IMAGE).length,
      videoCount: media.filter(m => m.mediaType === MediaType.VIDEO).length,
      audioCount: media.filter(m => m.mediaType === MediaType.AUDIO).length,
      documentCount: media.filter(m => m.mediaType === MediaType.DOCUMENT).length,
      totalSize: 0, // Will be calculated from storage service
    };

    return stats;
  }
}

export default BlogMediaService;