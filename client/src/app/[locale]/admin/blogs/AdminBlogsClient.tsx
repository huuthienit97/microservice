'use client';

import { useState, useEffect } from 'react';
import { AdminLayout } from '@/components/admin/AdminLayout';
import AdminBlogAnalytics from '@/components/admin/blog/AdminBlogAnalytics';
import { blogService, Blog, BlogFilters, BlogStats, BlogStatus, BlogVisibility, CreateBlogData } from '@/lib/blog.service';
import {
  MagnifyingGlassIcon,
  PlusIcon,
  EyeIcon,
  PencilIcon,
  TrashIcon,
  FunnelIcon,
  CalendarIcon,
  TagIcon,
  UserIcon,
  DocumentTextIcon,
  CheckCircleIcon,
  ClockIcon,
  ExclamationTriangleIcon,
  ArchiveBoxIcon,
  ChartBarIcon,
  XMarkIcon
} from '@heroicons/react/24/outline';
import { useAuth } from '@/contexts/AuthContext';
import { useTranslations } from 'next-intl';
import Link from 'next/link';

const STATUS_COLORS = {
  DRAFT: 'bg-gray-100 text-gray-800 dark:bg-gray-800 dark:text-gray-200',
  PENDING: 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-300',
  PUBLISHED: 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-300',
  SCHEDULED: 'bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-300',
  ARCHIVED: 'bg-purple-100 text-purple-800 dark:bg-purple-900/30 dark:text-purple-300',
  REJECTED: 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-300',
};

const STATUS_ICONS = {
  DRAFT: DocumentTextIcon,
  PENDING: ClockIcon,
  PUBLISHED: CheckCircleIcon,
  SCHEDULED: CalendarIcon,
  ARCHIVED: ArchiveBoxIcon,
  REJECTED: ExclamationTriangleIcon,
};

const VISIBILITY_COLORS = {
  PRIVATE: 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-300',
  ORGANIZATION: 'bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-300',
  PUBLIC: 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-300',
};

// API returns Blog[] directly
type BlogListResponse = Blog[];

interface BlogStatsResponse {
  totalBlogs: number;
  publishedBlogs: number;
  draftBlogs: number;
  scheduledBlogs: number;
  totalViews: number;
  totalLikes: number;
  totalComments: number;
  totalShares: number;
}

