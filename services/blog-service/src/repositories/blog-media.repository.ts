/**
 * Blog Media Repository
 * Database operations for blog media management
 */

import { PrismaClient, BlogMedia, MediaType, UsageType, Prisma } from '../../prisma/generated/client';

export interface CreateBlogMediaData {
  blogId: string;
  storageFileId: string;
  mediaType: MediaType;
  usageType: UsageType;
  position: number;
  altText?: string | null;
  caption?: string | null;
  title?: string | null;
  description?: string | null;
  sizes?: any;
  isFeatured?: boolean;
  isActive?: boolean;
}

export interface UpdateBlogMediaData {
  mediaType?: MediaType;
  usageType?: UsageType;
  position?: number;
  altText?: string;
  caption?: string;
  title?: string;
  description?: string;
  sizes?: any;
  isFeatured?: boolean;
  isActive?: boolean;
}

export interface BlogMediaFilters {
  blogId?: string;
  mediaType?: MediaType;
  usageType?: UsageType;
  isFeatured?: boolean;
  isActive?: boolean;
}

export interface BlogMediaQueryOptions {
  skip?: number;
  take?: number;
  orderBy?: Prisma.BlogMediaOrderByWithRelationInput[];
  include?: Prisma.BlogMediaInclude;
}

export class BlogMediaRepository {
  constructor(private prisma: PrismaClient) {}

  /**
   * Create blog media record
   */
  async create(data: CreateBlogMediaData): Promise<BlogMedia> {
    return this.prisma.blogMedia.create({
      data: {
        blogId: data.blogId,
        storageFileId: data.storageFileId,
        mediaType: data.mediaType,
        usageType: data.usageType,
        position: data.position,
        altText: data.altText || null,
        caption: data.caption || null,
        title: data.title || null,
        description: data.description || null,
        sizes: data.sizes || null,
        isFeatured: data.isFeatured || false,
        isActive: data.isActive !== false, // Default to true
      },
      include: {
        blog: {
          select: {
            id: true,
            title: true,
            slug: true,
          }
        }
      }
    });
  }

  /**
   * Find media by ID
   */
  async findById(id: string, include?: Prisma.BlogMediaInclude): Promise<BlogMedia | null> {
    return this.prisma.blogMedia.findUnique({
      where: { id },
      include: include || {
        blog: {
          select: {
            id: true,
            title: true,
            slug: true,
          }
        }
      }
    });
  }

  /**
   * Find media by storage file ID
   */
  async findByStorageFileId(storageFileId: string): Promise<BlogMedia | null> {
    return this.prisma.blogMedia.findFirst({
      where: { storageFileId },
      include: {
        blog: {
          select: {
            id: true,
            title: true,
            slug: true,
          }
        }
      }
    });
  }

  /**
   * Find multiple media with filters
   */
  async findMany(
    filters: BlogMediaFilters = {},
    options: BlogMediaQueryOptions = {}
  ): Promise<BlogMedia[]> {
    const where: Prisma.BlogMediaWhereInput = {};

    // Apply filters
    if (filters.blogId) where.blogId = filters.blogId;
    if (filters.mediaType) where.mediaType = filters.mediaType;
    if (filters.usageType) where.usageType = filters.usageType;
    if (filters.isFeatured !== undefined) where.isFeatured = filters.isFeatured;
    if (filters.isActive !== undefined) where.isActive = filters.isActive;

    const queryOptions: any = {
      where,
      orderBy: options.orderBy || [
        { isFeatured: 'desc' },
        { position: 'asc' },
        { createdAt: 'asc' }
      ],
      include: options.include || {
        blog: {
          select: {
            id: true,
            title: true,
            slug: true,
          }
        }
      }
    };

    // Only add skip/take if they have values
    if (options.skip !== undefined) {
      queryOptions.skip = options.skip;
    }
    if (options.take !== undefined) {
      queryOptions.take = options.take;
    }

    return this.prisma.blogMedia.findMany(queryOptions);
  }

  /**
   * Count media with filters
   */
  async count(filters: BlogMediaFilters = {}): Promise<number> {
    const where: Prisma.BlogMediaWhereInput = {};

    // Apply filters
    if (filters.blogId) where.blogId = filters.blogId;
    if (filters.mediaType) where.mediaType = filters.mediaType;
    if (filters.usageType) where.usageType = filters.usageType;
    if (filters.isFeatured !== undefined) where.isFeatured = filters.isFeatured;
    if (filters.isActive !== undefined) where.isActive = filters.isActive;

    return this.prisma.blogMedia.count({ where });
  }

  /**
   * Update media record
   */
  async update(id: string, data: UpdateBlogMediaData): Promise<BlogMedia> {
    return this.prisma.blogMedia.update({
      where: { id },
      data: {
        ...(data.mediaType && { mediaType: data.mediaType }),
        ...(data.usageType && { usageType: data.usageType }),
        ...(data.position !== undefined && { position: data.position }),
        ...(data.altText !== undefined && { altText: data.altText }),
        ...(data.caption !== undefined && { caption: data.caption }),
        ...(data.title !== undefined && { title: data.title }),
        ...(data.description !== undefined && { description: data.description }),
        ...(data.sizes !== undefined && { sizes: data.sizes }),
        ...(data.isFeatured !== undefined && { isFeatured: data.isFeatured }),
        ...(data.isActive !== undefined && { isActive: data.isActive }),
      },
      include: {
        blog: {
          select: {
            id: true,
            title: true,
            slug: true,
          }
        }
      }
    });
  }

