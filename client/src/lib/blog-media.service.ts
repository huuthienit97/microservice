/**
 * Blog Media Service Client
 * Kết nối với Blog Service Media APIs để quản lý media cho blogs
 */

const BLOG_SERVICE_URL = process.env.NEXT_PUBLIC_BLOG_SERVICE_URL || 'http://localhost:7004';

export interface BlogMedia {
  id: string;
  blogId: string;
  storageFileId: string;
  mediaType: 'IMAGE' | 'VIDEO' | 'AUDIO' | 'DOCUMENT' | 'EMBED';
  usageType: 'FEATURED' | 'CONTENT' | 'GALLERY' | 'ATTACHMENT';
  position: number;
  altText?: string | null;
  caption?: string | null;
  title?: string | null;
  description?: string | null;
  sizes?: {
    original?: string;
    large?: string;
    medium?: string;
    small?: string;
    thumbnail?: string;
  } | null;
  isFeatured: boolean;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface BlogMediaFilters {
  mediaType?: 'IMAGE' | 'VIDEO' | 'AUDIO' | 'DOCUMENT' | 'EMBED';
  usageType?: 'FEATURED' | 'CONTENT' | 'GALLERY' | 'ATTACHMENT';
  isActive?: boolean;
  isFeatured?: boolean;
}

export interface BlogMediaUploadData {
  file: File;
  mediaType: 'IMAGE' | 'VIDEO' | 'AUDIO' | 'DOCUMENT' | 'EMBED';
  usageType: 'FEATURED' | 'CONTENT' | 'GALLERY' | 'ATTACHMENT';
  position?: number;
  altText?: string;
  caption?: string;
  title?: string;
  description?: string;
}

export interface ApiResponse<T> {
  success: boolean;
  data?: T;
  message?: string;
  error?: {
    code: string;
    message: string;
  };
}

export interface BlogMediaStats {
  totalMedia: number;
  imageCount: number;
  videoCount: number;
  audioCount: number;
  documentCount: number;
  totalSize: number;
}

class BlogMediaService {
  private getAuthHeaders(): HeadersInit {
    const token = localStorage.getItem('auth_token');
    return {
      ...(token && { 'Authorization': `Bearer ${token}` })
    };
  }

  private getAuthHeadersWithContentType(): HeadersInit {
    const token = localStorage.getItem('auth_token');
    return {
      'Content-Type': 'application/json',
      ...(token && { 'Authorization': `Bearer ${token}` })
    };
  }

  // ================== BLOG MEDIA MANAGEMENT ==================

  /**
   * Upload media for blog
   */
  async uploadMedia(blogId: string, uploadData: BlogMediaUploadData): Promise<ApiResponse<BlogMedia>> {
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

    const response = await fetch(`${BLOG_SERVICE_URL}/api/blogs/${blogId}/media/upload`, {
      method: 'POST',
      headers: this.getAuthHeaders(),
      body: formData,
    });

    if (!response.ok) {
      throw new Error(`Failed to upload media: ${response.statusText}`);
    }

    return response.json();
  }

  /**
   * Upload multiple media files
   */
  async uploadMultipleMedia(
    blogId: string, 
    files: File[], 
    mediaType: 'IMAGE' | 'VIDEO' | 'AUDIO' | 'DOCUMENT' = 'IMAGE',
    usageType: 'FEATURED' | 'CONTENT' | 'GALLERY' | 'ATTACHMENT' = 'GALLERY'
  ): Promise<ApiResponse<any>> {
    const formData = new FormData();
    
    files.forEach(file => {
      formData.append('files', file);
    });
    formData.append('mediaType', mediaType);
    formData.append('usageType', usageType);

    const response = await fetch(`${BLOG_SERVICE_URL}/api/blogs/${blogId}/media/upload-multiple`, {
      method: 'POST',
      headers: this.getAuthHeaders(),
      body: formData,
    });

    if (!response.ok) {
      throw new Error(`Failed to upload multiple media: ${response.statusText}`);
    }

    return response.json();
  }

