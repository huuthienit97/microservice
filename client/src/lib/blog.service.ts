/**
 * Blog Service Client
 * Kết nối với Blog Service (Port 7004)
 */

const BLOG_SERVICE_URL = process.env.NEXT_PUBLIC_BLOG_SERVICE_URL || 'http://localhost:7004';

// Enums matching database schema
export enum BlogStatus {
  DRAFT = 'DRAFT',
  PENDING = 'PENDING',
  PUBLISHED = 'PUBLISHED',
  SCHEDULED = 'SCHEDULED',
  ARCHIVED = 'ARCHIVED',
  REJECTED = 'REJECTED'
}

export enum BlogVisibility {
  PRIVATE = 'PRIVATE',
  ORGANIZATION = 'ORGANIZATION',
  PUBLIC = 'PUBLIC'
}

export enum MediaType {
  IMAGE = 'IMAGE',
  VIDEO = 'VIDEO',
  AUDIO = 'AUDIO',
  DOCUMENT = 'DOCUMENT',
  EMBED = 'EMBED'
}

export enum UsageType {
  FEATURED = 'FEATURED',
  CONTENT = 'CONTENT',
  GALLERY = 'GALLERY',
  ATTACHMENT = 'ATTACHMENT'
}

// Blog Statistics Interface
export interface BlogStats {
  totalBlogs: number;
  publishedBlogs: number;
  draftBlogs: number;
  scheduledBlogs: number;
  totalViews: number;
  totalLikes: number;
  totalComments: number;
  totalShares: number;
  popularBlogs?: Array<{
    id: string;
    title: string;
    viewCount: number;
    likeCount: number;
    commentCount: number;
    publishedAt: string;
  }>;
  recentActivity?: Array<{
    type: 'create' | 'publish' | 'update' | 'delete';
    blogTitle: string;
    timestamp: string;
    authorName: string;
  }>;
  categoryBreakdown?: Array<{
    categoryName: string;
    blogCount: number;
    percentage: number;
  }>;
  monthlyGrowth?: Array<{
    month: string;
    blogCount: number;
    viewCount: number;
  }>;
}

// Core Blog Interface
export interface Blog {
  id: string;
  title: string;
  slug: string;
  content: string;
  excerpt?: string;
  featuredImageId?: string;
  authorId: string;
  organizationId?: string;
  categoryId?: string;
  status: BlogStatus;
  visibility: BlogVisibility;

  // Populated fields from API
  categories?: Array<{
    id: string;
    name: string;
    slug: string;
    color?: string;
  }>;

  // SEO Fields
  metaTitle?: string;
  metaDescription?: string;
  metaKeywords: string[];
  canonicalUrl?: string;

  // Engagement Metrics
  readingTime?: number;
  viewCount: number;
  likeCount: number;
  commentCount: number;
  shareCount: number;

  // Publication Management
  isFeatured: boolean;
  isPinned: boolean;
  publishedAt?: string;
  scheduledAt?: string;

  // Audit Fields
  createdAt: string;
  updatedAt: string;

  // Relations
  category?: Category;
  tags?: Tag[];
  author?: {
    id: string;
    firstName?: string;
    lastName?: string;
    displayName?: string;
    avatarUrl?: string;
  };
}

// Category Interface
export interface Category {
  id: string;
  name: string;
  slug: string;
  description?: string;
  organizationId?: string;
  parentId?: string;
  level: number;
  path?: string;
  color?: string;
  icon?: string;
  coverImageId?: string;
  isActive: boolean;
  sortOrder: number;
  blogCount: number;
  metaTitle?: string;
  metaDescription?: string;
  createdBy: string;
  createdAt: string;
  updatedAt: string;
  children?: Category[];
}

// Tag Interface
export interface Tag {
  id: string;
  name: string;
  slug: string;
  description?: string;
  organizationId?: string;
  color?: string;
  usageCount: number;
  isTrending: boolean;
  createdBy?: string;
  createdAt: string;
  updatedAt: string;
}

