/**
 * Admin Blog Analytics Component
 * Dashboard analytics cho blog management trong admin interface
 */

'use client';

import React, { useState, useEffect } from 'react';
import { blogService, BlogStats } from '@/lib/blog.service';
import { useTranslations } from 'next-intl';
import { 
  ChartBarIcon,
  EyeIcon,
  HeartIcon,
  ChatBubbleLeftIcon,
  DocumentTextIcon,
  CalendarIcon,
  ArrowTrendingUpIcon,
  ClockIcon
} from '@heroicons/react/24/outline';


interface AdminBlogAnalyticsProps {
  organizationId?: string;
  authorId?: string;
  className?: string;
}

export const AdminBlogAnalytics: React.FC<AdminBlogAnalyticsProps> = ({
  organizationId,
  authorId,
  className = ''
}) => {
  const t = useTranslations('AdminDashboard');
  const [stats, setStats] = useState<BlogStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [timeRange, setTimeRange] = useState<'7d' | '30d' | '90d' | '1y'>('30d');

  // Fetch analytics data
  useEffect(() => {
    const fetchAnalytics = async () => {
      setLoading(true);
      setError(null);

      try {
        const stats = await blogService.getBlogStats(organizationId, authorId);
        setStats(stats);
      } catch (err) {
        console.error('Error fetching blog analytics:', err);
        setError(err instanceof Error ? err.message : 'Failed to load analytics');
        
        // Set mock data for demo purposes
        setStats({
          totalBlogs: 156,
          publishedBlogs: 142,
          draftBlogs: 14,
          scheduledBlogs: 3,
          totalViews: 25847,
          totalLikes: 1832,
          totalComments: 456,
          totalShares: 234,
          popularBlogs: [
            {
              id: '1',
              title: 'Hướng dẫn sử dụng React Hook Form với TypeScript',
              viewCount: 2547,
              likeCount: 89,
              commentCount: 23,
              publishedAt: '2024-01-15T10:30:00Z'
            },
            {
              id: '2',
              title: 'Best Practices cho Node.js Performance',
              viewCount: 1923,
              likeCount: 76,
              commentCount: 18,
              publishedAt: '2024-01-12T14:20:00Z'
            },
            {
              id: '3',
              title: 'Microservices Architecture với Docker',
              viewCount: 1634,
              likeCount: 62,
              commentCount: 15,
              publishedAt: '2024-01-08T09:15:00Z'
            }
          ],
          recentActivity: [
            {
              type: 'publish',
              blogTitle: 'Kiến trúc Microservices với NestJS',
              timestamp: '2024-01-20T15:30:00Z',
              authorName: 'Nguyễn Văn A'
            },
            {
              type: 'create',
              blogTitle: 'GraphQL vs REST API - So sánh chi tiết',
              timestamp: '2024-01-20T11:45:00Z',
              authorName: 'Trần Thị B'
            },
            {
              type: 'update',
              blogTitle: 'Caching Strategies cho Web Applications',
              timestamp: '2024-01-19T16:20:00Z',
              authorName: 'Lê Văn C'
            }
          ],
          categoryBreakdown: [
            { categoryName: 'Technology', blogCount: 45, percentage: 28.8 },
            { categoryName: 'Programming', blogCount: 38, percentage: 24.4 },
            { categoryName: 'Tutorial', blogCount: 32, percentage: 20.5 },
            { categoryName: 'News', blogCount: 24, percentage: 15.4 },
            { categoryName: 'Opinion', blogCount: 17, percentage: 10.9 }
          ],
          monthlyGrowth: [
            { month: 'Oct', blogCount: 12, viewCount: 1850 },
            { month: 'Nov', blogCount: 15, viewCount: 2340 },
            { month: 'Dec', blogCount: 18, viewCount: 2890 },
            { month: 'Jan', blogCount: 22, viewCount: 3450 }
          ]
        });
      } finally {
        setLoading(false);
      }
    };

    fetchAnalytics();
  }, [organizationId, authorId, timeRange]);

  const formatNumber = (num: number): string => {
    if (num >= 1000000) {
      return (num / 1000000).toFixed(1) + 'M';
    }
    if (num >= 1000) {
      return (num / 1000).toFixed(1) + 'K';
    }
    return num.toString();
  };

  const formatDate = (dateString: string): string => {
    return new Date(dateString).toLocaleDateString('vi-VN', {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const getActivityIcon = (type: string) => {
    switch (type) {
      case 'create':
        return <DocumentTextIcon className="h-4 w-4 text-blue-500" />;
      case 'publish':
        return <ArrowTrendingUpIcon className="h-4 w-4 text-green-500" />;
      case 'update':
        return <ClockIcon className="h-4 w-4 text-yellow-500" />;
      case 'delete':
        return <DocumentTextIcon className="h-4 w-4 text-red-500" />;
      default:
        return <DocumentTextIcon className="h-4 w-4 text-gray-500" />;
    }
  };

  const getActivityText = (type: string): string => {
    switch (type) {
      case 'create':
        return 'đã tạo';
      case 'publish':
        return 'đã xuất bản';
      case 'update':
        return 'đã cập nhật';
      case 'delete':
        return 'đã xóa';
      default:
        return 'đã thực hiện';
    }
  };

  if (loading) {
    return (
      <div className={`bg-white dark:bg-gray-800 rounded-lg shadow p-6 ${className}`}>
        <div className="flex items-center justify-center py-12">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 dark:border-blue-400"></div>
          <span className="ml-3 text-gray-600 dark:text-gray-400">Đang tải analytics...</span>
        </div>
      </div>
    );
  }

  if (error && !stats) {
    return (
      <div className={`bg-white dark:bg-gray-800 rounded-lg shadow p-6 ${className}`}>
        <div className="text-center py-12">
          <ChartBarIcon className="h-12 w-12 text-red-400 dark:text-red-500 mx-auto mb-4" />
          <h3 className="text-lg font-medium text-gray-900 dark:text-gray-100 mb-2">Lỗi tải analytics</h3>
          <p className="text-gray-600 dark:text-gray-400">{error}</p>
        </div>
      </div>
    );
  }

  return (
    <div className={`space-y-6 ${className}`}>
      {/* Header */}
      <div className="flex items-center justify-between">
        <h2 className="text-xl font-semibold text-gray-900 dark:text-gray-100">{t('modules.blogManagement.analytics')}</h2>

        {/* Time Range Filter */}
        <div className="flex items-center space-x-2">
          {(['7d', '30d', '90d', '1y'] as const).map((range) => (
            <button
              key={range}
              onClick={() => setTimeRange(range)}
              className={`px-3 py-1 text-sm rounded-md transition-colors ${
                timeRange === range
                  ? 'bg-blue-600 dark:bg-blue-500 text-white'
                  : 'bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-600'
              }`}
            >
              {range === '7d' && t('modules.analytics.timeRange.7d')}
              {range === '30d' && t('modules.analytics.timeRange.30d')}
              {range === '90d' && t('modules.analytics.timeRange.90d')}
              {range === '1y' && t('modules.analytics.timeRange.1y')}
            </button>
          ))}
        </div>
      </div>

      {/* Overview Stats */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6">
          <div className="flex items-center">
            <DocumentTextIcon className="h-8 w-8 text-blue-600 dark:text-blue-400" />
            <div className="ml-4">
              <p className="text-sm text-gray-600 dark:text-gray-400">{t('modules.analytics.metrics.totalBlogs')}</p>
              <p className="text-2xl font-semibold text-gray-900 dark:text-gray-100">{stats?.totalBlogs}</p>
              <p className="text-sm text-green-600 dark:text-green-400">+{stats?.publishedBlogs} {t('modules.analytics.labels.published')}</p>
            </div>
          </div>
        </div>

        <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6">
          <div className="flex items-center">
            <EyeIcon className="h-8 w-8 text-green-600 dark:text-green-400" />
            <div className="ml-4">
              <p className="text-sm text-gray-600 dark:text-gray-400">{t('modules.analytics.metrics.totalViews')}</p>
              <p className="text-2xl font-semibold text-gray-900 dark:text-gray-100">{formatNumber(stats?.totalViews || 0)}</p>
              <p className="text-sm text-green-600 dark:text-green-400">+12% {t('modules.analytics.labels.vsLastMonth')}</p>
            </div>
          </div>
        </div>

        <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6">
          <div className="flex items-center">
            <HeartIcon className="h-8 w-8 text-red-600 dark:text-red-400" />
            <div className="ml-4">
              <p className="text-sm text-gray-600 dark:text-gray-400">{t('modules.analytics.metrics.totalLikes')}</p>
              <p className="text-2xl font-semibold text-gray-900 dark:text-gray-100">{formatNumber(stats?.totalLikes || 0)}</p>
              <p className="text-sm text-green-600 dark:text-green-400">+8% {t('modules.analytics.labels.vsLastMonth')}</p>
            </div>
          </div>
        </div>

        <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6">
          <div className="flex items-center">
            <ChatBubbleLeftIcon className="h-8 w-8 text-purple-600 dark:text-purple-400" />
            <div className="ml-4">
              <p className="text-sm text-gray-600 dark:text-gray-400">{t('modules.analytics.metrics.totalComments')}</p>
              <p className="text-2xl font-semibold text-gray-900 dark:text-gray-100">{formatNumber(stats?.totalComments || 0)}</p>
              <p className="text-sm text-green-600 dark:text-green-400">+15% {t('modules.analytics.labels.vsLastMonth')}</p>
            </div>
          </div>
        </div>
      </div>

      {/* Content Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Popular Blogs */}
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow">
          <div className="p-6 border-b border-gray-200 dark:border-gray-700">
            <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100">{t('modules.analytics.sections.popularBlogs')}</h3>
          </div>
          <div className="p-6">
            {stats?.popularBlogs && stats.popularBlogs.length > 0 ? (
              <div className="space-y-4">
                {stats.popularBlogs.map((blog, index) => (
                  <div key={blog.id} className="flex items-center justify-between">
                    <div className="flex items-center flex-1">
                      <div className="flex items-center justify-center w-6 h-6 bg-blue-100 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400 text-sm font-medium rounded-full">
                        {index + 1}
                      </div>
                      <div className="ml-3 flex-1">
                        <h4 className="text-sm font-medium text-gray-900 dark:text-gray-100 line-clamp-1">
                          {blog.title}
                        </h4>
                        <p className="text-xs text-gray-500 dark:text-gray-400">
                          {formatDate(blog.publishedAt)}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center space-x-4 text-sm text-gray-500 dark:text-gray-400">
                      <div className="flex items-center">
                        <EyeIcon className="h-4 w-4 mr-1" />
                        {formatNumber(blog.viewCount)}
                      </div>
                      <div className="flex items-center">
                        <HeartIcon className="h-4 w-4 mr-1" />
                        {blog.likeCount}
                      </div>
                      <div className="flex items-center">
                        <ChatBubbleLeftIcon className="h-4 w-4 mr-1" />
                        {blog.commentCount}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-8">
                <ChartBarIcon className="h-8 w-8 text-gray-400 dark:text-gray-500 mx-auto mb-2" />
                <p className="text-sm text-gray-500 dark:text-gray-400">{t('modules.analytics.messages.noData')}</p>
              </div>
            )}
          </div>
        </div>

        {/* Recent Activity */}
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow">
          <div className="p-6 border-b border-gray-200 dark:border-gray-700">
            <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100">{t('modules.analytics.sections.recentActivity')}</h3>
          </div>
          <div className="p-6">
            {stats?.recentActivity && stats.recentActivity.length > 0 ? (
              <div className="space-y-4">
                {stats.recentActivity.map((activity, index) => (
                  <div key={index} className="flex items-start">
                    <div className="flex items-center justify-center w-8 h-8 bg-gray-100 dark:bg-gray-700 rounded-full">
                      {getActivityIcon(activity.type)}
                    </div>
                    <div className="ml-3 flex-1">
                      <p className="text-sm text-gray-900 dark:text-gray-100">
                        <span className="font-medium">{activity.authorName}</span>
                        {' '}{getActivityText(activity.type)}{' '}
                        <span className="font-medium">&ldquo;{activity.blogTitle}&rdquo;</span>
                      </p>
                      <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                        {formatDate(activity.timestamp)}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-8">
                <CalendarIcon className="h-8 w-8 text-gray-400 dark:text-gray-500 mx-auto mb-2" />
                <p className="text-sm text-gray-500 dark:text-gray-400">{t('modules.analytics.messages.noActivity')}</p>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Category Breakdown & Monthly Growth */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Category Breakdown */}
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow">
          <div className="p-6 border-b border-gray-200 dark:border-gray-700">
            <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100">{t('modules.analytics.sections.categoryBreakdown')}</h3>
          </div>
          <div className="p-6">
            {stats?.categoryBreakdown && stats.categoryBreakdown.length > 0 ? (
              <div className="space-y-4">
                {stats.categoryBreakdown.map((category) => (
                  <div key={category.categoryName}>
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-sm font-medium text-gray-900 dark:text-gray-100">
                        {category.categoryName}
                      </span>
                      <span className="text-sm text-gray-500 dark:text-gray-400">
                        {category.blogCount} {t('modules.analytics.labels.blogs')} ({category.percentage}%)
                      </span>
                    </div>
                    <div className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-2">
                      <div
                        className="bg-blue-600 dark:bg-blue-500 h-2 rounded-full"
                        style={{ width: `${category.percentage}%` }}
                      ></div>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-8">
                <ChartBarIcon className="h-8 w-8 text-gray-400 dark:text-gray-500 mx-auto mb-2" />
                <p className="text-sm text-gray-500 dark:text-gray-400">{t('modules.analytics.messages.noCategoryData')}</p>
              </div>
            )}
          </div>
        </div>

        {/* Blog Status Distribution */}
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow">
          <div className="p-6 border-b border-gray-200 dark:border-gray-700">
            <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100">{t('modules.analytics.sections.statusDistribution')}</h3>
          </div>
          <div className="p-6">
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center">
                  <div className="w-3 h-3 bg-green-500 dark:bg-green-400 rounded-full mr-3"></div>
                  <span className="text-sm font-medium text-gray-900 dark:text-gray-100">{t('status.published')}</span>
                </div>
                <span className="text-sm text-gray-500 dark:text-gray-400">
                  {stats?.publishedBlogs} {t('modules.analytics.labels.blogs')}
                </span>
              </div>

              <div className="flex items-center justify-between">
                <div className="flex items-center">
                  <div className="w-3 h-3 bg-gray-400 dark:bg-gray-500 rounded-full mr-3"></div>
                  <span className="text-sm font-medium text-gray-900 dark:text-gray-100">{t('status.draft')}</span>
                </div>
                <span className="text-sm text-gray-500 dark:text-gray-400">
                  {stats?.draftBlogs} {t('modules.analytics.labels.blogs')}
                </span>
              </div>

              <div className="flex items-center justify-between">
                <div className="flex items-center">
                  <div className="w-3 h-3 bg-blue-500 dark:bg-blue-400 rounded-full mr-3"></div>
                  <span className="text-sm font-medium text-gray-900 dark:text-gray-100">{t('status.scheduled')}</span>
                </div>
                <span className="text-sm text-gray-500 dark:text-gray-400">
                  {stats?.scheduledBlogs} {t('modules.analytics.labels.blogs')}
                </span>
              </div>

              {/* Visual representation */}
              <div className="mt-4">
                <div className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-3 flex overflow-hidden">
                  <div
                    className="bg-green-500 dark:bg-green-400"
                    style={{
                      width: `${((stats?.publishedBlogs || 0) / (stats?.totalBlogs || 1)) * 100}%`
                    }}
                  ></div>
                  <div
                    className="bg-gray-400 dark:bg-gray-500"
                    style={{
                      width: `${((stats?.draftBlogs || 0) / (stats?.totalBlogs || 1)) * 100}%`
                    }}
                  ></div>
                  <div
                    className="bg-blue-500 dark:bg-blue-400"
                    style={{
                      width: `${((stats?.scheduledBlogs || 0) / (stats?.totalBlogs || 1)) * 100}%`
                    }}
                  ></div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {error && (
        <div className="bg-yellow-50 dark:bg-yellow-900/20 border border-yellow-200 dark:border-yellow-700 rounded-md p-4">
          <div className="flex">
            <div className="flex-shrink-0">
              <ChartBarIcon className="h-5 w-5 text-yellow-400 dark:text-yellow-500" />
            </div>
            <div className="ml-3">
              <p className="text-yellow-700 dark:text-yellow-300 text-sm">
                <strong>Lưu ý:</strong> Đang hiển thị dữ liệu demo do lỗi API: {error}
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminBlogAnalytics;
