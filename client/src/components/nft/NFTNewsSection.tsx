'use client';

import React, { useEffect, useState } from 'react';
import { Newspaper, TrendingUp, Globe, Zap, Clock, ArrowRight, Star, ExternalLink } from 'lucide-react';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { blogService, BlogStatus, Blog } from '@/lib/blog.service';

interface NFTNewsSectionProps {
  locale: string;
}

// Use Blog interface from blog service

export function NFTNewsSection({ locale }: NFTNewsSectionProps) {
  const isVietnamese = locale === 'vi';
  const [news, setNews] = useState<Blog[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchNews = async () => {
      try {
        setLoading(true);
        // Fetch latest 3 published blogs
        const response = await blogService.getBlogs({
          page: 1,
          limit: 3,
          status: BlogStatus.PUBLISHED,
          sortBy: 'createdAt',
          sortOrder: 'desc'
        });
        setNews(response || []);
      } catch (err) {
        console.error('Error fetching news:', err);
        setError(isVietnamese ? 'Không thể tải tin tức' : 'Failed to load news');
      } finally {
        setLoading(false);
      }
    };

    fetchNews();
  }, [isVietnamese]);

  const formatTimeAgo = (timestamp: string) => {
    const now = new Date();
    const published = new Date(timestamp);
    const diffInHours = Math.floor((now.getTime() - published.getTime()) / (1000 * 60 * 60));

    if (diffInHours < 1) return isVietnamese ? 'Vừa xong' : 'Just now';
    if (diffInHours < 24) return `${diffInHours}${isVietnamese ? ' giờ trước' : 'h ago'}`;
    const diffInDays = Math.floor(diffInHours / 24);
    return `${diffInDays}${isVietnamese ? ' ngày trước' : 'd ago'}`;
  };

  const getAuthorName = (author?: { firstName?: string; lastName?: string }) => {
    if (!author || (!author.firstName && !author.lastName)) return isVietnamese ? 'Tác giả' : 'Author';
    return `${author.firstName || ''} ${author.lastName || ''}`.trim();
  };

  const getCategoryName = (categories?: Array<{ name: string }>) => {
    if (!categories || categories.length === 0) return isVietnamese ? 'Tin tức' : 'News';
    return categories[0].name;
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-4">
        <div>
          <h2 className="text-2xl font-bold text-gray-900 dark:text-gray-100">
            {isVietnamese ? 'Tin tức' : 'News'}
          </h2>
          <p className="text-gray-600 dark:text-gray-400">
            {isVietnamese ? 'Cập nhật những tin tức mới nhất' : 'Stay updated with the latest news'}
          </p>
        </div>
        
        <a href={isVietnamese ? '/vi/blog' : '/en/blog'}>
          <Button variant="outline" size="sm" className="flex items-center">
            <Globe className="w-4 h-4 mr-2" />
            {isVietnamese ? 'Xem tất cả tin tức' : 'View all news'}
            <ArrowRight className="w-4 h-4 ml-2" />
          </Button>
        </a>
      </div>

      {/* News Content */}
      {loading ? (
        <Card className="p-8">
          <div className="flex items-center justify-center">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-purple-600 dark:border-purple-400"></div>
            <span className="ml-3 text-gray-600 dark:text-gray-400">
              {isVietnamese ? 'Đang tải tin tức...' : 'Loading news...'}
            </span>
          </div>
        </Card>
      ) : error ? (
        <Card className="p-8 text-center">
          <Newspaper className="w-12 h-12 text-red-500 mx-auto mb-4" />
          <p className="text-gray-600 dark:text-gray-400">{error}</p>
        </Card>
      ) : news.length === 0 ? (
        <Card className="p-8 text-center">
          <Newspaper className="w-12 h-12 text-gray-400 mx-auto mb-4" />
          <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100 mb-2">
            {isVietnamese ? 'Chưa có tin tức nào' : 'No news available'}
          </h3>
          <p className="text-gray-600 dark:text-gray-400">
            {isVietnamese ? 'Hãy quay lại sau để xem tin tức mới nhất' : 'Check back later for the latest news'}
          </p>
        </Card>
      ) : (
        <div className="grid md:grid-cols-3 gap-4">
          {news.map((article, index) => (
            <a
              key={article.id}
              href={`${isVietnamese ? '/vi/blog/' : '/en/blog/'}${article.slug}`}
              className="block group"
            >
              <Card className={`p-4 hover:shadow-lg transition-shadow duration-200 ${
                index === 0 ? 'transform scale-105 border-purple-200 dark:border-purple-700' : ''
              }`}>
                {/* Featured Image */}
                {article.featuredImageId && (
                  <div className="aspect-video bg-gray-200 dark:bg-gray-700 rounded-lg mb-3 overflow-hidden">
                    <img
                      src={`${process.env.NEXT_PUBLIC_STORAGE_SERVICE_URL || 'http://localhost:7003'}/api/files/${article.featuredImageId}/preview`}
                      alt={article.title}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-200"
                      onError={(e) => {
                        const target = e.target as HTMLImageElement;
                        target.src = `/api/placeholder/400/225`;
                      }}
                    />
                  </div>
                )}

                <div className="text-left">
                  {/* Status Badges */}
                  <div className="flex items-center justify-between mb-2">
                    <div className="flex items-center space-x-2">
                      <span className="text-xs px-2 py-1 bg-blue-100 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400 rounded">
                        {getCategoryName((article as any).categories)}
                      </span>
                      {article.isFeatured && (
                        <Star className="w-3 h-3 text-yellow-500" />
                      )}
                      {article.isPinned && (
                        <TrendingUp className="w-3 h-3 text-red-500" />
                      )}
                    </div>
                  </div>

                  {/* Title */}
                  <h4 className="font-semibold text-sm text-gray-900 dark:text-gray-100 mb-2 line-clamp-2 group-hover:text-purple-600 dark:group-hover:text-purple-400 transition-colors">
                    {article.title}
                  </h4>

                  {/* Excerpt */}
                  {article.excerpt && (
                    <p className="text-xs text-gray-600 dark:text-gray-400 mb-3 line-clamp-2">
                      {article.excerpt}
                    </p>
                  )}

                  {/* Footer */}
                  <div className="flex items-center justify-between text-xs text-gray-500">
                    <span>{getAuthorName(article.author)}</span>
                    <span>{formatTimeAgo(article.createdAt)}</span>
                  </div>
                </div>
              </Card>
            </a>
          ))}
        </div>
      )}
    </div>
  );
}