// Blog Media Interface
export interface BlogMedia {
  id: string;
  blogId: string;
  storageFileId: string;
  mediaType: MediaType;
  usageType: UsageType;
  position: number;
  altText?: string;
  caption?: string;
  title?: string;
  description?: string;
  sizes?: {
    original?: string;
    large?: string;
    medium?: string;
    small?: string;
    thumbnail?: string;
  };
  isFeatured: boolean;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

// Comment Interface
export interface BlogComment {
  id: string;
  blogId: string;
  authorId: string;
  content: string;
  contentHtml?: string;
  parentId?: string;
  threadDepth: number;
  status: 'PENDING' | 'APPROVED' | 'REJECTED' | 'SPAM' | 'HIDDEN';
  moderatedBy?: string;
  moderatedAt?: string;
  moderationReason?: string;
  likeCount: number;
  replyCount: number;
  ipAddress?: string;
  userAgent?: string;
  createdAt: string;
  updatedAt: string;
  author?: {
    id: string;
    firstName?: string;
    lastName?: string;
    displayName?: string;
    avatarUrl?: string;
  };
  replies?: BlogComment[];
}

// API Response Types
export interface ApiResponse<T> {
  success: boolean;
  data?: T;
  message?: string;
  error?: {
    code: string;
    message: string;
  };
}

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

// Filter Types
export interface BlogFilters {
  page?: number;
  limit?: number;
  search?: string;
  status?: BlogStatus;
  visibility?: BlogVisibility;
  categoryId?: string;
  tags?: string[];
  authorId?: string;
  organizationId?: string;
  isFeatured?: boolean;
  sortBy?: 'createdAt' | 'publishedAt' | 'viewCount' | 'likeCount';
  sortOrder?: 'asc' | 'desc';
}

export interface CategoryFilters {
  organizationId?: string;
  isActive?: boolean;
  parentId?: string;
  search?: string;
}

export interface TagFilters {
  organizationId?: string;
  isTrending?: boolean;
  search?: string;
}

// Create/Update Types
export interface CreateBlogData {
  title: string;
  content: string;
  excerpt?: string;
  categoryId?: string;
  featuredImageId?: string;
  status?: BlogStatus;
  visibility?: BlogVisibility;
  metaTitle?: string;
  metaDescription?: string;
  metaKeywords?: string[];
  canonicalUrl?: string;
  isFeatured?: boolean;
  isPinned?: boolean;
  scheduledAt?: string;
  tagIds?: string[];
}

export interface UpdateBlogData extends Partial<CreateBlogData> {
  slug?: string;
}

export interface CreateCategoryData {
  name: string;
  description?: string;
  parentId?: string;
  color?: string;
  icon?: string;
}

export interface CreateTagData {
  name: string;
  description?: string;
  color?: string;
}

export interface BlogMediaUploadData {
  file: File;
  mediaType: MediaType;
  usageType: UsageType;
  position?: number;
  altText?: string;
  caption?: string;
  title?: string;
  description?: string;
}

export interface CreateCommentData {
  content: string;
  parentId?: string;
}

// Analytics Types
export interface BlogAnalytics {
  blogId: string;
  date: string;
  views: number;
  uniqueViews: number;
  anonymousViews: number;
  likes: number;
  comments: number;
  shares: number;
  avgReadingTime?: number;
  avgScrollDepth?: number;
  bounceRate?: number;
  directTraffic: number;
  socialTraffic: number;
  searchTraffic: number;
  referrerTraffic: number;
  topCountries?: any;
  updatedAt: string;
}

// Service Class
class BlogService {
  private readonly baseURL: string;

  constructor() {
    this.baseURL = BLOG_SERVICE_URL;
  }

