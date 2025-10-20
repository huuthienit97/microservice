import { Tag } from '../../prisma/generated/client';
import TagRepository, { 
  CreateTagData, 
  UpdateTagData, 
  TagFilters, 
  TagQueryOptions 
} from '../repositories/tag.repository';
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

export interface TagServiceFilters extends TagFilters {
  page?: number;
  limit?: number;
}

export interface CreateTagServiceData extends Omit<CreateTagData, 'slug'> {
  slug?: string; // Optional, will be auto-generated if not provided
}

export interface TagStatistics {
  total: number;
  trending: number;
  averageUsage: number;
  topUsed: Tag[];
  recentlyCreated: Tag[];
}

export class TagService {
  constructor(private tagRepository: TagRepository) {}

  /**
   * Create a new tag with validation
   */
  async createTag(data: CreateTagServiceData, userId?: string): Promise<Tag> {
    // Validate required fields
    if (!data.name?.trim()) {
      throw new AppError('Tag name is required', 400);
    }

    // Validate name length
    if (data.name.trim().length > 50) {
      throw new AppError('Tag name cannot exceed 50 characters', 400);
    }

    // Generate slug if not provided
    let slug = data.slug;
    if (!slug) {
      slug = generateSlug(data.name);
    }

    // Validate slug format and length
    if (!validateSlug(slug)) {
      throw new AppError('Invalid slug format. Use lowercase letters, numbers, and hyphens only.', 400);
    }

    if (slug.length > 50) {
      throw new AppError('Tag slug cannot exceed 50 characters', 400);
    }

    // Check if slug already exists in the same organization
    const existingTag = await this.tagRepository.findBySlug(slug, data.organizationId);
    if (existingTag) {
      throw new AppError('A tag with this slug already exists', 409);
    }

    // Prepare tag data
    const tagData: CreateTagData = {
      ...data,
      name: data.name.trim(),
      slug,
      ...(userId && { createdBy: userId })
    };

    return this.tagRepository.create(tagData);
  }

  /**
   * Get tag by ID with access control
   */
  async getTagById(id: string, organizationId?: string): Promise<Tag | null> {
    const tag = await this.tagRepository.findById(id);
    
    if (!tag) {
      return null;
    }

    // Check organization access
    if (organizationId && tag.organizationId !== organizationId) {
      throw new AppError('Tag not found in your organization', 404);
    }

    return tag;
  }

  /**
   * Get tag by slug with access control
   */
  async getTagBySlug(slug: string, organizationId?: string): Promise<Tag | null> {
    const tag = await this.tagRepository.findBySlug(slug, organizationId);
    
    if (!tag) {
      return null;
    }

    return tag;
  }

