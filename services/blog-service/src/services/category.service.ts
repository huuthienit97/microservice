import { Category } from '../../prisma/generated/client';
import CategoryRepository, { 
  CreateCategoryData, 
  UpdateCategoryData, 
  CategoryFilters, 
  CategoryQueryOptions,
  CategoryTreeNode
} from '../repositories/category.repository';
import { AppError } from '../utils/AppError';
import { validateSlug, generateSlug } from '../utils/blog.utils';

// Service interfaces
export interface PaginatedResponse<T> {
  data: T[];
  meta: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
    hasNext: boolean;
    hasPrev: boolean;
  };
}

export interface CategoryServiceFilters extends CategoryFilters {
  page?: number;
  limit?: number;
}

export interface CreateCategoryServiceData extends Omit<CreateCategoryData, 'slug'> {
  slug?: string; // Optional, will be auto-generated if not provided
}

// CategoryTreeNode is now imported from repository

export class CategoryService {
  constructor(private categoryRepository: CategoryRepository) {}

  /**
   * Create a new category with validation
   */
  async createCategory(data: CreateCategoryServiceData, userId: string): Promise<Category> {
    // Validate required fields
    if (!data.name?.trim()) {
      throw new AppError('Category name is required', 400);
    }

    // Generate slug if not provided
    let slug = data.slug;
    if (!slug) {
      slug = generateSlug(data.name);
    }

    // Validate slug format
    if (!validateSlug(slug)) {
      throw new AppError('Invalid slug format. Use lowercase letters, numbers, and hyphens only.', 400);
    }

    // Check if slug already exists in the same organization
    const existingCategory = await this.categoryRepository.findBySlug(slug, data.organizationId);
    if (existingCategory) {
      throw new AppError('A category with this slug already exists', 409);
    }

    // Validate parent category if provided
    if (data.parentId) {
      const parentCategory = await this.categoryRepository.findById(data.parentId);
      if (!parentCategory) {
        throw new AppError('Parent category not found', 404);
      }

      // Check if parent belongs to same organization
      if (parentCategory.organizationId !== data.organizationId) {
        throw new AppError('Parent category must belong to the same organization', 400);
      }

      // Prevent deep nesting (max 5 levels)
      if (parentCategory.level >= 4) {
        throw new AppError('Maximum category nesting level (5) exceeded', 400);
      }
    }

    // Prepare category data
    const categoryData: CreateCategoryData = {
      ...data,
      slug,
      createdBy: userId,
      isActive: data.isActive ?? true,
      sortOrder: data.sortOrder ?? 0
    };

    return this.categoryRepository.create(categoryData);
  }

  /**
   * Get category by ID with access control
   */
  async getCategoryById(id: string, organizationId?: string): Promise<Category | null> {
    const category = await this.categoryRepository.findById(id);
    
    if (!category) {
      return null;
    }

    // Check organization access
    if (organizationId && category.organizationId !== organizationId) {
      throw new AppError('Category not found in your organization', 404);
    }

    return category;
  }

  /**
   * Get category by slug with access control
   */
  async getCategoryBySlug(slug: string, organizationId?: string): Promise<Category | null> {
    const category = await this.categoryRepository.findBySlug(slug, organizationId);
    
    if (!category) {
      return null;
    }

    return category;
  }

  /**
   * Get paginated categories with filters
   */
  async getCategories(
    filters: CategoryServiceFilters = {},
    organizationId?: string
  ): Promise<PaginatedResponse<Category>> {
    const page = Math.max(1, filters.page || 1);
    const limit = Math.min(100, Math.max(1, filters.limit || 20));
    const skip = (page - 1) * limit;

    // Apply organization filter
    const finalOrgId = organizationId || filters.organizationId;
    const repositoryFilters: CategoryFilters = {
      ...filters,
      ...(finalOrgId && { organizationId: finalOrgId })
    };

    const options: CategoryQueryOptions = {
      skip,
      take: limit,
    };

    const [categories, total] = await Promise.all([
      this.categoryRepository.findMany(repositoryFilters, options),
      this.categoryRepository.count(repositoryFilters)
    ]);

    const totalPages = Math.ceil(total / limit);

    return {
      data: categories,
      meta: {
        page,
        limit,
        total,
        totalPages,
        hasNext: page < totalPages,
        hasPrev: page > 1
      }
    };
  }

