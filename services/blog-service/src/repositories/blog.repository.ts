import { PrismaClient, Blog, BlogStatus, BlogVisibility, Prisma } from '../../prisma/generated/client';
import { generateSlug, calculateReadingTime } from '../utils/blog.utils';

// Repository interfaces
export interface CreateBlogData {
  title: string;
  slug?: string;
  content: string;
  excerpt?: string;
  featuredImageId?: string;
  authorId: string;
  organizationId?: string;
  categoryId?: string;
  status?: BlogStatus;
  visibility?: BlogVisibility;
  metaTitle?: string;
  metaDescription?: string;
  metaKeywords?: string[];
  canonicalUrl?: string;
  readingTime?: number;
  isFeatured?: boolean;
  isPinned?: boolean;
  publishedAt?: Date;
  scheduledAt?: string | Date;
  tagIds?: string[];
}

export interface UpdateBlogData {
  title?: string;
  slug?: string;
  content?: string;
  excerpt?: string;
  featuredImageId?: string;
  categoryId?: string;
  status?: BlogStatus;
  visibility?: BlogVisibility;
  metaTitle?: string;
  metaDescription?: string;
  metaKeywords?: string[];
  canonicalUrl?: string;
  readingTime?: number;
  isFeatured?: boolean;
  isPinned?: boolean;
  publishedAt?: Date;
  scheduledAt?: Date;
}

export interface BlogFilters {
  authorId?: string;
  organizationId?: string;
  categoryId?: string;
  status?: BlogStatus;
  visibility?: BlogVisibility;
  isFeatured?: boolean;
  isPinned?: boolean;
  search?: string;
  publishedAfter?: Date;
  publishedBefore?: Date;
}

export interface BlogQueryOptions {
  skip?: number;
  take?: number;
  orderBy?: Prisma.BlogOrderByWithRelationInput[];
  include?: Prisma.BlogInclude;
}

export class BlogRepository {
  constructor(private prisma: PrismaClient) {}

  /**
   * Create a new blog post
   */
  async create(data: CreateBlogData): Promise<Blog> {
    // Handle scheduledAt - convert empty string to null
    let scheduledAt: Date | null = null;
    if (data.scheduledAt) {
      if (typeof data.scheduledAt === 'string') {
        if (data.scheduledAt.trim() !== '') {
          scheduledAt = new Date(data.scheduledAt);
        }
      } else if (data.scheduledAt instanceof Date) {
        scheduledAt = data.scheduledAt;
      }
    }

    // Handle canonicalUrl - convert empty string to null  
    const canonicalUrl = data.canonicalUrl && data.canonicalUrl.trim() !== '' 
      ? data.canonicalUrl 
      : null;

    // Filter out empty keywords
    const metaKeywords = data.metaKeywords?.filter(keyword => keyword.trim() !== '') || [];

    // Generate slug from title
    const slug = generateSlug(data.title);

    // Calculate reading time
    const readingTime = calculateReadingTime(data.content);

    const blogData = {
      title: data.title,
      slug,
      content: data.content,
      excerpt: data.excerpt || null,
      categoryId: data.categoryId || null,
      status: data.status || BlogStatus.DRAFT,
      visibility: data.visibility || BlogVisibility.PRIVATE,
      metaTitle: data.metaTitle || null,
      metaDescription: data.metaDescription || null,
      metaKeywords,
      canonicalUrl,
      isFeatured: data.isFeatured || false,
      isPinned: data.isPinned || false,
      scheduledAt,
      readingTime,
      authorId: data.authorId,
    };

    return this.prisma.blog.create({
      data: {
        ...blogData,
        // Create blog-tag relationships if tags provided
        ...(data.tagIds && data.tagIds.length > 0 ? {
          tags: {
            create: data.tagIds.map((tagId: string) => ({
              tagId
            }))
          }
        } : {}),
      },
      include: {
        category: true,
        tags: {
          include: {
            tag: true
          }
        },
        media: true,
        _count: {
          select: {
            comments: true,
            likes: true,
            views: true
          }
        }
      }
    });
  }

