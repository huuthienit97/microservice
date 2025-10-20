import { PrismaClient, Tag, Prisma } from '../../prisma/generated/client';

// Repository interfaces
export interface CreateTagData {
  name: string;
  slug: string;
  description?: string;
  organizationId?: string;
  color?: string;
  createdBy?: string;
}

export interface UpdateTagData {
  name?: string;
  slug?: string;
  description?: string;
  color?: string;
  isTrending?: boolean;
  usageCount?: number;
}

export interface TagFilters {
  organizationId?: string;
  isTrending?: boolean;
  search?: string;
  minUsageCount?: number;
}

export interface TagQueryOptions {
  skip?: number;
  take?: number;
  orderBy?: Prisma.TagOrderByWithRelationInput[];
  include?: Prisma.TagInclude;
}

export class TagRepository {
  constructor(private prisma: PrismaClient) {}

  /**
   * Create a new tag
   */
  async create(data: CreateTagData): Promise<Tag> {
    return this.prisma.tag.create({
      data: {
        ...data,
        usageCount: 0,
        isTrending: false,
      },
      include: {
        _count: {
          select: {
            blogs: true
          }
        }
      }
    });
  }

  /**
   * Find tag by ID
   */
  async findById(id: string, include?: Prisma.TagInclude): Promise<Tag | null> {
    return this.prisma.tag.findUnique({
      where: { id },
      include: include || {
        _count: {
          select: {
            blogs: true
          }
        }
      }
    });
  }

  /**
   * Find tag by slug and organization
   */
  async findBySlug(slug: string, organizationId?: string): Promise<Tag | null> {
    return this.prisma.tag.findFirst({
      where: {
        slug,
        organizationId: organizationId || null
      },
      include: {
        _count: {
          select: {
            blogs: true
          }
        }
      }
    });
  }

  /**
   * Find many tags with filters
   */
  async findMany(
    filters: TagFilters = {}, 
    options: TagQueryOptions = {}
  ): Promise<Tag[]> {
    const where: Prisma.TagWhereInput = {
      ...(filters.organizationId && { organizationId: filters.organizationId }),
      ...(filters.isTrending !== undefined && { isTrending: filters.isTrending }),
      ...(filters.minUsageCount !== undefined && { usageCount: { gte: filters.minUsageCount } }),
      ...(filters.search && {
        OR: [
          { name: { contains: filters.search, mode: 'insensitive' } },
          { description: { contains: filters.search, mode: 'insensitive' } }
        ]
      })
    };

    return this.prisma.tag.findMany({
      where,
      ...(options.skip !== undefined && { skip: options.skip }),
      ...(options.take !== undefined && { take: options.take }),
      orderBy: options.orderBy || [
        { isTrending: 'desc' },
        { usageCount: 'desc' },
        { name: 'asc' }
      ],
      include: options.include || {
        _count: {
          select: {
            blogs: true
          }
        }
      }
    });
  }

  /**
   * Count tags with filters
   */
  async count(filters: TagFilters = {}): Promise<number> {
    const where: Prisma.TagWhereInput = {
      ...(filters.organizationId && { organizationId: filters.organizationId }),
      ...(filters.isTrending !== undefined && { isTrending: filters.isTrending }),
      ...(filters.minUsageCount !== undefined && { usageCount: { gte: filters.minUsageCount } }),
      ...(filters.search && {
        OR: [
          { name: { contains: filters.search, mode: 'insensitive' } },
          { description: { contains: filters.search, mode: 'insensitive' } }
        ]
      })
    };

    return this.prisma.tag.count({ where });
  }

