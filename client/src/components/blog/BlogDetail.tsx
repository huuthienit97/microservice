'use client';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { blogService, Blog, BlogComment, CreateCommentData } from '@/lib/blog.service';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { HeartIcon, ChatBubbleLeftIcon, ShareIcon } from '@heroicons/react/24/outline';
import toast from 'react-hot-toast';


interface BlogDetailProps {
  blog: Blog;
  showActions?: boolean;
  showComments?: boolean;
  className?: string;
}

export default function BlogDetail({
  blog: initialBlog,
  showActions = false,
  showComments = true,
  className = ''
}: BlogDetailProps) {
  const router = useRouter();
  const t = useTranslations('Blog');

  const [blog, setBlog] = useState<Blog>(initialBlog);
  const [comments, setComments] = useState<BlogComment[]>([]);
  const [loadingComments, setLoadingComments] = useState(false);
  const [liked, setLiked] = useState(false);
  const [likeCount, setLikeCount] = useState(blog.likeCount);
  const [newComment, setNewComment] = useState('');
  const [submittingComment, setSubmittingComment] = useState(false);
  const [showCommentForm, setShowCommentForm] = useState(false);

  useEffect(() => {
    if (showComments) {
      fetchComments();
    }
  }, [blog.id]);

  const fetchComments = async () => {
    try {
      setLoadingComments(true);
      const response = await blogService.getBlogComments(blog.id);
      setComments(response?.comments || []);
    } catch (error) {
      console.error('Error fetching comments:', error);
      setComments([]); // Set empty array on error
      toast.error(t('errorLoadingComments') || 'Failed to load comments');
    } finally {
      setLoadingComments(false);
    }
  };

  const handleLike = async () => {
    try {
      const response = await blogService.toggleLike(blog.id);
      setLiked(response.liked);
      setLikeCount(response.likeCount);

      // Update blog state
      setBlog(prev => ({
        ...prev,
        likeCount: response.likeCount
      }));

      toast.success(response.liked ? (t('liked') || 'Liked!') : (t('unliked') || 'Unliked'));
    } catch (error) {
      console.error('Error toggling like:', error);
      toast.error(t('errorLiking') || 'Failed to like blog');
    }
  };

  const handleCommentSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!newComment.trim()) {
      toast.error(t('commentRequired') || 'Comment cannot be empty');
      return;
    }

    try {
      setSubmittingComment(true);
      const commentData: CreateCommentData = {
        content: newComment.trim(),
      };

      const comment = await blogService.createComment(blog.id, commentData);
      setComments(prev => [comment, ...prev]);
      setNewComment('');
      setShowCommentForm(false);

      // Update blog comment count
      setBlog(prev => ({
        ...prev,
        commentCount: prev.commentCount + 1
      }));

      toast.success(t('commentPosted') || 'Comment posted successfully');
    } catch (error) {
      console.error('Error posting comment:', error);
      toast.error(t('errorPostingComment') || 'Failed to post comment');
    } finally {
      setSubmittingComment(false);
    }
  };

  const handleCommentLike = async (commentId: string) => {
    try {
      const response = await blogService.toggleCommentLike(commentId);

      // Update comment in state
      setComments(prev =>
        prev.map(comment =>
          comment.id === commentId
            ? { ...comment, likeCount: response.likeCount }
            : comment
        )
      );

      toast.success(response.liked ? (t('likedComment') || 'Liked comment') : (t('unlikedComment') || 'Unliked comment'));
    } catch (error) {
      console.error('Error toggling comment like:', error);
      toast.error(t('errorLikingComment') || 'Failed to like comment');
    }
  };


  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };


  const getStatusColor = (status: string) => {
    switch (status) {
      case 'PUBLISHED':
        return 'bg-green-100 text-green-800';
      case 'DRAFT':
        return 'bg-gray-100 text-gray-800';
      case 'PENDING':
        return 'bg-yellow-100 text-yellow-800';
      case 'REJECTED':
        return 'bg-red-100 text-red-800';
      case 'SCHEDULED':
        return 'bg-blue-100 text-blue-800';
      case 'ARCHIVED':
        return 'bg-purple-100 text-purple-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  return (
    <div className={`space-y-12 ${className}`} suppressHydrationWarning>

      {/* Blog Header */}
      <Card className="overflow-hidden shadow-2xl bg-gradient-to-br from-white via-white to-blue-50/30 dark:from-gray-800 dark:via-gray-800 dark:to-blue-900/20 border border-gray-200/50 dark:border-gray-700/50">
        {/* Featured Image */}
        {blog.featuredImageId && (
          <div className="aspect-video bg-gradient-to-br from-gray-200 to-gray-300 dark:from-gray-700 dark:to-gray-800 relative overflow-hidden">
            <div className="absolute inset-0 bg-gradient-to-t from-black/20 to-transparent z-10"></div>
            <img
              src={`${process.env.NEXT_PUBLIC_STORAGE_SERVICE_URL || 'http://localhost:7003'}/api/files/${blog.featuredImageId}/preview`}
              alt={blog.title}
              className="w-full h-full object-cover hover:scale-105 transition-transform duration-700 ease-out"
              onError={(e) => {
                // Fallback to placeholder if preview fails
                const target = e.target as HTMLImageElement;
                target.src = `/api/placeholder/800/450`;
              }}
            />
          </div>
        )}

        <div className="p-8 lg:p-12">
          {/* Status and Actions */}
          <div className="flex justify-between items-start mb-6">
            <div className="flex items-center space-x-3">
              <span key="status" className={`px-3 py-1 text-sm font-medium rounded-full ${getStatusColor(blog.status)}`}>
                {blog.status}
              </span>
              {blog.isFeatured && (
                <span key="featured" className="px-3 py-1 text-sm font-medium rounded-full bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200">
                  ⭐ {t('featured') || 'Featured'}
                </span>
              )}
              {blog.isPinned && (
                <span key="pinned" className="px-3 py-1 text-sm font-medium rounded-full bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200">
                  📌 {t('pinned') || 'Pinned'}
                </span>
              )}
            </div>

            {showActions && (
              <div className="flex space-x-2">
                <Button
                  variant="outline"
                  size="sm"
                  className="flex items-center space-x-1"
                >
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                  </svg>
                  <span>{t('edit') || 'Edit'}</span>
                </Button>

                <Button
                  variant="outline"
                  size="sm"
                  className="flex items-center space-x-1 text-red-600 hover:text-red-700"
                >
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                  </svg>
                  <span>{t('delete') || 'Delete'}</span>
                </Button>
              </div>
            )}
          </div>

          {/* Title */}
          <h1 className="text-4xl lg:text-5xl font-bold bg-gradient-to-r from-gray-900 via-gray-800 to-gray-900 dark:from-white dark:via-gray-100 dark:to-white bg-clip-text text-transparent mb-6 leading-tight">
            {blog.title}
          </h1>

          {/* Meta Information */}
          <div className="flex flex-wrap items-center gap-6 text-sm text-gray-600 dark:text-gray-400 mb-8 p-4 bg-gray-50/50 dark:bg-gray-800/30 rounded-xl border border-gray-200/30 dark:border-gray-700/30 backdrop-blur-sm">
            {blog.author && (
              <div className="flex items-center space-x-2">
                {blog.author.avatarUrl && (
                  <img
                    src={blog.author.avatarUrl}
                    alt={blog.author.displayName || blog.author.firstName}
                    className="w-8 h-8 rounded-full"
                  />
                )}
                <span className="font-medium">
                  {blog.author.displayName || `${blog.author.firstName} ${blog.author.lastName}`}
                </span>
              </div>
            )}

            <div className="flex items-center space-x-1">
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
              </svg>
              <span>{formatDate(blog.createdAt)}</span>
            </div>

            {blog.readingTime && (
              <div className="flex items-center space-x-1">
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
                <span>{blog.readingTime} min read</span>
              </div>
            )}

            <div className="flex items-center space-x-1">
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
              </svg>
              <span>{blog.viewCount} views</span>
            </div>
          </div>

          {/* Tags */}
          {blog.tags && blog.tags.length > 0 && (
            <div className="flex flex-wrap gap-3 mb-8">
              {blog.tags.map((tag) => (
                <span
                  key={tag.id}
                  className="px-4 py-2 text-sm font-medium bg-gradient-to-r from-blue-100 to-blue-50 text-blue-700 dark:from-blue-900/50 dark:to-blue-800/50 dark:text-blue-300 rounded-full cursor-pointer hover:from-blue-200 hover:to-blue-100 dark:hover:from-blue-800 dark:hover:to-blue-700 transition-all duration-300 shadow-sm hover:shadow-md border border-blue-200/50 dark:border-blue-700/50"
                  onClick={() => router.push(`/blog?tag=${tag.id}`)}
                >
                  #{tag.name}
                </span>
              ))}
            </div>
          )}

          {/* Excerpt */}
          {blog.excerpt && (
            <div className="relative mb-8">
              <div className="absolute -left-4 top-0 bottom-0 w-1 bg-gradient-to-b from-blue-500 to-purple-500 rounded-full"></div>
              <div className="pl-8 py-6 bg-gradient-to-r from-blue-50/50 to-purple-50/50 dark:from-blue-900/20 dark:to-purple-900/20 rounded-xl border border-blue-200/30 dark:border-blue-700/30">
                <div className="text-xl text-gray-700 dark:text-gray-300 italic font-medium leading-relaxed">
                  &ldquo;{blog.excerpt}&rdquo;
                </div>
              </div>
            </div>
          )}
        </div>
      </Card>

      {/* Blog Content */}
      <Card className="overflow-hidden shadow-xl bg-gradient-to-br from-white via-gray-50/50 to-white dark:from-gray-800 dark:via-gray-800/50 dark:to-gray-800 border border-gray-200/50 dark:border-gray-700/50">
        <div className="p-8 lg:p-12">
          <div
            className="prose prose-2xl lg:prose-3xl dark:prose-invert max-w-none
                       prose-headings:text-gray-900 prose-headings:dark:text-white prose-headings:font-bold
                       prose-h1:text-5xl prose-h1:mb-10 prose-h1:mt-14 prose-h1:leading-tight
                       prose-h2:text-4xl prose-h2:mb-8 prose-h2:mt-12 prose-h2:text-blue-900 prose-h2:dark:text-blue-100
                       prose-h3:text-3xl prose-h3:mb-6 prose-h3:mt-10 prose-h3:text-purple-900 prose-h3:dark:text-purple-100
                       prose-p:text-gray-700 prose-p:dark:text-gray-300 prose-p:leading-relaxed prose-p:mb-8 prose-p:text-lg
                       prose-a:text-blue-600 prose-a:dark:text-blue-400 prose-a:no-underline hover:prose-a:underline prose-a:text-lg
                       prose-blockquote:border-l-4 prose-blockquote:border-blue-500 prose-blockquote:bg-blue-50/30 prose-blockquote:dark:bg-blue-900/20 prose-blockquote:p-8 prose-blockquote:rounded-r-lg prose-blockquote:not-italic prose-blockquote:text-lg
                       prose-ul:space-y-3 prose-ol:space-y-3
                       prose-li:text-gray-700 prose-li:dark:text-gray-300 prose-li:text-lg
                       prose-code:bg-gray-100 prose-code:dark:bg-gray-800 prose-code:px-3 prose-code:py-2 prose-code:rounded prose-code:text-base prose-code:font-mono
                       prose-pre:bg-gray-900 prose-pre:dark:bg-gray-950 prose-pre:rounded-xl prose-pre:p-8 prose-pre:overflow-x-auto
                       prose-img:rounded-xl prose-img:shadow-lg prose-img:border prose-img:border-gray-200 prose-img:dark:border-gray-700
                       prose-hr:border-gray-300 prose-hr:dark:border-gray-600 prose-hr:my-16"
            dangerouslySetInnerHTML={{ __html: blog.content }}
            suppressHydrationWarning
          />
        </div>
      </Card>

      {/* Social Sharing */}
      <Card className="p-8 bg-gradient-to-r from-blue-50/50 via-purple-50/50 to-pink-50/50 dark:from-blue-900/20 dark:via-purple-900/20 dark:to-pink-900/20 border border-blue-200/30 dark:border-blue-700/30 shadow-lg">
        <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-6">
          <div className="flex-1">
            <h3 className="text-xl font-bold text-gray-900 dark:text-white mb-4 bg-gradient-to-r from-blue-600 to-purple-600 dark:from-blue-400 dark:to-purple-400 bg-clip-text text-transparent">
              {t('share') || 'Share this post'}
            </h3>
            <p className="text-gray-600 dark:text-gray-400 mb-4 text-sm">Spread the knowledge and help others discover this amazing content!</p>
            <div className="flex flex-wrap items-center gap-3">
              <button
                onClick={() => {
                  const url = window.location.href;
                  navigator.clipboard.writeText(url);
                  toast.success('Link copied to clipboard!');
                }}
                className="flex items-center space-x-2 px-6 py-3 text-sm font-medium bg-gradient-to-r from-gray-100 to-gray-50 hover:from-gray-200 hover:to-gray-100 dark:from-gray-700 dark:to-gray-600 dark:hover:from-gray-600 dark:hover:to-gray-500 text-gray-700 dark:text-gray-300 rounded-xl transition-all duration-300 shadow-sm hover:shadow-md border border-gray-200/50 dark:border-gray-600/50"
                title="Copy link"
              >
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z" />
                </svg>
                <span>{t('copyLink') || 'Copy Link'}</span>
              </button>
              <a
                href={`https://twitter.com/intent/tweet?text=${encodeURIComponent(blog.title)}&url=${encodeURIComponent(window.location.href)}`}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center space-x-2 px-6 py-3 text-sm font-medium bg-gradient-to-r from-blue-500 to-blue-600 hover:from-blue-600 hover:to-blue-700 text-white rounded-xl transition-all duration-300 shadow-lg hover:shadow-xl transform hover:-translate-y-0.5"
              >
                <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24">
                  <path d="M23.953 4.57a10 10 0 01-2.825.775 4.958 4.958 0 002.163-2.723c-.951.555-2.005.959-3.127 1.184a4.92 4.92 0 00-8.384 4.482C7.69 8.095 4.067 6.13 1.64 3.162a4.822 4.822 0 00-.666 2.475c0 1.71.87 3.213 2.188 4.096a4.904 4.904 0 01-2.228-.616v.06a4.923 4.923 0 003.946 4.827 4.996 4.996 0 01-2.212.085 4.936 4.936 0 004.604 3.417 9.867 9.867 0 01-6.102 2.105c-.39 0-.779-.023-1.17-.067a13.995 13.995 0 007.557 2.209c9.053 0 13.998-7.496 13.998-13.985 0-.21 0-.42-.015-.63A9.935 9.935 0 0024 4.59z"/>
                </svg>
                <span>Twitter</span>
              </a>
              <a
                href={`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(window.location.href)}`}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center space-x-2 px-6 py-3 text-sm font-medium bg-gradient-to-r from-blue-600 to-blue-700 hover:from-blue-700 hover:to-blue-800 text-white rounded-xl transition-all duration-300 shadow-lg hover:shadow-xl transform hover:-translate-y-0.5"
              >
                <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24">
                  <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z"/>
                </svg>
                <span>Facebook</span>
              </a>
              <a
                href={`https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(window.location.href)}`}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center space-x-2 px-6 py-3 text-sm font-medium bg-gradient-to-r from-blue-700 to-blue-800 hover:from-blue-800 hover:to-blue-900 text-white rounded-xl transition-all duration-300 shadow-lg hover:shadow-xl transform hover:-translate-y-0.5"
              >
                <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24">
                  <path d="M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433c-1.144 0-2.063-.926-2.063-2.065 0-1.138.92-2.063 2.063-2.063 1.14 0 2.064.925 2.064 2.063 0 1.139-.925 2.065-2.064 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z"/>
                </svg>
                <span>LinkedIn</span>
              </a>
            </div>
          </div>
          <div className="text-sm text-gray-500 dark:text-gray-400">
            {blog.viewCount} views • {blog.likeCount} likes • {blog.commentCount} comments
          </div>
        </div>
      </Card>

      {/* Engagement Section */}
      <Card className="p-8 bg-gradient-to-br from-green-50/50 via-blue-50/50 to-purple-50/50 dark:from-green-900/20 dark:via-blue-900/20 dark:to-purple-900/20 border border-green-200/30 dark:border-green-700/30 shadow-xl">
        <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-6">
          <div className="flex flex-wrap items-center gap-4">
            {/* Like Button */}
            <button
              onClick={handleLike}
              className={`flex items-center space-x-3 px-6 py-3 rounded-xl font-medium transition-all duration-300 shadow-lg hover:shadow-xl transform hover:-translate-y-0.5 ${
                liked
                  ? 'bg-gradient-to-r from-red-500 to-pink-500 text-white shadow-red-200 dark:shadow-red-900/50'
                  : 'bg-gradient-to-r from-gray-100 to-gray-50 hover:from-gray-200 hover:to-gray-100 text-gray-700 dark:from-gray-700 dark:to-gray-600 dark:hover:from-gray-600 dark:hover:to-gray-500 dark:text-gray-300 border border-gray-200/50 dark:border-gray-600/50'
              }`}
            >
              <HeartIcon className={`w-6 h-6 ${liked ? 'fill-current animate-pulse' : ''}`} />
              <span className="text-sm">{likeCount} {t('likes') || 'Likes'}</span>
            </button>

            {/* Comment Button */}
            {showComments && (
              <button
                onClick={() => setShowCommentForm(!showCommentForm)}
                className="flex items-center space-x-3 px-6 py-3 rounded-xl font-medium bg-gradient-to-r from-blue-100 to-blue-50 hover:from-blue-200 hover:to-blue-100 text-blue-700 dark:from-blue-900/50 dark:to-blue-800/50 dark:hover:from-blue-800 dark:hover:to-blue-700 dark:text-blue-300 transition-all duration-300 shadow-lg hover:shadow-xl transform hover:-translate-y-0.5 border border-blue-200/50 dark:border-blue-700/50"
              >
                <ChatBubbleLeftIcon className="w-6 h-6" />
                <span className="text-sm">{blog.commentCount} {t('comments') || 'Comments'}</span>
              </button>
            )}

            {/* Share Button */}
            <button
              onClick={() => {
                navigator.share?.({
                  title: blog.title,
                  text: blog.excerpt || blog.title,
                  url: window.location.href,
                });
              }}
              className="flex items-center space-x-3 px-6 py-3 rounded-xl font-medium bg-gradient-to-r from-purple-100 to-purple-50 hover:from-purple-200 hover:to-purple-100 text-purple-700 dark:from-purple-900/50 dark:to-purple-800/50 dark:hover:from-purple-800 dark:hover:to-purple-700 dark:text-purple-300 transition-all duration-300 shadow-lg hover:shadow-xl transform hover:-translate-y-0.5 border border-purple-200/50 dark:border-purple-700/50"
            >
              <ShareIcon className="w-6 h-6" />
              <span className="text-sm">{t('share') || 'Share'}</span>
            </button>
          </div>

          {/* Category */}
          {blog.category && (
            <div className="text-sm text-gray-600 dark:text-gray-400">
              {t('category') || 'Category'}: <span className="font-medium">{blog.category.name}</span>
            </div>
          )}
        </div>
      </Card>

      {/* Comment Form */}
      {showComments && showCommentForm && (
        <Card className="p-8 bg-gradient-to-br from-indigo-50/50 via-white to-cyan-50/50 dark:from-indigo-900/20 dark:via-gray-800 dark:to-cyan-900/20 border border-indigo-200/30 dark:border-indigo-700/30 shadow-xl">
          <div className="mb-6">
            <h3 className="text-2xl font-bold bg-gradient-to-r from-indigo-600 to-cyan-600 dark:from-indigo-400 dark:to-cyan-400 bg-clip-text text-transparent mb-2">
              {t('addComment') || 'Add a Comment'}
            </h3>
            <p className="text-gray-600 dark:text-gray-400 text-sm">Share your thoughts and join the conversation!</p>
          </div>

          <form onSubmit={handleCommentSubmit} className="space-y-6">
            <div className="relative">
              <textarea
                value={newComment}
                onChange={(e) => setNewComment(e.target.value)}
                placeholder={t('writeComment') || 'Write your comment...'}
                rows={5}
                className="w-full px-4 py-3 border border-gray-200 dark:border-gray-600 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent dark:bg-gray-800 dark:text-white resize-none transition-all duration-300 shadow-sm focus:shadow-lg"
                required
              />
              <div className="absolute bottom-3 right-3 text-xs text-gray-400 dark:text-gray-500">
                {newComment.length}/500
              </div>
            </div>

            <div className="flex justify-end space-x-3">
              <Button
                type="button"
                variant="outline"
                onClick={() => setShowCommentForm(false)}
                className="px-6 py-2 rounded-lg border-2 border-gray-300 dark:border-gray-600 hover:border-gray-400 dark:hover:border-gray-500 transition-all duration-300"
              >
                {t('cancel') || 'Cancel'}
              </Button>
              <Button
                type="submit"
                disabled={submittingComment}
                loading={submittingComment}
                className="px-6 py-2 bg-gradient-to-r from-indigo-600 to-cyan-600 hover:from-indigo-700 hover:to-cyan-700 text-white rounded-lg font-medium shadow-lg hover:shadow-xl transform hover:-translate-y-0.5 transition-all duration-300"
              >
                {t('postComment') || 'Post Comment'}
              </Button>
            </div>
          </form>
        </Card>
      )}

      {/* Comments Section */}
      {showComments && (
        <div className="space-y-6">
          <div className="flex items-center space-x-3">
            <div className="h-8 w-1 bg-gradient-to-b from-purple-500 to-pink-500 rounded-full"></div>
            <h3 className="text-2xl font-bold bg-gradient-to-r from-purple-600 to-pink-600 dark:from-purple-400 dark:to-pink-400 bg-clip-text text-transparent">
              {t('comments') || 'Comments'} ({blog.commentCount})
            </h3>
          </div>

          {loadingComments ? (
            <Card className="p-8 shadow-lg">
              <div className="animate-pulse space-y-4">
                {[...Array(3)].map((_, i) => (
                  <div key={i} className="flex space-x-4">
                    <div className="w-12 h-12 bg-gray-200 dark:bg-gray-700 rounded-full"></div>
                    <div className="flex-1 space-y-2">
                      <div className="h-4 bg-gray-200 dark:bg-gray-700 rounded w-1/4"></div>
                      <div className="h-3 bg-gray-200 dark:bg-gray-700 rounded w-3/4"></div>
                      <div className="h-3 bg-gray-200 dark:bg-gray-700 rounded w-1/2"></div>
                    </div>
                  </div>
                ))}
              </div>
            </Card>
          ) : comments.length === 0 ? (
            <Card className="p-12 text-center bg-gradient-to-br from-gray-50/50 to-gray-100/50 dark:from-gray-800/50 dark:to-gray-900/50 border border-gray-200/30 dark:border-gray-700/30 shadow-xl">
              <div className="text-gray-500 dark:text-gray-400">
                <div className="w-16 h-16 mx-auto mb-6 bg-gradient-to-br from-blue-100 to-purple-100 dark:from-blue-900/50 dark:to-purple-900/50 rounded-full flex items-center justify-center">
                  <svg className="w-8 h-8 text-blue-500 dark:text-blue-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.582 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
                  </svg>
                </div>
                <p className="text-xl font-semibold mb-2">{t('noComments') || 'No comments yet'}</p>
                <p className="text-gray-600 dark:text-gray-500">{t('beFirstToComment') || 'Be the first to comment!'}</p>
              </div>
            </Card>
          ) : (
            <div className="space-y-4">
              {comments.map((comment) => (
                <Card key={comment.id} className="p-6 bg-gradient-to-br from-white via-gray-50/30 to-white dark:from-gray-800 dark:via-gray-800/50 dark:to-gray-800 border border-gray-200/50 dark:border-gray-700/50 shadow-lg hover:shadow-xl transition-all duration-300">
                  <div className="flex space-x-4">
                    {/* Avatar */}
                    <div className="flex-shrink-0">
                      {comment.author?.avatarUrl ? (
                        <img
                          src={comment.author.avatarUrl}
                          alt={comment.author.displayName || comment.author.firstName}
                          className="w-12 h-12 rounded-full border-2 border-white dark:border-gray-700 shadow-md"
                        />
                      ) : (
                        <div className="w-12 h-12 rounded-full bg-gradient-to-br from-blue-500 to-purple-500 flex items-center justify-center text-white font-bold text-lg shadow-md">
                          {(comment.author?.displayName || comment.author?.firstName || 'U')[0].toUpperCase()}
                        </div>
                      )}
                    </div>

                    <div className="flex-1">
                      {/* Author and Date */}
                      <div className="flex items-center justify-between mb-3">
                        <div className="flex items-center space-x-2">
                          <span className="font-semibold text-gray-900 dark:text-white text-sm">
                            {comment.author?.displayName || `${comment.author?.firstName} ${comment.author?.lastName}`}
                          </span>
                          <span className="text-xs text-gray-500 dark:text-gray-400 bg-gray-100 dark:bg-gray-700 px-2 py-1 rounded-full">
                            {formatDate(comment.createdAt)}
                          </span>
                        </div>

                        {/* Like Button */}
                        <button
                          onClick={() => handleCommentLike(comment.id)}
                          className="flex items-center space-x-1 text-sm text-gray-500 hover:text-red-500 dark:text-gray-400 dark:hover:text-red-400 transition-all duration-300 hover:scale-110"
                        >
                          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z" />
                          </svg>
                          <span className="font-medium">{comment.likeCount}</span>
                        </button>
                      </div>

                      {/* Comment Content */}
                      <div className="text-gray-700 dark:text-gray-300 leading-relaxed bg-gray-50/50 dark:bg-gray-800/50 p-4 rounded-xl border border-gray-100 dark:border-gray-700">
                        {comment.content}
                      </div>
                    </div>
                  </div>
                </Card>
              ))}
            </div>
          )}
        </div>
      )}

    </div>
  );
}