  private getAuthHeaders(): HeadersInit {
    if (typeof window !== 'undefined') {
      // Try multiple token keys to be compatible with different auth services
      const token = localStorage.getItem('auth_token') ||
                   localStorage.getItem('token') ||
                   sessionStorage.getItem('auth_token') ||
                   sessionStorage.getItem('token');

      if (token) {
        return {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        };
      } else {
        console.warn('⚠️ BlogService: No auth token found in localStorage');
        return {
          'Content-Type': 'application/json'
        };
      }
    }
    return {
      'Content-Type': 'application/json'
    };
  }

  private async request<T>(
    endpoint: string,
    options: RequestInit = {}
  ): Promise<T> {
    const url = `${this.baseURL}${endpoint}`;

    try {
      const headers = {
        ...this.getAuthHeaders(),
        ...options.headers,
      };

      const response = await fetch(url, {
        ...options,
        headers,
      });


      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));

        // Handle authentication errors
        if (response.status === 401) {
          console.warn('🔐 Blog Service: Authentication failed, token may be expired');

          // Try to refresh token automatically
          try {
            // Import auth service dynamically to avoid circular dependency
            const { authService } = await import('./auth.service');
            const newToken = await authService.refreshToken();

            if (newToken) {

              // Retry the request with new token
              const retryResponse = await fetch(url, {
                ...options,
                headers: {
                  ...this.getAuthHeaders(),
                  ...options.headers,
                },
              });

              if (retryResponse.ok) {
                return await retryResponse.json();
              }
            }
          } catch (refreshError) {
            console.error('❌ Blog Service: Token refresh failed:', refreshError);
          }

          // If we reach here, authentication failed completely
          throw new Error('Authentication failed. Please login again.');
        }

        throw new Error(errorData.error?.message || errorData.message || `HTTP ${response.status}`);
      }