  /**
   * Update tag
   */
  async update(id: string, data: UpdateTagData): Promise<Tag | null> {
    try {
      return await this.prisma.tag.update({
        where: { id },
        data,
        include: {
          _count: {
            select: {
              blogs: true
            }
          }
        }
      });
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2025') {
        return null; // Tag not found
      }
      throw error;
    }
  }

  /**
   * Delete tag
   */
  async delete(id: string): Promise<Tag | null> {
    try {
      // First remove all blog-tag associations
      await this.prisma.blogTag.deleteMany({
        where: { tagId: id }
      });

      return await this.prisma.tag.delete({
        where: { id }
      });
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2025') {
        return null; // Tag not found
      }
      throw error;
    }
  }

  /**
   * Find or create tag by name
   */
  async findOrCreate(
    name: string, 
    organizationId?: string, 
    createdBy?: string
  ): Promise<Tag> {
    // Generate slug from name
    const slug = name
      .toLowerCase()
      .trim()
      .replace(/[^\w\s-]/g, '')
      .replace(/[\s-]+/g, '-')
      .substring(0, 50);

    // Try to find existing tag
    const existingTag = await this.findBySlug(slug, organizationId);
    if (existingTag) {
      return existingTag;
    }

    // Create new tag
    return this.create({
      name: name.trim(),
      slug,
      ...(organizationId && { organizationId }),
      ...(createdBy && { createdBy })
    });
  }

  /**
   * Increment usage count
   */
  async incrementUsageCount(id: string): Promise<Tag | null> {
    try {
      return await this.prisma.tag.update({
        where: { id },
        data: {
          usageCount: {
            increment: 1
          }
        },
        include: {
          _count: {
            select: {
              blogs: true
            }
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
   * Decrement usage count
   */
  async decrementUsageCount(id: string): Promise<Tag | null> {
    try {
      return await this.prisma.tag.update({
        where: { id },
        data: {
          usageCount: {
            decrement: 1
          }
        },
        include: {
          _count: {
            select: {
              blogs: true
            }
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
   * Update usage count based on actual blog associations
   */
  async updateUsageCount(id: string): Promise<void> {
    const usageCount = await this.prisma.blogTag.count({
      where: {
        tagId: id,
        blog: {
          status: 'PUBLISHED',
          deletedAt: null
        }
      }
    });

    await this.prisma.tag.update({
      where: { id },
      data: { usageCount }
    });
  }

  /**
   * Get trending tags
   */
  async getTrending(organizationId?: string, limit = 20): Promise<Tag[]> {
    return this.prisma.tag.findMany({
      where: {
        ...(organizationId && { organizationId }),
        OR: [
          { isTrending: true },
          { usageCount: { gte: 5 } }
        ]
      },
      orderBy: [
        { isTrending: 'desc' },
        { usageCount: 'desc' },
        { updatedAt: 'desc' }
      ],
      take: limit,
      include: {
        _count: {
          select: {
            blogs: true
          }
        }
      }
    });
  }

  /**
   * Get popular tags by usage count
   */
  async getPopular(organizationId?: string, limit = 20): Promise<Tag[]> {
    return this.prisma.tag.findMany({
      where: {
        ...(organizationId && { organizationId }),
        usageCount: { gt: 0 }
      },
      orderBy: [
        { usageCount: 'desc' },
        { name: 'asc' }
      ],
      take: limit,
      include: {
        _count: {
          select: {
            blogs: true
          }
        }
      }
    });
  }

  /**
   * Search tags
   */
  async search(
    query: string,
    organizationId?: string,
    limit = 50
  ): Promise<Tag[]> {
    return this.prisma.tag.findMany({
      where: {
        ...(organizationId && { organizationId }),
        OR: [
          { name: { contains: query, mode: 'insensitive' } },
          { description: { contains: query, mode: 'insensitive' } }
        ]
      },
      orderBy: [
        { usageCount: 'desc' },
        { name: 'asc' }
      ],
      take: limit,
      include: {
        _count: {
          select: {
            blogs: true
          }
        }
      }
    });
  }

  /**
   * Get tags by blog ID
   */
  async getByBlogId(blogId: string): Promise<Tag[]> {
    const blogTags = await this.prisma.blogTag.findMany({
      where: { blogId },
      include: {
        tag: {
          include: {
            _count: {
              select: {
                blogs: true
              }
            }
          }
        }
      }
    });

    return blogTags.map(bt => bt.tag);
  }

  /**
   * Assign tags to blog
   */
  async assignToBlog(blogId: string, tagIds: string[]): Promise<void> {
    // Remove existing associations
    await this.prisma.blogTag.deleteMany({
      where: { blogId }
    });

    // Add new associations
    if (tagIds.length > 0) {
      await this.prisma.blogTag.createMany({
        data: tagIds.map(tagId => ({
          blogId,
          tagId
        }))
      });

      // Update usage counts
      await Promise.all(
        tagIds.map(tagId => this.updateUsageCount(tagId))
      );
    }
  }

  /**
   * Create tags from names and assign to blog
   */
  async createAndAssignToBlog(
    blogId: string,
    tagNames: string[],
    organizationId?: string,
    createdBy?: string
  ): Promise<Tag[]> {
    const tags: Tag[] = [];

    // Find or create tags
    for (const name of tagNames) {
      if (name && name.trim()) {
        const tag = await this.findOrCreate(name.trim(), organizationId, createdBy);
        tags.push(tag);
      }
    }

    // Assign tags to blog
    if (tags.length > 0) {
      await this.assignToBlog(blogId, tags.map(t => t.id));
    }

    return tags;
  }

  /**
   * Get tag suggestions based on partial input
   */
  async getSuggestions(
    input: string,
    organizationId?: string,
    limit = 10
  ): Promise<Pick<Tag, 'id' | 'name' | 'slug' | 'color' | 'usageCount' | 'isTrending'>[]> {
    return this.prisma.tag.findMany({
      where: {
        ...(organizationId && { organizationId }),
        name: {
          startsWith: input,
          mode: 'insensitive'
        }
      },
      orderBy: [
        { usageCount: 'desc' },
        { name: 'asc' }
      ],
      take: limit,
      select: {
        id: true,
        name: true,
        slug: true,
        color: true,
        usageCount: true,
        isTrending: true
      }
    });
  }

  /**
   * Update trending status based on usage patterns
   */
  async updateTrendingStatus(): Promise<void> {
    // Reset all trending status
    await this.prisma.tag.updateMany({
      data: { isTrending: false }
    });

    // Mark tags as trending based on recent usage
    const recentDate = new Date();
    recentDate.setDate(recentDate.getDate() - 7); // Last 7 days

    const trendingTags = await this.prisma.tag.findMany({
      where: {
        usageCount: { gte: 3 },
        updatedAt: { gte: recentDate }
      },
      orderBy: { usageCount: 'desc' },
      take: 20
    });

    if (trendingTags.length > 0) {
      await this.prisma.tag.updateMany({
        where: {
          id: { in: trendingTags.map(t => t.id) }
        },
        data: { isTrending: true }
      });
    }
  }

  /**
   * Get tag statistics
   */
  async getStatistics(organizationId?: string): Promise<{
    total: number;
    trending: number;
    averageUsage: number;
    topUsed: Tag[];
  }> {
    const where = organizationId ? { organizationId } : {};

    const [total, trending, avgUsage, topUsed] = await Promise.all([
      this.prisma.tag.count({ where }),
      this.prisma.tag.count({ where: { ...where, isTrending: true } }),
      this.prisma.tag.aggregate({
        where,
        _avg: { usageCount: true }
      }),
      this.prisma.tag.findMany({
        where: { ...where, usageCount: { gt: 0 } },
        orderBy: { usageCount: 'desc' },
        take: 10,
        include: {
          _count: {
            select: { blogs: true }
          }
        }
      })
    ]);

    return {
      total,
      trending,
      averageUsage: avgUsage._avg.usageCount || 0,
      topUsed
    };
  }
}

export default TagRepository;