  /**
   * Find blog by ID
   */
  async findById(id: string, include?: Prisma.BlogInclude): Promise<Blog | null> {
    return this.prisma.blog.findUnique({
      where: { id },
      include: include || {
        category: true,
        tags: {
          include: {
            tag: true
          }
        },
        media: true,
        _count: {
          select: {
            comments: true,
            likes: true,
            views: true
          }
        }
      }
    });
  }

  /**
   * Find blog by slug
   */
  async findBySlug(slug: string, include?: Prisma.BlogInclude): Promise<Blog | null> {
    return this.prisma.blog.findUnique({
      where: { slug },
      include: include || {
        category: true,
        tags: {
          include: {
            tag: true
          }
        },
        media: true,
        _count: {
          select: {
            comments: true,
            likes: true,
            views: true
          }
        }
      }
    });
  }

  /**
   * Find many blogs with filters and pagination
   */
  async findMany(
    filters: BlogFilters = {},
    options: BlogQueryOptions = {}
  ): Promise<Blog[]> {
    const where: Prisma.BlogWhereInput = {
      deletedAt: null, // Exclude soft-deleted blogs
      ...(filters.authorId && { authorId: filters.authorId }),
      ...(filters.organizationId && { organizationId: filters.organizationId }),
      ...(filters.categoryId && { categoryId: filters.categoryId }),
      ...(filters.status && { status: filters.status }),
      ...(filters.visibility && { visibility: filters.visibility }),
      ...(filters.isFeatured !== undefined && { isFeatured: filters.isFeatured }),
      ...(filters.isPinned !== undefined && { isPinned: filters.isPinned }),
      ...(filters.publishedAfter && { publishedAt: { gte: filters.publishedAfter } }),
      ...(filters.publishedBefore && { publishedAt: { lte: filters.publishedBefore } }),
      ...(filters.search && {
        OR: [
          { title: { contains: filters.search, mode: 'insensitive' } },
          { content: { contains: filters.search, mode: 'insensitive' } },
          { excerpt: { contains: filters.search, mode: 'insensitive' } },
          { metaKeywords: { has: filters.search } }
        ]
      })
    };

    return this.prisma.blog.findMany({
      where,
      ...(options.skip !== undefined && { skip: options.skip }),
      ...(options.take !== undefined && { take: options.take }),
      orderBy: options.orderBy || [
        { isPinned: 'desc' },
        { isFeatured: 'desc' },
        { publishedAt: 'desc' },
        { createdAt: 'desc' }
      ],
      include: options.include || {
        category: true,
        tags: {
          include: {
            tag: true
          }
        },
        media: true,
        _count: {
          select: {
            comments: true,
            likes: true,
            views: true
          }
        }
      }
    });
  }

  /**
   * Count blogs with filters
   */
  async count(filters: BlogFilters = {}): Promise<number> {
    const where: Prisma.BlogWhereInput = {
      deletedAt: null,
      ...(filters.authorId && { authorId: filters.authorId }),
      ...(filters.organizationId && { organizationId: filters.organizationId }),
      ...(filters.categoryId && { categoryId: filters.categoryId }),
      ...(filters.status && { status: filters.status }),
      ...(filters.visibility && { visibility: filters.visibility }),
      ...(filters.isFeatured !== undefined && { isFeatured: filters.isFeatured }),
      ...(filters.isPinned !== undefined && { isPinned: filters.isPinned }),
      ...(filters.search && {
        OR: [
          { title: { contains: filters.search, mode: 'insensitive' } },
          { content: { contains: filters.search, mode: 'insensitive' } },
          { excerpt: { contains: filters.search, mode: 'insensitive' } }
        ]
      })
    };

    return this.prisma.blog.count({ where });
  }