  /**
   * Get media for a blog
   */
  async getBlogMedia(blogId: string, filters: BlogMediaFilters = {}): Promise<ApiResponse<BlogMedia[]>> {
    const params = new URLSearchParams();
    Object.entries(filters).forEach(([key, value]) => {
      if (value !== undefined && value !== null) {
        params.append(key, String(value));
      }
    });

    const response = await fetch(`${BLOG_SERVICE_URL}/api/blogs/${blogId}/media?${params}`, {
      method: 'GET',
      headers: this.getAuthHeadersWithContentType(),
    });

    if (!response.ok) {
      throw new Error(`Failed to fetch blog media: ${response.statusText}`);
    }

    return response.json();
  }

  /**
   * Get featured image for blog
   */
  async getFeaturedImage(blogId: string): Promise<ApiResponse<BlogMedia | null>> {
    const response = await fetch(`${BLOG_SERVICE_URL}/api/blogs/${blogId}/media/featured`, {
      method: 'GET',
      headers: this.getAuthHeadersWithContentType(),
    });

    if (!response.ok) {
      throw new Error(`Failed to fetch featured image: ${response.statusText}`);
    }

    return response.json();
  }

  /**
   * Get gallery images for blog
   */
  async getGalleryImages(blogId: string): Promise<ApiResponse<BlogMedia[]>> {
    const response = await fetch(`${BLOG_SERVICE_URL}/api/blogs/${blogId}/media/gallery`, {
      method: 'GET',
      headers: this.getAuthHeadersWithContentType(),
    });

    if (!response.ok) {
      throw new Error(`Failed to fetch gallery images: ${response.statusText}`);
    }

    return response.json();
  }

  /**
   * Get content media for blog
   */
  async getContentMedia(blogId: string): Promise<ApiResponse<BlogMedia[]>> {
    const response = await fetch(`${BLOG_SERVICE_URL}/api/blogs/${blogId}/media/content`, {
      method: 'GET',
      headers: this.getAuthHeadersWithContentType(),
    });

    if (!response.ok) {
      throw new Error(`Failed to fetch content media: ${response.statusText}`);
    }

    return response.json();
  }

  /**
   * Update media properties
   */
  async updateMedia(mediaId: string, updateData: Partial<BlogMedia>): Promise<ApiResponse<BlogMedia>> {
    const response = await fetch(`${BLOG_SERVICE_URL}/api/media/${mediaId}`, {
      method: 'PATCH',
      headers: this.getAuthHeadersWithContentType(),
      body: JSON.stringify(updateData),
    });

    if (!response.ok) {
      throw new Error(`Failed to update media: ${response.statusText}`);
    }

    return response.json();
  }

  /**
   * Delete media
   */
  async deleteMedia(mediaId: string): Promise<ApiResponse<void>> {
    const response = await fetch(`${BLOG_SERVICE_URL}/api/media/${mediaId}`, {
      method: 'DELETE',
      headers: this.getAuthHeadersWithContentType(),
    });

    if (!response.ok) {
      throw new Error(`Failed to delete media: ${response.statusText}`);
    }

    return response.json();
  }

  /**
   * Set featured image
   */
  async setFeaturedImage(blogId: string, mediaId: string): Promise<ApiResponse<BlogMedia>> {
    const response = await fetch(`${BLOG_SERVICE_URL}/api/blogs/${blogId}/media/${mediaId}/featured`, {
      method: 'POST',
      headers: this.getAuthHeadersWithContentType(),
    });

    if (!response.ok) {
      throw new Error(`Failed to set featured image: ${response.statusText}`);
    }

    return response.json();
  }

  /**
   * Reorder media
   */
  async reorderMedia(blogId: string, mediaIds: string[]): Promise<ApiResponse<void>> {
    const response = await fetch(`${BLOG_SERVICE_URL}/api/blogs/${blogId}/media/reorder`, {
      method: 'POST',
      headers: this.getAuthHeadersWithContentType(),
      body: JSON.stringify({ mediaIds }),
    });

    if (!response.ok) {
      throw new Error(`Failed to reorder media: ${response.statusText}`);
    }

    return response.json();
  }

