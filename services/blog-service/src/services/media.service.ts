import { PrismaClient, MediaType, UsageType } from '../../prisma/generated/client';
import { StorageServiceClient, StorageFileInfo, UploadContext } from './storage-client.service';
import { AppError } from '../utils/AppError';

/**
 * Add media to blog request
 */
export interface AddMediaRequest {
  storageFileId: string;
  usageType: UsageType;
  position?: number;
  altText?: string;
  caption?: string;
  description?: string;
}

/**
 * Update media request
 */
export interface UpdateMediaRequest {
  usageType?: UsageType;
  position?: number;
  altText?: string;
  caption?: string;
  description?: string;
  isActive?: boolean;
}

/**
 * Media library filters
 */
export interface MediaLibraryFilters {
  blogId?: string;
  mediaType?: MediaType;
  usageType?: UsageType;
  isActive?: boolean;
  limit?: number;
  offset?: number;
  search?: string;
}

/**
 * Blog media with storage info
 */
export interface BlogMediaWithStorage {
  id: string;
  blogId: string;
  storageFileId: string;
  mediaType: MediaType;
  usageType: UsageType;
  position: number;
  altText?: string;
  caption?: string;
  description?: string;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
  storageFile: StorageFileInfo;
}

/**
 * Media Service for Blog Service
 * Handles media management between blog service and storage service
 */
export class MediaService {
  constructor(
    private prisma: PrismaClient,
    private storageClient: StorageServiceClient
  ) {}

  /**
   * Upload file and add to blog
   */
  async uploadAndAddToBlog(
    blogId: string,
    file: Express.Multer.File,
    mediaData: Omit<AddMediaRequest, 'storageFileId'>,
    userId: string,
    authToken: string,
    organizationId?: string
  ): Promise<BlogMediaWithStorage> {
    // Validate file
    const validation = this.storageClient.validateFileForBlog(file);
    if (!validation.valid) {
      throw AppError.badRequest(validation.error!);
    }

    // Validate blog exists and user has access
    await this.validateBlogAccess(blogId, userId, organizationId);

    // Upload to storage service
    const uploadContext: UploadContext = {
      blogId,
      userId,
      context: this.getUploadContext(mediaData.usageType),
      ...(organizationId && { organizationId }),
    };

    const storageFile = await this.storageClient.uploadFile(file, uploadContext, authToken);

    // Add media to blog
    return this.addMediaToBlog(blogId, {
      ...mediaData,
      storageFileId: storageFile.id,
    }, userId, authToken);
  }

  /**
   * Add existing storage file to blog
   */
  async addMediaToBlog(
    blogId: string,
    mediaData: AddMediaRequest,
    userId: string,
    authToken: string,
    organizationId?: string
  ): Promise<BlogMediaWithStorage> {
    // Validate blog exists and user has access
    await this.validateBlogAccess(blogId, userId, organizationId);

    // Get file info from storage service
    const storageFile = await this.storageClient.getFileInfo(mediaData.storageFileId, authToken);

    // Detect media type
    const mediaType = this.detectMediaType(storageFile.mimeType);

    // Get next position if not specified
    const position = mediaData.position ?? await this.getNextPosition(blogId, mediaData.usageType);

    // Create blog media record
    const blogMedia = await this.prisma.blogMedia.create({
      data: {
        blogId,
        storageFileId: mediaData.storageFileId,
        mediaType,
        usageType: mediaData.usageType,
        position,
        altText: mediaData.altText,
        caption: mediaData.caption,
        description: mediaData.description,
        isActive: true,
      },
    });

    return {
      ...blogMedia,
      storageFile,
    };
  }

  /**
   * Get blog media with storage info
   */
  async getBlogMedia(
    blogId: string,
    filters: MediaLibraryFilters = {},
    authToken: string,
    organizationId?: string
  ): Promise<{ media: BlogMediaWithStorage[]; total: number }> {
    // Validate blog access
    await this.validateBlogAccess(blogId, undefined, organizationId, false);

    // Build where clause
    const where: any = {
      blogId,
      ...(filters.mediaType && { mediaType: filters.mediaType }),
      ...(filters.usageType && { usageType: filters.usageType }),
      ...(filters.isActive !== undefined && { isActive: filters.isActive }),
    };

    // Get blog media records
    const [media, total] = await Promise.all([
      this.prisma.blogMedia.findMany({
        where,
        orderBy: [
          { usageType: 'asc' },
          { position: 'asc' },
          { createdAt: 'desc' },
        ],
        skip: filters.offset || 0,
        take: filters.limit || 50,
      }),
      this.prisma.blogMedia.count({ where }),
    ]);

    // Get storage file info for each media
    const mediaWithStorage: BlogMediaWithStorage[] = [];
    
    for (const item of media) {
      try {
        const storageFile = await this.storageClient.getFileInfo(item.storageFileId, authToken);
        mediaWithStorage.push({
          ...item,
          storageFile,
        });
      } catch (error) {
        console.error(`Failed to get storage info for ${item.storageFileId}:`, error);
        // Skip broken media references
      }
    }

    return { media: mediaWithStorage, total };
  }

