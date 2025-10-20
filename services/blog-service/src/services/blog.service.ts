import { Blog, BlogStatus, BlogVisibility } from '../../prisma/generated/client';
import BlogRepository, { 
  CreateBlogData, 
  UpdateBlogData, 
  BlogFilters, 
  BlogQueryOptions 
} from '../repositories/blog.repository';
import { AppError } from '../utils/AppError';
import { validateSlug, generateSlug, calculateReadingTime } from '../utils/blog.utils';
import { publishedAt } from '../utils/date.utils';
import { getUserServiceClient, UserProfile } from './user-service.client';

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

export interface BlogServiceFilters extends BlogFilters {
  page?: number;
  limit?: number;
}

export interface BlogStats {
  total: number;
  published: number;
  draft: number;
  pending: number;
  scheduled: number;
  archived: number;
  featured: number;
}

export interface CreateBlogServiceData extends Omit<CreateBlogData, 'slug' | 'readingTime'> {
  slug?: string; // Optional, will be auto-generated if not provided
}

export interface BlogWithAuthor extends Blog {
  author?: UserProfile | null;
}

export class BlogService {
  private blogMediaService?: any; // Optional blog media service for media visibility updates

  constructor(private blogRepository: BlogRepository) {}

  /**
   * Set blog media service for media visibility updates
   */
  setBlogMediaService(blogMediaService: any): void {
    this.blogMediaService = blogMediaService;
  }

  /**
   * Create a new blog post with business logic validation
   */
  async createBlog(data: CreateBlogServiceData, authorId: string): Promise<Blog> {
    // Validate required fields
    if (!data.title?.trim()) {
      throw new AppError('Title is required', 400);
    }

    if (!data.content?.trim()) {
      throw new AppError('Content is required', 400);
    }

    // Generate slug if not provided
    let slug = data.slug;
    if (!slug) {
      slug = generateSlug(data.title);
    }

    // Validate slug format
    if (!validateSlug(slug)) {
      throw new AppError('Invalid slug format. Use lowercase letters, numbers, and hyphens only.', 400);
    }

    // Check if slug already exists
    const existingBlog = await this.blogRepository.findBySlug(slug);
    if (existingBlog) {
      throw new AppError('A blog with this slug already exists', 409);
    }

    // Calculate reading time
    const readingTime = calculateReadingTime(data.content);

    // Generate excerpt if not provided
    const excerpt = data.excerpt || this.generateExcerpt(data.content);

    // Prepare blog data
    const blogData: CreateBlogData = {
      ...data,
      slug,
      excerpt,
      readingTime,
      authorId,
      status: data.status || BlogStatus.DRAFT,
      visibility: data.visibility || BlogVisibility.PRIVATE,
      metaKeywords: data.metaKeywords || [],
    };

    // Auto-set publishedAt if status is PUBLISHED
    if (blogData.status === BlogStatus.PUBLISHED && !blogData.publishedAt) {
      blogData.publishedAt = new Date();
    }

    return this.blogRepository.create(blogData);
  }

  /**
   * Get blog by ID with access control
   */
  async getBlogById(id: string, userId?: string, userRole?: string): Promise<Blog | null> {
    const blog = await this.blogRepository.findById(id);
    
    if (!blog) {
      return null;
    }

    // Check access permissions
    if (!this.canAccessBlog(blog, userId, userRole)) {
      throw new AppError('You do not have permission to access this blog', 403);
    }

    return blog;
  }

  /**
   * Get blog by slug with access control
   */
  async getBlogBySlug(slug: string, userId?: string, userRole?: string): Promise<Blog | null> {
    const blog = await this.blogRepository.findBySlug(slug);
    
    if (!blog) {
      return null;
    }

    // Check access permissions
    if (!this.canAccessBlog(blog, userId, userRole)) {
      throw new AppError('You do not have permission to access this blog', 403);
    }

    // Increment view count for published blogs
    if (blog.status === BlogStatus.PUBLISHED) {
      await this.blogRepository.incrementViewCount(blog.id);
      blog.viewCount += 1; // Update the returned object
    }

    return blog;
  }

