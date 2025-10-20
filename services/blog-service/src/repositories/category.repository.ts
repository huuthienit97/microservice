import { PrismaClient, Category, Prisma } from '../../prisma/generated/client';

export interface CategoryTreeNode extends Category {
  children: CategoryTreeNode[];
}

// Repository interfaces
export interface CreateCategoryData {
  name: string;
  slug: string;
  description?: string;
  organizationId?: string;
  parentId?: string;
  color?: string;
  icon?: string;
  coverImageId?: string;
  isActive?: boolean;
  sortOrder?: number;
  metaTitle?: string;
  metaDescription?: string;
  createdBy: string;
}

export interface UpdateCategoryData {
  name?: string;
  slug?: string;
  description?: string;
  parentId?: string | null;
  color?: string;
  icon?: string;
  coverImageId?: string;
  isActive?: boolean;
  sortOrder?: number;
  metaTitle?: string;
  metaDescription?: string;
}

export interface CategoryFilters {
  organizationId?: string;
  parentId?: string | null;
  level?: number;
  isActive?: boolean;
  search?: string;
}

export interface CategoryQueryOptions {
  skip?: number;
  take?: number;
  orderBy?: Prisma.CategoryOrderByWithRelationInput[];
  include?: Prisma.CategoryInclude;
}

export class CategoryRepository {
  constructor(private prisma: PrismaClient) {}

  /**
   * Create a new category
   */
  async create(data: CreateCategoryData): Promise<Category> {
    // Calculate hierarchy level and path
    let level = 0;
    let path = `/${data.slug}/`;

    if (data.parentId) {
      const parent = await this.prisma.category.findUnique({
        where: { id: data.parentId }
      });
      
      if (parent) {
        level = parent.level + 1;
        path = `${parent.path || '/'}${data.slug}/`;
      }
    }

    return this.prisma.category.create({
      data: {
        ...data,
        level,
        path,
        isActive: data.isActive ?? true,
        sortOrder: data.sortOrder ?? 0
      },
      include: {
        parent: true,
        children: true,
        _count: {
          select: {
            blogs: true,
            children: true
          }
        }
      }
    });
  }

  /**
   * Find category by ID
   */
  async findById(id: string, include?: Prisma.CategoryInclude): Promise<Category | null> {
    return this.prisma.category.findUnique({
      where: { id },
      include: include || {
        parent: true,
        children: {
          where: { isActive: true },
          orderBy: [{ sortOrder: 'asc' }, { name: 'asc' }]
        },
        _count: {
          select: {
            blogs: true,
            children: true
          }
        }
      }
    });
  }

  /**
   * Find category by slug
   */
  async findBySlug(slug: string, organizationId?: string): Promise<Category | null> {
    return this.prisma.category.findFirst({
      where: {
        slug,
        ...(organizationId && { organizationId })
      },
      include: {
        parent: true,
        children: {
          where: { isActive: true },
          orderBy: [{ sortOrder: 'asc' }, { name: 'asc' }]
        },
        _count: {
          select: {
            blogs: true,
            children: true
          }
        }
      }
    });
  }

  /**
   * Find many categories with filters
   */
  async findMany(
    filters: CategoryFilters = {}, 
    options: CategoryQueryOptions = {}
  ): Promise<Category[]> {
    const where: Prisma.CategoryWhereInput = {
      ...(filters.organizationId && { organizationId: filters.organizationId }),
      ...(filters.parentId !== undefined && { parentId: filters.parentId }),
      ...(filters.level !== undefined && { level: filters.level }),
      ...(filters.isActive !== undefined && { isActive: filters.isActive }),
      ...(filters.search && {
        OR: [
          { name: { contains: filters.search, mode: 'insensitive' } },
          { description: { contains: filters.search, mode: 'insensitive' } }
        ]
      })
    };

    return this.prisma.category.findMany({
      where,
      ...(options.skip !== undefined && { skip: options.skip }),
      ...(options.take !== undefined && { take: options.take }),
      orderBy: options.orderBy || [
        { level: 'asc' },
        { sortOrder: 'asc' },
        { name: 'asc' }
      ],
      include: options.include || {
        parent: true,
        children: {
          where: { isActive: true },
          orderBy: [{ sortOrder: 'asc' }, { name: 'asc' }]
        },
        _count: {
          select: {
            blogs: true,
            children: true
          }
        }
      }
    });
  }

  /**
   * Count categories with filters
   */
  async count(filters: CategoryFilters = {}): Promise<number> {
    const where: Prisma.CategoryWhereInput = {
      ...(filters.organizationId && { organizationId: filters.organizationId }),
      ...(filters.parentId !== undefined && { parentId: filters.parentId }),
      ...(filters.level !== undefined && { level: filters.level }),
      ...(filters.isActive !== undefined && { isActive: filters.isActive }),
      ...(filters.search && {
        OR: [
          { name: { contains: filters.search, mode: 'insensitive' } },
          { description: { contains: filters.search, mode: 'insensitive' } }
        ]
      })
    };

    return this.prisma.category.count({ where });
  }