  /**
   * Update blog media
   */
  async updateBlogMedia(
    mediaId: string,
    updateData: UpdateMediaRequest,
    userId: string,
    organizationId?: string
  ): Promise<BlogMediaWithStorage> {
    // Get existing media
    const existingMedia = await this.prisma.blogMedia.findUnique({
      where: { id: mediaId },
    });

    if (!existingMedia) {
      throw AppError.notFound('Media not found');
    }

    // Validate blog access
    await this.validateBlogAccess(existingMedia.blogId, userId, organizationId);

    // Update position if needed
    if (updateData.position !== undefined && updateData.position !== existingMedia.position) {
      await this.reorderMedia(existingMedia.blogId, existingMedia.usageType, mediaId, updateData.position);
    }

    // Update media record
    const updatedMedia = await this.prisma.blogMedia.update({
      where: { id: mediaId },
      data: {
        ...(updateData.usageType && { usageType: updateData.usageType }),
        ...(updateData.altText !== undefined && { altText: updateData.altText }),
        ...(updateData.caption !== undefined && { caption: updateData.caption }),
        ...(updateData.description !== undefined && { description: updateData.description }),
        ...(updateData.isActive !== undefined && { isActive: updateData.isActive }),
        updatedAt: new Date(),
      },
    });

    // Get storage file info (we don't have authToken here, will need to be handled by caller)
    return {
      ...updatedMedia,
      storageFile: null as any, // Placeholder, caller should fetch storage info
    };
  }

  /**
   * Remove media from blog
   */
  async removeMediaFromBlog(
    mediaId: string,
    userId: string,
    deleteFromStorage: boolean,
    authToken: string,
    organizationId?: string
  ): Promise<void> {
    // Get existing media
    const existingMedia = await this.prisma.blogMedia.findUnique({
      where: { id: mediaId },
    });

    if (!existingMedia) {
      throw AppError.notFound('Media not found');
    }

    // Validate blog access
    await this.validateBlogAccess(existingMedia.blogId, userId, organizationId);

    // Delete from storage service if requested
    if (deleteFromStorage) {
      try {
        await this.storageClient.deleteFile(existingMedia.storageFileId, userId, authToken);
      } catch (error) {
        console.error(`Failed to delete from storage: ${existingMedia.storageFileId}`, error);
        // Continue with blog media deletion even if storage deletion fails
      }
    }

    // Delete blog media record
    await this.prisma.blogMedia.delete({
      where: { id: mediaId },
    });

    // Reorder remaining media
    await this.compactPositions(existingMedia.blogId, existingMedia.usageType);
  }

  /**
   * Get media library for user/organization
   */
  async getMediaLibrary(
    userId: string,
    authToken: string,
    organizationId?: string,
    filters: MediaLibraryFilters = {}
  ): Promise<{ files: StorageFileInfo[]; total: number }> {
    return this.storageClient.getMediaLibrary({
      userId,
      ...(organizationId && { organizationId }),
      context: 'blog',
      ...(filters.mediaType && { mimeType: this.getMediaTypeMimeTypes(filters.mediaType) }),
      limit: filters.limit,
      offset: filters.offset,
      search: filters.search,
    }, authToken);
  }

  /**
   * Get media usage statistics for a blog
   */
  async getBlogMediaStats(blogId: string, organizationId?: string): Promise<{
    total: number;
    byType: Record<MediaType, number>;
    byUsage: Record<UsageType, number>;
    totalSize: number;
  }> {
    // Validate blog access
    await this.validateBlogAccess(blogId, undefined, organizationId, false);

    const stats = await this.prisma.blogMedia.groupBy({
      by: ['mediaType', 'usageType'],
      where: {
        blogId,
        isActive: true,
      },
      _count: {
        id: true,
      },
    });

    const result = {
      total: 0,
      byType: {} as Record<MediaType, number>,
      byUsage: {} as Record<UsageType, number>,
      totalSize: 0,
    };

    stats.forEach((stat: any) => {
      result.total += stat._count.id;
      result.byType[stat.mediaType] = (result.byType[stat.mediaType] || 0) + stat._count.id;
      result.byUsage[stat.usageType] = (result.byUsage[stat.usageType] || 0) + stat._count.id;
    });

    return result;
  }

