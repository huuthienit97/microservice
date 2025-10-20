'use client';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { blogService, Blog, BlogFilters, BlogStatus, BlogVisibility } from '@/lib/blog.service';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import toast from 'react-hot-toast';

interface BlogListProps {
  initialBlogs?: Blog[];
  filters?: BlogFilters;
  showFilters?: boolean;
  showPagination?: boolean;
  showCreateButton?: boolean;
  onBlogSelect?: (blog: Blog) => void;
  className?: string;
}

export default function BlogList({
  initialBlogs = [],
  filters = {},
  showFilters = true,
  showPagination = true,
  showCreateButton = false,
  onBlogSelect,
  className = ''
}: BlogListProps) {
  const router = useRouter();
  const t = useTranslations('Blog');

  // Ensure initialBlogs is always an array
  const safeInitialBlogs = initialBlogs || [];
  const [blogs, setBlogs] = useState<Blog[]>(safeInitialBlogs);
  const [loading, setLoading] = useState(!safeInitialBlogs.length);

  // Safety effect to ensure blogs is always an array
  useEffect(() => {
    if (!Array.isArray(blogs)) {
      console.warn('blogs state was not an array, resetting to empty array');
      setBlogs([]);
    }
  }, [blogs]);
  const [currentPage, setCurrentPage] = useState(filters.page || 1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalBlogs, setTotalBlogs] = useState(0);
  const [currentFilters, setCurrentFilters] = useState<BlogFilters>(filters);

  // Filter states
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<BlogStatus | ''>('');
  const [visibilityFilter, setVisibilityFilter] = useState<BlogVisibility | ''>('');
  const [categoryFilter, setCategoryFilter] = useState('');

  const fetchBlogs = async (page = 1, newFilters = currentFilters) => {
    try {
      setLoading(true);

      const combinedFilters: BlogFilters = {
        ...newFilters,
        page,
        limit: 12,
        search: searchQuery || undefined,
        status: statusFilter || undefined,
        visibility: visibilityFilter || undefined,
        categoryId: categoryFilter || undefined,
      };

      let response;
      if (combinedFilters.status === BlogStatus.PUBLISHED || !combinedFilters.status) {
        // Public blogs
        console.log('📄 BlogList: Calling getPublishedBlogs...');
        response = await blogService.getPublishedBlogs(combinedFilters);
        console.log('📨 BlogList: getPublishedBlogs response:', response);
      } else {
        // User's blogs (authenticated)
        console.log('📄 BlogList: Calling getMyBlogs...');
        response = await blogService.getMyBlogs(combinedFilters);
        console.log('📨 BlogList: getMyBlogs response:', response);
      }

      console.log('📊 BlogList: Setting blogs state - items:', response?.items?.length || 0);
      console.log('📊 BlogList: Setting pagination - total:', response?.pagination?.total || 0);

      setBlogs(response?.items || []);
      setCurrentPage(page);
      setTotalPages(response?.pagination?.totalPages || 1);
      setTotalBlogs(response?.pagination?.total || 0);

    } catch (error) {
      console.error('Error fetching blogs:', error);
      toast.error(t('errorLoadingBlogs') || 'Failed to load blogs');
      // Ensure blogs state is safe on error
      setBlogs([]);
      setTotalPages(1);
      setTotalBlogs(0);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!safeInitialBlogs.length) {
      fetchBlogs();
    }
  }, []);

  useEffect(() => {
    const timeoutId = setTimeout(() => {
      fetchBlogs(1);
    }, 500);

    return () => clearTimeout(timeoutId);
  }, [searchQuery, statusFilter, visibilityFilter, categoryFilter]);

  const handlePageChange = (page: number) => {
    fetchBlogs(page);
  };

  const handleBlogClick = (blog: Blog) => {
    if (onBlogSelect) {
      onBlogSelect(blog);
    } else {
      router.push(`/blog/${blog.slug}`);
    }
  };

  const handleCreateBlog = () => {
    router.push('/blog/create');
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    });
  };

  const getStatusColor = (status: BlogStatus) => {
    switch (status) {
      case BlogStatus.PUBLISHED:
        return 'bg-green-100 text-green-800';
      case BlogStatus.DRAFT:
        return 'bg-gray-100 text-gray-800';
      case BlogStatus.PENDING:
        return 'bg-yellow-100 text-yellow-800';
      case BlogStatus.REJECTED:
        return 'bg-red-100 text-red-800';
      case BlogStatus.SCHEDULED:
        return 'bg-blue-100 text-blue-800';
      case BlogStatus.ARCHIVED:
        return 'bg-purple-100 text-purple-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  const getVisibilityIcon = (visibility: BlogVisibility) => {
    switch (visibility) {
      case BlogVisibility.PUBLIC:
        return '🌐';
      case BlogVisibility.ORGANIZATION:
        return '🏢';
      case BlogVisibility.PRIVATE:
        return '🔒';
      default:
        return '📝';
    }
  };

  if (loading && !blogs.length) {
    return (
      <div className={`space-y-8 ${className}`}>
        {/* Loading skeleton */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
          {[...Array(6)].map((_, i) => (
            <Card key={i} className="overflow-hidden shadow-lg animate-pulse">
              {/* Image skeleton */}
              <div className="aspect-video bg-gradient-to-br from-gray-200 to-gray-300 dark:from-gray-700 dark:to-gray-800"></div>

              <div className="p-6 lg:p-8">
                {/* Status skeleton */}
                <div className="flex justify-between mb-4">
                  <div className="h-6 bg-gray-200 dark:bg-gray-700 rounded-full w-20"></div>
                  <div className="h-6 bg-gray-200 dark:bg-gray-700 rounded-full w-8"></div>
                </div>

                {/* Title skeleton */}
                <div className="h-6 bg-gray-200 dark:bg-gray-700 rounded-lg w-full mb-3"></div>
                <div className="h-6 bg-gray-200 dark:bg-gray-700 rounded-lg w-3/4 mb-4"></div>

                {/* Short Description skeleton */}
                <div className="mb-4">
                  <div className="h-6 bg-gray-200 dark:bg-gray-700 rounded-full w-32 mb-3"></div>
                  <div className="bg-gray-200 dark:bg-gray-700 rounded-lg p-3 space-y-2">
                    <div className="h-4 bg-gray-300 dark:bg-gray-600 rounded w-full"></div>
                    <div className="h-4 bg-gray-300 dark:bg-gray-600 rounded w-full"></div>
                    <div className="h-4 bg-gray-300 dark:bg-gray-600 rounded w-4/5"></div>
                  </div>
                </div>

                {/* Meta skeleton */}
                <div className="flex justify-between items-center mb-4">
                  <div className="flex space-x-4">
                    <div className="h-4 bg-gray-200 dark:bg-gray-700 rounded w-12"></div>
                    <div className="h-4 bg-gray-200 dark:bg-gray-700 rounded w-12"></div>
                  </div>
                  <div className="h-4 bg-gray-200 dark:bg-gray-700 rounded w-16"></div>
                </div>

                {/* Author skeleton */}
                <div className="flex items-center space-x-2">
                  <div className="w-6 h-6 bg-gray-200 dark:bg-gray-700 rounded-full"></div>
                  <div className="h-4 bg-gray-200 dark:bg-gray-700 rounded w-24"></div>
                </div>

                {/* Tags skeleton */}
                <div className="flex gap-2 mt-4">
                  <div className="h-6 bg-gray-200 dark:bg-gray-700 rounded-full w-16"></div>
                  <div className="h-6 bg-gray-200 dark:bg-gray-700 rounded-full w-20"></div>
                  <div className="h-6 bg-gray-200 dark:bg-gray-700 rounded-full w-14"></div>
                </div>
              </div>
            </Card>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className={`space-y-8 ${className}`}>
      {/* Header */}
      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-blue-600 via-purple-600 to-indigo-700 p-8 text-white shadow-2xl">
        <div className="absolute inset-0 bg-black/20"></div>
        <div className="relative flex justify-between items-center">
          <div>
            <h1 className="text-4xl lg:text-5xl font-bold mb-3 bg-gradient-to-r from-white to-blue-100 bg-clip-text text-transparent">
              {t('blogs') || 'Blogs'}
            </h1>
            <p className="text-blue-100 text-lg font-medium">
              {totalBlogs} {t('totalBlogs') || 'blogs found'}
            </p>
            <div className="mt-4 flex items-center space-x-4 text-sm text-blue-200">
              <div className="flex items-center space-x-2">
                <div className="w-2 h-2 bg-green-400 rounded-full animate-pulse"></div>
                <span>Latest updates</span>
              </div>
              <div className="flex items-center space-x-2">
                <div className="w-2 h-2 bg-blue-400 rounded-full animate-pulse"></div>
                <span>Trending topics</span>
              </div>
            </div>
          </div>

          {showCreateButton && (
            <Button
              onClick={handleCreateBlog}
              className="bg-white/10 hover:bg-white/20 text-white border-white/30 hover:border-white/50 flex items-center space-x-3 px-6 py-3 rounded-xl font-semibold shadow-lg hover:shadow-xl transform hover:-translate-y-0.5 transition-all duration-300"
            >
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
              </svg>
              <span>{t('createBlog') || 'Create Blog'}</span>
            </Button>
          )}
        </div>
      </div>

      {/* Filters */}
      {showFilters && (
        <Card className="p-6 bg-gradient-to-r from-gray-50/80 via-white to-gray-50/80 dark:from-gray-800/80 dark:via-gray-800 dark:to-gray-800/80 border border-gray-200/50 dark:border-gray-700/50 shadow-xl backdrop-blur-sm">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
            {/* Search */}
            <div className="space-y-2">
              <label className="flex items-center space-x-2 text-sm font-semibold text-gray-700 dark:text-gray-300">
                <svg className="w-4 h-4 text-blue-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                </svg>
                <span>{t('search') || 'Search'}</span>
              </label>
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={t('searchBlogs') || 'Search blogs...'}
                className="w-full px-4 py-3 border border-gray-200 dark:border-gray-600 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent dark:bg-gray-800 transition-all duration-300 shadow-sm focus:shadow-md"
              />
            </div>

            {/* Status Filter */}
            <div className="space-y-2">
              <label className="flex items-center space-x-2 text-sm font-semibold text-gray-700 dark:text-gray-300">
                <svg className="w-4 h-4 text-green-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
                <span>{t('status') || 'Status'}</span>
              </label>
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value as BlogStatus)}
                className="w-full px-4 py-3 border border-gray-200 dark:border-gray-600 rounded-xl focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-transparent dark:bg-gray-800 transition-all duration-300 shadow-sm focus:shadow-md"
              >
                <option value="">{t('allStatuses') || 'All Statuses'}</option>
                <option value={BlogStatus.PUBLISHED}>{t('published') || 'Published'}</option>
                <option value={BlogStatus.DRAFT}>{t('draft') || 'Draft'}</option>
                <option value={BlogStatus.PENDING}>{t('pending') || 'Pending'}</option>
                <option value={BlogStatus.REJECTED}>{t('rejected') || 'Rejected'}</option>
                <option value={BlogStatus.SCHEDULED}>{t('scheduled') || 'Scheduled'}</option>
                <option value={BlogStatus.ARCHIVED}>{t('archived') || 'Archived'}</option>
              </select>
            </div>

            {/* Visibility Filter */}
            <div className="space-y-2">
              <label className="flex items-center space-x-2 text-sm font-semibold text-gray-700 dark:text-gray-300">
                <svg className="w-4 h-4 text-purple-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                </svg>
                <span>{t('visibility') || 'Visibility'}</span>
              </label>
              <select
                value={visibilityFilter}
                onChange={(e) => setVisibilityFilter(e.target.value as BlogVisibility)}
                className="w-full px-4 py-3 border border-gray-200 dark:border-gray-600 rounded-xl focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent dark:bg-gray-800 transition-all duration-300 shadow-sm focus:shadow-md"
              >
                <option value="">{t('allVisibilities') || 'All Visibilities'}</option>
                <option value={BlogVisibility.PUBLIC}>{t('public') || 'Public'}</option>
                <option value={BlogVisibility.ORGANIZATION}>{t('organization') || 'Organization'}</option>
                <option value={BlogVisibility.PRIVATE}>{t('private') || 'Private'}</option>
              </select>
            </div>

            {/* Category Filter */}
            <div className="space-y-2">
              <label className="flex items-center space-x-2 text-sm font-semibold text-gray-700 dark:text-gray-300">
                <svg className="w-4 h-4 text-orange-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" />
                </svg>
                <span>{t('category') || 'Category'}</span>
              </label>
              <input
                type="text"
                value={categoryFilter}
                onChange={(e) => setCategoryFilter(e.target.value)}
                placeholder={t('selectCategory') || 'Category ID...'}
                className="w-full px-4 py-3 border border-gray-200 dark:border-gray-600 rounded-xl focus:outline-none focus:ring-2 focus:ring-orange-500 focus:border-transparent dark:bg-gray-800 transition-all duration-300 shadow-sm focus:shadow-md"
              />
            </div>
          </div>
        </Card>
      )}

      {/* Blog List */}
      {blogs.length === 0 ? (
        <Card className="p-12 text-center bg-gradient-to-br from-gray-50/50 to-gray-100/50 dark:from-gray-800/50 dark:to-gray-900/50 border border-gray-200/30 dark:border-gray-700/30 shadow-xl">
          <div className="text-gray-500 dark:text-gray-400">
            <div className="w-20 h-20 mx-auto mb-6 bg-gradient-to-br from-blue-100 to-purple-100 dark:from-blue-900/50 dark:to-purple-900/50 rounded-full flex items-center justify-center">
              <svg className="w-10 h-10 text-blue-500 dark:text-blue-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
              </svg>
            </div>
            <p className="text-xl font-semibold mb-2">{t('noBlogsFound') || 'No blogs found'}</p>
            <p className="text-gray-600 dark:text-gray-500 mb-6">
              {showCreateButton
                ? (t('tryDifferentFilters') || 'Try adjusting your filters or create a new blog')
                : (t('noBlogsAvailable') || 'No blogs are currently available')
              }
            </p>
            {showCreateButton && (
              <Button
                onClick={handleCreateBlog}
                className="bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700 text-white px-6 py-3 rounded-xl font-semibold shadow-lg hover:shadow-xl transform hover:-translate-y-0.5 transition-all duration-300"
              >
                {t('createFirstBlog') || 'Create Your First Blog'}
              </Button>
            )}
          </div>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
          {blogs.map((blog) => (
            <Card
              key={blog.id}
              className="group relative overflow-hidden bg-gradient-to-br from-white via-slate-50/20 to-blue-50/30 dark:from-gray-900 dark:via-slate-900/50 dark:to-blue-950/20 border border-slate-200/60 dark:border-slate-700/60 shadow-xl hover:shadow-2xl hover:shadow-blue-500/10 cursor-pointer transform hover:-translate-y-3 hover:scale-[1.02] transition-all duration-500 ease-out backdrop-blur-sm"
              onClick={() => handleBlogClick(blog)}
            >
              {/* Featured Image */}
              {blog.featuredImageId && (
                <div className="aspect-video relative overflow-hidden group/image">
                  {/* Background gradient */}
                  <div className="absolute inset-0 bg-gradient-to-br from-slate-100 via-gray-50 to-blue-100 dark:from-slate-800 dark:via-gray-900 dark:to-blue-900"></div>

                  {/* Image */}
                  <img
                    src={`${process.env.NEXT_PUBLIC_STORAGE_SERVICE_URL || 'http://localhost:7003'}/api/files/${blog.featuredImageId}/preview?size=thumbnail`}
                    alt={blog.title}
                    className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-700 ease-out relative z-10"
                    onError={(e) => {
                      // Fallback to shared URL if preview fails
                      const target = e.target as HTMLImageElement;
                      if (!target.src.includes('/shares/')) {
                        try {
                          // This would require async lookup, for now just hide the image
                          target.style.display = 'none';
                        } catch (error) {
                          target.style.display = 'none';
                        }
                      }
                    }}
                  />

                  {/* Overlay gradients */}
                  <div className="absolute inset-0 bg-gradient-to-t from-black/20 via-transparent to-black/5 z-20"></div>
                  <div className="absolute inset-0 bg-gradient-to-t from-blue-600/30 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500 z-30"></div>

                  {/* Shine effect on hover */}
                  <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/10 to-transparent -translate-x-full group-hover:translate-x-full transition-transform duration-1000 ease-out z-40"></div>
                </div>
              )}

              {/* Status Badge - Absolute positioned */}
              <div className="absolute top-4 left-4 z-50">
                <span className={`px-3 py-1.5 text-xs font-bold rounded-full shadow-lg backdrop-blur-sm ${
                  blog.status === BlogStatus.PUBLISHED
                    ? 'bg-emerald-500/90 text-white border border-emerald-400/50'
                    : blog.status === BlogStatus.DRAFT
                    ? 'bg-amber-500/90 text-white border border-amber-400/50'
                    : blog.status === BlogStatus.PENDING
                    ? 'bg-blue-500/90 text-white border border-blue-400/50'
                    : 'bg-gray-500/90 text-white border border-gray-400/50'
                }`}>
                  {blog.status}
                </span>
              </div>

              {/* Visibility Icon - Absolute positioned */}
              <div className="absolute top-4 right-4 z-50">
                <div className="w-8 h-8 bg-white/90 dark:bg-gray-900/90 backdrop-blur-sm rounded-full flex items-center justify-center shadow-lg border border-white/20 dark:border-gray-700/20">
                  <span className="text-sm" title={blog.visibility}>
                    {getVisibilityIcon(blog.visibility)}
                  </span>
                </div>
              </div>

              <div className="p-6 lg:p-8 pt-16">
                {/* Title */}
                <h3 className="text-xl lg:text-2xl font-bold text-gray-900 dark:text-white mb-4 line-clamp-2 group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-all duration-300 leading-tight">
                  {blog.title}
                </h3>

                {/* Short Description */}
                {(blog.excerpt || blog.content) && (
                  <div className="mb-6">
                    <div className="inline-flex items-center px-3 py-1.5 rounded-full text-xs font-semibold bg-gradient-to-r from-blue-100/80 to-indigo-100/80 text-blue-800 dark:from-blue-900/50 dark:to-indigo-900/50 dark:text-blue-200 border border-blue-200/60 dark:border-blue-700/60 mb-3 shadow-sm">
                      <svg className="w-3.5 h-3.5 mr-1.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                      </svg>
                      Article Summary
                    </div>
                    <div className="relative">
                      <p className="text-gray-700 dark:text-gray-300 text-sm leading-relaxed line-clamp-3 bg-gradient-to-br from-slate-50/80 via-gray-50/60 to-white/80 dark:from-slate-800/60 dark:via-gray-800/40 dark:to-slate-900/60 p-4 rounded-xl border border-slate-200/40 dark:border-slate-700/40 shadow-inner">
                        {blog.excerpt || (blog.content ? blog.content.replace(/<[^>]*>/g, '').substring(0, 150) + '...' : '')}
                      </p>
                      {/* Subtle glow effect */}
                      <div className="absolute inset-0 bg-gradient-to-r from-blue-500/5 via-transparent to-purple-500/5 rounded-xl opacity-0 group-hover:opacity-100 transition-opacity duration-500 pointer-events-none"></div>
                    </div>
                  </div>
                )}

                {/* Meta Information */}
                <div className="flex items-center justify-between mb-6">
                  {/* Engagement Stats */}
                  <div className="flex items-center space-x-4">
                    <div className="flex items-center space-x-2 px-3 py-1.5 bg-red-50 dark:bg-red-900/20 rounded-full border border-red-200/50 dark:border-red-800/50">
                      <svg className="w-4 h-4 text-red-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z" />
                      </svg>
                      <span className="text-sm font-medium text-red-700 dark:text-red-300">{blog.likeCount}</span>
                    </div>
                    <div className="flex items-center space-x-2 px-3 py-1.5 bg-blue-50 dark:bg-blue-900/20 rounded-full border border-blue-200/50 dark:border-blue-800/50">
                      <svg className="w-4 h-4 text-blue-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
                      </svg>
                      <span className="text-sm font-medium text-blue-700 dark:text-blue-300">{blog.commentCount}</span>
                    </div>
                  </div>

                  {/* Date & Reading Time */}
                  <div className="text-right">
                    <div className="text-sm font-medium text-gray-900 dark:text-white">{formatDate(blog.createdAt)}</div>
                    {blog.readingTime && (
                      <div className="text-xs text-gray-500 dark:text-gray-400 flex items-center justify-end space-x-1 mt-1">
                        <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                        </svg>
                        <span>{blog.readingTime} min read</span>
                      </div>
                    )}
                  </div>
                </div>

                {/* Author & Tags Section */}
                <div className="border-t border-slate-200/60 dark:border-slate-700/60 pt-5">
                  {/* Author */}
                  {blog.author && (
                    <div className="flex items-center space-x-3 mb-4">
                      <div className="relative">
                        {blog.author.avatarUrl ? (
                          <img
                            src={blog.author.avatarUrl}
                            alt={blog.author.displayName || blog.author.firstName}
                            className="w-8 h-8 rounded-full border-2 border-white dark:border-gray-800 shadow-md"
                          />
                        ) : (
                          <div className="w-8 h-8 rounded-full bg-gradient-to-br from-blue-500 to-purple-500 flex items-center justify-center text-white font-semibold text-sm shadow-md">
                            {(blog.author.displayName || blog.author.firstName || 'U')[0].toUpperCase()}
                          </div>
                        )}
                        {/* Online indicator */}
                        <div className="absolute -bottom-0.5 -right-0.5 w-3 h-3 bg-green-500 border-2 border-white dark:border-gray-800 rounded-full"></div>
                      </div>
                      <div>
                        <span className="text-sm font-medium text-gray-900 dark:text-white">
                          {blog.author.displayName || `${blog.author.firstName} ${blog.author.lastName}`}
                        </span>
                        <div className="text-xs text-gray-500 dark:text-gray-400">Author</div>
                      </div>
                    </div>
                  )}

                  {/* Tags */}
                  {blog.tags && blog.tags.length > 0 && (
                    <div className="flex flex-wrap gap-2">
                      {blog.tags.slice(0, 4).map((tag) => (
                        <span
                          key={tag.id}
                          className="px-3 py-1.5 text-xs font-semibold bg-gradient-to-r from-indigo-100 to-blue-100 text-indigo-800 dark:from-indigo-900/60 dark:to-blue-900/60 dark:text-indigo-200 rounded-full border border-indigo-200/50 dark:border-indigo-700/50 shadow-sm hover:shadow-md transition-all duration-200 cursor-pointer"
                        >
                          #{tag.name}
                        </span>
                      ))}
                      {blog.tags.length > 4 && (
                        <span className="px-3 py-1.5 text-xs font-semibold bg-gradient-to-r from-gray-100 to-slate-100 text-gray-700 dark:from-gray-800 dark:to-slate-800 dark:text-gray-300 rounded-full border border-gray-200/50 dark:border-gray-700/50 shadow-sm">
                          +{blog.tags.length - 4} more
                        </span>
                      )}
                    </div>
                  )}
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}

      {/* Pagination */}
      {showPagination && totalPages > 1 && (
        <div className="flex justify-center items-center space-x-3 mt-12 p-6 bg-gradient-to-r from-gray-50/50 via-white to-gray-50/50 dark:from-gray-800/50 dark:via-gray-800 dark:to-gray-800/50 rounded-2xl border border-gray-200/30 dark:border-gray-700/30 shadow-lg backdrop-blur-sm">
          <Button
            variant="outline"
            onClick={() => handlePageChange(currentPage - 1)}
            disabled={currentPage === 1}
            className="px-6 py-3 rounded-xl border-2 border-gray-300 dark:border-gray-600 hover:border-blue-500 dark:hover:border-blue-400 hover:bg-blue-50 dark:hover:bg-blue-900/20 transition-all duration-300 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <svg className="w-5 h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
            </svg>
            {t('previous') || 'Previous'}
          </Button>

          <div className="flex items-center space-x-2">
            {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
              const page = Math.max(1, Math.min(totalPages - 4, currentPage - 2)) + i;
              if (page > totalPages) return null;

              return (
                <Button
                  key={page}
                  variant={page === currentPage ? 'default' : 'outline'}
                  onClick={() => handlePageChange(page)}
                  className={`w-12 h-12 rounded-xl font-semibold transition-all duration-300 ${
                    page === currentPage
                      ? 'bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700 text-white shadow-lg transform scale-110'
                      : 'border-2 border-gray-300 dark:border-gray-600 hover:border-blue-500 dark:hover:border-blue-400 hover:bg-blue-50 dark:hover:bg-blue-900/20'
                  }`}
                >
                  {page}
                </Button>
              );
            })}
          </div>

          <Button
            variant="outline"
            onClick={() => handlePageChange(currentPage + 1)}
            disabled={currentPage === totalPages}
            className="px-6 py-3 rounded-xl border-2 border-gray-300 dark:border-gray-600 hover:border-blue-500 dark:hover:border-blue-400 hover:bg-blue-50 dark:hover:bg-blue-900/20 transition-all duration-300 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {t('next') || 'Next'}
            <svg className="w-5 h-5 ml-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
            </svg>
          </Button>
        </div>
      )}
    </div>
  );
}
