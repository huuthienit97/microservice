'use client';

import { useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import { AdminLayout } from '@/components/admin/AdminLayout';
import { blogService, Blog } from '@/lib/blog.service';
import { AdminBlogMediaManager } from '@/components/admin/blog/AdminBlogMediaManager';
import { useAuth } from '@/contexts/AuthContext';
import { 
  PencilIcon,
  TrashIcon,
  EyeIcon,
  ShareIcon,
  ClockIcon,
  CalendarIcon,
  UserIcon,
  TagIcon,
  DocumentTextIcon,
  ChartBarIcon,
  StarIcon,
  CheckCircleIcon,
  ExclamationTriangleIcon,
  ArrowLeftIcon,
  PhotoIcon,
  GlobeAltIcon
} from '@heroicons/react/24/outline';

const STATUS_COLORS = {
  DRAFT: 'bg-gray-100 text-gray-800',
  PENDING: 'bg-yellow-100 text-yellow-800',
  PUBLISHED: 'bg-green-100 text-green-800',
  SCHEDULED: 'bg-blue-100 text-blue-800',
  ARCHIVED: 'bg-purple-100 text-purple-800',
  REJECTED: 'bg-red-100 text-red-800',
};

const STATUS_ICONS = {
  DRAFT: DocumentTextIcon,
  PENDING: ClockIcon,
  PUBLISHED: CheckCircleIcon,
  SCHEDULED: CalendarIcon,
  ARCHIVED: DocumentTextIcon,
  REJECTED: ExclamationTriangleIcon,
};

const VISIBILITY_COLORS = {
  PRIVATE: 'bg-red-100 text-red-800',
  ORGANIZATION: 'bg-blue-100 text-blue-800',
  PUBLIC: 'bg-green-100 text-green-800',
};

export default function AdminBlogDetailPage() {
  const params = useParams();
  const router = useRouter();
  const { user } = useAuth();
  const [blog, setBlog] = useState<Blog | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<'content' | 'media' | 'analytics'>('content');

  const blogId = params.id as string;

  // Fetch blog details
  useEffect(() => {
    const fetchBlog = async () => {
      if (!blogId) return;

      setLoading(true);
      setError(null);

      try {
        const blogData = await blogService.getBlog(blogId);

        if (blogData) {
          setBlog(blogData);
        } else {
          throw new Error('Failed to fetch blog');
        }
      } catch (err) {
        console.error('Error fetching blog:', err);
        setError(err instanceof Error ? err.message : 'Failed to load blog');
      } finally {
        setLoading(false);
      }
    };

    fetchBlog();
  }, [blogId]);

  // Handle publish toggle
  const handleTogglePublish = async () => {
    if (!blog) return;

    try {
      if (blog.status === 'PUBLISHED') {
        await blogService.unpublishBlog(blog.id);
      } else {
        await blogService.publishBlog(blog.id);
      }
      
      // Refresh blog data
      const blogData = await blogService.getBlog(blogId);
      if (blogData) {
        setBlog(blogData);
      }
    } catch (err) {
      console.error('Error toggling publish status:', err);
      alert('Có lỗi xảy ra khi cập nhật trạng thái');
    }
  };

  // Handle delete
  const handleDelete = async () => {
    if (!blog) return;
    
    if (!confirm('Bạn có chắc chắn muốn xóa blog này? Hành động này không thể hoàn tác.')) {
      return;
    }

    try {
      await blogService.deleteBlog(blog.id);
      router.push('/admin/blogs');
    } catch (err) {
      console.error('Error deleting blog:', err);
      alert('Có lỗi xảy ra khi xóa blog');
    }
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleString('vi-VN', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const getStatusIcon = (status: string) => {
    const IconComponent = STATUS_ICONS[status as keyof typeof STATUS_ICONS];
    return IconComponent ? <IconComponent className="h-5 w-5" /> : null;
  };

  if (loading) {
    return (
      <AdminLayout title="Post Details" description="Loading post information...">
        <div className="flex items-center justify-center min-h-96">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
          <span className="ml-3 text-gray-600">Đang tải blog...</span>
        </div>
      </AdminLayout>
    );
  }

  if (error || !blog) {
    return (
      <AdminLayout title="Lỗi Blog" description="Không thể tải thông tin blog">
        <div className="text-center py-12">
          <ExclamationTriangleIcon className="h-12 w-12 text-red-400 mx-auto mb-4" />
          <h3 className="text-lg font-medium text-gray-900 mb-2">Lỗi tải blog</h3>
          <p className="text-gray-600 mb-4">{error || 'Blog không tồn tại'}</p>
          <Link
            href="/admin/blogs"
            className="inline-flex items-center px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
          >
            <ArrowLeftIcon className="h-5 w-5 mr-2" />
            Quay lại danh sách
          </Link>
        </div>
      </AdminLayout>
    );
  }

  return (
    <AdminLayout title={`Post: ${blog.title}`} description="Post details and management">
      <div className="space-y-6">
        {/* Header */}
        <div className="bg-white shadow rounded-lg">
          <div className="p-6">
            {/* Breadcrumb */}
            <nav className="flex items-center space-x-2 text-sm text-gray-500 mb-4">
              <Link href="/admin/blogs" className="hover:text-blue-600">
                Post Management
              </Link>
              <span>/</span>
              <span className="text-gray-900">{blog.title}</span>
            </nav>

            {/* Title and Actions */}
            <div className="flex items-start justify-between">
              <div className="flex-1">
                <h1 className="text-2xl font-bold text-gray-900 mb-2">{blog.title}</h1>
                
                {blog.excerpt && (
                  <p className="text-gray-600 mb-4">{blog.excerpt}</p>
                )}

                {/* Meta Information */}
                <div className="flex flex-wrap items-center gap-4 text-sm text-gray-500">
                  <div className="flex items-center">
                    <UserIcon className="h-4 w-4 mr-1" />
                    Tác giả: {blog.authorId}
                  </div>
                  
                  <div className="flex items-center">
                    <CalendarIcon className="h-4 w-4 mr-1" />
                    Tạo: {formatDate(blog.createdAt)}
                  </div>

                  {blog.publishedAt && (
                    <div className="flex items-center">
                      <CheckCircleIcon className="h-4 w-4 mr-1" />
                      Xuất bản: {formatDate(blog.publishedAt)}
                    </div>
                  )}

                  {blog.readingTime && (
                    <div className="flex items-center">
                      <ClockIcon className="h-4 w-4 mr-1" />
                      {blog.readingTime} phút đọc
                    </div>
                  )}
                </div>

                {/* Status and Visibility Badges */}
                <div className="flex items-center space-x-3 mt-4">
                  <span className={`inline-flex items-center px-3 py-1 rounded-full text-sm font-medium ${STATUS_COLORS[blog.status]}`}>
                    {getStatusIcon(blog.status)}
                    <span className="ml-1">{blog.status}</span>
                  </span>
                  
                  <span className={`inline-flex items-center px-3 py-1 rounded-full text-sm font-medium ${VISIBILITY_COLORS[blog.visibility]}`}>
                    <GlobeAltIcon className="h-4 w-4 mr-1" />
                    {blog.visibility}
                  </span>

                  {blog.isFeatured && (
                    <span className="inline-flex items-center px-3 py-1 rounded-full text-sm font-medium bg-yellow-100 text-yellow-800">
                      <StarIcon className="h-4 w-4 mr-1" />
                      Featured
                    </span>
                  )}

                  {blog.isPinned && (
                    <span className="inline-flex items-center px-3 py-1 rounded-full text-sm font-medium bg-indigo-100 text-indigo-800">
                      📌 Pinned
                    </span>
                  )}
                </div>
              </div>

              {/* Actions */}
              <div className="flex items-center space-x-3 ml-6">
                <Link
                  href={`/admin/blogs/${blog.id}/edit`}
                  className="inline-flex items-center px-4 py-2 bg-blue-600 text-white text-sm font-medium rounded-lg hover:bg-blue-700 transition-colors"
                >
                  <PencilIcon className="h-4 w-4 mr-2" />
                  Chỉnh sửa
                </Link>

                <button
                  onClick={handleTogglePublish}
                  className={`inline-flex items-center px-4 py-2 text-sm font-medium rounded-lg transition-colors ${
                    blog.status === 'PUBLISHED'
                      ? 'bg-yellow-100 text-yellow-800 hover:bg-yellow-200'
                      : 'bg-green-100 text-green-800 hover:bg-green-200'
                  }`}
                >
                  {blog.status === 'PUBLISHED' ? '📤 Unpublish' : '📥 Publish'}
                </button>

                <button
                  onClick={() => {
                    navigator.share?.({
                      title: blog.title,
                      text: blog.excerpt || '',
                      url: window.location.href,
                    });
                  }}
                  className="inline-flex items-center px-4 py-2 bg-gray-100 text-gray-700 text-sm font-medium rounded-lg hover:bg-gray-200 transition-colors"
                >
                  <ShareIcon className="h-4 w-4 mr-2" />
                  Chia sẻ
                </button>

                <button
                  onClick={handleDelete}
                  className="inline-flex items-center px-4 py-2 bg-red-100 text-red-700 text-sm font-medium rounded-lg hover:bg-red-200 transition-colors"
                >
                  <TrashIcon className="h-4 w-4 mr-2" />
                  Xóa
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Stats Overview */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
          <div className="bg-white rounded-lg shadow p-6">
            <div className="flex items-center">
              <EyeIcon className="h-8 w-8 text-blue-600" />
              <div className="ml-4">
                <p className="text-sm text-gray-600">Lượt xem</p>
                <p className="text-2xl font-semibold text-gray-900">{blog.viewCount.toLocaleString()}</p>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-lg shadow p-6">
            <div className="flex items-center">
              <div className="text-2xl">❤️</div>
              <div className="ml-4">
                <p className="text-sm text-gray-600">Lượt thích</p>
                <p className="text-2xl font-semibold text-gray-900">{blog.likeCount.toLocaleString()}</p>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-lg shadow p-6">
            <div className="flex items-center">
              <div className="text-2xl">💬</div>
              <div className="ml-4">
                <p className="text-sm text-gray-600">Bình luận</p>
                <p className="text-2xl font-semibold text-gray-900">{blog.commentCount.toLocaleString()}</p>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-lg shadow p-6">
            <div className="flex items-center">
              <ShareIcon className="h-8 w-8 text-green-600" />
              <div className="ml-4">
                <p className="text-sm text-gray-600">Chia sẻ</p>
                <p className="text-2xl font-semibold text-gray-900">{blog.shareCount.toLocaleString()}</p>
              </div>
            </div>
          </div>
        </div>

        {/* Tabs */}
        <div className="bg-white shadow rounded-lg">
          <div className="border-b border-gray-200">
            <nav className="-mb-px flex space-x-8 px-6">
              <button
                onClick={() => setActiveTab('content')}
                className={`py-4 px-1 border-b-2 font-medium text-sm transition-colors ${
                  activeTab === 'content'
                    ? 'border-blue-500 text-blue-600'
                    : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                }`}
              >
                <DocumentTextIcon className="h-5 w-5 inline mr-2" />
                Nội dung
              </button>
              
              <button
                onClick={() => setActiveTab('media')}
                className={`py-4 px-1 border-b-2 font-medium text-sm transition-colors ${
                  activeTab === 'media'
                    ? 'border-blue-500 text-blue-600'
                    : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                }`}
              >
                <PhotoIcon className="h-5 w-5 inline mr-2" />
                Media
              </button>
              
              <button
                onClick={() => setActiveTab('analytics')}
                className={`py-4 px-1 border-b-2 font-medium text-sm transition-colors ${
                  activeTab === 'analytics'
                    ? 'border-blue-500 text-blue-600'
                    : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                }`}
              >
                <ChartBarIcon className="h-5 w-5 inline mr-2" />
                Analytics
              </button>
            </nav>
          </div>

          {/* Tab Content */}
          <div className="p-6">
            {activeTab === 'content' && (
              <div className="space-y-8">
                {/* Blog Content */}
                <div>
                  <h3 className="text-lg font-semibold text-gray-900 mb-4">Nội dung Blog</h3>
                  <div className="prose prose-lg max-w-none">
                    <div 
                      className="text-gray-900"
                      dangerouslySetInnerHTML={{ __html: blog.content }}
                    />
                  </div>
                </div>

                {/* SEO Information */}
                {(blog.metaTitle || blog.metaDescription || blog.metaKeywords?.length > 0) && (
                  <div className="border-t border-gray-200 pt-8">
                    <h3 className="text-lg font-semibold text-gray-900 mb-4">Thông tin SEO</h3>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      {blog.metaTitle && (
                        <div>
                          <h4 className="text-sm font-medium text-gray-700 mb-2">Meta Title</h4>
                          <p className="text-gray-900 bg-gray-50 p-3 rounded-lg">{blog.metaTitle}</p>
                        </div>
                      )}

                      {blog.metaDescription && (
                        <div>
                          <h4 className="text-sm font-medium text-gray-700 mb-2">Meta Description</h4>
                          <p className="text-gray-900 bg-gray-50 p-3 rounded-lg">{blog.metaDescription}</p>
                        </div>
                      )}

                      {blog.metaKeywords && blog.metaKeywords.length > 0 && (
                        <div className="md:col-span-2">
                          <h4 className="text-sm font-medium text-gray-700 mb-2">Meta Keywords</h4>
                          <div className="flex flex-wrap gap-2">
                            {blog.metaKeywords.map((keyword, index) => (
                              <span
                                key={index}
                                className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-blue-100 text-blue-800"
                              >
                                {keyword}
                              </span>
                            ))}
                          </div>
                        </div>
                      )}

                      {blog.canonicalUrl && (
                        <div className="md:col-span-2">
                          <h4 className="text-sm font-medium text-gray-700 mb-2">Canonical URL</h4>
                          <a
                            href={blog.canonicalUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-blue-600 hover:text-blue-800 underline bg-gray-50 p-3 rounded-lg block"
                          >
                            {blog.canonicalUrl}
                          </a>
                        </div>
                      )}
                    </div>
                  </div>
                )}

                {/* Category and Tags */}
                <div className="border-t border-gray-200 pt-8">
                  <h3 className="text-lg font-semibold text-gray-900 mb-4">Phân loại</h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    {blog.categoryId && (
                      <div>
                        <h4 className="text-sm font-medium text-gray-700 mb-2">Danh mục</h4>
                        <span className="inline-flex items-center px-3 py-1 rounded-full text-sm font-medium bg-gray-100 text-gray-800">
                          <TagIcon className="h-4 w-4 mr-1" />
                          {blog.category?.name || blog.categoryId}
                        </span>
                      </div>
                    )}

                    {blog.tags && blog.tags.length > 0 && (
                      <div>
                        <h4 className="text-sm font-medium text-gray-700 mb-2">Tags</h4>
                        <div className="flex flex-wrap gap-2">
                          {blog.tags.map((tag) => (
                            <span
                              key={tag.id}
                              className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-blue-100 text-blue-800"
                            >
                              #{tag.name}
                            </span>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            )}

            {activeTab === 'media' && (
              <div>
                <AdminBlogMediaManager
                  blogId={blog.id}
                  allowUpload={true}
                  allowDelete={true}
                  allowEdit={true}
                  className="min-h-96"
                />
              </div>
            )}

            {activeTab === 'analytics' && (
              <div className="text-center py-12">
                <ChartBarIcon className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                <h3 className="text-lg font-medium text-gray-900 mb-2">Analytics Dashboard</h3>
                <p className="text-gray-600">
                  Chi tiết analytics và insights sẽ được triển khai trong phiên bản tiếp theo
                </p>
              </div>
            )}
          </div>
        </div>
      </div>
    </AdminLayout>
  );
}