  /**
   * Get media URL
   */
  async getMediaUrl(
    mediaId: string, 
    size: 'original' | 'large' | 'medium' | 'small' | 'thumbnail' = 'original'
  ): Promise<ApiResponse<{ url: string }>> {
    const response = await fetch(`${BLOG_SERVICE_URL}/api/media/${mediaId}/url?size=${size}`, {
      method: 'GET',
      headers: this.getAuthHeadersWithContentType(),
    });

    if (!response.ok) {
      throw new Error(`Failed to get media URL: ${response.statusText}`);
    }

    return response.json();
  }

  /**
   * Upload image for CKEditor
   */
  async uploadCKEditorImage(blogId: string, file: File): Promise<ApiResponse<{
    success: boolean;
    url: string;
    alt?: string;
    width?: number;
    height?: number;
  }>> {
    const formData = new FormData();
    formData.append('upload', file);

    const response = await fetch(`${BLOG_SERVICE_URL}/api/blogs/${blogId}/media/ckeditor-upload`, {
      method: 'POST',
      headers: this.getAuthHeaders(),
      body: formData,
    });

    if (!response.ok) {
      throw new Error(`Failed to upload CKEditor image: ${response.statusText}`);
    }

    return response.json();
  }

  /**
   * Get media statistics
   */
  async getMediaStats(blogId: string): Promise<ApiResponse<BlogMediaStats>> {
    const response = await fetch(`${BLOG_SERVICE_URL}/api/blogs/${blogId}/media/stats`, {
      method: 'GET',
      headers: this.getAuthHeadersWithContentType(),
    });

    if (!response.ok) {
      throw new Error(`Failed to fetch media stats: ${response.statusText}`);
    }

    return response.json();
  }

  /**
   * Update media visibility based on blog status
   */
  async updateMediaVisibility(blogId: string): Promise<ApiResponse<void>> {
    const response = await fetch(`${BLOG_SERVICE_URL}/api/blogs/${blogId}/media/update-visibility`, {
      method: 'POST',
      headers: this.getAuthHeadersWithContentType(),
    });

    if (!response.ok) {
      throw new Error(`Failed to update media visibility: ${response.statusText}`);
    }

    return response.json();
  }

  // ================== UTILITY METHODS ==================

  /**
   * Detect media type from file
   */
  detectMediaType(file: File): 'IMAGE' | 'VIDEO' | 'AUDIO' | 'DOCUMENT' | 'EMBED' {
    const type = file.type;
    
    if (type.startsWith('image/')) return 'IMAGE';
    if (type.startsWith('video/')) return 'VIDEO';
    if (type.startsWith('audio/')) return 'AUDIO';
    if (type.includes('pdf') || type.includes('document') || type.includes('text/')) return 'DOCUMENT';
    
    return 'DOCUMENT'; // Default fallback
  }

  /**
   * Format file size
   */
  formatFileSize(bytes: number): string {
    if (bytes === 0) return '0 Bytes';
    
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  }

  /**
   * Validate file for upload
   */
  validateFile(file: File): { valid: boolean; error?: string } {
    const maxSize = 50 * 1024 * 1024; // 50MB
    const allowedTypes = [
      'image/jpeg', 'image/jpg', 'image/png', 'image/gif', 'image/webp', 'image/svg+xml',
      'video/mp4', 'video/avi', 'video/mov', 'video/webm',
      'audio/mpeg', 'audio/wav', 'audio/ogg', 'audio/mp3',
      'application/pdf', 'application/msword', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      'text/plain'
    ];

    if (file.size > maxSize) {
      return { valid: false, error: `File too large (max 50MB)` };
    }

    if (!allowedTypes.includes(file.type)) {
      return { valid: false, error: `Unsupported file type: ${file.type}` };
    }

    return { valid: true };
  }
}

// Export singleton instance
export const blogMediaService = new BlogMediaService();
export default blogMediaService;