  /**
   * Update blog by ID
   */
  async update(id: string, data: UpdateBlogData): Promise<Blog | null> {
    try {
      // Sanitize incoming update data to avoid invalid values
      const sanitized: UpdateBlogData = {
        ...data,
        // Normalize empty-string fields to null for optional columns
        ...(data.excerpt !== undefined && { excerpt: data.excerpt?.trim() === '' ? null as any : data.excerpt }),
        ...(data.categoryId !== undefined && { categoryId: data.categoryId && data.categoryId.trim() !== '' ? data.categoryId : (null as any) }),
        ...(data.featuredImageId !== undefined && { featuredImageId: data.featuredImageId && data.featuredImageId.trim() !== '' ? data.featuredImageId : (null as any) }),
        ...(data.metaTitle !== undefined && { metaTitle: data.metaTitle?.trim() === '' ? null as any : data.metaTitle }),
        ...(data.metaDescription !== undefined && { metaDescription: data.metaDescription?.trim() === '' ? null as any : data.metaDescription }),
        ...(data.canonicalUrl !== undefined && { canonicalUrl: data.canonicalUrl && data.canonicalUrl.trim() !== '' ? data.canonicalUrl : (null as any) }),
        // Filter out empty keywords
        ...(data.metaKeywords !== undefined && { metaKeywords: (data.metaKeywords || []).filter(k => (k || '').trim() !== '') }),
        // Parse scheduledAt if provided as string
        ...(data.scheduledAt !== undefined && ((): Partial<UpdateBlogData> => {
          if (!data.scheduledAt) return {};
          if (data.scheduledAt instanceof Date) return { scheduledAt: data.scheduledAt };
          const parsed = new Date(data.scheduledAt as unknown as string);
          return isNaN(parsed.getTime()) ? {} : { scheduledAt: parsed };
        })()),
      };

      return await this.prisma.blog.update({
        where: { id },
        data: {
          ...sanitized,
          ...(sanitized.metaKeywords && { metaKeywords: sanitized.metaKeywords }),
        },
        include: {
          category: true,
          tags: {
            include: {
              tag: true
            }
          },
          media: true,
          _count: {
            select: {
              comments: true,
              likes: true,
              views: true
            }
          }
        }
      });
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2025') {
        return null; // Blog not found
      }
      throw error;
    }
  }

  /**
   * Soft delete blog (set deletedAt)
   */
  async softDelete(id: string): Promise<Blog | null> {
    try {
      return await this.prisma.blog.update({
        where: { id },
        data: { deletedAt: new Date() }
      });
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2025') {
        return null; // Blog not found
      }
      throw error;
    }
  }

  /**
   * Hard delete blog (permanent)
   */
  async delete(id: string): Promise<Blog | null> {
    try {
      return await this.prisma.blog.delete({
        where: { id }
      });
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2025') {
        return null; // Blog not found
      }
      throw error;
    }
  }

  /**
   * Publish blog (set status to PUBLISHED and publishedAt)
   */
  async publish(id: string): Promise<Blog | null> {
    return this.update(id, {
      status: BlogStatus.PUBLISHED,
      publishedAt: new Date()
    });
  }

  /**
   * Unpublish blog (set status to DRAFT)
   */
  async unpublish(id: string): Promise<Blog | null> {
    try {
      return await this.prisma.blog.update({
        where: { id },
        data: {
          status: BlogStatus.DRAFT,
          publishedAt: null
        },
        include: {
          category: true,
          tags: {
            include: {
              tag: true
            }
          },
          media: true,
          _count: {
            select: {
              comments: true,
              likes: true,
              views: true
            }
          }
        }
      });
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2025') {
        return null; // Blog not found
      }
      throw error;
    }
  }

  /**
   * Schedule blog for publishing
   */
  async schedule(id: string, scheduledAt: Date): Promise<Blog | null> {
    return this.update(id, {
      status: BlogStatus.SCHEDULED,
      scheduledAt
    });
  }

  /**
   * Feature/unfeature blog
   */
  async toggleFeatured(id: string, isFeatured: boolean): Promise<Blog | null> {
    return this.update(id, { isFeatured });
  }

  /**
   * Pin/unpin blog
   */
  async togglePinned(id: string, isPinned: boolean): Promise<Blog | null> {
    return this.update(id, { isPinned });
  }

  /**
   * Increment view count
   */
  async incrementViewCount(id: string): Promise<Blog | null> {
    try {
      return await this.prisma.blog.update({
        where: { id },
        data: {
          viewCount: {
            increment: 1
          }
        }
      });
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2025') {
        return null;
      }
      throw error;
    }
  }

  /**
   * Get published blogs only
   */
  async getPublished(
    filters: Omit<BlogFilters, 'status'> = {},
    options: BlogQueryOptions = {}
  ): Promise<Blog[]> {
    return this.findMany(
      { ...filters, status: BlogStatus.PUBLISHED },
      options
    );
  }

  /**
   * Get featured blogs
   */
  async getFeatured(
    filters: Omit<BlogFilters, 'isFeatured'> = {},
    options: BlogQueryOptions = {}
  ): Promise<Blog[]> {
    return this.findMany(
      { ...filters, isFeatured: true },
      {
        ...options,
        orderBy: [
          { isPinned: 'desc' },
          { publishedAt: 'desc' },
          { createdAt: 'desc' }
        ]
      }
    );
  }

  /**
   * Get blogs by author
   */
  async getByAuthor(
    authorId: string,
    filters: Omit<BlogFilters, 'authorId'> = {},
    options: BlogQueryOptions = {}
  ): Promise<Blog[]> {
    return this.findMany(
      { ...filters, authorId },
      options
    );
  }

  /**
   * Get blogs by organization
   */
  async getByOrganization(
    organizationId: string,
    filters: Omit<BlogFilters, 'organizationId'> = {},
    options: BlogQueryOptions = {}
  ): Promise<Blog[]> {
    return this.findMany(
      { ...filters, organizationId },
      options
    );
  }

  /**
   * Get blogs by category
   */
  async getByCategory(
    categoryId: string,
    filters: Omit<BlogFilters, 'categoryId'> = {},
    options: BlogQueryOptions = {}
  ): Promise<Blog[]> {
    return this.findMany(
      { ...filters, categoryId },
      options
    );
  }

  /**
   * Search blogs with full-text search
   */
  async search(
    query: string,
    filters: Omit<BlogFilters, 'search'> = {},
    options: BlogQueryOptions = {}
  ): Promise<Blog[]> {
    return this.findMany(
      { ...filters, search: query },
      options
    );
  }

  /**
   * Create a blog like
   */
  async createLike(blogId: string, userId: string): Promise<boolean> {
    try {
      await this.prisma.blogLike.create({
        data: {
          blogId,
          userId
        }
      });
      return true;
    } catch (error: any) {
      // Handle unique constraint violation (already liked)
      if (error.code === 'P2002') {
        return true; // Already liked
      }
      console.error('Error creating like:', error);
      throw error;
    }
  }

  /**
   * Delete a blog like
   */
  async deleteLike(blogId: string, userId: string): Promise<boolean> {
    try {
      await this.prisma.blogLike.deleteMany({
        where: {
          blogId,
          userId
        }
      });
      return true;
    } catch (error) {
      console.error('Error deleting like:', error);
      throw error;
    }
  }

  /**
   * Check if user liked a blog
   */
  async hasUserLiked(blogId: string, userId: string): Promise<boolean> {
    try {
      const like = await this.prisma.blogLike.findUnique({
        where: {
          blogId_userId: {
            blogId,
            userId
          }
        }
      });
      return !!like;
    } catch (error) {
      console.error('Error checking like status:', error);
      return false;
    }
  }

  /**
   * Update like count for a blog
   */
  async updateLikeCount(blogId: string): Promise<void> {
    try {
      // Count current likes
      const likeCount = await this.prisma.blogLike.count({
        where: { blogId }
      });

      // Update blog with new like count
      await this.prisma.blog.update({
        where: { id: blogId },
        data: { likeCount }
      });
    } catch (error) {
      console.error('Error updating like count:', error);
      throw error;
    }
  }
}

export default BlogRepository;