  /**
   * Update category with validation
   */
  async updateCategory(
    id: string, 
    data: UpdateCategoryData, 
    userId: string,
    organizationId?: string
  ): Promise<Category | null> {
    const existingCategory = await this.categoryRepository.findById(id);
    
    if (!existingCategory) {
      throw new AppError('Category not found', 404);
    }

    // Check organization access
    if (organizationId && existingCategory.organizationId !== organizationId) {
      throw new AppError('Category not found in your organization', 404);
    }

    // Validate slug if provided
    if (data.slug && data.slug !== existingCategory.slug) {
      if (!validateSlug(data.slug)) {
        throw new AppError('Invalid slug format', 400);
      }

      const slugExists = await this.categoryRepository.findBySlug(data.slug, existingCategory.organizationId || undefined);
      if (slugExists && slugExists.id !== id) {
        throw new AppError('A category with this slug already exists', 409);
      }
    }

    // Validate parent category changes
    if (data.parentId !== undefined && data.parentId !== existingCategory.parentId) {
      if (data.parentId) {
        const parentCategory = await this.categoryRepository.findById(data.parentId);
        if (!parentCategory) {
          throw new AppError('Parent category not found', 404);
        }

        // Check if parent belongs to same organization
        if (parentCategory.organizationId !== existingCategory.organizationId) {
          throw new AppError('Parent category must belong to the same organization', 400);
        }

        // Prevent circular reference
        if (data.parentId === id) {
          throw new AppError('Category cannot be its own parent', 400);
        }

        // Check if new parent would create circular reference
        const breadcrumbs = await this.categoryRepository.getBreadcrumbs(data.parentId);
        if (breadcrumbs.some(cat => cat.id === id)) {
          throw new AppError('Cannot move category - would create circular reference', 400);
        }

        // Check nesting level
        if (parentCategory.level >= 4) {
          throw new AppError('Maximum category nesting level (5) exceeded', 400);
        }
      }
    }

    return this.categoryRepository.update(id, data);
  }

  /**
   * Delete category with validation
   */
  async deleteCategory(id: string, organizationId?: string): Promise<boolean> {
    const category = await this.categoryRepository.findById(id);
    
    if (!category) {
      throw new AppError('Category not found', 404);
    }

    // Check organization access
    if (organizationId && category.organizationId !== organizationId) {
      throw new AppError('Category not found in your organization', 404);
    }

    // Check if category has published blogs
    if (category.blogCount > 0) {
      throw new AppError('Cannot delete category with published blogs. Move or delete blogs first.', 400);
    }

    const result = await this.categoryRepository.delete(id);
    return result !== null;
  }

  /**
   * Get category tree structure
   */
  async getCategoryTree(organizationId?: string): Promise<CategoryTreeNode[]> {
    const categories = await this.categoryRepository.getTree(organizationId);
    return categories as CategoryTreeNode[];
  }

  /**
   * Get root categories (top level)
   */
  async getRootCategories(organizationId?: string): Promise<Category[]> {
    return this.categoryRepository.getRootCategories(organizationId);
  }

  /**
   * Get category breadcrumbs
   */
  async getCategoryBreadcrumbs(categoryId: string, organizationId?: string): Promise<Category[]> {
    const category = await this.categoryRepository.findById(categoryId);
    
    if (!category) {
      throw new AppError('Category not found', 404);
    }

    // Check organization access
    if (organizationId && category.organizationId !== organizationId) {
      throw new AppError('Category not found in your organization', 404);
    }

    return this.categoryRepository.getBreadcrumbs(categoryId);
  }

  /**
   * Get popular categories
   */
  async getPopularCategories(organizationId?: string, limit = 10): Promise<Category[]> {
    return this.categoryRepository.getPopular(organizationId, limit);
  }

  /**
   * Search categories
   */
  async searchCategories(
    query: string,
    organizationId?: string,
    limit = 20
  ): Promise<Category[]> {
    if (!query?.trim()) {
      throw new AppError('Search query is required', 400);
    }

    return this.categoryRepository.search(query.trim(), organizationId, limit);
  }