      const jsonData = await response.json();
      return jsonData;
    } catch (error) {
      console.error('❌ Blog Service Request Error:', error);
      throw error;
    }
  }

  // ========== HEALTH CHECK ==========
  async healthCheck(): Promise<{ success: boolean; services: any }> {
    return this.request('/health');
  }

  // ========== BLOG MANAGEMENT ==========

  // Get published blogs (public access)
  async getPublishedBlogs(filters: BlogFilters = {}): Promise<{ items: Blog[]; pagination: any }> {
    const params = new URLSearchParams();

    Object.entries(filters).forEach(([key, value]) => {
      if (value !== undefined && value !== null) {
        if (Array.isArray(value)) {
          value.forEach(v => params.append(key, v.toString()));
        } else {
          params.append(key, value.toString());
        }
      }
    });

    const response = await this.request<ApiResponse<Blog[]> & { meta: any }>(
      `/api/blogs/published?${params}`
    );

    if (!response.success || !response.data) {
      throw new Error(response.error?.message || 'Failed to fetch blogs');
    }

    // Transform API response to match BlogList expectations

    const result = {
      items: response.data,
      pagination: response.meta
    };

    return result;
  }

  // Get all blogs (admin access)
  async getBlogs(filters: BlogFilters = {}): Promise<Blog[]> {
    const params = new URLSearchParams();

    Object.entries(filters).forEach(([key, value]) => {
      if (value !== undefined && value !== null) {
        if (Array.isArray(value)) {
          value.forEach(v => params.append(key, v.toString()));
        } else {
          params.append(key, value.toString());
        }
      }
    });

    const response = await this.request<ApiResponse<Blog[]>>(
      `/api/blogs?${params}`
    );

    if (!response.success || !response.data) {
      throw new Error(response.error?.message || 'Failed to fetch blogs');
    }

    return response.data;
  }

  // Get blog statistics/analytics
  async getBlogStats(organizationId?: string, authorId?: string): Promise<BlogStats> {
    const params = new URLSearchParams();

    if (organizationId) {
      params.append('organizationId', organizationId);
    }

    const response = await this.request<ApiResponse<{ dashboard: BlogStats }>>(
      `/api/analytics/dashboard?${params}`
    );

    if (!response.success || !response.data?.dashboard) {
      throw new Error(response.error?.message || 'Failed to fetch blog stats');
    }

    return response.data.dashboard;
  }

  // Like a blog post
  async likeBlog(blogId: string): Promise<{ liked: boolean }> {
    const response = await this.request<ApiResponse<{ liked: boolean }>>(
      `/api/blogs/${blogId}/like`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        }
      }
    );

    if (!response.success || !response.data) {
      throw new Error(response.error?.message || 'Failed to like blog');
    }

    return response.data;
  }

  // Unlike a blog post
  async unlikeBlog(blogId: string): Promise<{ liked: boolean }> {
    const response = await this.request<ApiResponse<{ liked: boolean }>>(
      `/api/blogs/${blogId}/like`,
      {
        method: 'DELETE',
        headers: {
          'Content-Type': 'application/json'
        }
      }
    );

    if (!response.success || !response.data) {
      throw new Error(response.error?.message || 'Failed to unlike blog');
    }

    return response.data;
  }

  // Check if user liked a blog
  async hasUserLikedBlog(blogId: string): Promise<boolean> {
    const response = await this.request<ApiResponse<{ liked: boolean }>>(
      `/api/blogs/${blogId}/liked`
    );

    if (!response.success || !response.data) {
      throw new Error(response.error?.message || 'Failed to check like status');
    }

    return response.data.liked;
  }


  // Get featured blogs
  async getFeaturedBlogs(filters: BlogFilters = {}): Promise<PaginatedResponse<Blog>> {
    const params = new URLSearchParams();

    Object.entries(filters).forEach(([key, value]) => {
      if (value !== undefined && value !== null) {
        if (Array.isArray(value)) {
          value.forEach(v => params.append(key, v.toString()));
        } else {
          params.append(key, value.toString());
        }
      }
    });

    const response = await this.request<ApiResponse<PaginatedResponse<Blog>>>(
      `/api/blogs/featured?${params}`
    );

    if (!response.success || !response.data) {
      throw new Error(response.error?.message || 'Failed to fetch featured blogs');
    }

    return response.data;
  }

  // Get blog by slug (public access)
  async getBlogBySlug(slug: string): Promise<Blog> {
    const response = await this.request<ApiResponse<Blog>>(`/api/blogs/slug/${slug}`);

    if (!response.success || !response.data) {
      throw new Error(response.error?.message || 'Failed to fetch blog');
    }

    return response.data;
  }

  // Get user's blogs (authenticated)
  async getMyBlogs(filters: BlogFilters = {}): Promise<{ items: Blog[]; pagination: any }> {
    const params = new URLSearchParams();

    Object.entries(filters).forEach(([key, value]) => {
      if (value !== undefined && value !== null) {
        if (Array.isArray(value)) {
          value.forEach(v => params.append(key, v.toString()));
        } else {
          params.append(key, value.toString());
        }
      }
    });

    const response = await this.request<ApiResponse<Blog[]> & { meta: any }>(
      `/api/blogs/my?${params}`
    );

    if (!response.success || !response.data) {
      throw new Error(response.error?.message || 'Failed to fetch my blogs');
    }

    // Transform API response to match BlogList expectations
    return {
      items: response.data,
      pagination: response.meta
    };
  }

  // Get blog by ID
  async getBlog(id: string): Promise<Blog> {
    const response = await this.request<ApiResponse<Blog>>(`/api/blogs/${id}`);

    if (!response.success || !response.data) {
      throw new Error(response.error?.message || 'Failed to fetch blog');
    }

    return response.data;
  }

  // Create blog
  async createBlog(blogData: CreateBlogData): Promise<Blog> {
    const response = await this.request<ApiResponse<Blog>>('/api/blogs', {
      method: 'POST',
      body: JSON.stringify(blogData),
    });

    if (!response.success || !response.data) {
      throw new Error(response.error?.message || 'Failed to create blog');
    }

    return response.data;
  }

  // Update blog
  async updateBlog(id: string, blogData: UpdateBlogData): Promise<Blog> {
    const response = await this.request<ApiResponse<Blog>>(`/api/blogs/${id}`, {
      method: 'PUT',
      body: JSON.stringify(blogData),
    });

    if (!response.success || !response.data) {
      throw new Error(response.error?.message || 'Failed to update blog');
    }

    return response.data;
  }

  // Delete blog
  async deleteBlog(id: string): Promise<void> {
    const response = await this.request<ApiResponse<void>>(`/api/blogs/${id}`, {
      method: 'DELETE',
    });

    if (!response.success) {
      throw new Error(response.error?.message || 'Failed to delete blog');
    }
  }

  // Submit blog for approval
  async submitBlog(id: string): Promise<Blog> {
    const response = await this.request<ApiResponse<Blog>>(`/api/blogs/${id}/submit`, {
      method: 'POST',
    });

    if (!response.success || !response.data) {
      throw new Error(response.error?.message || 'Failed to submit blog');
    }

    return response.data;
  }

  // Publish blog
  async publishBlog(id: string): Promise<Blog> {
    const response = await this.request<ApiResponse<Blog>>(`/api/blogs/${id}/publish`, {
      method: 'POST',
    });

    if (!response.success || !response.data) {
      throw new Error(response.error?.message || 'Failed to publish blog');
    }

    return response.data;
  }

  // Unpublish blog
  async unpublishBlog(id: string): Promise<Blog> {
    const response = await this.request<ApiResponse<Blog>>(`/api/blogs/${id}/unpublish`, {
      method: 'POST',
    });

    if (!response.success || !response.data) {
      throw new Error(response.error?.message || 'Failed to unpublish blog');
    }

    return response.data;
  }

  // Like/unlike blog
  async toggleLike(blogId: string): Promise<{ liked: boolean; likeCount: number }> {
    const response = await this.request<ApiResponse<{ liked: boolean; likeCount: number }>>(
      `/api/blogs/${blogId}/like`,
      {
        method: 'POST',
      }
    );

    if (!response.success || !response.data) {
      throw new Error(response.error?.message || 'Failed to toggle like');
    }

    return response.data;
  }

  // ========== CATEGORY MANAGEMENT ==========

  // Get categories (public)
  async getCategories(filters: CategoryFilters = {}): Promise<Category[]> {
    // Use public endpoint for categories to avoid authentication issues
    const response = await fetch(`${this.baseURL}/api/categories/public/tree`);

    if (!response.ok) {
      throw new Error(`Failed to fetch categories: ${response.status}`);
    }

    const data = await response.json();
    if (!data.success || !data.data) {
      throw new Error(data.error?.message || 'Failed to fetch categories');
    }

    // Flatten the tree structure for easier use
    const flattenCategories = (categories: any[]): Category[] => {
      return categories.flatMap(cat => [
        {
          id: cat.id,
          name: cat.name,
          slug: cat.slug,
          description: cat.description,
          organizationId: cat.organizationId,
          parentId: cat.parentId,
          level: cat.level,
          path: cat.path,
          color: cat.color,
          icon: cat.icon,
          coverImageId: cat.coverImageId,
          isActive: cat.isActive,
          sortOrder: cat.sortOrder,
          blogCount: cat.blogCount,
          metaTitle: cat.metaTitle,
          metaDescription: cat.metaDescription,
          createdBy: cat.createdBy,
          createdAt: cat.createdAt,
          updatedAt: cat.updatedAt
        },
        ...flattenCategories(cat.children || [])
      ]);
    };

    return flattenCategories(data.data);
  }

  // Get category tree (public)
  async getCategoryTree(): Promise<Category[]> {
    const response = await this.request<ApiResponse<Category[]>>('/api/categories/public/tree');

    if (!response.success || !response.data) {
      throw new Error(response.error?.message || 'Failed to fetch category tree');
    }

    return response.data;
  }

  // Create category
  async createCategory(categoryData: CreateCategoryData): Promise<Category> {
    const response = await this.request<ApiResponse<Category>>('/api/categories', {
      method: 'POST',
      body: JSON.stringify(categoryData),
    });

    if (!response.success || !response.data) {
      throw new Error(response.error?.message || 'Failed to create category');
    }

    return response.data;
  }

  // ========== TAG MANAGEMENT ==========

  // Get tags (public)
  async getTags(filters: TagFilters = {}): Promise<Tag[]> {
    // Use public trending tags endpoint to avoid authentication issues
    const response = await fetch(`${this.baseURL}/api/tags/public/trending`);

    if (!response.ok) {
      throw new Error(`Failed to fetch tags: ${response.status}`);
    }

    const data = await response.json();
    if (!data.success || !data.data) {
      throw new Error(data.error?.message || 'Failed to fetch tags');
    }

    return data.data;
  }

  // Get trending tags (public)
  async getTrendingTags(): Promise<Tag[]> {
    const response = await this.request<ApiResponse<Tag[]>>('/api/tags/public/trending');

    if (!response.success || !response.data) {
      throw new Error(response.error?.message || 'Failed to fetch trending tags');
    }

    return response.data;
  }

  // Search tags (public)
  async searchTags(query: string): Promise<Tag[]> {
    const response = await this.request<ApiResponse<Tag[]>>(
      `/api/tags/public/search?q=${encodeURIComponent(query)}`
    );

    if (!response.success || !response.data) {
      throw new Error(response.error?.message || 'Failed to search tags');
    }

    return response.data;
  }

  // Create tag
  async createTag(tagData: CreateTagData): Promise<Tag> {
    const response = await this.request<ApiResponse<Tag>>('/api/tags', {
      method: 'POST',
      body: JSON.stringify(tagData),
    });

    if (!response.success || !response.data) {
      throw new Error(response.error?.message || 'Failed to create tag');
    }

    return response.data;
  }

  // ========== MEDIA MANAGEMENT ==========

  // Get blog media
  async getBlogMedia(blogId: string): Promise<BlogMedia[]> {
    const response = await this.request<ApiResponse<BlogMedia[]>>(
      `/api/blogs/${blogId}/media`
    );

    if (!response.success || !response.data) {
      throw new Error(response.error?.message || 'Failed to fetch blog media');
    }

    return response.data;
  }

  // Upload media to blog
  async uploadBlogMedia(blogId: string, uploadData: BlogMediaUploadData): Promise<BlogMedia> {
    const formData = new FormData();
    formData.append('file', uploadData.file);
    formData.append('mediaType', uploadData.mediaType);
    formData.append('usageType', uploadData.usageType);

    if (uploadData.position !== undefined) {
      formData.append('position', uploadData.position.toString());
    }
    if (uploadData.altText) formData.append('altText', uploadData.altText);
    if (uploadData.caption) formData.append('caption', uploadData.caption);
    if (uploadData.title) formData.append('title', uploadData.title);
    if (uploadData.description) formData.append('description', uploadData.description);

    const response = await this.request<ApiResponse<BlogMedia>>(
      `/api/blogs/${blogId}/media`,
      {
        method: 'POST',
        headers: {
          ...this.getAuthHeaders(),
          // Remove Content-Type header for FormData
          'Content-Type': undefined as any,
        },
        body: formData,
      }
    );

    if (!response.success || !response.data) {
      throw new Error(response.error?.message || 'Failed to upload media');
    }

    return response.data;
  }

  // Get featured image
  async getFeaturedImage(blogId: string): Promise<BlogMedia | null> {
    const response = await this.request<ApiResponse<BlogMedia | null>>(
      `/api/blogs/${blogId}/featured-image`
    );

    if (!response.success) {
      throw new Error(response.error?.message || 'Failed to fetch featured image');
    }

    return response.data || null;
  }

  // Set featured image
  async setFeaturedImage(blogId: string, mediaId: string): Promise<BlogMedia> {
    const response = await this.request<ApiResponse<BlogMedia>>(
      `/api/blogs/${blogId}/featured-image`,
      {
        method: 'POST',
        body: JSON.stringify({ mediaId }),
      }
    );

    if (!response.success || !response.data) {
      throw new Error(response.error?.message || 'Failed to set featured image');
    }

    return response.data;
  }

  // Get media URL
  async getMediaUrl(mediaId: string, size?: string): Promise<{ url: string }> {
    const params = size ? `?size=${size}` : '';
    const response = await this.request<ApiResponse<{ url: string }>>(
      `/api/media/${mediaId}/url${params}`
    );

    if (!response.success || !response.data) {
      throw new Error(response.error?.message || 'Failed to get media URL');
    }

    return response.data;
  }

  // ========== COMMENT SYSTEM ==========

  // Get blog comments
  async getBlogComments(blogId: string, params?: {
    page?: number;
    limit?: number;
    includeReplies?: boolean;
  }): Promise<{
    comments: BlogComment[];
    total: number;
    page: number;
    limit: number;
    hasMore: boolean;
  }> {
    const queryParams = new URLSearchParams();
    if (params?.page) queryParams.append('page', params.page.toString());
    if (params?.limit) queryParams.append('limit', params.limit.toString());
    if (params?.includeReplies !== undefined) {
      queryParams.append('includeReplies', params.includeReplies.toString());
    }

    const response = await this.request<ApiResponse<any>>(
      `/api/comments/blogs/${blogId}?${queryParams}`
    );

    if (!response.success || !response.data) {
      throw new Error(response.error?.message || 'Failed to fetch comments');
    }

    return response.data;
  }

  // Create comment
  async createComment(blogId: string, commentData: CreateCommentData): Promise<BlogComment> {
    const response = await this.request<ApiResponse<BlogComment>>(
      `/api/comments/blogs/${blogId}`,
      {
        method: 'POST',
        body: JSON.stringify(commentData),
      }
    );

    if (!response.success || !response.data) {
      throw new Error(response.error?.message || 'Failed to create comment');
    }

    return response.data;
  }

  // Like/unlike comment
  async toggleCommentLike(commentId: string): Promise<{ liked: boolean; likeCount: number }> {
    const response = await this.request<ApiResponse<{ liked: boolean; likeCount: number }>>(
      `/api/comments/${commentId}/like`,
      {
        method: 'POST',
      }
    );

    if (!response.success || !response.data) {
      throw new Error(response.error?.message || 'Failed to toggle comment like');
    }

    return response.data;
  }

  // ========== ANALYTICS ==========

  // Get blog analytics
  async getBlogAnalytics(blogId: string): Promise<BlogAnalytics> {
    const response = await this.request<ApiResponse<BlogAnalytics>>(
      `/api/analytics/blogs/${blogId}`
    );

    if (!response.success || !response.data) {
      throw new Error(response.error?.message || 'Failed to fetch blog analytics');
    }

    return response.data;
  }

  // Get dashboard analytics
  async getDashboardAnalytics(): Promise<any> {
    const response = await this.request<ApiResponse<any>>('/api/analytics/dashboard');

    if (!response.success || !response.data) {
      throw new Error(response.error?.message || 'Failed to fetch dashboard analytics');
    }

    return response.data;
  }

  // ========== SEARCH ==========

  // Search blogs
  async searchBlogs(query: string, filters: BlogFilters = {}): Promise<PaginatedResponse<Blog>> {
    const params = new URLSearchParams();
    params.append('q', query);

    Object.entries(filters).forEach(([key, value]) => {
      if (value !== undefined && value !== null && key !== 'search') {
        if (Array.isArray(value)) {
          value.forEach(v => params.append(key, v.toString()));
        } else {
          params.append(key, value.toString());
        }
      }
    });

    const response = await this.request<ApiResponse<PaginatedResponse<Blog>>>(
      `/api/search?${params}`
    );

    if (!response.success || !response.data) {
      throw new Error(response.error?.message || 'Failed to search blogs');
    }

    return response.data;
  }
}

// Export singleton instance
export const blogService = new BlogService();