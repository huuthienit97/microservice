import { Request, Response, NextFunction } from 'express';
import { MediaService, AddMediaRequest, UpdateMediaRequest, MediaLibraryFilters } from '../services/media.service';
import { AppError } from '../utils/AppError';
import { MediaType, UsageType } from '../../prisma/generated/client';

interface AuthenticatedRequest extends Request {
  user?: {
    id: string;
    email: string;
    firstName?: string;
    lastName?: string;
    role: string;
    permissions?: {
      level: number;
      roles: string[];
      organizationId?: string;
    };
    organizationId?: string;
  };
}

interface MulterRequest extends AuthenticatedRequest {
  file?: Express.Multer.File;
  files?: Express.Multer.File[] | { [fieldname: string]: Express.Multer.File[] };
}

/**
 * Media Controller for Blog Service
 * Handles media management operations
 */
export class MediaController {
  constructor(private mediaService: MediaService) {}

  /**
   * Upload file and add to blog
   * POST /api/blogs/:blogId/media/upload
   */
  uploadMedia = async (req: MulterRequest, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { blogId } = req.params;
      const { usageType, position, altText, caption, description } = req.body;
      const file = req.file;

      if (!blogId) {
        throw AppError.badRequest('Blog ID is required');
      }

      if (!file) {
        throw AppError.badRequest('File is required');
      }

      if (!usageType || !Object.values(UsageType).includes(usageType)) {
        throw AppError.badRequest('Valid usage type is required');
      }

      const authToken = req.headers.authorization?.replace('Bearer ', '');
      if (!authToken) {
        throw AppError.unauthorized('Authentication token required');
      }

      const mediaData: Omit<AddMediaRequest, 'storageFileId'> = {
        usageType,
        ...(position && { position: parseInt(position) }),
        ...(altText && { altText }),
        ...(caption && { caption }),
        ...(description && { description }),
      };

      const result = await this.mediaService.uploadAndAddToBlog(
        blogId,
        file,
        mediaData,
        req.user!.id,
        authToken,
        req.user?.organizationId
      );

      res.status(201).json({
        success: true,
        data: result,
        message: 'Media uploaded and added to blog successfully',
      });
    } catch (error) {
      next(error);
    }
  };

  /**
   * Add existing storage file to blog
   * POST /api/blogs/:blogId/media
   */
  addMediaToBlog = async (req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { blogId } = req.params;
      const mediaData: AddMediaRequest = req.body;

      if (!blogId) {
        throw AppError.badRequest('Blog ID is required');
      }

      // Validate required fields
      if (!mediaData.storageFileId) {
        throw AppError.badRequest('Storage file ID is required');
      }

      if (!mediaData.usageType || !Object.values(UsageType).includes(mediaData.usageType)) {
        throw AppError.badRequest('Valid usage type is required');
      }

      const authToken = req.headers.authorization?.replace('Bearer ', '');
      if (!authToken) {
        throw AppError.unauthorized('Authentication token required');
      }

      const result = await this.mediaService.addMediaToBlog(
        blogId,
        mediaData,
        req.user!.id,
        authToken,
        req.user?.organizationId
      );

      res.status(201).json({
        success: true,
        data: result,
        message: 'Media added to blog successfully',
      });
    } catch (error) {
      next(error);
    }
  };

  /**
   * Get blog media
   * GET /api/blogs/:blogId/media
   */
  getBlogMedia = async (req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { blogId } = req.params;
      const { 
        mediaType, 
        usageType, 
        isActive, 
        limit, 
        offset, 
        search 
      } = req.query;

      if (!blogId) {
        throw AppError.badRequest('Blog ID is required');
      }

      const authToken = req.headers.authorization?.replace('Bearer ', '');
      if (!authToken) {
        throw AppError.unauthorized('Authentication token required');
      }

      const filters: MediaLibraryFilters = {
        ...(mediaType && Object.values(MediaType).includes(mediaType as MediaType) && {
          mediaType: mediaType as MediaType,
        }),
        ...(usageType && Object.values(UsageType).includes(usageType as UsageType) && {
          usageType: usageType as UsageType,
        }),
        ...(isActive !== undefined && { isActive: isActive === 'true' }),
        ...(limit && { limit: parseInt(limit as string) }),
        ...(offset && { offset: parseInt(offset as string) }),
        ...(search && { search: search as string }),
      };

      const result = await this.mediaService.getBlogMedia(
        blogId,
        filters,
        authToken,
        req.user?.organizationId
      );

      res.json({
        success: true,
        data: result.media,
        meta: {
          total: result.total,
          limit: filters.limit || 50,
          offset: filters.offset || 0,
        },
        message: 'Blog media retrieved successfully',
      });
    } catch (error) {
      next(error);
    }
  };

  /**
   * Update blog media
   * PUT /api/blogs/:blogId/media/:mediaId
   */
  updateBlogMedia = async (req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { blogId, mediaId } = req.params;
      const updateData: UpdateMediaRequest = req.body;

      if (!blogId) {
        throw AppError.badRequest('Blog ID is required');
      }

      if (!mediaId) {
        throw AppError.badRequest('Media ID is required');
      }

      // Validate usage type if provided
      if (updateData.usageType && !Object.values(UsageType).includes(updateData.usageType)) {
        throw AppError.badRequest('Invalid usage type');
      }

      const result = await this.mediaService.updateBlogMedia(
        mediaId,
        updateData,
        req.user!.id,
        req.user?.organizationId
      );

      // Get storage file info
      const authToken = req.headers.authorization?.replace('Bearer ', '');
      if (authToken) {
        try {
          const storageFile = await this.mediaService['storageClient'].getFileInfo(
            result.storageFileId,
            authToken
          );
          (result as any).storageFile = storageFile;
        } catch (error) {
          console.error('Failed to get storage file info:', error);
        }
      }

      res.json({
        success: true,
        data: result,
        message: 'Blog media updated successfully',
      });
    } catch (error) {
      next(error);
    }
  };

  /**
   * Remove media from blog
   * DELETE /api/blogs/:blogId/media/:mediaId
   */
  removeMediaFromBlog = async (req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { blogId, mediaId } = req.params;
      const { deleteFromStorage } = req.query;

      if (!blogId) {
        throw AppError.badRequest('Blog ID is required');
      }

      if (!mediaId) {
        throw AppError.badRequest('Media ID is required');
      }

      const authToken = req.headers.authorization?.replace('Bearer ', '');
      if (!authToken) {
        throw AppError.unauthorized('Authentication token required');
      }

      await this.mediaService.removeMediaFromBlog(
        mediaId,
        req.user!.id,
        deleteFromStorage === 'true',
        authToken,
        req.user?.organizationId
      );

      res.json({
        success: true,
        message: 'Media removed from blog successfully',
      });
    } catch (error) {
      next(error);
    }
  };

  /**
   * Get media library
   * GET /api/media/library
   */
  getMediaLibrary = async (req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { 
        mediaType, 
        limit, 
        offset, 
        search 
      } = req.query;

      const authToken = req.headers.authorization?.replace('Bearer ', '');
      if (!authToken) {
        throw AppError.unauthorized('Authentication token required');
      }

      const filters: MediaLibraryFilters = {
        ...(mediaType && Object.values(MediaType).includes(mediaType as MediaType) && {
          mediaType: mediaType as MediaType,
        }),
        ...(limit && { limit: parseInt(limit as string) }),
        ...(offset && { offset: parseInt(offset as string) }),
        ...(search && { search: search as string }),
      };

      const result = await this.mediaService.getMediaLibrary(
        req.user!.id,
        authToken,
        req.user?.organizationId,
        filters
      );

      res.json({
        success: true,
        data: result.files,
        meta: {
          total: result.total,
          limit: filters.limit || 50,
          offset: filters.offset || 0,
        },
        message: 'Media library retrieved successfully',
      });
    } catch (error) {
      next(error);
    }
  };

  /**
   * Get blog media statistics
   * GET /api/blogs/:blogId/media/stats
   */
  getBlogMediaStats = async (req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { blogId } = req.params;

      if (!blogId) {
        throw AppError.badRequest('Blog ID is required');
      }

      const result = await this.mediaService.getBlogMediaStats(
        blogId,
        req.user?.organizationId
      );

      res.json({
        success: true,
        data: result,
        message: 'Blog media statistics retrieved successfully',
      });
    } catch (error) {
      next(error);
    }
  };

  /**
   * Get supported media types
   * GET /api/media/supported-types
   */
  getSupportedMediaTypes = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const supportedTypes = this.mediaService['storageClient'].getSupportedMediaTypes();

      res.json({
        success: true,
        data: {
          types: supportedTypes,
          maxSize: '50MB',
          contexts: [
            'blog',
            'blog-draft',
            'blog-featured',
            'blog-thumbnail',
          ],
          usageTypes: Object.values(UsageType),
          mediaTypes: Object.values(MediaType),
        },
        message: 'Supported media types retrieved successfully',
      });
    } catch (error) {
      next(error);
    }
  };

  /**
   * Health check for storage service integration
   * GET /api/media/health
   */
  checkStorageHealth = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const isHealthy = await this.mediaService['storageClient'].healthCheck();

      res.json({
        success: true,
        data: {
          storageService: isHealthy ? 'healthy' : 'unhealthy',
          timestamp: new Date().toISOString(),
        },
        message: 'Storage service health check completed',
      });
    } catch (error) {
      next(error);
    }
  };

  /**
   * Bulk operations for media
   * POST /api/blogs/:blogId/media/bulk
   */
  bulkMediaOperations = async (req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { blogId } = req.params;
      const { operation, mediaIds, data } = req.body;

      if (!blogId) {
        throw AppError.badRequest('Blog ID is required');
      }

      if (!operation || !['activate', 'deactivate', 'delete', 'reorder'].includes(operation)) {
        throw AppError.badRequest('Valid operation is required (activate, deactivate, delete, reorder)');
      }

      if (!mediaIds || !Array.isArray(mediaIds) || mediaIds.length === 0) {
        throw AppError.badRequest('Media IDs array is required');
      }

      const authToken = req.headers.authorization?.replace('Bearer ', '');
      if (!authToken) {
        throw AppError.unauthorized('Authentication token required');
      }

      const results = [];

      switch (operation) {
        case 'activate':
        case 'deactivate':
          for (const mediaId of mediaIds) {
            const result = await this.mediaService.updateBlogMedia(
              mediaId,
              { isActive: operation === 'activate' },
              req.user!.id,
              req.user?.organizationId
            );
            results.push(result);
          }
          break;

        case 'delete':
          const deleteFromStorage = data?.deleteFromStorage === true;
          for (const mediaId of mediaIds) {
            await this.mediaService.removeMediaFromBlog(
              mediaId,
              req.user!.id,
              deleteFromStorage,
              authToken,
              req.user?.organizationId
            );
            results.push({ id: mediaId, deleted: true });
          }
          break;

        case 'reorder':
          if (!data?.positions || !Array.isArray(data.positions)) {
            throw AppError.badRequest('Positions array is required for reorder operation');
          }
          
          for (let i = 0; i < mediaIds.length; i++) {
            const mediaId = mediaIds[i];
            const position = data.positions[i];
            
            if (position !== undefined) {
              const result = await this.mediaService.updateBlogMedia(
                mediaId,
                { position },
                req.user!.id,
                req.user?.organizationId
              );
              results.push(result);
            }
          }
          break;
      }

      res.json({
        success: true,
        data: results,
        message: `Bulk ${operation} operation completed successfully`,
      });
    } catch (error) {
      next(error);
    }
  };
}