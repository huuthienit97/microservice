/**
 * Blog Media Controller
 * Handles HTTP requests for blog media management
 */

import { Request, Response, NextFunction } from 'express';
import { BlogMediaService } from '../services/blog-media.service';
import { AuthenticatedRequest } from '../middleware/auth.middleware';
import { MediaType, UsageType } from '../../prisma/generated/client';

export class BlogMediaController {
  constructor(
    private blogMediaService: BlogMediaService,
    private blogService?: any // Optional blog service for media visibility
  ) {}

  /**
   * Upload media for blog
   */
  uploadMedia = async (req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { blogId } = req.params;
      const { mediaType, usageType, position, altText, caption, title, description } = req.body;
      const userId = req.user!.id;

      if (!blogId) {
        res.status(400).json({
          success: false,
          error: {
            code: 'MISSING_BLOG_ID',
            message: 'Blog ID is required'
          }
        });
        return;
      }

      if (!req.file) {
        res.status(400).json({
          success: false,
          error: {
            code: 'MISSING_FILE',
            message: 'No file uploaded'
          }
        });
        return;
      }

      // Validate media type
      if (!Object.values(MediaType).includes(mediaType)) {
        res.status(400).json({
          success: false,
          error: {
            code: 'INVALID_MEDIA_TYPE',
            message: 'Invalid media type'
          }
        });
        return;
      }

      // Validate usage type
      if (!Object.values(UsageType).includes(usageType)) {
        res.status(400).json({
          success: false,
          error: {
            code: 'INVALID_USAGE_TYPE',
            message: 'Invalid usage type'
          }
        });
        return;
      }

      // Extract JWT token from Authorization header
      const authHeader = req.headers.authorization;
      const userToken = authHeader?.startsWith('Bearer ') ? authHeader.substring(7) : undefined;

      const media = await this.blogMediaService.uploadMedia({
        blogId,
        file: req.file,
        mediaType: mediaType as MediaType,
        usageType: usageType as UsageType,
        position: position ? parseInt(position) : 0,
        altText,
        caption,
        title,
        description,
      }, userId, this.blogService, userToken);

      res.status(201).json({
        success: true,
        data: media,
        message: 'Media uploaded successfully'
      });
    } catch (error) {
      next(error);
    }
  };

  /**
   * Get media for a blog
   */
  getBlogMedia = async (req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { blogId } = req.params;
      const { mediaType, usageType, isActive, isFeatured } = req.query;

      if (!blogId) {
        res.status(400).json({
          success: false,
          error: {
            code: 'MISSING_BLOG_ID',
            message: 'Blog ID is required'
          }
        });
        return;
      }

      const filters: any = {};
      if (mediaType) filters.mediaType = mediaType as MediaType;
      if (usageType) filters.usageType = usageType as UsageType;
      if (isActive !== undefined) filters.isActive = isActive === 'true';
      if (isFeatured !== undefined) filters.isFeatured = isFeatured === 'true';

      const media = await this.blogMediaService.getBlogMedia(blogId, filters);

      res.json({
        success: true,
        data: media,
        message: 'Blog media retrieved successfully'
      });
    } catch (error) {
      next(error);
    }
  };

  /**
   * Get featured image for blog
   */
  getFeaturedImage = async (req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { blogId } = req.params;

      if (!blogId) {
        res.status(400).json({
          success: false,
          error: {
            code: 'MISSING_BLOG_ID',
            message: 'Blog ID is required'
          }
        });
        return;
      }

      const featuredImage = await this.blogMediaService.getFeaturedImage(blogId);

      res.json({
        success: true,
        data: featuredImage,
        message: featuredImage ? 'Featured image retrieved' : 'No featured image found'
      });
    } catch (error) {
      next(error);
    }
  };

  /**
   * Get gallery images for blog
   */
  getGalleryImages = async (req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { blogId } = req.params;

      if (!blogId) {
        res.status(400).json({
          success: false,
          error: {
            code: 'MISSING_BLOG_ID',
            message: 'Blog ID is required'
          }
        });
        return;
      }

      const gallery = await this.blogMediaService.getGalleryImages(blogId);

      res.json({
        success: true,
        data: gallery,
        message: 'Gallery images retrieved successfully'
      });
    } catch (error) {
      next(error);
    }
  };

  /**
   * Get content media for blog
   */
  getContentMedia = async (req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { blogId } = req.params;

      if (!blogId) {
        res.status(400).json({
          success: false,
          error: {
            code: 'MISSING_BLOG_ID',
            message: 'Blog ID is required'
          }
        });
        return;
      }

      const contentMedia = await this.blogMediaService.getContentMedia(blogId);

      res.json({
        success: true,
        data: contentMedia,
        message: 'Content media retrieved successfully'
      });
    } catch (error) {
      next(error);
    }
  };

  /**
   * Update media
   */
  updateMedia = async (req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { mediaId } = req.params;
      const updateData = req.body;

      if (!mediaId) {
        res.status(400).json({
          success: false,
          error: {
            code: 'MISSING_MEDIA_ID',
            message: 'Media ID is required'
          }
        });
        return;
      }

      const media = await this.blogMediaService.updateMedia(mediaId, updateData);

      res.json({
        success: true,
        data: media,
        message: 'Media updated successfully'
      });
    } catch (error) {
      next(error);
    }
  };

  /**
   * Delete media
   */
  deleteMedia = async (req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { mediaId } = req.params;
      const userId = req.user!.id;

      if (!mediaId) {
        res.status(400).json({
          success: false,
          error: {
            code: 'MISSING_MEDIA_ID',
            message: 'Media ID is required'
          }
        });
        return;
      }

      await this.blogMediaService.deleteMedia(mediaId, userId);

      res.json({
        success: true,
        message: 'Media deleted successfully'
      });
    } catch (error) {
      next(error);
    }
  };

  /**
   * Set featured image
   */
  setFeaturedImage = async (req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { blogId, mediaId } = req.params;

      if (!blogId || !mediaId) {
        res.status(400).json({
          success: false,
          error: {
            code: 'MISSING_PARAMETERS',
            message: 'Blog ID and Media ID are required'
          }
        });
        return;
      }

      const media = await this.blogMediaService.setFeaturedImage(blogId, mediaId);

      res.json({
        success: true,
        data: media,
        message: 'Featured image set successfully'
      });
    } catch (error) {
      next(error);
    }
  };

  /**
   * Reorder media
   */
  reorderMedia = async (req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { blogId } = req.params;
      const { mediaIds } = req.body;

      if (!blogId) {
        res.status(400).json({
          success: false,
          error: {
            code: 'MISSING_BLOG_ID',
            message: 'Blog ID is required'
          }
        });
        return;
      }

      if (!Array.isArray(mediaIds)) {
        res.status(400).json({
          success: false,
          error: {
            code: 'INVALID_DATA',
            message: 'mediaIds must be an array'
          }
        });
        return;
      }

      await this.blogMediaService.reorderMedia(blogId, mediaIds);

      res.json({
        success: true,
        message: 'Media reordered successfully'
      });
    } catch (error) {
      next(error);
    }
  };

  /**
   * Get media URL
   */
  getMediaUrl = async (req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { mediaId } = req.params;
      const { size = 'original' } = req.query;

      if (!mediaId) {
        res.status(400).json({
          success: false,
          error: {
            code: 'MISSING_MEDIA_ID',
            message: 'Media ID is required'
          }
        });
        return;
      }

      const url = await this.blogMediaService.getMediaUrl(
        mediaId, 
        size as 'original' | 'large' | 'medium' | 'small' | 'thumbnail'
      );

      if (!url) {
        res.status(404).json({
          success: false,
          error: {
            code: 'MEDIA_NOT_FOUND',
            message: 'Media not found'
          }
        });
        return;
      }

      res.json({
        success: true,
        data: { url },
        message: 'Media URL retrieved successfully'
      });
    } catch (error) {
      next(error);
    }
  };

  /**
   * Upload image for CKEditor
   */
  uploadCKEditorImage = async (req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { blogId } = req.params;
      const userId = req.user!.id;

      if (!blogId) {
        res.status(400).json({
          success: false,
          error: {
            code: 'MISSING_BLOG_ID',
            message: 'Blog ID is required'
          }
        });
        return;
      }

      if (!req.file) {
        res.status(400).json({
          success: false,
          error: {
            code: 'MISSING_FILE',
            message: 'No file uploaded'
          }
        });
        return;
      }

      // Validate file type for images only
      if (!req.file.mimetype.startsWith('image/')) {
        res.status(400).json({
          success: false,
          error: {
            code: 'INVALID_FILE_TYPE',
            message: 'Only image files are allowed for CKEditor'
          }
        });
        return;
      }

      // Extract JWT token from Authorization header
      const authHeader = req.headers.authorization;
      const userToken = authHeader?.startsWith('Bearer ') ? authHeader.substring(7) : undefined;

      const result = await this.blogMediaService.uploadCKEditorImage(blogId!, req.file, userId, this.blogService, userToken);

      // CKEditor expects specific response format
      res.json({
        success: true,
        url: result.url,
        alt: result.alt,
        ...(result.width && { width: result.width }),
        ...(result.height && { height: result.height }),
      });
    } catch (error) {
      // CKEditor error format
      res.status(500).json({
        success: false,
        error: {
          message: error instanceof Error ? error.message : 'Upload failed'
        }
      });
    }
  };

  /**
   * Get media statistics
   */
  getMediaStats = async (req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { blogId } = req.params;

      if (!blogId) {
        res.status(400).json({
          success: false,
          error: {
            code: 'MISSING_BLOG_ID',
            message: 'Blog ID is required'
          }
        });
        return;
      }

      const stats = await this.blogMediaService.getMediaStats(blogId);

      res.json({
        success: true,
        data: stats,
        message: 'Media statistics retrieved successfully'
      });
    } catch (error) {
      next(error);
    }
  };

  /**
   * Upload multiple media files
   */
  uploadMultipleMedia = async (req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { blogId } = req.params;
      const { mediaType = MediaType.IMAGE, usageType = UsageType.GALLERY } = req.body;
      const userId = req.user!.id;

      if (!blogId) {
        res.status(400).json({
          success: false,
          error: {
            code: 'MISSING_BLOG_ID',
            message: 'Blog ID is required'
          }
        });
        return;
      }

      if (!req.files || !Array.isArray(req.files)) {
        res.status(400).json({
          success: false,
          error: {
            code: 'MISSING_FILES',
            message: 'No files uploaded'
          }
        });
        return;
      }

      const uploadPromises = (req.files as Express.Multer.File[]).map((file, index) =>
        this.blogMediaService.uploadMedia({
          blogId: blogId!,
          file,
          mediaType: mediaType as MediaType,
          usageType: usageType as UsageType,
          position: index + 1,
          altText: file.originalname,
        }, userId, this.blogService)
      );

      const results = await Promise.allSettled(uploadPromises);
      
      const successful = results
        .filter((result): result is PromiseFulfilledResult<any> => result.status === 'fulfilled')
        .map(result => result.value);
      
      const failed = results
        .filter((result): result is PromiseRejectedResult => result.status === 'rejected')
        .map(result => result.reason);

      res.status(successful.length > 0 ? 201 : 400).json({
        success: successful.length > 0,
        data: {
          uploaded: successful,
          failed: failed.length,
          total: req.files.length,
        },
        message: `${successful.length}/${req.files.length} files uploaded successfully`
      });
    } catch (error) {
      next(error);
    }
  };

  /**
   * Update media visibility for blog
   */
  updateMediaVisibility = async (req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { blogId } = req.params;
      const userId = req.user!.id;

      if (!blogId) {
        res.status(400).json({
          success: false,
          error: {
            code: 'MISSING_BLOG_ID',
            message: 'Blog ID is required'
          }
        });
        return;
      }

      // Get blog info to determine visibility
      if (!this.blogService) {
        res.status(500).json({
          success: false,
          error: {
            code: 'BLOG_SERVICE_NOT_AVAILABLE',
            message: 'Blog service not available'
          }
        });
        return;
      }

      const blog = await this.blogService.getBlogById(blogId);
      
      if (!blog) {
        res.status(404).json({
          success: false,
          error: {
            code: 'BLOG_NOT_FOUND',
            message: 'Blog not found'
          }
        });
        return;
      }

      // Update media visibility
      await this.blogMediaService.updateMediaVisibilityForBlog(
        blogId,
        blog.status,
        blog.visibility,
        userId
      );

      res.json({
        success: true,
        message: 'Media visibility updated successfully'
      });
    } catch (error) {
      next(error);
    }
  };
}

export default BlogMediaController;