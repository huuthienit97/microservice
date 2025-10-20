'use client';

import { useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { AdminLayout } from '@/components/admin/AdminLayout';
import { blogService, UpdateBlogData, Blog, BlogStatus, BlogVisibility } from '@/lib/blog.service';
import { storageService } from '@/lib/storage.service';
import { useAuth } from '@/contexts/AuthContext';
import CKEditorIntegration from '@/components/blog/CKEditorIntegration';
import BlogMediaManager from '@/components/blog/BlogMediaManager';
import FeaturedImagePicker from '@/components/blog/FeaturedImagePicker';
import { ExclamationTriangleIcon, ArrowLeftIcon } from '@heroicons/react/24/outline';
import Link from 'next/link';

export default function EditBlogPage() {
  const params = useParams();
  const router = useRouter();
  const { user } = useAuth();
  const [blog, setBlog] = useState<Blog | null>(null);
  const [categories, setCategories] = useState<any[]>([]);
  const [tags, setTags] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const blogId = params.id as string;

  // Form data state
  const [formData, setFormData] = useState<UpdateBlogData>({
    title: '',
    content: '',
    excerpt: '',
    categoryId: '',
    status: BlogStatus.DRAFT,
    visibility: BlogVisibility.PRIVATE,
    metaTitle: '',
    metaDescription: '',
    metaKeywords: [],
    canonicalUrl: '',
    isFeatured: false,
    isPinned: false,
    scheduledAt: '',
  });

  const [showMediaManager, setShowMediaManager] = useState(false);
  const [tagInput, setTagInput] = useState('');
  const [featuredImageUrl, setFeaturedImageUrl] = useState<string | null>(null);
  const [featuredImageId, setFeaturedImageId] = useState<string | null>(null);
  const STORAGE_SERVICE_URL = process.env.NEXT_PUBLIC_STORAGE_SERVICE_URL || 'http://localhost:7003';

  // Load blog data and categories
  useEffect(() => {
    const loadData = async () => {
      try {
        const [blogData, categoriesRes, tagsRes] = await Promise.all([
          blogService.getBlog(blogId),
          blogService.getCategories(),
          blogService.getTags()
        ]);

        if (blogData) {
          setBlog(blogData);
          
          // Normalize old storage download URLs to preview URLs for public rendering
          const normalizeStorageUrls = (html: string) => {
            try {
              if (!html) return html;
              // Get auth token for preview URLs
              const token = localStorage.getItem('auth_token') || localStorage.getItem(process.env.NEXT_PUBLIC_JWT_STORAGE_KEY || 'auth_token');
              const tokenParam = token ? `?token=${encodeURIComponent(token)}` : '';

              // Replace /api/files/:id/download(?:?size=..)? -> /api/files/:id/preview[?size=..][&token=...]
              return html.replace(/(\/api\/files\/[-a-z0-9]+)\/download(\?[^"'<>\s]*)?/gi, (match, baseUrl, queryParams) => {
                const existingParams = queryParams || '';
                const separator = existingParams ? '&' : '?';
                return `${baseUrl}/preview${existingParams}${separator}token=${encodeURIComponent(token || '')}`;
              });
            } catch {
              return html;
            }
          };

          const normalizedContent = normalizeStorageUrls(blogData.content || '');

          // Populate form with existing data
          setFormData({
            title: blogData.title,
            content: normalizedContent,
            excerpt: blogData.excerpt || '',
            categoryId: blogData.categoryId || '',
            // Limit to allowed update statuses in client type
            status: (['DRAFT','PENDING','PUBLISHED','SCHEDULED'].includes(blogData.status as any)
              ? (blogData.status as any)
              : 'DRAFT'),
            visibility: blogData.visibility,
            metaTitle: blogData.metaTitle || '',
            metaDescription: blogData.metaDescription || '',
            metaKeywords: blogData.metaKeywords || [],
            canonicalUrl: blogData.canonicalUrl || '',
            isFeatured: blogData.isFeatured || false,
            isPinned: blogData.isPinned || false,
            scheduledAt: blogData.scheduledAt || '',
            // Ensure existing featured image persists on edit
            featuredImageId: blogData.featuredImageId || undefined,
          });

          // Set featured image if exists
          if (blogData.featuredImageId) {
            setFeaturedImageId(blogData.featuredImageId);
            // Try to get shared URL first, fallback to preview URL
            try {
              const shareResult = await storageService.getFileShares(blogData.featuredImageId);
              if (shareResult.success && shareResult.data && shareResult.data.length > 0) {
                // Use first available shared preview URL
                const sharedUrl = `${STORAGE_SERVICE_URL}/api/shares/${shareResult.data[0].shareToken}/preview`;
                setFeaturedImageUrl(sharedUrl);
              } else {
                // Fallback to preview URL with token
                const token = localStorage.getItem('auth_token') || localStorage.getItem(process.env.NEXT_PUBLIC_JWT_STORAGE_KEY || 'auth_token');
                const tokenParam = token ? `?token=${encodeURIComponent(token)}` : '';
                setFeaturedImageUrl(`${STORAGE_SERVICE_URL}/api/files/${blogData.featuredImageId}/preview${tokenParam}`);
              }
            } catch (error) {
              console.warn('Failed to get shared URL, using preview URL:', error);
              // Fallback to preview URL with token
              const token = localStorage.getItem('auth_token') || localStorage.getItem(process.env.NEXT_PUBLIC_JWT_STORAGE_KEY || 'auth_token');
              const tokenParam = token ? `?token=${encodeURIComponent(token)}` : '';
              setFeaturedImageUrl(`${STORAGE_SERVICE_URL}/api/files/${blogData.featuredImageId}/preview${tokenParam}`);
            }
          }
        } else {
          throw new Error('Failed to load blog');
        }

        if (categoriesRes) {
          setCategories(categoriesRes);
        }

        if (tagsRes) {
          setTags(tagsRes);
        }
      } catch (error) {
        console.error('Error loading data:', error);
        setError(error instanceof Error ? error.message : 'Failed to load data');
      } finally {
        setLoading(false);
      }
    };

    if (blogId) {
      loadData();
    }
  }, [blogId, STORAGE_SERVICE_URL]);

  // Handle CKEditor image upload
  const handleCKEditorImageUpload = async (file: File): Promise<string> => {
    const formData = new FormData();
    formData.append('upload', file);

    const token = localStorage.getItem('auth_token');
    const response = await fetch(`http://localhost:7004/api/blogs/${blogId}/media/ckeditor-upload`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${token}`,
      },
      body: formData,
    });

    if (!response.ok) {
      throw new Error('Upload failed');
    }

    const result = await response.json();
    if (!result.success) {
      throw new Error(result.error?.message || 'Upload failed');
    }

    return result.url;
  };

  // Handle form submission
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !blog) return;

    setSubmitting(true);
    try {
      const cleanedData = {
        ...formData,
        metaKeywords: (formData.metaKeywords || []).filter(keyword => keyword.trim() !== ''),
        canonicalUrl: (formData.canonicalUrl || '').trim() || undefined,
        scheduledAt: (formData.scheduledAt || '').trim() || undefined,
      };

      const response = await blogService.updateBlog(blogId, cleanedData);

      if (response) {
        router.push('/admin/blogs');
      } else {
        throw new Error('Failed to update blog');
      }
    } catch (error) {
      console.error('Error updating blog:', error);
      setError(error instanceof Error ? error.message : 'An error occurred');
    } finally {
      setSubmitting(false);
    }
  };

  // Add keyword
  const addKeyword = () => {
    const keyword = tagInput.trim();
    const currentKeywords = formData.metaKeywords || [];
    if (keyword && !currentKeywords.includes(keyword)) {
      setFormData({
        ...formData,
        metaKeywords: [...currentKeywords, keyword]
      });
      setTagInput('');
    }
  };

  // Remove keyword
  const removeKeyword = (index: number) => {
    const currentKeywords = formData.metaKeywords || [];
    setFormData({
      ...formData,
      metaKeywords: currentKeywords.filter((_, i) => i !== index)
    });
  };

  // Handle featured image upload (for public display)
  const handleFeaturedImageUpload = async (file: File): Promise<{ url: string; mediaId: string }> => {
    try {
      console.log('Uploading featured image as public file...', file.name);

      // Upload file with publicShare: true để file có thể truy cập công khai
      const uploadResult = await storageService.uploadFile(file, {
        publicShare: true, // Set file as public
        metadata: {
          source: 'blog_featured_image',
          blogId: blogId,
          uploadedBy: user?.id
        }
      });

      if (!uploadResult.success || !uploadResult.data) {
        throw new Error('Upload failed');
      }

      const fileData = uploadResult.data;
      console.log('Upload successful:', fileData);

      // Create shared link for public access (thay vì preview URL)
      const shareResult = await storageService.createShare({
        fileId: fileData.id,
        shareType: 'public',
        permissionType: 'view',
        shareTitle: `Blog Featured Image - ${blog?.title || 'Untitled'}`,
        shareDescription: 'Featured image for blog post'
      });

      if (!shareResult.success || !shareResult.data) {
        console.warn('Failed to create share, falling back to preview URL');
        // Fallback to preview URL with token
        const token = localStorage.getItem('auth_token') || localStorage.getItem(process.env.NEXT_PUBLIC_JWT_STORAGE_KEY || 'auth_token');
        const tokenParam = token ? `?token=${encodeURIComponent(token)}` : '';
        const fallbackUrl = `${STORAGE_SERVICE_URL}/api/files/${fileData.id}/preview${tokenParam}`;

        return {
          url: fallbackUrl,
          mediaId: fileData.id
        };
      }

      // Use shared preview URL for public access
      const sharedUrl = `${STORAGE_SERVICE_URL}/api/shares/${shareResult.data.shareToken}/preview`;
      console.log('Created shared preview URL:', sharedUrl);

      return {
        url: sharedUrl,
        mediaId: fileData.id
      };
    } catch (error) {
      console.error('Error uploading featured image:', error);
      throw error;
    }
  };

  // Handle featured image selection
  const handleFeaturedImageSelect = (imageUrl: string, mediaId: string) => {
    console.log('Selected featured image:', imageUrl, mediaId);
    setFeaturedImageUrl(imageUrl);
    setFeaturedImageId(mediaId);
    setFormData({
      ...formData,
      featuredImageId: mediaId
    });
  };

  // Handle featured image removal
  const handleFeaturedImageRemove = () => {
    setFeaturedImageUrl(null);
    setFeaturedImageId(null);
    setFormData({
      ...formData,
      featuredImageId: ''
    });
  };

  if (loading) {
    return (
      <AdminLayout title="Edit Post" description="Loading post information...">
        <div className="flex items-center justify-center min-h-96">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 dark:border-blue-400"></div>
          <span className="ml-3 text-gray-600 dark:text-gray-400">Đang tải...</span>
        </div>
      </AdminLayout>
    );
  }

  if (error || !blog) {
    return (
      <AdminLayout title="Lỗi" description="Không thể tải thông tin blog">
        <div className="text-center py-12">
          <ExclamationTriangleIcon className="h-12 w-12 text-red-400 dark:text-red-500 mx-auto mb-4" />
          <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-2">Lỗi tải blog</h3>
          <p className="text-gray-600 dark:text-gray-400 mb-4">{error || 'Blog không tồn tại'}</p>
          <Link
            href="/admin/blogs"
            className="inline-flex items-center px-4 py-2 bg-blue-600 dark:bg-blue-500 text-white rounded-lg hover:bg-blue-700 dark:hover:bg-blue-600"
          >
            <ArrowLeftIcon className="h-5 w-5 mr-2" />
            Quay lại danh sách
          </Link>
        </div>
      </AdminLayout>
    );
  }

  return (
    <AdminLayout title={`Edit Post: ${blog.title}`} description="Edit and update post content">
      {/* Header */}
      <div className="mb-4 flex items-center justify-between">
        <nav className="flex items-center space-x-2 text-sm text-gray-500 dark:text-gray-400">
          <Link href="/admin/blogs" className="hover:text-blue-600 dark:hover:text-blue-400">Post Management</Link>
          <span className="text-gray-400 dark:text-gray-600">/</span>
          <Link href={`/admin/blogs/${blogId}`} className="hover:text-blue-600 dark:hover:text-blue-400">{blog.title}</Link>
          <span className="text-gray-400 dark:text-gray-600">/</span>
          <span className="text-gray-900 dark:text-white">Edit</span>
        </nav>
      </div>

      {error && (
        <div className="mb-4 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-md p-3">
          <p className="text-red-600 dark:text-red-400">{error}</p>
        </div>
      )}

      <form onSubmit={handleSubmit}>
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Main column */}
          <div className="lg:col-span-2 space-y-4">
            <div className="bg-white dark:bg-gray-800 shadow rounded-lg p-4">
              {/* Title */}
              <input
                id="title"
                name="title"
                type="text"
                required
                className="w-full text-3xl font-semibold border-none focus:ring-0 placeholder-gray-400 dark:placeholder-gray-500 bg-transparent text-gray-900 dark:text-white"
                value={formData.title}
                onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                placeholder="Nhập tiêu đề bài viết…"
              />
            </div>

            <div className="bg-white dark:bg-gray-800 shadow rounded-lg p-4">
              <div className="flex items-center justify-between mb-2">
                <span className="text-sm font-medium text-gray-700 dark:text-gray-300">Nội dung</span>
                <button
                  type="button"
                  onClick={() => setShowMediaManager(!showMediaManager)}
                  className="text-sm text-blue-600 dark:text-blue-400 hover:text-blue-800 dark:hover:text-blue-300"
                >
                  {showMediaManager ? 'Ẩn Media' : 'Hiện Media'}
                </button>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
                <div className={showMediaManager ? 'lg:col-span-2' : 'lg:col-span-3'}>
                  <CKEditorIntegration
                    blogId={blogId}
                    initialData={formData.content}
                    onChange={(data) => setFormData({ ...formData, content: data })}
                    onImageUpload={handleCKEditorImageUpload}
                    placeholder="Viết nội dung bài viết…"
                    className="min-h-96"
                    minHeight={"60vh"}
                  />
                </div>
                {showMediaManager && (
                  <div className="lg:col-span-1">
                    <BlogMediaManager
                      blogId={blogId}
                      allowUpload
                      allowDelete
                      allowEdit
                      filterByType={['IMAGE']}
                      className="h-96 overflow-y-auto"
                      onMediaSelect={(media) => {
                        console.log('Selected media:', media);
                      }}
                    />
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Sidebar */}
          <div className="space-y-4">
            {/* Publish box */}
            <div className="bg-white dark:bg-gray-800 shadow rounded-lg p-4">
              <h3 className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-3">Xuất bản</h3>
              <div className="space-y-3 text-sm">
                <div className="flex items-center justify-between">
                  <span className="text-gray-700 dark:text-gray-300">Trạng thái</span>
                  <select
                    id="status"
                    name="status"
                    className="border-gray-300 dark:border-gray-600 rounded-md text-sm bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                    value={formData.status}
                    onChange={(e) => setFormData({ ...formData, status: e.target.value as any })}
                  >
                    <option value="DRAFT">Bản nháp</option>
                    <option value="PUBLISHED">Đã xuất bản</option>
                    <option value="SCHEDULED">Lên lịch</option>
                  </select>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-gray-700 dark:text-gray-300">Hiển thị</span>
                  <select
                    id="visibility"
                    name="visibility"
                    className="border-gray-300 dark:border-gray-600 rounded-md text-sm bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                    value={formData.visibility}
                    onChange={(e) => setFormData({ ...formData, visibility: e.target.value as any })}
                  >
                    <option value="PRIVATE">Riêng tư</option>
                    <option value="ORGANIZATION">Tổ chức</option>
                    <option value="PUBLIC">Công khai</option>
                  </select>
                </div>
                {formData.status === 'SCHEDULED' && (
                  <div className="flex items-center justify-between">
                    <span className="text-gray-700 dark:text-gray-300">Lịch</span>
                    <input
                      id="scheduledAt"
                      name="scheduledAt"
                      type="datetime-local"
                      className="border border-gray-300 dark:border-gray-600 rounded-md text-sm bg-white dark:bg-gray-700 text-gray-900 dark:text-white px-3 py-2"
                      value={formData.scheduledAt}
                      onChange={(e) => setFormData({ ...formData, scheduledAt: e.target.value })}
                    />
                  </div>
                )}
                <div className="flex items-center justify-between">
                  <label className="flex items-center space-x-2">
                    <input
                      id="isFeatured"
                      name="isFeatured"
                      type="checkbox"
                      className="h-4 w-4 text-blue-600 dark:text-blue-400 focus:ring-blue-500 dark:focus:ring-blue-400 border-gray-300 dark:border-gray-600 rounded bg-white dark:bg-gray-700"
                      checked={formData.isFeatured}
                      onChange={(e) => setFormData({ ...formData, isFeatured: e.target.checked })}
                    />
                    <span className="text-gray-700 dark:text-gray-300">Đặt làm nổi bật</span>
                  </label>
                </div>
                <div className="flex items-center justify-end space-x-2 pt-2">
                  <Link
                    href={`/admin/blogs/${blogId}`}
                    className="px-3 py-1.5 border border-gray-300 dark:border-gray-600 rounded-md text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700"
                  >
                    Hủy
                  </Link>
                  <button
                    type="button"
                    onClick={() => setFormData({ ...formData, status: BlogStatus.DRAFT })}
                    className="px-3 py-1.5 bg-gray-600 dark:bg-gray-500 text-white rounded-md hover:bg-gray-700 dark:hover:bg-gray-600 disabled:opacity-50 disabled:cursor-not-allowed"
                    disabled={submitting}
                  >
                    {submitting ? 'Đang lưu…' : 'Lưu nháp'}
                  </button>
                  <button
                    type="submit"
                    className="px-3 py-1.5 bg-blue-600 dark:bg-blue-500 text-white rounded-md hover:bg-blue-700 dark:hover:bg-blue-600 disabled:opacity-50 disabled:cursor-not-allowed"
                    disabled={submitting}
                  >
                    {submitting ? 'Đang cập nhật…' : 'Cập nhật'}
                  </button>
                </div>
              </div>
            </div>

            {/* Featured Image */}
            <div className="bg-white dark:bg-gray-800 shadow rounded-lg p-4">
              <h3 className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-3">Ảnh đại diện</h3>
              <FeaturedImagePicker
                blogId={blogId}
                currentImageUrl={featuredImageUrl}
                onImageUpload={handleFeaturedImageUpload}
                onImageSelect={handleFeaturedImageSelect}
                onImageRemove={handleFeaturedImageRemove}
              />
            </div>

            {/* Categories */}
            <div className="bg-white dark:bg-gray-800 shadow rounded-lg p-4">
              <h3 className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-3">Danh mục</h3>
              <select
                id="categoryId"
                name="categoryId"
                required
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500 bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                value={formData.categoryId}
                onChange={(e) => setFormData({ ...formData, categoryId: e.target.value })}
              >
                <option value="">Chọn danh mục</option>
                {categories.map((category) => (
                  <option key={category.id} value={category.id}>
                    {category.name}
                  </option>
                ))}
              </select>
            </div>

            {/* Tags (Meta Keywords) */}
            <div className="bg-white dark:bg-gray-800 shadow rounded-lg p-4">
              <h3 className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-3">Từ khóa</h3>
              <div className="space-y-2">
                <div className="flex">
                  <input
                    type="text"
                    className="flex-1 px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-l-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500 bg-white dark:bg-gray-700 text-gray-900 dark:text-white placeholder-gray-500 dark:placeholder-gray-400"
                    value={tagInput}
                    onChange={(e) => setTagInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        addKeyword();
                      }
                    }}
                    placeholder="Thêm từ khóa…"
                  />
                  <button
                    type="button"
                    onClick={addKeyword}
                    className="px-4 py-2 bg-blue-600 dark:bg-blue-500 text-white rounded-r-md hover:bg-blue-700 dark:hover:bg-blue-600"
                  >
                    Thêm
                  </button>
                </div>
                <div className="flex flex-wrap gap-2">
                  {(formData.metaKeywords || []).map((keyword, index) => (
                    <span
                      key={index}
                      className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-blue-100 dark:bg-blue-900 text-blue-800 dark:text-blue-200"
                    >
                      {keyword}
                      <button
                        type="button"
                        onClick={() => removeKeyword(index)}
                        className="ml-1 inline-flex items-center justify-center w-4 h-4 rounded-full text-blue-400 dark:text-blue-300 hover:bg-blue-200 dark:hover:bg-blue-800 hover:text-blue-600 dark:hover:text-blue-100"
                      >
                        ×
                      </button>
                    </span>
                  ))}
                </div>
              </div>
            </div>

            {/* Excerpt & SEO */}
            <div className="bg-white dark:bg-gray-800 shadow rounded-lg p-4">
              <h3 className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-3">Tóm tắt & SEO</h3>
              <label htmlFor="excerpt" className="block text-xs font-medium text-gray-600 dark:text-gray-400 mb-1">
                Tóm tắt
              </label>
              <textarea
                id="excerpt"
                name="excerpt"
                rows={3}
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500 bg-white dark:bg-gray-700 text-gray-900 dark:text-white placeholder-gray-500 dark:placeholder-gray-400 mb-3"
                value={formData.excerpt}
                onChange={(e) => setFormData({ ...formData, excerpt: e.target.value })}
                placeholder="Mô tả ngắn cho bài viết"
              />

              <label htmlFor="metaTitle" className="block text-xs font-medium text-gray-600 dark:text-gray-400 mb-1">
                Meta Title
              </label>
              <input
                id="metaTitle"
                name="metaTitle"
                type="text"
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500 bg-white dark:bg-gray-700 text-gray-900 dark:text-white placeholder-gray-500 dark:placeholder-gray-400 mb-3"
                value={formData.metaTitle}
                onChange={(e) => setFormData({ ...formData, metaTitle: e.target.value })}
                placeholder="Tiêu đề SEO"
              />

              <label htmlFor="metaDescription" className="block text-xs font-medium text-gray-600 dark:text-gray-400 mb-1">
                Meta Description
              </label>
              <textarea
                id="metaDescription"
                name="metaDescription"
                rows={3}
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500 bg-white dark:bg-gray-700 text-gray-900 dark:text-white placeholder-gray-500 dark:placeholder-gray-400"
                value={formData.metaDescription}
                onChange={(e) => setFormData({ ...formData, metaDescription: e.target.value })}
                placeholder="Mô tả SEO (150-160 ký tự)"
              />
              <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">{(formData.metaDescription || '').length}/160 ký tự</p>
              <label htmlFor="canonicalUrl" className="block text-xs font-medium text-gray-600 dark:text-gray-400 mt-3 mb-1">
                Canonical URL
              </label>
              <input
                id="canonicalUrl"
                name="canonicalUrl"
                type="url"
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500 bg-white dark:bg-gray-700 text-gray-900 dark:text-white placeholder-gray-500 dark:placeholder-gray-400"
                value={formData.canonicalUrl}
                onChange={(e) => setFormData({ ...formData, canonicalUrl: e.target.value })}
                placeholder="https://example.com/duong-dan"
              />
            </div>
          </div>
        </div>
      </form>
    </AdminLayout>
  );
}