export function AdminBlogsClient() {
  const { user } = useAuth();
  const t = useTranslations('AdminDashboard');
  const [blogs, setBlogs] = useState<Blog[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [visibilityFilter, setVisibilityFilter] = useState('');
  const [activeTab, setActiveTab] = useState<'overview' | 'list' | 'analytics'>('overview');
  const [selectedBlogs, setSelectedBlogs] = useState<Set<string>>(new Set());
  const [bulkActionLoading, setBulkActionLoading] = useState(false);
  const [pagination, setPagination] = useState({
    page: 1,
    limit: 10,
    total: 0,
    totalPages: 0,
    hasNext: false,
    hasPrev: false,
  });

  // Create Post Modal states
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [createFormData, setCreateFormData] = useState<CreateBlogData>({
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
  const [creatingPost, setCreatingPost] = useState(false);

  // Fetch blogs với filters
  const fetchBlogs = async (filters: BlogFilters = {}) => {
    console.log('🚀 fetchBlogs called with filters:', filters);
    setLoading(true);
    setError(null);

    try {
      console.log('📡 Calling blogService.getBlogs...');
      const response = await blogService.getBlogs({
        page: pagination.page,
        limit: pagination.limit,
        search: searchQuery || undefined,
        status: (statusFilter as BlogStatus) || undefined,
        visibility: (visibilityFilter as BlogVisibility) || undefined,
        ...filters,
      });

      console.log('📨 Raw response received:', response);

      // API returns Blog[] array
      const newBlogs = Array.isArray(response) ? response : [];
      console.log('✅ Processing blogs - count:', newBlogs.length);

      setBlogs(newBlogs);
      setPagination({
        page: 1,
        limit: 10,
        total: newBlogs.length,
        totalPages: 1,
        hasNext: false,
        hasPrev: false,
      });

      console.log('✅ Blogs state updated successfully');
    } catch (err) {
      console.error('❌ Error in fetchBlogs:', err);
      console.error('❌ Error type:', typeof err);
      console.error('❌ Error message:', err instanceof Error ? err.message : 'Unknown error');
      console.error('❌ Error stack:', err instanceof Error ? err.stack : 'No stack');

      const errorMessage = err instanceof Error ? err.message : 'An unexpected error occurred';

      // Handle authentication errors specifically
      if (errorMessage.includes('Authentication failed') || errorMessage.includes('No token provided')) {
        console.log('🔐 Authentication error detected, attempting auto-refresh...');
        setError('Authentication expired. Attempting to refresh...');

        // Try to refresh token automatically
        try {
          const { authService } = await import('@/lib/auth.service');
          const newToken = await authService.refreshToken();

          if (newToken) {
            console.log('✅ Token refreshed, retrying fetch...');
            setError(null);
            // Retry the fetch
            await fetchBlogs(filters);
            return;
          }
        } catch (refreshErr) {
          console.error('❌ Token refresh failed:', refreshErr);
        }

        // If refresh failed, show login message
        setError('Authentication expired. Please refresh the page and login again.');
      } else {
        setError(errorMessage);
      }
    } finally {
      setLoading(false);
    }
  };

  // Initial load
  useEffect(() => {
    console.log('🔄 AdminBlogsClient: Initial load, checking authentication...');

    // Check authentication before fetching blogs
    const token = localStorage.getItem('auth_token') || localStorage.getItem('token') ||
                 sessionStorage.getItem('auth_token') || sessionStorage.getItem('token');

    if (!token) {
      console.log('❌ AdminBlogsClient: No auth token found');
      setError('Authentication required. Please login first.');
      setLoading(false);
      return;
    }

    console.log('✅ AdminBlogsClient: Auth token found, fetching blogs...');
    fetchBlogs();
  }, []);

  // Watch blogs state changes
  useEffect(() => {
    console.log('📊 AdminBlogsClient: Blogs loaded:', blogs.length, 'posts');
  }, [blogs]);

  // Handle search
  const handleSearch = () => {
    setPagination(prev => ({ ...prev, page: 1 }));
    fetchBlogs();
  };

  // Handle filter changes
  const handleStatusChange = (status: string) => {
    setStatusFilter(status);
    setPagination(prev => ({ ...prev, page: 1 }));
                    fetchBlogs({ status: (status as BlogStatus) || undefined });
  };

  const handleVisibilityChange = (visibility: string) => {
    setVisibilityFilter(visibility);
    setPagination(prev => ({ ...prev, page: 1 }));
                    fetchBlogs({ visibility: (visibility as BlogVisibility) || undefined });
  };

  // Handle pagination
  const handlePageChange = (newPage: number) => {
    setPagination(prev => ({ ...prev, page: newPage }));
    fetchBlogs({ page: newPage });
  };

  // Delete post
  const handleDeleteBlog = async (blogId: string) => {
    if (!confirm('Are you sure you want to delete this post? This action cannot be undone.')) {
      return;
    }

    try {
      await blogService.deleteBlog(blogId);
      fetchBlogs(); // Refresh list
      alert('Post deleted successfully!');
    } catch (err) {
      console.error('Error deleting post:', err);
      alert('Failed to delete post. Please try again.');
    }
  };

  // Toggle publish status
  const handleTogglePublish = async (blog: Blog) => {
    try {
      if (blog.status === 'PUBLISHED') {
        await blogService.unpublishBlog(blog.id);
        alert('Blog unpublished successfully!');
      } else {
        await blogService.publishBlog(blog.id);
        alert('Blog published successfully!');
      }
      fetchBlogs(); // Refresh list
    } catch (err) {
      console.error('Error toggling publish status:', err);

      // Handle specific error messages
      const errorMessage = err instanceof Error ? err.message : 'Unknown error occurred';

      if (errorMessage.includes('already published')) {
        alert('Blog is already published. Refreshing page...');
        fetchBlogs(); // Refresh to show current status
      } else if (errorMessage.includes('not published')) {
        alert('Blog is not published yet.');
      } else if (errorMessage.includes('Authentication failed')) {
        alert('Authentication expired. Please refresh the page and login again.');
      } else {
        alert(`Failed to update blog status: ${errorMessage}`);
      }
    }
  };

  // Bulk actions
  const handleSelectBlog = (blogId: string, selected: boolean) => {
    const newSelected = new Set(selectedBlogs);
    if (selected) {
      newSelected.add(blogId);
    } else {
      newSelected.delete(blogId);
    }
    setSelectedBlogs(newSelected);
  };

  const handleSelectAll = (selected: boolean) => {
    if (selected) {
      setSelectedBlogs(new Set(blogs.map(blog => blog.id)));
    } else {
      setSelectedBlogs(new Set());
    }
  };

  const handleBulkDelete = async () => {
    if (selectedBlogs.size === 0) return;

    if (!confirm(`Are you sure you want to delete ${selectedBlogs.size} blog(s)? This action cannot be undone.`)) {
      return;
    }

    setBulkActionLoading(true);
    try {
      const deletePromises = Array.from(selectedBlogs).map(blogId =>
        blogService.deleteBlog(blogId)
      );
      await Promise.all(deletePromises);
      setSelectedBlogs(new Set());
      fetchBlogs(); // Refresh list
    } catch (err) {
      console.error('Error bulk deleting blogs:', err);
      alert('Failed to delete some blogs. Please try again.');
    } finally {
      setBulkActionLoading(false);
    }
  };

  const handleBulkPublish = async () => {
    if (selectedBlogs.size === 0) return;

    setBulkActionLoading(true);
    try {
      const publishPromises = Array.from(selectedBlogs).map(blogId =>
        blogService.publishBlog(blogId)
      );
      await Promise.all(publishPromises);
      setSelectedBlogs(new Set());
      fetchBlogs(); // Refresh list
      alert(`Successfully published ${selectedBlogs.size} blog(s)!`);
    } catch (err) {
      console.error('Error bulk publishing blogs:', err);

      const errorMessage = err instanceof Error ? err.message : 'Unknown error';
      if (errorMessage.includes('Authentication failed')) {
        alert('Authentication expired. Please refresh the page and try again.');
      } else {
        alert('Some blogs may have already been published or failed to publish. Please check and try again.');
      }

      // Still refresh to show current status
      fetchBlogs();
    } finally {
      setBulkActionLoading(false);
    }
  };

  const handleBulkUnpublish = async () => {
    if (selectedBlogs.size === 0) return;

    setBulkActionLoading(true);
    try {
      const unpublishPromises = Array.from(selectedBlogs).map(blogId =>
        blogService.unpublishBlog(blogId)
      );
      await Promise.all(unpublishPromises);
      setSelectedBlogs(new Set());
      fetchBlogs(); // Refresh list
      alert(`Successfully unpublished ${selectedBlogs.size} blog(s)!`);
    } catch (err) {
      console.error('Error bulk unpublishing blogs:', err);

      const errorMessage = err instanceof Error ? err.message : 'Unknown error';
      if (errorMessage.includes('Authentication failed')) {
        alert('Authentication expired. Please refresh the page and try again.');
      } else {
        alert('Some blogs may not be published or failed to unpublish. Please check and try again.');
      }

      // Still refresh to show current status
      fetchBlogs();
    } finally {
      setBulkActionLoading(false);
    }
  };

  // Create Post Modal handlers
  const handleOpenCreateModal = () => {
    setShowCreateModal(true);
    setCreateFormData({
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
  };

  const handleCloseCreateModal = () => {
    setShowCreateModal(false);
    setCreatingPost(false);
  };

  const handleCreatePost = async () => {
    if (!createFormData.title.trim()) {
      alert('Please enter a title for the post');
      return;
    }

    setCreatingPost(true);
    try {
      await blogService.createBlog(createFormData);
      setShowCreateModal(false);
      fetchBlogs(); // Refresh the list
      alert('Post created successfully!');
    } catch (err) {
      console.error('Error creating post:', err);
      alert('Failed to create post. Please try again.');
    } finally {
      setCreatingPost(false);
    }
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('vi-VN', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const getStatusIcon = (status: string) => {
    const IconComponent = STATUS_ICONS[status as keyof typeof STATUS_ICONS];
    return IconComponent ? <IconComponent className="h-4 w-4" /> : null;
  };

  return (
    <AdminLayout title={t('navItems.blogManagement')} description={t('navDescriptions.blogManagement')}>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-gray-900 dark:text-gray-100">{t('navItems.blogManagement')}</h1>
            <p className="text-gray-600 dark:text-gray-400">{t('navDescriptions.blogManagement')}</p>
          </div>
          <div className="flex items-center space-x-4">
            <Link
              href="/admin/blogs/create"
              className="inline-flex items-center px-4 py-2 bg-blue-600 dark:bg-blue-500 text-white text-sm font-medium rounded-lg hover:bg-blue-700 dark:hover:bg-blue-600 transition-colors"
            >
              <PlusIcon className="h-5 w-5 mr-2" />
              {t('modules.blogManagement.createNewBlog') || 'Create New Blog'}
            </Link>
          </div>
        </div>

        {/* Tab Navigation */}
        <div className="bg-white dark:bg-gray-800 shadow rounded-lg">
          <div className="border-b border-gray-200 dark:border-gray-700">
            <nav className="-mb-px flex space-x-8 px-6">
              <button
                onClick={() => setActiveTab('overview')}
                className={`py-4 px-1 border-b-2 font-medium text-sm transition-colors ${
                  activeTab === 'overview'
                    ? 'border-blue-500 text-blue-600 dark:text-blue-400'
                    : 'border-transparent text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-300 hover:border-gray-300'
                }`}
              >
                <DocumentTextIcon className="h-5 w-5 inline mr-2" />
                {t('sections.overview')}
              </button>

              <button
                onClick={() => setActiveTab('list')}
                className={`py-4 px-1 border-b-2 font-medium text-sm transition-colors ${
                  activeTab === 'list'
                    ? 'border-blue-500 text-blue-600 dark:text-blue-400'
                    : 'border-transparent text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-300 hover:border-gray-300'
                }`}
              >
                <DocumentTextIcon className="h-5 w-5 inline mr-2" />
                Post Management
              </button>

              <button
                onClick={() => setActiveTab('analytics')}
                className={`py-4 px-1 border-b-2 font-medium text-sm transition-colors ${
                  activeTab === 'analytics'
                    ? 'border-blue-500 text-blue-600 dark:text-blue-400'
                    : 'border-transparent text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-300 hover:border-gray-300'
                }`}
              >
                <ChartBarIcon className="h-5 w-5 inline mr-2" />
                {t('modules.blogManagement.analytics') || 'Analytics'}
              </button>
            </nav>
          </div>
        </div>

        {/* Tab Content */}
        {activeTab === 'overview' && (
          <>
            {/* Stats Overview */}
            <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
              <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6">
                <div className="flex items-center">
                  <DocumentTextIcon className="h-8 w-8 text-gray-600 dark:text-gray-400" />
                  <div className="ml-4">
                    <p className="text-sm text-gray-600 dark:text-gray-400">{t('modules.blogManagement.stats')}</p>
                    <p className="text-2xl font-semibold text-gray-900 dark:text-gray-100">{pagination?.total || 0}</p>
                  </div>
                </div>
              </div>

              <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6">
                <div className="flex items-center">
                  <CheckCircleIcon className="h-8 w-8 text-green-600 dark:text-green-400" />
                  <div className="ml-4">
                    <p className="text-sm text-gray-600 dark:text-gray-400">{t('status.published')}</p>
                    <p className="text-2xl font-semibold text-green-600 dark:text-green-400">
                      {blogs?.filter(b => b.status === 'PUBLISHED').length || 0}
                    </p>
                  </div>
                </div>
              </div>

              <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6">
                <div className="flex items-center">
                  <ClockIcon className="h-8 w-8 text-yellow-600 dark:text-yellow-400" />
                  <div className="ml-4">
                    <p className="text-sm text-gray-600 dark:text-gray-400">{t('status.pending')}</p>
                    <p className="text-2xl font-semibold text-yellow-600 dark:text-yellow-400">
                      {blogs?.filter(b => b.status === 'PENDING').length || 0}
                    </p>
                  </div>
                </div>
              </div>

              <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6">
                <div className="flex items-center">
                  <DocumentTextIcon className="h-8 w-8 text-gray-600 dark:text-gray-400" />
                  <div className="ml-4">
                    <p className="text-sm text-gray-600 dark:text-gray-400">{t('status.draft')}</p>
                    <p className="text-2xl font-semibold text-gray-600 dark:text-gray-400">
                      {blogs?.filter(b => b.status === 'DRAFT').length || 0}
                    </p>
                  </div>
                </div>
              </div>
            </div>

            {/* Quick Analytics Preview */}
            <AdminBlogAnalytics className="mt-6" />
          </>
        )}

        {activeTab === 'analytics' && (
          <AdminBlogAnalytics />
        )}

        {activeTab === 'list' && (
          <div className="space-y-6">
            {/* Post Management Header */}
            <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-xl font-semibold text-gray-900 dark:text-gray-100">Post Management</h2>
                  <p className="text-gray-600 dark:text-gray-400 mt-1">Manage all your blog posts with full CRUD operations</p>
                </div>
                <div className="flex items-center space-x-4">
                  <button
                    onClick={() => fetchBlogs()}
                    className="inline-flex items-center px-4 py-2 bg-gray-600 dark:bg-gray-500 text-white text-sm font-medium rounded-lg hover:bg-gray-700 dark:hover:bg-gray-600 transition-colors"
                  >
                    <ChartBarIcon className="h-4 w-4 mr-2" />
                    Refresh
                  </button>
                  <button
                    onClick={async () => {
                      console.log('🔑 Current token in localStorage:', localStorage.getItem('auth_token')?.substring(0, 50) + '...');
                      console.log('🔑 Current refresh token in localStorage:', localStorage.getItem('refresh_token')?.substring(0, 50) + '...');

                      try {
                        console.log('🌐 Testing API connectivity...');
                        const token = localStorage.getItem('auth_token');
                        const response = await fetch('http://localhost:7004/api/blogs?page=1&limit=1', {
                          headers: {
                            'Authorization': token ? `Bearer ${token}` : '',
                            'Content-Type': 'application/json'
                          }
                        });
                        console.log('🌐 Raw response status:', response.status);
                        console.log('🌐 Raw response headers:', Object.fromEntries(response.headers.entries()));

                        const data = await response.json();
                        console.log('🌐 Raw response data:', data);

                        if (response.ok) {
                          alert('API connectivity OK! Response received successfully.');
                        } else {
                          alert(`API returned error ${response.status}: ${JSON.stringify(data)}`);
                        }
                      } catch (err) {
                        console.error('🌐 Network test error:', err);
                        alert(`Network error: ${err instanceof Error ? err.message : 'Unknown error'}`);
                      }
                    }}
                    className="inline-flex items-center px-4 py-2 bg-green-600 dark:bg-green-500 text-white text-sm font-medium rounded-lg hover:bg-green-700 dark:hover:bg-green-600 transition-colors"
                  >
                    🌐 Test API
                  </button>
                  <button
                    onClick={async () => {
                      try {
                        console.log('🔄 Manually refreshing token...');
                        const { authService } = await import('@/lib/auth.service');
                        const newToken = await authService.refreshToken();
                        if (newToken) {
                          console.log('✅ Token refreshed successfully');
                          alert('Token refreshed! Try loading posts again.');
                        } else {
                          console.log('❌ Token refresh failed');
                          alert('Token refresh failed. Please login again.');
                        }
                      } catch (err) {
                        console.error('Token refresh error:', err);
                        alert('Error refreshing token. Please login again.');
                      }
                    }}
                    className="inline-flex items-center px-4 py-2 bg-yellow-600 dark:bg-yellow-500 text-white text-sm font-medium rounded-lg hover:bg-yellow-700 dark:hover:bg-yellow-600 transition-colors"
                  >
                    🔄 Refresh Token
                  </button>
                  <button
                    onClick={handleOpenCreateModal}
                    className="inline-flex items-center px-4 py-2 bg-blue-600 dark:bg-blue-500 text-white text-sm font-medium rounded-lg hover:bg-blue-700 dark:hover:bg-blue-600 transition-colors"
                  >
                    <PlusIcon className="h-4 w-4 mr-2" />
                    Create New Post
                  </button>
                </div>
              </div>
            </div>

            {/* Quick Filters */}
            <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6">
              <h3 className="text-lg font-medium text-gray-900 dark:text-gray-100 mb-4">Quick Filters</h3>
              <div className="flex flex-wrap gap-2">
                <button
                  onClick={() => {
                    setStatusFilter('');
                    setVisibilityFilter('');
                    setPagination(prev => ({ ...prev, page: 1 }));
                    fetchBlogs();
                  }}
                  className={`px-3 py-1 text-sm rounded-full transition-colors ${
                    !statusFilter && !visibilityFilter
                      ? 'bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-300'
                      : 'bg-gray-100 text-gray-700 dark:bg-gray-700 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-600'
                  }`}
                >
                  All Posts
                </button>
                <button
                  onClick={() => {
                    setStatusFilter('PUBLISHED');
                    setVisibilityFilter('');
                    setPagination(prev => ({ ...prev, page: 1 }));
                    fetchBlogs({ status: BlogStatus.PUBLISHED });
                  }}
                  className={`px-3 py-1 text-sm rounded-full transition-colors ${
                    statusFilter === 'PUBLISHED'
                      ? 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-300'
                      : 'bg-gray-100 text-gray-700 dark:bg-gray-700 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-600'
                  }`}
                >
                  Published
                </button>
                <button
                  onClick={() => {
                    setStatusFilter('DRAFT');
                    setVisibilityFilter('');
                    setPagination(prev => ({ ...prev, page: 1 }));
                    fetchBlogs({ status: BlogStatus.DRAFT });
                  }}
                  className={`px-3 py-1 text-sm rounded-full transition-colors ${
                    statusFilter === 'DRAFT'
                      ? 'bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-300'
                      : 'bg-gray-100 text-gray-700 dark:bg-gray-700 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-600'
                  }`}
                >
                  Drafts
                </button>
                <button
                  onClick={() => {
                    setStatusFilter('PENDING');
                    setVisibilityFilter('');
                    setPagination(prev => ({ ...prev, page: 1 }));
                    fetchBlogs({ status: BlogStatus.PENDING });
                  }}
                  className={`px-3 py-1 text-sm rounded-full transition-colors ${
                    statusFilter === 'PENDING'
                      ? 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-300'
                      : 'bg-gray-100 text-gray-700 dark:bg-gray-700 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-600'
                  }`}
                >
                  Pending Review
                </button>
                <button
                  onClick={() => {
                    setStatusFilter('');
                    setVisibilityFilter('PUBLIC');
                    setPagination(prev => ({ ...prev, page: 1 }));
                    fetchBlogs({ visibility: BlogVisibility.PUBLIC });
                  }}
                  className={`px-3 py-1 text-sm rounded-full transition-colors ${
                    visibilityFilter === 'PUBLIC'
                      ? 'bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-300'
                      : 'bg-gray-100 text-gray-700 dark:bg-gray-700 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-600'
                  }`}
                >
                  Public Only
                </button>
              </div>
            </div>

            {/* Search and Filters */}
            <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6">
              <div className="flex flex-wrap gap-4">
                <div className="flex-1 min-w-64">
                  <div className="relative">
                    <MagnifyingGlassIcon className="absolute left-3 top-1/2 transform -translate-y-1/2 h-5 w-5 text-gray-400 dark:text-gray-500" />
                    <input
                      type="text"
                      placeholder="Search posts by title, content, or author..."
                      className="w-full pl-10 pr-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      onKeyPress={(e) => e.key === 'Enter' && handleSearch()}
                    />
                  </div>
                </div>

                <div className="min-w-48">
                  <select
                    value={statusFilter}
                    onChange={(e) => handleStatusChange(e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100"
                  >
                    <option value="">All Status</option>
                    <option value="DRAFT">Draft</option>
                    <option value="PENDING">Pending Review</option>
                    <option value="PUBLISHED">Published</option>
                    <option value="SCHEDULED">Scheduled</option>
                    <option value="ARCHIVED">Archived</option>
                    <option value="REJECTED">Rejected</option>
                  </select>
                </div>

                <div className="min-w-48">
                  <select
                    value={visibilityFilter}
                    onChange={(e) => handleVisibilityChange(e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100"
                  >
                    <option value="">All Visibility</option>
                    <option value="PRIVATE">Private</option>
                    <option value="ORGANIZATION">Organization</option>
                    <option value="PUBLIC">Public</option>
                  </select>
                </div>

                <button
                  onClick={handleSearch}
                  className="px-4 py-2 bg-blue-600 dark:bg-blue-500 text-white rounded-lg hover:bg-blue-700 dark:hover:bg-blue-600 transition-colors"
                >
                  <MagnifyingGlassIcon className="h-5 w-5" />
                </button>
              </div>
            </div>

            {/* Bulk Actions Bar */}
            {selectedBlogs.size > 0 && (
              <div className="bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-lg p-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-4">
                    <div className="flex items-center space-x-2">
                      <CheckCircleIcon className="h-5 w-5 text-blue-600 dark:text-blue-400" />
                      <span className="text-sm font-medium text-blue-700 dark:text-blue-300">
                        {selectedBlogs.size} post{selectedBlogs.size > 1 ? 's' : ''} selected
                      </span>
                    </div>
                    <div className="flex space-x-2">
                      <button
                        onClick={handleBulkPublish}
                        disabled={bulkActionLoading}
                        className="inline-flex items-center px-3 py-1.5 bg-green-600 text-white text-sm font-medium rounded-md hover:bg-green-700 focus:outline-none focus:ring-2 focus:ring-green-500 focus:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                      >
                        {bulkActionLoading ? (
                          <>
                            <div className="animate-spin rounded-full h-3 w-3 border border-white border-t-transparent mr-1"></div>
                            Publishing...
                          </>
                        ) : (
                          <>
                            <CheckCircleIcon className="h-4 w-4 mr-1" />
                            Publish Selected
                          </>
                        )}
                      </button>
                      <button
                        onClick={handleBulkUnpublish}
                        disabled={bulkActionLoading}
                        className="inline-flex items-center px-3 py-1.5 bg-yellow-600 text-white text-sm font-medium rounded-md hover:bg-yellow-700 focus:outline-none focus:ring-2 focus:ring-yellow-500 focus:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                      >
                        {bulkActionLoading ? (
                          <>
                            <div className="animate-spin rounded-full h-3 w-3 border border-white border-t-transparent mr-1"></div>
                            Unpublishing...
                          </>
                        ) : (
                          <>
                            <ClockIcon className="h-4 w-4 mr-1" />
                            Unpublish Selected
                          </>
                        )}
                      </button>
                      <button
                        onClick={handleBulkDelete}
                        disabled={bulkActionLoading}
                        className="inline-flex items-center px-3 py-1.5 bg-red-600 text-white text-sm font-medium rounded-md hover:bg-red-700 focus:outline-none focus:ring-2 focus:ring-red-500 focus:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                      >
                        {bulkActionLoading ? (
                          <>
                            <div className="animate-spin rounded-full h-3 w-3 border border-white border-t-transparent mr-1"></div>
                            Deleting...
                          </>
                        ) : (
                          <>
                            <TrashIcon className="h-4 w-4 mr-1" />
                            Delete Selected
                          </>
                        )}
                      </button>
                    </div>
                  </div>
                  <button
                    onClick={() => setSelectedBlogs(new Set())}
                    className="inline-flex items-center px-3 py-1.5 text-sm font-medium text-blue-600 dark:text-blue-400 hover:text-blue-800 dark:hover:text-blue-300 hover:bg-blue-50 dark:hover:bg-blue-900/20 rounded-md transition-colors"
                  >
                    <XMarkIcon className="h-4 w-4 mr-1" />
                    Clear Selection
                  </button>
                </div>
              </div>
            )}

            {/* Posts Table */}
            <div className="bg-white dark:bg-gray-800 rounded-lg shadow overflow-hidden">
              {loading ? (
                <div className="p-12 text-center">
                  <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 dark:border-blue-400 mx-auto"></div>
                  <p className="mt-4 text-gray-600 dark:text-gray-400">Loading posts...</p>
                </div>
              ) : error ? (
                <div className="p-12 text-center">
                  <ExclamationTriangleIcon className="h-12 w-12 text-red-400 dark:text-red-500 mx-auto mb-4" />
                  <p className="text-red-600 dark:text-red-400 mb-4">{error}</p>
                  <button
                    onClick={() => fetchBlogs()}
                    className="px-4 py-2 bg-blue-600 dark:bg-blue-500 text-white rounded-lg hover:bg-blue-700 dark:hover:bg-blue-600"
                  >
                    Try Again
                  </button>
                </div>
              ) : blogs.length === 0 ? (
                <div className="p-12 text-center">
                  <DocumentTextIcon className="h-12 w-12 text-gray-400 dark:text-gray-500 mx-auto mb-4" />
                  <p className="text-gray-600 dark:text-gray-400 mb-4">No posts found</p>
                  <div className="space-x-4">
                    <button
                      onClick={() => fetchBlogs()}
                      className="inline-flex items-center px-4 py-2 bg-blue-600 dark:bg-blue-500 text-white rounded-lg hover:bg-blue-700 dark:hover:bg-blue-600"
                    >
                      <ChartBarIcon className="h-5 w-5 mr-2" />
                      Refresh Posts
                    </button>
                    <Link
                      href="/admin/blogs/create"
                      className="inline-flex items-center px-4 py-2 bg-green-600 dark:bg-green-500 text-white rounded-lg hover:bg-green-700 dark:hover:bg-green-600"
                    >
                      <PlusIcon className="h-5 w-5 mr-2" />
                      Create First Post
                    </Link>
                  </div>
                </div>
              ) : (
                <>
                  <div className="overflow-x-auto">
                    <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700">
                      <thead className="bg-gray-50 dark:bg-gray-700">
                        <tr>
                          <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                            <input
                              type="checkbox"
                              checked={selectedBlogs.size === blogs.length && blogs.length > 0}
                              onChange={(e) => handleSelectAll(e.target.checked)}
                              className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
                            />
                          </th>
                          <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                            Post Details
                          </th>
                          <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                            Status
                          </th>
                          <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                            Visibility
                          </th>
                          <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                            Engagement
                          </th>
                          <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                            Created
                          </th>
                          <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                            Actions
                          </th>
                        </tr>
                      </thead>
                      <tbody className="bg-white dark:bg-gray-800 divide-y divide-gray-200 dark:divide-gray-700">
                        {blogs.map((blog) => (
                          <tr key={blog.id} className="hover:bg-gray-50 dark:hover:bg-gray-700">
                            <td className="px-6 py-4">
                              <input
                                type="checkbox"
                                checked={selectedBlogs.has(blog.id)}
                                onChange={(e) => handleSelectBlog(blog.id, e.target.checked)}
                                className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
                              />
                            </td>
                            <td className="px-6 py-4">
                              <div className="flex items-start space-x-3">
                                <div className="flex-1">
                                  <h3 className="text-sm font-medium text-gray-900 dark:text-gray-100 line-clamp-1">
                                    {blog.title}
                                  </h3>
                                  {blog.excerpt && (
                                    <p className="text-sm text-gray-500 dark:text-gray-400 line-clamp-2 mt-1">
                                      {blog.excerpt}
                                    </p>
                                  )}
                                  <div className="flex items-center mt-2 space-x-4">
                                    <span className="text-xs text-gray-500 dark:text-gray-400 flex items-center">
                                      <UserIcon className="h-3 w-3 mr-1" />
                                      {blog.authorId}
                                    </span>
                                    {blog.readingTime && (
                                      <span className="text-xs text-gray-500 dark:text-gray-400">
                                        {blog.readingTime} min read
                                      </span>
                                    )}
                                  </div>
                                </div>
                              </div>
                            </td>
                            <td className="px-6 py-4 whitespace-nowrap">
                              <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${STATUS_COLORS[blog.status]}`}>
                                {getStatusIcon(blog.status)}
                                <span className="ml-1">{blog.status}</span>
                              </span>
                            </td>
                            <td className="px-6 py-4 whitespace-nowrap">
                              <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${VISIBILITY_COLORS[blog.visibility]}`}>
                                {blog.visibility}
                              </span>
                            </td>
                            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 dark:text-gray-400">
                              <div className="space-y-1">
                                <div className="flex items-center">
                                  <EyeIcon className="h-3 w-3 mr-1" />
                                  {blog.viewCount} views
                                </div>
                                <div className="flex items-center">
                                  💬 {blog.commentCount} comments
                                </div>
                                <div className="flex items-center">
                                  ❤️ {blog.likeCount} likes
                                </div>
                              </div>
                            </td>
                            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 dark:text-gray-400">
                              <div>
                                {formatDate(blog.createdAt)}
                              </div>
                              {blog.publishedAt && (
                                <div className="text-xs text-green-600 dark:text-green-400 mt-1">
                                  Published: {formatDate(blog.publishedAt)}
                                </div>
                              )}
                            </td>
                            <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                              <div className="flex items-center justify-end space-x-2">
                                <Link
                                  href={`/admin/blogs/${blog.id}`}
                                  className="text-blue-600 dark:text-blue-400 hover:text-blue-900 dark:hover:text-blue-300 p-1 rounded hover:bg-blue-50 dark:hover:bg-blue-900/20"
                                  title="View Post Details"
                                >
                                  <EyeIcon className="h-4 w-4" />
                                </Link>
                                <Link
                                  href={`/admin/blogs/${blog.id}/edit`}
                                  className="text-indigo-600 dark:text-indigo-400 hover:text-indigo-900 dark:hover:text-indigo-300 p-1 rounded hover:bg-indigo-50 dark:hover:bg-indigo-900/20"
                                  title="Edit Post"
                                >
                                  <PencilIcon className="h-4 w-4" />
                                </Link>
                                <button
                                  onClick={() => handleTogglePublish(blog)}
                                  className={`${
                                    blog.status === 'PUBLISHED'
                                      ? 'text-yellow-600 dark:text-yellow-400 hover:text-yellow-900 dark:hover:text-yellow-300'
                                      : 'text-green-600 dark:text-green-400 hover:text-green-900 dark:hover:text-green-300'
                                  }`}
                                  title={blog.status === 'PUBLISHED' ? 'Unpublish Post' : 'Publish Post'}
                                >
                                  {blog.status === 'PUBLISHED' ? '📤' : '📥'}
                                </button>
                                <button
                                  onClick={() => handleDeleteBlog(blog.id)}
                                  className="text-red-600 dark:text-red-400 hover:text-red-900 dark:hover:text-red-300"
                                  title="Delete Post"
                                >
                                  <TrashIcon className="h-4 w-4" />
                                </button>
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>

                  {/* Pagination - disabled since API returns all posts at once */}
                  {/*
                  {(pagination?.totalPages || 0) > 1 && (
                    <div className="bg-white dark:bg-gray-800 px-4 py-3 border-t border-gray-200 dark:border-gray-700 sm:px-6">
                      <div className="flex items-center justify-between">
                        <div className="flex-1 flex justify-between sm:hidden">
                          <button
                            onClick={() => handlePageChange((pagination?.page || 1) - 1)}
                            disabled={!(pagination?.hasPrev)}
                            className="relative inline-flex items-center px-4 py-2 border border-gray-300 dark:border-gray-600 text-sm font-medium rounded-md text-gray-700 dark:text-gray-300 bg-white dark:bg-gray-700 hover:bg-gray-50 dark:hover:bg-gray-600 disabled:opacity-50 disabled:cursor-not-allowed"
                          >
                            Previous
                          </button>
                          <button
                            onClick={() => handlePageChange((pagination?.page || 1) + 1)}
                            disabled={!(pagination?.hasNext)}
                            className="ml-3 relative inline-flex items-center px-4 py-2 border border-gray-300 dark:border-gray-600 text-sm font-medium rounded-md text-gray-700 dark:text-gray-300 bg-white dark:bg-gray-700 hover:bg-gray-50 dark:hover:bg-gray-600 disabled:opacity-50 disabled:cursor-not-allowed"
                          >
                            Next
                          </button>
                        </div>
                        <div className="hidden sm:flex-1 sm:flex sm:items-center sm:justify-between">
                          <div>
                            <p className="text-sm text-gray-700 dark:text-gray-300">
                              Showing {' '}
                              <span className="font-medium">
                                {((pagination?.page || 1) - 1) * (pagination?.limit || 10) + 1}
                              </span>{' '}
                              to {' '}
                              <span className="font-medium">
                                {Math.min((pagination?.page || 1) * (pagination?.limit || 10), pagination?.total || 0)}
                              </span>{' '}
                              of {' '}
                              <span className="font-medium">{pagination?.total || 0}</span> posts
                            </p>
                          </div>
                          <div>
                            <nav className="relative z-0 inline-flex rounded-md shadow-sm -space-x-px" aria-label="Pagination">
                              <button
                                onClick={() => handlePageChange((pagination?.page || 1) - 1)}
                                disabled={!(pagination?.hasPrev)}
                                className="relative inline-flex items-center px-2 py-2 rounded-l-md border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-sm font-medium text-gray-500 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-gray-600 disabled:opacity-50 disabled:cursor-not-allowed"
                              >
                                Previous
                              </button>
                              {Array.from({ length: Math.min(pagination?.totalPages || 1, 5) }, (_, i) => {
                                const pageNum = i + Math.max(1, (pagination?.page || 1) - 2);
                                return (
                                  <button
                                    key={pageNum}
                                    onClick={() => handlePageChange(pageNum)}
                                    className={`relative inline-flex items-center px-4 py-2 border text-sm font-medium ${
                                      pageNum === (pagination?.page || 1)
                                        ? 'z-10 bg-blue-50 dark:bg-blue-900/30 border-blue-500 text-blue-600 dark:text-blue-400'
                                        : 'bg-white dark:bg-gray-700 border-gray-300 dark:border-gray-600 text-gray-500 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-gray-600'
                                    }`}
                                  >
                                    {pageNum}
                                  </button>
                                );
                              })}
                              <button
                                onClick={() => handlePageChange((pagination?.page || 1) + 1)}
                                disabled={!(pagination?.hasNext)}
                                className="relative inline-flex items-center px-2 py-2 rounded-r-md border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-sm font-medium text-gray-500 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-gray-600 disabled:opacity-50 disabled:cursor-not-allowed"
                              >
                                Next
                              </button>
                            </nav>
                          </div>
                        </div>
                      </div>
                    </div>
                  )}
                  */}
                </>
              )}
            </div>
          </div>
        )}

        {/* Create Post Modal */}
        {showCreateModal && (
          <div className="fixed inset-0 z-50 overflow-y-auto">
            <div className="flex items-center justify-center min-h-screen pt-4 px-4 pb-20 text-center sm:block sm:p-0">
              <div className="fixed inset-0 transition-opacity" aria-hidden="true">
                <div className="absolute inset-0 bg-gray-500 dark:bg-gray-900 opacity-75" onClick={handleCloseCreateModal}></div>
              </div>

              <div className="inline-block align-bottom bg-white dark:bg-gray-800 rounded-lg text-left overflow-hidden shadow-xl transform transition-all sm:my-8 sm:align-middle sm:max-w-lg sm:w-full">
                <div className="bg-white dark:bg-gray-800 px-4 pt-5 pb-4 sm:p-6 sm:pb-4">
                  <div className="sm:flex sm:items-start">
                    <div className="mt-3 text-center sm:mt-0 sm:text-left w-full">
                      <div className="flex items-center justify-between mb-4">
                        <h3 className="text-lg leading-6 font-medium text-gray-900 dark:text-gray-100">
                          Create New Post
                        </h3>
                        <button
                          onClick={handleCloseCreateModal}
                          className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-300"
                        >
                          <XMarkIcon className="h-6 w-6" />
                        </button>
                      </div>

                      <div className="space-y-4">
                        {/* Title */}
                        <div>
                          <label htmlFor="postTitle" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                            Title *
                          </label>
                          <input
                            type="text"
                            id="postTitle"
                            className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500 bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100"
                            value={createFormData.title}
                            onChange={(e) => setCreateFormData({ ...createFormData, title: e.target.value })}
                            placeholder="Enter post title"
                          />
                        </div>

                        {/* Content */}
                        <div>
                          <label htmlFor="postContent" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                            Content
                          </label>
                          <textarea
                            id="postContent"
                            rows={4}
                            className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500 bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100"
                            value={createFormData.content}
                            onChange={(e) => setCreateFormData({ ...createFormData, content: e.target.value })}
                            placeholder="Enter post content"
                          />
                        </div>

                        {/* Excerpt */}
                        <div>
                          <label htmlFor="postExcerpt" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                            Excerpt
                          </label>
                          <textarea
                            id="postExcerpt"
                            rows={2}
                            className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500 bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100"
                            value={createFormData.excerpt}
                            onChange={(e) => setCreateFormData({ ...createFormData, excerpt: e.target.value })}
                            placeholder="Brief description of the post"
                          />
                        </div>

                        {/* Status and Visibility */}
                        <div className="grid grid-cols-2 gap-4">
                          <div>
                            <label htmlFor="postStatus" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                              Status
                            </label>
                            <select
                              id="postStatus"
                              className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500 bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100"
                              value={createFormData.status}
                              onChange={(e) => setCreateFormData({ ...createFormData, status: e.target.value as BlogStatus })}
                            >
                              <option value={BlogStatus.DRAFT}>Draft</option>
                              <option value={BlogStatus.PUBLISHED}>Published</option>
                              <option value={BlogStatus.SCHEDULED}>Scheduled</option>
                            </select>
                          </div>

                          <div>
                            <label htmlFor="postVisibility" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                              Visibility
                            </label>
                            <select
                              id="postVisibility"
                              className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500 bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100"
                              value={createFormData.visibility}
                              onChange={(e) => setCreateFormData({ ...createFormData, visibility: e.target.value as BlogVisibility })}
                            >
                              <option value={BlogVisibility.PRIVATE}>Private</option>
                              <option value={BlogVisibility.ORGANIZATION}>Organization</option>
                              <option value={BlogVisibility.PUBLIC}>Public</option>
                            </select>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="bg-gray-50 dark:bg-gray-700 px-4 py-3 sm:px-6 sm:flex sm:flex-row-reverse">
                  <button
                    type="button"
                    onClick={handleCreatePost}
                    disabled={creatingPost}
                    className="w-full inline-flex justify-center rounded-md border border-transparent shadow-sm px-4 py-2 bg-blue-600 dark:bg-blue-500 text-base font-medium text-white hover:bg-blue-700 dark:hover:bg-blue-600 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 sm:ml-3 sm:w-auto sm:text-sm disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    {creatingPost ? 'Creating...' : 'Create Post'}
                  </button>
                  <button
                    type="button"
                    onClick={handleCloseCreateModal}
                    className="mt-3 w-full inline-flex justify-center rounded-md border border-gray-300 dark:border-gray-600 shadow-sm px-4 py-2 bg-white dark:bg-gray-800 text-base font-medium text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 sm:mt-0 sm:ml-3 sm:w-auto sm:text-sm"
                  >
                    Cancel
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </AdminLayout>
  );
}