  /**
   * Get paginated tags with filters
   */
  async getTags(
    filters: TagServiceFilters = {},
    organizationId?: string
  ): Promise<PaginatedResponse<Tag>> {
    const page = Math.max(1, filters.page || 1);
    const limit = Math.min(100, Math.max(1, filters.limit || 20));
    const skip = (page - 1) * limit;

    // Apply organization filter
    const finalOrgId = organizationId || filters.organizationId;
    const repositoryFilters: TagFilters = {
      ...filters,
      ...(finalOrgId && { organizationId: finalOrgId })
    };

    const options: TagQueryOptions = {
      skip,
      take: limit,
    };

    const [tags, total] = await Promise.all([
      this.tagRepository.findMany(repositoryFilters, options),
      this.tagRepository.count(repositoryFilters)
    ]);

    const totalPages = Math.ceil(total / limit);

    return {
      data: tags,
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
   * Update tag with validation
   */
  async updateTag(
    id: string, 
    data: UpdateTagData, 
    organizationId?: string
  ): Promise<Tag | null> {
    const existingTag = await this.tagRepository.findById(id);
    
    if (!existingTag) {
      throw new AppError('Tag not found', 404);
    }

    // Check organization access
    if (organizationId && existingTag.organizationId !== organizationId) {
      throw new AppError('Tag not found in your organization', 404);
    }

    // Validate name if provided
    if (data.name) {
      if (data.name.trim().length > 50) {
        throw new AppError('Tag name cannot exceed 50 characters', 400);
      }
      data.name = data.name.trim();
    }

    // Validate slug if provided
    if (data.slug && data.slug !== existingTag.slug) {
      if (!validateSlug(data.slug)) {
        throw new AppError('Invalid slug format', 400);
      }

      if (data.slug.length > 50) {
        throw new AppError('Tag slug cannot exceed 50 characters', 400);
      }

      const slugExists = await this.tagRepository.findBySlug(data.slug, existingTag.organizationId || undefined);
      if (slugExists && slugExists.id !== id) {
        throw new AppError('A tag with this slug already exists', 409);
      }
    }

    return this.tagRepository.update(id, data);
  }

  /**
   * Delete tag with validation
   */
  async deleteTag(id: string, organizationId?: string): Promise<boolean> {
    const tag = await this.tagRepository.findById(id);
    
    if (!tag) {
      throw new AppError('Tag not found', 404);
    }

    // Check organization access
    if (organizationId && tag.organizationId !== organizationId) {
      throw new AppError('Tag not found in your organization', 404);
    }

    // Optional: Check if tag is in use
    if (tag.usageCount > 0) {
      // Could add a force parameter to allow deletion
      console.warn(`Deleting tag "${tag.name}" with usage count: ${tag.usageCount}`);
    }

    const result = await this.tagRepository.delete(id);
    return result !== null;
  }

  /**
   * Find or create tag by name
   */
  async findOrCreateTag(
    name: string,
    organizationId?: string,
    userId?: string
  ): Promise<Tag> {
    if (!name?.trim()) {
      throw new AppError('Tag name is required', 400);
    }

    if (name.trim().length > 50) {
      throw new AppError('Tag name cannot exceed 50 characters', 400);
    }

    return this.tagRepository.findOrCreate(name.trim(), organizationId, userId);
  }

  /**
   * Get trending tags
   */
  async getTrendingTags(organizationId?: string, limit = 20): Promise<Tag[]> {
    return this.tagRepository.getTrending(organizationId, limit);
  }

  /**
   * Get popular tags by usage count
   */
  async getPopularTags(organizationId?: string, limit = 20): Promise<Tag[]> {
    return this.tagRepository.getPopular(organizationId, limit);
  }

  /**
   * Search tags
   */
  async searchTags(
    query: string,
    organizationId?: string,
    limit = 50
  ): Promise<Tag[]> {
    if (!query?.trim()) {
      throw new AppError('Search query is required', 400);
    }

    return this.tagRepository.search(query.trim(), organizationId, limit);
  }

  /**
   * Get tag suggestions for autocomplete
   */
  async getTagSuggestions(
    input: string,
    organizationId?: string,
    limit = 10
  ): Promise<Pick<Tag, 'id' | 'name' | 'slug' | 'color' | 'usageCount' | 'isTrending'>[]> {
    if (!input?.trim()) {
      return [];
    }

    if (input.trim().length < 2) {
      return [];
    }

    return this.tagRepository.getSuggestions(input.trim(), organizationId, limit);
  }

  /**
   * Get tags by blog ID
   */
  async getTagsByBlogId(blogId: string): Promise<Tag[]> {
    if (!blogId) {
      throw new AppError('Blog ID is required', 400);
    }

    return this.tagRepository.getByBlogId(blogId);
  }

  /**
   * Assign existing tags to blog
   */
  async assignTagsToBlog(blogId: string, tagIds: string[]): Promise<void> {
    if (!blogId) {
      throw new AppError('Blog ID is required', 400);
    }

    if (!Array.isArray(tagIds)) {
      throw new AppError('Tag IDs must be an array', 400);
    }

    // Validate all tag IDs exist
    if (tagIds.length > 0) {
      const tags = await Promise.all(
        tagIds.map(id => this.tagRepository.findById(id))
      );

      for (let i = 0; i < tags.length; i++) {
        if (!tags[i]) {
          throw new AppError(`Tag with ID ${tagIds[i]} not found`, 404);
        }
      }
    }

    await this.tagRepository.assignToBlog(blogId, tagIds);
  }

  /**
   * Create tags from names and assign to blog
   */
  async createAndAssignTagsToBlog(
    blogId: string,
    tagNames: string[],
    organizationId?: string,
    userId?: string
  ): Promise<Tag[]> {
    if (!blogId) {
      throw new AppError('Blog ID is required', 400);
    }

    if (!Array.isArray(tagNames)) {
      throw new AppError('Tag names must be an array', 400);
    }

    // Validate tag names
    const validTagNames = tagNames
      .filter(name => name && name.trim())
      .map(name => name.trim());

    if (validTagNames.length > 20) {
      throw new AppError('Cannot assign more than 20 tags to a blog', 400);
    }

    // Check for duplicate names
    const uniqueNames = [...new Set(validTagNames)];
    if (uniqueNames.length !== validTagNames.length) {
      throw new AppError('Duplicate tag names are not allowed', 400);
    }

    // Validate each name length
    for (const name of uniqueNames) {
      if (name.length > 50) {
        throw new AppError(`Tag name "${name}" exceeds 50 characters`, 400);
      }
    }

    return this.tagRepository.createAndAssignToBlog(
      blogId,
      uniqueNames,
      organizationId,
      userId
    );
  }

  /**
   * Update tag usage counts (maintenance operation)
   */
  async updateTagUsageCounts(organizationId?: string): Promise<void> {
    const filters = organizationId ? { organizationId } : {};
    const tags = await this.tagRepository.findMany(filters);

    await Promise.all(
      tags.map(tag => this.tagRepository.updateUsageCount(tag.id))
    );
  }

  /**
   * Update trending status for tags (maintenance operation)
   */
  async updateTrendingStatus(): Promise<void> {
    await this.tagRepository.updateTrendingStatus();
  }

  /**
   * Toggle tag trending status
   */
  async toggleTrendingStatus(tagId: string, organizationId?: string): Promise<Tag | null> {
    const tag = await this.tagRepository.findById(tagId);
    
    if (!tag) {
      throw new AppError('Tag not found', 404);
    }

    // Check organization access
    if (organizationId && tag.organizationId !== organizationId) {
      throw new AppError('Tag not found in your organization', 404);
    }

    return this.tagRepository.update(tagId, { 
      isTrending: !tag.isTrending 
    });
  }

  /**
   * Bulk delete unused tags
   */
  async deleteUnusedTags(organizationId?: string, dryRun = true): Promise<{
    count: number;
    tags: Tag[];
    deleted?: boolean;
  }> {
    const filters: TagFilters = {
      ...(organizationId && { organizationId }),
      minUsageCount: 0
    };

    const unusedTags = await this.tagRepository.findMany(filters);
    const trulyUnused = unusedTags.filter(tag => tag.usageCount === 0);

    if (!dryRun && trulyUnused.length > 0) {
      await Promise.all(
        trulyUnused.map(tag => this.tagRepository.delete(tag.id))
      );
    }

    return {
      count: trulyUnused.length,
      tags: trulyUnused,
      deleted: !dryRun
    };
  }

  /**
   * Merge tags (move all blog associations from source to target)
   */
  async mergeTags(
    sourceTagId: string,
    targetTagId: string,
    organizationId?: string
  ): Promise<Tag | null> {
    const [sourceTag, targetTag] = await Promise.all([
      this.tagRepository.findById(sourceTagId),
      this.tagRepository.findById(targetTagId)
    ]);

    if (!sourceTag) {
      throw new AppError('Source tag not found', 404);
    }

    if (!targetTag) {
      throw new AppError('Target tag not found', 404);
    }

    // Check organization access
    if (organizationId) {
      if (sourceTag.organizationId !== organizationId) {
        throw new AppError('Source tag not found in your organization', 404);
      }
      if (targetTag.organizationId !== organizationId) {
        throw new AppError('Target tag not found in your organization', 404);
      }
    }

    if (sourceTag.organizationId !== targetTag.organizationId) {
      throw new AppError('Tags must belong to the same organization', 400);
    }

    // Get all blogs associated with source tag
    const sourceBlogs = await this.tagRepository.getByBlogId(sourceTagId);
    
    if (sourceBlogs.length > 0) {
      // This would require more complex logic to handle blog-tag associations
      // For now, just update usage count
      await this.tagRepository.update(targetTagId, {
        usageCount: targetTag.usageCount + sourceTag.usageCount
      });
    }

    // Delete source tag
    await this.tagRepository.delete(sourceTagId);

    // Return updated target tag
    return this.tagRepository.findById(targetTagId);
  }

  /**
   * Get tag statistics
   */
  async getTagStatistics(organizationId?: string): Promise<TagStatistics> {
    const stats = await this.tagRepository.getStatistics(organizationId);
    
    // Get recently created tags
    const recentlyCreated = await this.tagRepository.findMany(
      { ...(organizationId && { organizationId }) },
      {
        take: 10,
        orderBy: [{ createdAt: 'desc' }]
      }
    );

    return {
      ...stats,
      recentlyCreated
    };
  }

  /**
   * Validate tag names for bulk operations
   */
  validateTagNames(tagNames: string[]): { valid: string[]; invalid: string[] } {
    const valid: string[] = [];
    const invalid: string[] = [];

    for (const name of tagNames) {
      const trimmed = name?.trim();
      if (!trimmed) {
        invalid.push(name);
      } else if (trimmed.length > 50) {
        invalid.push(name);
      } else {
        valid.push(trimmed);
      }
    }

    return { valid, invalid };
  }
}

export default TagService;