  /**
   * Update blog count for category
   */
  async updateBlogCount(categoryId: string): Promise<void> {
    const category = await this.categoryRepository.findById(categoryId);
    if (!category) {
      throw new AppError('Category not found', 404);
    }

    await this.categoryRepository.updateBlogCount(categoryId);
  }

  /**
   * Reorder categories within same parent
   */
  async reorderCategories(
    categoryIds: string[],
    organizationId?: string
  ): Promise<void> {
    if (!categoryIds || categoryIds.length === 0) {
      throw new AppError('Category IDs are required', 400);
    }

    // Verify all categories exist and belong to same organization
    const categories = await Promise.all(
      categoryIds.map(id => this.categoryRepository.findById(id))
    );

    for (let i = 0; i < categories.length; i++) {
      const category = categories[i];
      if (!category) {
        throw new AppError(`Category with ID ${categoryIds[i]} not found`, 404);
      }

      if (organizationId && category.organizationId !== organizationId) {
        throw new AppError('All categories must belong to your organization', 400);
      }
    }

    // Update sort orders
    await Promise.all(
      categoryIds.map((id, index) => 
        this.categoryRepository.update(id, { sortOrder: index + 1 })
      )
    );
  }

  /**
   * Move category to different parent
   */
  async moveCategory(
    categoryId: string,
    newParentId: string | null,
    organizationId?: string
  ): Promise<Category | null> {
    const category = await this.categoryRepository.findById(categoryId);
    
    if (!category) {
      throw new AppError('Category not found', 404);
    }

    // Check organization access
    if (organizationId && category.organizationId !== organizationId) {
      throw new AppError('Category not found in your organization', 404);
    }

    // Validate new parent
    if (newParentId) {
      const newParent = await this.categoryRepository.findById(newParentId);
      if (!newParent) {
        throw new AppError('New parent category not found', 404);
      }

      if (newParent.organizationId !== category.organizationId) {
        throw new AppError('New parent must belong to the same organization', 400);
      }

      // Prevent circular reference
      if (newParentId === categoryId) {
        throw new AppError('Category cannot be its own parent', 400);
      }

      const breadcrumbs = await this.categoryRepository.getBreadcrumbs(newParentId);
      if (breadcrumbs.some(cat => cat.id === categoryId)) {
        throw new AppError('Cannot move category - would create circular reference', 400);
      }

      // Check nesting level
      if (newParent.level >= 4) {
        throw new AppError('Maximum category nesting level (5) exceeded', 400);
      }
    }

    return this.categoryRepository.update(categoryId, { parentId: newParentId });
  }

  /**
   * Toggle category active status
   */
  async toggleActiveStatus(categoryId: string, organizationId?: string): Promise<Category | null> {
    const category = await this.categoryRepository.findById(categoryId);
    
    if (!category) {
      throw new AppError('Category not found', 404);
    }

    // Check organization access
    if (organizationId && category.organizationId !== organizationId) {
      throw new AppError('Category not found in your organization', 404);
    }

    return this.categoryRepository.update(categoryId, { 
      isActive: !category.isActive 
    });
  }

  /**
   * Get category statistics
   */
  async getCategoryStatistics(organizationId?: string): Promise<{
    total: number;
    active: number;
    inactive: number;
    withBlogs: number;
    byLevel: { level: number; count: number }[];
  }> {
    const filters = organizationId ? { organizationId } : {};

    const [total, active, withBlogs, byLevel] = await Promise.all([
      this.categoryRepository.count(filters),
      this.categoryRepository.count({ ...filters, isActive: true }),
      this.categoryRepository.count({ ...filters, isActive: true }),
      // Get count by level (simplified - could be more detailed)
      Promise.resolve([
        { level: 0, count: 0 },
        { level: 1, count: 0 },
        { level: 2, count: 0 },
        { level: 3, count: 0 },
        { level: 4, count: 0 }
      ])
    ]);

    return {
      total,
      active,
      inactive: total - active,
      withBlogs,
      byLevel
    };
  }
}

export default CategoryService;