  /**
   * Update multiple media records
   */
  async updateMany(
    filters: BlogMediaFilters,
    data: UpdateBlogMediaData
  ): Promise<{ count: number }> {
    const where: Prisma.BlogMediaWhereInput = {};

    // Apply filters
    if (filters.blogId) where.blogId = filters.blogId;
    if (filters.mediaType) where.mediaType = filters.mediaType;
    if (filters.usageType) where.usageType = filters.usageType;
    if (filters.isFeatured !== undefined) where.isFeatured = filters.isFeatured;
    if (filters.isActive !== undefined) where.isActive = filters.isActive;

    return this.prisma.blogMedia.updateMany({
      where,
      data: {
        ...(data.mediaType && { mediaType: data.mediaType }),
        ...(data.usageType && { usageType: data.usageType }),
        ...(data.position !== undefined && { position: data.position }),
        ...(data.altText !== undefined && { altText: data.altText }),
        ...(data.caption !== undefined && { caption: data.caption }),
        ...(data.title !== undefined && { title: data.title }),
        ...(data.description !== undefined && { description: data.description }),
        ...(data.sizes !== undefined && { sizes: data.sizes }),
        ...(data.isFeatured !== undefined && { isFeatured: data.isFeatured }),
        ...(data.isActive !== undefined && { isActive: data.isActive }),
      }
    });
  }

  /**
   * Delete media record
   */
  async delete(id: string): Promise<BlogMedia> {
    return this.prisma.blogMedia.delete({
      where: { id },
      include: {
        blog: {
          select: {
            id: true,
            title: true,
            slug: true,
          }
        }
      }
    });
  }

  /**
   * Delete multiple media records
   */
  async deleteMany(filters: BlogMediaFilters): Promise<{ count: number }> {
    const where: Prisma.BlogMediaWhereInput = {};

    // Apply filters
    if (filters.blogId) where.blogId = filters.blogId;
    if (filters.mediaType) where.mediaType = filters.mediaType;
    if (filters.usageType) where.usageType = filters.usageType;
    if (filters.isFeatured !== undefined) where.isFeatured = filters.isFeatured;
    if (filters.isActive !== undefined) where.isActive = filters.isActive;

    return this.prisma.blogMedia.deleteMany({ where });
  }

  /**
   * Get featured media for blog
   */
  async getFeaturedMedia(blogId: string, mediaType?: MediaType): Promise<BlogMedia | null> {
    const where: Prisma.BlogMediaWhereInput = {
      blogId,
      isFeatured: true,
      isActive: true,
    };

    if (mediaType) where.mediaType = mediaType;

    return this.prisma.blogMedia.findFirst({
      where,
      orderBy: { createdAt: 'desc' },
      include: {
        blog: {
          select: {
            id: true,
            title: true,
            slug: true,
          }
        }
      }
    });
  }

  /**
   * Get media by usage type
   */
  async getByUsageType(
    blogId: string,
    usageType: UsageType,
    options: BlogMediaQueryOptions = {}
  ): Promise<BlogMedia[]> {
    return this.findMany({
      blogId,
      usageType,
      isActive: true,
    }, options);
  }

  /**
   * Get media gallery for blog
   */
  async getGallery(blogId: string): Promise<BlogMedia[]> {
    return this.findMany({
      blogId,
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
    return this.findMany({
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
   * Update media positions in bulk
   */
  async updatePositions(updates: { id: string; position: number }[]): Promise<boolean> {
    try {
      await this.prisma.$transaction(
        updates.map(({ id, position }) =>
          this.prisma.blogMedia.update({
            where: { id },
            data: { position }
          })
        )
      );
      return true;
    } catch (error) {
      console.error('Error updating media positions:', error);
      throw new Error('Failed to update media positions');
    }
  }

  /**
   * Get media statistics for blog
   */
  async getStats(blogId: string): Promise<{
    total: number;
    byType: Record<MediaType, number>;
    byUsage: Record<UsageType, number>;
    featured: number;
    active: number;
  }> {
    const [total, byType, byUsage, featured, active] = await Promise.all([
      this.count({ blogId }),
      this.prisma.blogMedia.groupBy({
        by: ['mediaType'],
        where: { blogId },
        _count: { id: true }
      }),
      this.prisma.blogMedia.groupBy({
        by: ['usageType'],
        where: { blogId },
        _count: { id: true }
      }),
      this.count({ blogId, isFeatured: true }),
      this.count({ blogId, isActive: true }),
    ]);

    const typeStats = byType.reduce((acc, item) => {
      acc[item.mediaType] = item._count.id;
      return acc;
    }, {} as Record<MediaType, number>);

    const usageStats = byUsage.reduce((acc, item) => {
      acc[item.usageType] = item._count.id;
      return acc;
    }, {} as Record<UsageType, number>);

    return {
      total,
      byType: typeStats,
      byUsage: usageStats,
      featured,
      active,
    };
  }
}

export default BlogMediaRepository;