  /**
   * Update category
   */
  async update(id: string, data: UpdateCategoryData): Promise<Category | null> {
    try {
      // Handle hierarchy changes
      let updateData: any = { ...data };

      if (data.parentId !== undefined) {
        let level = 0;
        let path = `/${data.slug || 'category'}/`;

        if (data.parentId) {
          const parent = await this.prisma.category.findUnique({
            where: { id: data.parentId }
          });
          
          if (parent) {
            level = parent.level + 1;
            path = `${parent.path || '/'}${data.slug || 'category'}/`;
          }
        }

        updateData.level = level;
        updateData.path = path;
      }

      return await this.prisma.category.update({
        where: { id },
        data: updateData,
        include: {
          parent: true,
          children: {
            where: { isActive: true },
            orderBy: [{ sortOrder: 'asc' }, { name: 'asc' }]
          },
          _count: {
            select: {
              blogs: true,
              children: true
            }
          }
        }
      });
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2025') {
        return null; // Category not found
      }
      throw error;
    }
  }

  /**
   * Delete category
   */
  async delete(id: string): Promise<Category | null> {
    try {
      // First, move children to parent or root level
      const category = await this.prisma.category.findUnique({
        where: { id },
        include: { children: true }
      });

      if (category && category.children.length > 0) {
        // Move children to the parent of deleted category
        await this.prisma.category.updateMany({
          where: { parentId: id },
          data: { 
            parentId: category.parentId,
            level: category.level
            // path will be recalculated automatically
          }
        });
      }

      return await this.prisma.category.delete({
        where: { id }
      });
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2025') {
        return null; // Category not found
      }
      throw error;
    }
  }

  /**
   * Get category tree (hierarchical structure)
   */
  async getTree(organizationId?: string): Promise<CategoryTreeNode[]> {
    const categories = await this.prisma.category.findMany({
      where: {
        ...(organizationId && { organizationId }),
        isActive: true
      },
      orderBy: [
        { level: 'asc' },
        { sortOrder: 'asc' },
        { name: 'asc' }
      ],
      include: {
        _count: {
          select: {
            blogs: true,
            children: true
          }
        }
      }
    });

    return this.buildTree(categories);
  }

  /**
   * Get root categories (top level)
   */
  async getRootCategories(organizationId?: string): Promise<Category[]> {
    return this.findMany({
      ...(organizationId && { organizationId }),
      parentId: null,
      isActive: true
    });
  }

  /**
   * Get category breadcrumbs
   */
  async getBreadcrumbs(categoryId: string): Promise<Category[]> {
    const breadcrumbs: Category[] = [];
    let currentId: string | null = categoryId;

    while (currentId) {
      const category: {
        id: string;
        name: string;
        slug: string;
        parentId: string | null;
        level: number;
      } | null = await this.prisma.category.findUnique({
        where: { id: currentId },
        select: {
          id: true,
          name: true,
          slug: true,
          parentId: true,
          level: true
        }
      });

      if (category) {
        breadcrumbs.unshift(category as Category);
        currentId = category.parentId;
      } else {
        break;
      }
    }

    return breadcrumbs;
  }

  /**
   * Update blog count for category
   */
  async updateBlogCount(categoryId: string): Promise<void> {
    const blogCount = await this.prisma.blog.count({
      where: {
        categoryId,
        status: 'PUBLISHED',
        deletedAt: null
      }
    });

    await this.prisma.category.update({
      where: { id: categoryId },
      data: { blogCount }
    });
  }

  /**
   * Get popular categories by blog count
   */
  async getPopular(organizationId?: string, limit = 10): Promise<Category[]> {
    return this.prisma.category.findMany({
      where: {
        ...(organizationId && { organizationId }),
        isActive: true,
        blogCount: { gt: 0 }
      },
      orderBy: [
        { blogCount: 'desc' },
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
   * Search categories
   */
  async search(
    query: string,
    organizationId?: string,
    limit = 20
  ): Promise<Category[]> {
    return this.prisma.category.findMany({
      where: {
        ...(organizationId && { organizationId }),
        isActive: true,
        OR: [
          { name: { contains: query, mode: 'insensitive' } },
          { description: { contains: query, mode: 'insensitive' } }
        ]
      },
      orderBy: [
        { blogCount: 'desc' },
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
   * Build hierarchical tree structure
   */
  private buildTree(categories: Category[]): CategoryTreeNode[] {
    const categoryMap = new Map<string, CategoryTreeNode>();
    const rootCategories: CategoryTreeNode[] = [];

    // Create map for quick lookup
    categories.forEach(category => {
      categoryMap.set(category.id, { ...category, children: [] });
    });

    // Build tree structure
    categories.forEach(category => {
      const categoryNode = categoryMap.get(category.id)!;
      
      if (category.parentId) {
        const parent = categoryMap.get(category.parentId);
        if (parent) {
          if (!parent.children) parent.children = [];
          parent.children.push(categoryNode);
        }
      } else {
        rootCategories.push(categoryNode);
      }
    });

    return rootCategories;
  }
}

export default CategoryRepository;