  /**
   * Enrich blogs with author information from user-service
   */
  private async enrichBlogsWithAuthors(blogs: Blog[]): Promise<BlogWithAuthor[]> {
    if (blogs.length === 0) {
      return [];
    }

    try {
      // Get unique author IDs
      const authorIds = [...new Set(blogs.map(blog => blog.authorId).filter(Boolean))];

      if (authorIds.length === 0) {
        return blogs.map(blog => ({ ...blog, author: { id: 'test', userId: blog.authorId!, firstName: 'Test', displayName: 'Test User' } as any }));
      }

      // Fetch author profiles from user-service
      const userServiceClient = getUserServiceClient();
      const authors = await userServiceClient.getUserProfiles(authorIds);

      // Create author map for quick lookup
      const authorMap = new Map<string, UserProfile>();
      authors.forEach(author => {
        authorMap.set(author.userId, author);
      });

      // Enrich blogs with author info
      return blogs.map(blog => ({
        ...blog,
        author: blog.authorId ? authorMap.get(blog.authorId) || { id: 'fallback', userId: blog.authorId, firstName: 'Fallback', displayName: 'Fallback User' } as any : null
      }));
    } catch (error) {
      console.error('Failed to enrich blogs with author info:', error);
      // Return blogs with fallback author info
      return blogs.map(blog => ({ ...blog, author: { id: 'error', userId: blog.authorId!, firstName: 'Error', displayName: 'Error User' } as any }));
    }
  }