  // Private helper methods

  private async validateBlogAccess(
    blogId: string,
    userId?: string,
    organizationId?: string,
    requireEdit = true
  ): Promise<void> {
    const blog = await this.prisma.blog.findUnique({
      where: { id: blogId },
      select: {
        id: true,
        authorId: true,
        organizationId: true,
        status: true,
      },
    });

    if (!blog) {
      throw AppError.notFound('Blog not found');
    }

    // Organization-level access check
    if (organizationId && blog.organizationId !== organizationId) {
      throw AppError.forbidden('Blog not accessible from your organization');
    }

    // User-level access check (if userId provided)
    if (userId && requireEdit && blog.authorId !== userId) {
      // TODO: Add RBAC check here to allow managers/admins to edit
      throw AppError.forbidden('You can only edit your own blogs');
    }
  }

  private async getNextPosition(blogId: string, usageType: UsageType): Promise<number> {
    const lastMedia = await this.prisma.blogMedia.findFirst({
      where: {
        blogId,
        usageType,
        isActive: true,
      },
      orderBy: { position: 'desc' },
    });

    return (lastMedia?.position ?? -1) + 1;
  }

  private async reorderMedia(
    blogId: string,
    usageType: UsageType,
    mediaId: string,
    newPosition: number
  ): Promise<void> {
    // Get all media for this blog and usage type
    const allMedia = await this.prisma.blogMedia.findMany({
      where: {
        blogId,
        usageType,
        isActive: true,
      },
      orderBy: { position: 'asc' },
    });

    // Calculate new positions
    const updates: { id: string; position: number }[] = [];
    let position = 0;

    allMedia.forEach((media: any) => {
      if (media.id === mediaId) {
        return; // Skip the item being moved
      }
      
      if (position === newPosition) {
        updates.push({ id: mediaId, position });
        position++;
      }
      
      updates.push({ id: media.id, position });
      position++;
    });

    // If new position is at the end
    if (newPosition >= allMedia.length - 1) {
      updates.push({ id: mediaId, position });
    }

    // Execute updates
    await Promise.all(
      updates.map(update =>
        this.prisma.blogMedia.update({
          where: { id: update.id },
          data: { position: update.position },
        })
      )
    );
  }

  private async compactPositions(blogId: string, usageType: UsageType): Promise<void> {
    const media = await this.prisma.blogMedia.findMany({
      where: {
        blogId,
        usageType,
        isActive: true,
      },
      orderBy: { position: 'asc' },
    });

    await Promise.all(
      media.map((item: any, index: number) =>
        this.prisma.blogMedia.update({
          where: { id: item.id },
          data: { position: index },
        })
      )
    );
  }

  private detectMediaType(mimeType: string): MediaType {
    const type = this.storageClient.detectMediaType(mimeType);
    
    switch (type) {
      case 'image':
        return MediaType.IMAGE;
      case 'video':
        return MediaType.VIDEO;
      case 'audio':
        return MediaType.AUDIO;
      case 'document':
        return MediaType.DOCUMENT;
      default:
        return MediaType.OTHER;
    }
  }

  private getUploadContext(usageType: UsageType): UploadContext['context'] {
    switch (usageType) {
      case UsageType.FEATURED_IMAGE:
        return 'blog-featured';
      case UsageType.THUMBNAIL:
        return 'blog-thumbnail';
      case UsageType.INLINE_CONTENT:
      case UsageType.GALLERY:
      case UsageType.ATTACHMENT:
      default:
        return 'blog';
    }
  }

  private getMediaTypeMimeTypes(mediaType: MediaType): string {
    const supportedTypes = this.storageClient.getSupportedMediaTypes();
    
    switch (mediaType) {
      case MediaType.IMAGE:
        return supportedTypes.image?.join(',') || '';
      case MediaType.VIDEO:
        return supportedTypes.video?.join(',') || '';
      case MediaType.AUDIO:
        return supportedTypes.audio?.join(',') || '';
      case MediaType.DOCUMENT:
        return supportedTypes.document?.join(',') || '';
      default:
        return '';
    }
  }
}