  /**
   * Get paginated blogs with filters
   */
  async getBlogs(
    filters: BlogServiceFilters = {},
    userId?: string,
    userRole?: string
  ): Promise<PaginatedResponse<BlogWithAuthor>> {
    const page = Math.max(1, filters.page || 1);
    const limit = Math.min(100, Math.max(1, filters.limit || 10));
    const skip = (page - 1) * limit;

    // Apply access control filters
    const repositoryFilters = this.applyAccessControlFilters(filters, userId, userRole);

    const options: BlogQueryOptions = {
      skip,
      take: limit,
    };

    const [blogs, total] = await Promise.all([
      this.blogRepository.findMany(repositoryFilters, options),
      this.blogRepository.count(repositoryFilters)
    ]);

    // Enrich blogs with author information
    const enrichedBlogs = await this.enrichBlogsWithAuthors(blogs);

    const totalPages = Math.ceil(total / limit);

    return {
      data: enrichedBlogs,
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
   * Update blog with validation and access control
   */
  async updateBlog(
    id: string, 
    data: UpdateBlogData, 
    userId: string, 
    userRole?: string
  ): Promise<Blog | null> {
    console.log('updateBlog called with:', {
      blogId: id,
      userId,
      userRole,
      updateFields: Object.keys(data)
    });

    const existingBlog = await this.blogRepository.findById(id);
    
    if (!existingBlog) {
      console.log('❌ Blog not found:', id);
      throw new AppError('Blog not found', 404);
    }

    console.log('📝 Found existing blog:', {
      id: existingBlog.id,
      title: existingBlog.title,
      authorId: existingBlog.authorId,
      status: existingBlog.status,
      visibility: existingBlog.visibility
    });

    // Check update permissions
    if (!this.canEditBlog(existingBlog, userId, userRole)) {
      console.log('❌ Permission check failed in updateBlog');
      throw new AppError('You do not have permission to edit this blog', 403);
    }

    console.log('✅ Permission check passed, proceeding with update');

    // Validate slug if provided
    if (data.slug && data.slug !== existingBlog.slug) {
      if (!validateSlug(data.slug)) {
        throw new AppError('Invalid slug format', 400);
      }

      const slugExists = await this.blogRepository.findBySlug(data.slug);
      if (slugExists) {
        throw new AppError('A blog with this slug already exists', 409);
      }
    }

    // Recalculate reading time if content changed
    if (data.content && data.content !== existingBlog.content) {
      data.readingTime = calculateReadingTime(data.content);
    }

    // Auto-set publishedAt when publishing
    if (data.status === BlogStatus.PUBLISHED && existingBlog.status !== BlogStatus.PUBLISHED) {
      data.publishedAt = new Date();
    }

    // Clear publishedAt when unpublishing
    if (data.status === BlogStatus.DRAFT && existingBlog.status === BlogStatus.PUBLISHED) {
      delete (data as any).publishedAt;
    }

    const updatedBlog = await this.blogRepository.update(id, data);

    if (!updatedBlog) {
      throw new AppError('Failed to update blog', 500);
    }

    // Update media visibility if status or visibility changed
    if (
      (data.status && data.status !== existingBlog.status) ||
      (data.visibility && data.visibility !== existingBlog.visibility)
    ) {
      // Notify about status/visibility change for media update
      this.handleMediaVisibilityUpdate(
        id,
        updatedBlog.status,
        updatedBlog.visibility,
        userId
      ).catch(error => {
        console.error('Failed to update media visibility:', error);
        // Don't fail the blog update if media visibility update fails
      });
    }

    return updatedBlog;
  }

  /**
   * Delete blog with access control
   */
  async deleteBlog(id: string, userId: string, userRole?: string, permanent = false): Promise<boolean> {
    const blog = await this.blogRepository.findById(id);
    
    if (!blog) {
      throw new AppError('Blog not found', 404);
    }

    // Check delete permissions
    if (!this.canDeleteBlog(blog, userId, userRole)) {
      throw new AppError('You do not have permission to delete this blog', 403);
    }

    const result = permanent 
      ? await this.blogRepository.delete(id)
      : await this.blogRepository.softDelete(id);

    return result !== null;
  }

  /**
   * Publish blog
   */
  async publishBlog(id: string, userId: string, userRole?: string): Promise<Blog | null> {
    const blog = await this.blogRepository.findById(id);
    
    if (!blog) {
      throw new AppError('Blog not found', 404);
    }

    if (!this.canPublishBlog(blog, userId, userRole)) {
      throw new AppError('You do not have permission to publish this blog', 403);
    }

    if (blog.status === BlogStatus.PUBLISHED) {
      throw new AppError('Blog is already published', 400);
    }

    return this.blogRepository.publish(id);
  }

  /**
   * Unpublish blog
   */
  async unpublishBlog(id: string, userId: string, userRole?: string): Promise<Blog | null> {
    const blog = await this.blogRepository.findById(id);
    
    if (!blog) {
      throw new AppError('Blog not found', 404);
    }

    if (!this.canPublishBlog(blog, userId, userRole)) {
      throw new AppError('You do not have permission to unpublish this blog', 403);
    }

    if (blog.status !== BlogStatus.PUBLISHED) {
      throw new AppError('Blog is not published', 400);
    }

    return this.blogRepository.unpublish(id);
  }

  /**
   * Schedule blog for publishing
   */
  async scheduleBlog(
    id: string, 
    scheduledAt: Date, 
    userId: string, 
    userRole?: string
  ): Promise<Blog | null> {
    const blog = await this.blogRepository.findById(id);
    
    if (!blog) {
      throw new AppError('Blog not found', 404);
    }

    if (!this.canPublishBlog(blog, userId, userRole)) {
      throw new AppError('You do not have permission to schedule this blog', 403);
    }

    if (scheduledAt <= new Date()) {
      throw new AppError('Scheduled time must be in the future', 400);
    }

    return this.blogRepository.schedule(id, scheduledAt);
  }

  /**
   * Toggle featured status
   */
  async toggleFeatured(
    id: string, 
    isFeatured: boolean, 
    userId: string, 
    userRole?: string
  ): Promise<Blog | null> {
    const blog = await this.blogRepository.findById(id);
    
    if (!blog) {
      throw new AppError('Blog not found', 404);
    }

    if (!this.canFeatureBlog(blog, userId, userRole)) {
      throw new AppError('You do not have permission to feature this blog', 403);
    }

    return this.blogRepository.toggleFeatured(id, isFeatured);
  }

  /**
   * Get published blogs only (public API)
   */
  async getPublishedBlogs(
    filters: BlogServiceFilters = {}
  ): Promise<PaginatedResponse<BlogWithAuthor>> {
    return this.getBlogs({
      ...filters,
      status: BlogStatus.PUBLISHED,
      visibility: BlogVisibility.PUBLIC
    });
  }

  /**
   * Get featured blogs
   */
  async getFeaturedBlogs(
    filters: BlogServiceFilters = {}
  ): Promise<PaginatedResponse<BlogWithAuthor>> {
    return this.getBlogs({
      ...filters,
      isFeatured: true,
      status: BlogStatus.PUBLISHED,
      visibility: BlogVisibility.PUBLIC
    });
  }

  /**
   * Search blogs
   */
  async searchBlogs(
    query: string,
    filters: BlogServiceFilters = {},
    userId?: string,
    userRole?: string
  ): Promise<PaginatedResponse<BlogWithAuthor>> {
    if (!query?.trim()) {
      throw new AppError('Search query is required', 400);
    }

    return this.getBlogs({
      ...filters,
      search: query.trim()
    }, userId, userRole);
  }

  /**
   * Get blog statistics
   */
  async getBlogStats(organizationId?: string, authorId?: string): Promise<BlogStats> {
    const baseFilters: BlogFilters = {};
    if (organizationId) baseFilters.organizationId = organizationId;
    if (authorId) baseFilters.authorId = authorId;

    const [
      total,
      published,
      draft,
      pending,
      scheduled,
      archived,
      featured
    ] = await Promise.all([
      this.blogRepository.count(baseFilters),
      this.blogRepository.count({ ...baseFilters, status: BlogStatus.PUBLISHED }),
      this.blogRepository.count({ ...baseFilters, status: BlogStatus.DRAFT }),
      this.blogRepository.count({ ...baseFilters, status: BlogStatus.PENDING }),
      this.blogRepository.count({ ...baseFilters, status: BlogStatus.SCHEDULED }),
      this.blogRepository.count({ ...baseFilters, status: BlogStatus.ARCHIVED }),
      this.blogRepository.count({ ...baseFilters, isFeatured: true })
    ]);

    return {
      total,
      published,
      draft,
      pending,
      scheduled,
      archived,
      featured
    };
  }

  /**
   * Handle media visibility update when blog status/visibility changes
   */
  private async handleMediaVisibilityUpdate(
    blogId: string,
    blogStatus: BlogStatus,
    blogVisibility: BlogVisibility,
    userId: string
  ): Promise<void> {
    if (!this.blogMediaService) {
      return; // No media service configured
    }

    try {
      await this.blogMediaService.updateMediaVisibilityForBlog(
        blogId,
        blogStatus,
        blogVisibility,
        userId
      );
    } catch (error) {
      console.error('Failed to update media visibility:', error);
      throw error;
    }
  }

  // Private helper methods

  /**
   * Check if user can access blog
   */
  private canAccessBlog(blog: Blog, userId?: string, userRole?: string): boolean {
    console.log('🔐 canAccessBlog check:', {
      blogId: blog.id,
      visibility: blog.visibility,
      status: blog.status,
      authorId: blog.authorId,
      userId,
      userRole
    });

    // Public blogs can be accessed by anyone
    if (blog.visibility === BlogVisibility.PUBLIC && blog.status === BlogStatus.PUBLISHED) {
      console.log('✅ Access granted: Public published blog');
      return true;
    }

    // Must be logged in for other blogs
    if (!userId) {
      console.log('❌ Access denied: Not logged in');
      return false;
    }

    // Author can always access their own blogs
    if (blog.authorId === userId) {
      console.log('✅ Access granted: Blog author');
      return true;
    }

    // Super Admin can access all blogs
    if (userRole === 'SUPER_ADMIN') {
      console.log('✅ Access granted: Super Admin');
      return true;
    }

    // Organization members can access organization blogs
    if (blog.visibility === BlogVisibility.ORGANIZATION && blog.organizationId) {
      // TODO: Check if user is member of the organization
      console.log('✅ Access granted: Organization blog (placeholder)');
      return true; // Placeholder - implement organization membership check
    }

    console.log('❌ Access denied: No matching access rule');
    return false;
  }

  /**
   * Check if user can edit blog
   */
  private canEditBlog(blog: Blog, userId: string, userRole?: string): boolean {
    console.log('canEditBlog check:', {
      blogId: blog.id,
      blogAuthorId: blog.authorId,
      userId,
      userRole,
      organizationId: blog.organizationId,
      blogTitle: blog.title
    });

    // Author can edit their own blogs
    if (blog.authorId === userId) {
      console.log('✅ Permission granted: User is the author');
      return true;
    }

    // Super Admin can edit all blogs (normalize role casing/aliases)
    if (userRole === 'SUPER_ADMIN' || userRole === 'Super Admin') {
      console.log('✅ Permission granted: User is Super Admin');
      return true;
    }

    // Organization Admin can edit organization blogs
    if (userRole === 'ORG_ADMIN' && blog.organizationId) {
      console.log('✅ Permission granted: User is Org Admin for organization blog');
      // TODO: Check if user is admin of the organization
      return true; // Placeholder
    }

    console.log('❌ Permission denied: User cannot edit this blog');
    return false;
  }

  /**
   * Check if user can delete blog
   */
  private canDeleteBlog(blog: Blog, userId: string, userRole?: string): boolean {
    // Same permissions as editing for now
    return this.canEditBlog(blog, userId, userRole);
  }

  /**
   * Check if user can publish blog
   */
  private canPublishBlog(blog: Blog, userId: string, userRole?: string): boolean {
    // Author can publish their own blogs
    if (blog.authorId === userId) return true;

    // Super Admin can publish all blogs
    if (userRole === 'SUPER_ADMIN') return true;

    // Organization Admin or Content Manager can publish organization blogs
    if ((userRole === 'ORG_ADMIN' || userRole === 'CONTENT_MANAGER') && blog.organizationId) {
      // TODO: Check organization membership and role
      return true; // Placeholder
    }

    return false;
  }

  /**
   * Like a blog post
   */
  async likeBlog(blogId: string, userId: string): Promise<boolean> {
    try {
      // Check if blog exists and is published
      const blog = await this.blogRepository.findById(blogId);
      if (!blog) {
        throw AppError.notFound('Blog not found');
      }

      if (blog.status !== BlogStatus.PUBLISHED) {
        throw AppError.badRequest('Cannot like unpublished blog');
      }

      // Create like (repository handles duplicate check)
      await this.blogRepository.createLike(blogId, userId);

      // Update like count
      await this.blogRepository.updateLikeCount(blogId);

      return true;
    } catch (error) {
      console.error('Error liking blog:', error);
      throw error;
    }
  }

  /**
   * Unlike a blog post
   */
  async unlikeBlog(blogId: string, userId: string): Promise<boolean> {
    try {
      // Check if blog exists
      const blog = await this.blogRepository.findById(blogId);
      if (!blog) {
        throw AppError.notFound('Blog not found');
      }

      // Remove like
      await this.blogRepository.deleteLike(blogId, userId);

      // Update like count
      await this.blogRepository.updateLikeCount(blogId);

      return true;
    } catch (error) {
      console.error('Error unliking blog:', error);
      throw error;
    }
  }

  /**
   * Check if user liked a blog
   */
  async hasUserLikedBlog(blogId: string, userId: string): Promise<boolean> {
    try {
      return await this.blogRepository.hasUserLiked(blogId, userId);
    } catch (error) {
      console.error('Error checking if user liked blog:', error);
      return false;
    }
  }

  /**
   * Check if user can feature blog
   */
  private canFeatureBlog(blog: Blog, userId: string, userRole?: string): boolean {
    // Only admins can feature blogs
    return userRole === 'SUPER_ADMIN' || userRole === 'ORG_ADMIN';
  }

  /**
   * Apply access control filters
   */
  private applyAccessControlFilters(
    filters: BlogServiceFilters,
    userId?: string,
    userRole?: string
  ): BlogFilters {
    console.log('🔍 applyAccessControlFilters called with:', { userId, userRole, filters });

    const accessFilters: BlogFilters = { ...filters };

    // If not authenticated, only show public published blogs
    if (!userId) {
      console.log('🔒 User not authenticated - showing only PUBLIC PUBLISHED blogs');
      accessFilters.visibility = BlogVisibility.PUBLIC;
      accessFilters.status = BlogStatus.PUBLISHED;
      return accessFilters;
    }

    // Super Admin can see all blogs
    if (userRole === 'SUPER_ADMIN') {
      console.log('👑 User is SUPER_ADMIN - showing all blogs');
      return accessFilters;
    }

    console.log('👤 User has role:', userRole, '- applying default filters');

    // For other users, apply visibility rules
    // TODO: Implement more sophisticated access control based on organization membership

    return accessFilters;
  }

  /**
   * Generate excerpt from content
   */
  private generateExcerpt(content: string, maxLength = 160): string {
    // Remove HTML tags
    const plainText = content.replace(/<[^>]*>/g, '');
    
    // Trim and limit length
    const trimmed = plainText.trim();
    if (trimmed.length <= maxLength) {
      return trimmed;
    }

    // Find last complete word within limit
    const truncated = trimmed.substring(0, maxLength);
    const lastSpaceIndex = truncated.lastIndexOf(' ');
    
    return lastSpaceIndex > 0 
      ? truncated.substring(0, lastSpaceIndex) + '...'
      : truncated + '...';
  }
}

export default BlogService;