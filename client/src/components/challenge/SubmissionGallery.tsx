"use client";

import { useEffect, useState, useCallback } from "react";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import submissionService, { Submission, SubmissionComment } from "@/lib/submission.service";
import { Heart, MessageSquare, Eye, Trophy, User, Clock, Send, Share, MessageCircle, X, ChevronDown, Search } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";

interface SubmissionGalleryProps {
  challengeId: string;
}

interface SubmissionCardProps {
  submission: Submission;
  onLike: (submissionId: string) => void;
  onViewDetails: (submission: Submission) => void;
  canInteract: boolean;
}

function SubmissionCard({ submission, onLike, onViewDetails, canInteract }: SubmissionCardProps) {
  const t = useTranslations('SubmissionGallery');
  const tActions = useTranslations('SubmissionGallery.actions');
  const tStatus = useTranslations('SubmissionGallery.status');
  const tStats = useTranslations('SubmissionGallery.stats');

  const { user } = useAuth();
  const [isLiked, setIsLiked] = useState(false);
  const [likeCount, setLikeCount] = useState(submission.likeCount);
  const [isLiking, setIsLiking] = useState(false);

  useEffect(() => {
    // Check if user already liked this submission
    // This would be better with a proper liked state from API
    setIsLiked(false); // Reset for now
  }, [submission.id, user]);

  const handleLike = async () => {
    if (!canInteract || isLiking) return;

    // Optimistic update
    const wasLiked = isLiked;
    const prevCount = likeCount;
    setIsLiked(!wasLiked);
    setLikeCount(prevCount + (wasLiked ? -1 : 1));
    setIsLiking(true);

    try {
      const result = await submissionService.toggleLike(submission.id);
      setIsLiked(result.liked);
      setLikeCount(result.likeCount);
    } catch (error) {
      console.error('Like error:', error);
      // Revert optimistic update on error
      setIsLiked(wasLiked);
      setLikeCount(prevCount);
    } finally {
      setIsLiking(false);
    }
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('vi-VN', {
      month: 'short',
      day: 'numeric',
    });
  };

  return (
    <div className="bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg overflow-hidden shadow-lg hover:shadow-xl transition-shadow duration-300">
      {/* Post Header */}
      <div className="flex items-center justify-between p-4 border-b border-gray-200 dark:border-gray-700">
        <div className="flex items-center gap-3">
          {submission.participant.user?.avatarUrl ? (
            <img
              src={submission.participant.user.avatarUrl}
              alt={submission.participant.user.username}
              className="w-10 h-10 rounded-full object-cover"
            />
          ) : (
            <div className="w-10 h-10 bg-gradient-to-br from-blue-500 to-purple-600 rounded-full flex items-center justify-center">
              <User className="w-5 h-5 text-white" />
            </div>
          )}
          <div>
            <div className="font-semibold text-gray-900 dark:text-white text-sm">
              {submission.participant.user?.username || 'Unknown User'}
            </div>
            <div className="text-xs text-gray-500 dark:text-gray-400">
              {formatDate(submission.submittedAt)}
              {submission.round && (
                <>
                  <span className="mx-1">•</span>
                  {submission.round.name}
                </>
              )}
            </div>
          </div>
        </div>
        <div className="flex items-center gap-2">
          {submission.totalScore && (
            <div className="flex items-center gap-1 text-xs text-yellow-600 dark:text-yellow-400">
              <Trophy className="w-4 h-4" />
              <span className="font-medium">{submission.totalScore} points</span>
            </div>
          )}
          {submission.status === 'APPROVED' && (
            <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200">
              {tStatus('approved')}
            </span>
          )}
        </div>
      </div>

      {/* Post Content */}
      <div className="p-4">
        {/* Title */}
        <h4 className="text-lg font-semibold text-gray-900 dark:text-white mb-2">
          {submission.title}
        </h4>

        {/* Description */}
        <p className="text-gray-600 dark:text-gray-300 mb-3">
          {submission.description}
        </p>

        {/* Submission Content */}
        {submission.submissionData?.content && (
          <div className="mb-4">
            <p className="text-gray-900 dark:text-white text-sm leading-relaxed whitespace-pre-wrap">
              {submission.submissionData.content}
            </p>
          </div>
        )}

        {/* Media Grid */}
        {submission.submissionData?.files && submission.submissionData.files.length > 0 && (
          <div className="mb-4">
            <SubmissionMediaGrid files={submission.submissionData.files} />
          </div>
        )}

        {/* Post Stats */}
        <div className="flex items-center justify-between text-xs text-gray-500 dark:text-gray-400 border-t border-gray-200 dark:border-gray-700 pt-3 mt-3">
          <div className="flex items-center gap-4">
            {submission.likeCount > 0 && (
              <span>{tStats('likes', { count: submission.likeCount })}</span>
            )}
            {submission.commentCount > 0 && (
              <span>{tStats('comments', { count: submission.commentCount })}</span>
            )}
          </div>
          <div>
            <span>{tStats('views', { count: submission.viewCount || 0 })}</span>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex items-center justify-between border-t border-gray-200 dark:border-gray-700 pt-3 mt-3">
          <button
            onClick={handleLike}
            disabled={!canInteract}
            className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
              isLiked
                ? 'text-blue-600 bg-blue-50 dark:bg-blue-900/20'
                : 'text-gray-600 hover:bg-gray-50 dark:text-gray-400 dark:hover:bg-gray-700'
            } ${!canInteract ? 'opacity-50 cursor-not-allowed' : ''}`}
          >
            <Heart className={`w-4 h-4 ${isLiked ? 'fill-current' : ''}`} />
            {tActions('like')}
          </button>

          <button
            onClick={() => onViewDetails(submission)}
            className="flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium text-gray-600 hover:bg-gray-50 dark:text-gray-400 dark:hover:bg-gray-700 transition-colors"
          >
            <MessageSquare className="w-4 h-4" />
            {tActions('comment')}
          </button>

          <button
            onClick={() => onViewDetails(submission)}
            className="flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium text-gray-600 hover:bg-gray-50 dark:text-gray-400 dark:hover:bg-gray-700 transition-colors"
          >
            <Eye className="w-4 h-4" />
            {tActions('viewDetails')}
          </button>
        </div>
      </div>
    </div>
  );
}

function SubmissionGallery({ challengeId }: SubmissionGalleryProps) {
  const t = useTranslations('SubmissionGallery');
  const tSort = useTranslations('SubmissionGallery.sort');
  const tEmpty = useTranslations('SubmissionGallery.empty');
  const tPagination = useTranslations('SubmissionGallery.pagination');

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [submissions, setSubmissions] = useState<Submission[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(false);
  const [sortBy, setSortBy] = useState<'likes' | 'comments' | 'score' | 'newest'>('newest');
  const [minScore, setMinScore] = useState<string>('');
  const [maxScore, setMaxScore] = useState<string>('');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [debouncedSearchQuery, setDebouncedSearchQuery] = useState<string>('');
  const [selectedSubmission, setSelectedSubmission] = useState<Submission | null>(null);
  const [showDetailModal, setShowDetailModal] = useState(false);

  // Debounce search query
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearchQuery(searchQuery);
      setPage(1); // Reset to first page when search changes
    }, 300); // 300ms debounce

    return () => clearTimeout(timer);
  }, [searchQuery]);

  useEffect(() => {
    fetchSubmissions();
  }, [challengeId, page, sortBy, minScore, maxScore, debouncedSearchQuery]);

  const fetchSubmissions = async () => {
    try {
      setLoading(true);
      setError(null);

      // Map frontend sort values to API sort values
      const apiSortBy = {
        newest: 'submittedAt',
        likes: 'likeCount',
        comments: 'commentCount',
        score: 'totalScore'
      }[sortBy] || 'submittedAt';

      const queryParams: any = {
        page,
        limit: 12,
        sortBy: apiSortBy,
      };

      // Add score filters if provided
      if (minScore.trim()) {
        queryParams.minScore = parseInt(minScore.trim());
      }
      if (maxScore.trim()) {
        queryParams.maxScore = parseInt(maxScore.trim());
      }

      // Add search query if provided
      if (debouncedSearchQuery.trim()) {
        queryParams.search = debouncedSearchQuery.trim();
      }

      const response = await submissionService.getPublicSubmissions(challengeId, queryParams);

      // Fetch user info for all submissions
      const submissionsWithUsers = await Promise.all(
        (response.submissions || []).map(async (submission: any) => {
          try {
            if (submission.participant?.userId) {
              const userResponse = await fetch(`http://localhost:7002/api/users/profiles/${submission.participant.userId}`);
              if (userResponse.ok) {
                const userData = await userResponse.json();
                if (userData.success && userData.data) {
                  return {
                    ...submission,
                    participant: {
                      ...submission.participant,
                      user: {
                        id: userData.data.id,
                        username: userData.data.firstName + ' ' + userData.data.lastName,
                        email: userData.data.email,
                        avatarUrl: userData.data.avatarUrl
                      }
                    }
                  };
                }
              }
            }
            // Fallback if user fetch fails
            return {
              ...submission,
              participant: {
                ...submission.participant,
                user: {
                  id: submission.participant.userId,
                  username: 'Unknown User',
                  email: '',
                  avatarUrl: undefined
                }
              }
            };
          } catch (userError) {
            console.error('Failed to fetch user info for submission:', submission.id, userError);
            return {
              ...submission,
              participant: {
                ...submission.participant,
                user: {
                  id: submission.participant.userId,
                  username: 'Unknown User',
                  email: '',
                  avatarUrl: undefined
                }
              }
            };
          }
        })
      );

      if (page === 1) {
        setSubmissions(submissionsWithUsers);
      } else {
        setSubmissions(prev => [...prev, ...submissionsWithUsers]);
      }

      setTotal(response.pagination.totalItems || 0);
      setHasMore(response.pagination.hasNextPage || false);
    } catch (err: any) {
      setError(err.message || "Failed to load submissions");
    } finally {
      setLoading(false);
    }
  };

  const handleViewDetails = (submission: Submission) => {
    setSelectedSubmission(submission);
    setShowDetailModal(true);
  };

  const handleLike = (submissionId: string) => {
    // Update local state optimistically
    setSubmissions(prev =>
      prev.map(sub =>
        sub.id === submissionId
          ? { ...sub, likeCount: sub.likeCount + 1 }
          : sub
      )
    );
  };

  const canInteractWithSubmission = (submission: Submission) => {
    return submissionService.canInteractWithSubmission(submission);
  };

  if (loading && page === 1) {
    return (
      <div className="space-y-4">
        {[...Array(6)].map((_, i) => (
          <Card key={i} className="bg-white/50 dark:bg-gray-800/50 border border-gray-200/50 dark:border-gray-700/50 animate-pulse">
            <div className="p-6">
              <div className="flex items-center gap-3 mb-4">
                <div className="w-10 h-10 bg-gray-300 dark:bg-gray-600 rounded-full"></div>
                <div className="space-y-2">
                  <div className="w-32 h-4 bg-gray-300 dark:bg-gray-600 rounded"></div>
                  <div className="w-24 h-3 bg-gray-300 dark:bg-gray-600 rounded"></div>
                </div>
              </div>
              <div className="space-y-2 mb-4">
                <div className="w-3/4 h-4 bg-gray-300 dark:bg-gray-600 rounded"></div>
                <div className="w-full h-3 bg-gray-300 dark:bg-gray-600 rounded"></div>
                <div className="w-2/3 h-3 bg-gray-300 dark:bg-gray-600 rounded"></div>
              </div>
            </div>
          </Card>
        ))}
      </div>
    );
  }

  if (error) {
    return (
      <Card className="bg-white/80 dark:bg-gray-800/80 backdrop-blur-xl border border-red-200 dark:border-red-800">
        <div className="p-6 text-center">
          <div className="text-red-600 dark:text-red-400 mb-2">Lỗi tải submissions</div>
          <div className="text-sm text-gray-600 dark:text-gray-400">{error}</div>
          <Button
            variant="outline"
            size="sm"
            onClick={fetchSubmissions}
            className="mt-4"
          >
            Thử lại
          </Button>
        </div>
      </Card>
    );
  }

  return (
    <>
      <div className="space-y-6">
        {/* Header with filters */}
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-xl font-bold text-gray-900 dark:text-gray-100">
              {t('title', { count: total })}
            </h3>
            <p className="text-sm text-gray-600 dark:text-gray-400">
              {t('description')}
            </p>
          </div>

          <div className="flex items-center gap-3 flex-wrap">
            {/* Search Input */}
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400" />
              <input
                type="text"
                placeholder="Search submissions..."
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                }}
                className="pl-10 pr-10 py-2 text-sm border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white w-64"
              />
              {searchQuery !== debouncedSearchQuery ? (
                <div className="absolute right-3 top-1/2 transform -translate-y-1/2 w-4 h-4">
                  <div className="w-4 h-4 border border-gray-400 border-t-transparent rounded-full animate-spin"></div>
                </div>
              ) : searchQuery ? (
                <button
                  onClick={() => {
                    setSearchQuery('');
                  }}
                  className="absolute right-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400 hover:text-gray-600 dark:hover:text-gray-300"
                >
                  <X className="w-4 h-4" />
                </button>
              ) : null}
            </div>

            {/* Score Range Filters */}
            <div className="flex items-center gap-2">
              <label className="text-sm text-gray-600 dark:text-gray-400 whitespace-nowrap">
                Score Range:
              </label>
              <input
                type="number"
                placeholder="Min"
                value={minScore}
                onChange={(e) => {
                  setMinScore(e.target.value);
                  setPage(1);
                }}
                className="w-16 px-2 py-2 text-sm border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                min="0"
              />
              <span className="text-gray-500 dark:text-gray-400">-</span>
              <input
                type="number"
                placeholder="Max"
                value={maxScore}
                onChange={(e) => {
                  setMaxScore(e.target.value);
                  setPage(1);
                }}
                className="w-16 px-2 py-2 text-sm border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                min="0"
              />
            </div>

            {/* Sort Dropdown */}
            <select
              value={sortBy}
              onChange={(e) => {
                setSortBy(e.target.value as any);
                setPage(1);
              }}
              className="px-3 py-2 text-sm border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
            >
              <option value="newest">{tSort('newest')}</option>
              <option value="likes">{tSort('likes')}</option>
              <option value="comments">{tSort('comments')}</option>
              <option value="score">{tSort('score')}</option>
            </select>

            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                setPage(1);
                fetchSubmissions();
              }}
              className="border-gray-300 dark:border-gray-600"
            >
              Refresh
            </Button>
          </div>
        </div>

        {/* Submissions Grid */}
        {!submissions || submissions.length === 0 ? (
          <Card className="bg-white/80 dark:bg-gray-800/80 backdrop-blur-xl border border-gray-200/50 dark:border-gray-700/50">
            <div className="p-12 text-center">
              <div className="w-16 h-16 bg-gray-200 dark:bg-gray-700 rounded-full flex items-center justify-center mx-auto mb-4">
                <Trophy className="w-8 h-8 text-gray-400 dark:text-gray-500" />
              </div>
              <h4 className="text-lg font-medium text-gray-900 dark:text-gray-100 mb-2">
                {tEmpty('title')}
              </h4>
              <p className="text-gray-600 dark:text-gray-400">
                {tEmpty('description')}
              </p>
            </div>
          </Card>
        ) : (
          <>
            <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-4">
              {(submissions || []).map((submission) => (
                <SubmissionCard
                  key={submission.id}
                  submission={submission}
                  onLike={handleLike}
                  onViewDetails={handleViewDetails}
                  canInteract={canInteractWithSubmission(submission)}
                />
              ))}
            </div>

            {/* Load More */}
            {hasMore && (
              <div className="text-center">
                <Button
                  variant="outline"
                  onClick={() => setPage(prev => prev + 1)}
                  disabled={loading}
                  className="border-gray-300 dark:border-gray-600"
                >
                  {loading ? tPagination('loading') : tPagination('loadMore')}
                </Button>
              </div>
            )}
          </>
        )}
      </div>

      {/* Submission Detail Modal */}
      {showDetailModal && selectedSubmission && (
        <SubmissionDetailModal
          submission={selectedSubmission}
          isOpen={showDetailModal}
          onClose={() => {
            setShowDetailModal(false);
            setSelectedSubmission(null);
          }}
          canInteract={canInteractWithSubmission(selectedSubmission)}
        />
      )}
    </>
  );
}

// Submission Detail Modal Component
interface SubmissionDetailModalProps {
  submission: Submission;
  isOpen: boolean;
  onClose: () => void;
  canInteract: boolean;
}

function SubmissionDetailModal({ submission, isOpen, onClose, canInteract }: SubmissionDetailModalProps) {
  const t = useTranslations('SubmissionGallery');
  const tActions = useTranslations('SubmissionGallery.actions');
  const tComments = useTranslations('SubmissionGallery.comments');
  const tStats = useTranslations('SubmissionGallery.stats');

  const { user } = useAuth();
  const [comments, setComments] = useState<SubmissionComment[]>([]);
  const [newComment, setNewComment] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isLiked, setIsLiked] = useState(false);
  const [likeCount, setLikeCount] = useState(submission.likeCount);
  const [likedComments, setLikedComments] = useState<Set<string>>(new Set());
  const [commentLikeLoading, setCommentLikeLoading] = useState<Set<string>>(new Set());
  const [isShareDropdownOpen, setIsShareDropdownOpen] = useState(false);

  useEffect(() => {
    if (isOpen) {
      fetchComments();
    }
  }, [isOpen, submission.id]);

  const fetchComments = async () => {
    try {
      const response = await submissionService.getComments(submission.id);
      const commentsWithUsers = await Promise.all(
        response.comments.map(async (comment: any) => {
          try {
            // Fetch user info from user service
            const userResponse = await fetch(`http://localhost:7002/api/users/profiles/${comment.userId}`);
            if (userResponse.ok) {
              const userData = await userResponse.json();
              if (userData.success && userData.data) {
                return {
                  ...comment,
                  user: {
                    id: userData.data.id,
                    username: userData.data.firstName + ' ' + userData.data.lastName,
                    avatarUrl: userData.data.avatarUrl
                  }
                };
              }
            }
            // Fallback if user fetch fails
            return {
              ...comment,
              user: {
                id: comment.userId,
                username: 'Unknown User',
                avatarUrl: undefined
              }
            };
          } catch (userError) {
            console.error('Failed to fetch user info for comment:', comment.id, userError);
            return {
              ...comment,
              user: {
                id: comment.userId,
                username: 'Unknown User',
                  avatarUrl: undefined
              }
            };
          }
        })
      );
      setComments(commentsWithUsers);
    } catch (error) {
      console.error('Fetch comments error:', error);
    }
  };

  const handleLike = async () => {
    if (!canInteract) return;

    // Optimistic update
    const wasLiked = isLiked;
    const prevCount = likeCount;
    const prevScore = submission.totalScore || 0;
    setIsLiked(!wasLiked);
    setLikeCount(prevCount + (wasLiked ? -1 : 1));

    try {
      const result = await submissionService.toggleLike(submission.id);
      setIsLiked(result.liked);
      setLikeCount(result.likeCount);
      // Update submission totalScore
      if (result.totalScore !== undefined) {
        submission.totalScore = result.totalScore;
      }
    } catch (error) {
      console.error('Like error:', error);
      // Revert optimistic update on error
      setIsLiked(wasLiked);
      setLikeCount(prevCount);
    }
  };

  const handleSubmitComment = async () => {
    if (!newComment.trim() || !canInteract || isSubmitting) return;

    try {
      setIsSubmitting(true);
      await submissionService.addComment(submission.id, newComment.trim());
      setNewComment("");
      fetchComments(); // Refresh comments
    } catch (error) {
      console.error('Comment error:', error);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleCommentLike = async (commentId: string) => {
    if (!canInteract || commentLikeLoading.has(commentId)) return;

    // Find current comment
    const comment = comments.find(c => c.id === commentId);
    if (!comment) return;

    // Optimistic update
    const wasLiked = likedComments.has(commentId);
    const prevCount = comment.likeCount;

    setCommentLikeLoading(prev => new Set([...prev, commentId]));

    // Update UI optimistically
    setLikedComments(prev => {
      const newSet = new Set(prev);
      if (wasLiked) {
        newSet.delete(commentId);
      } else {
        newSet.add(commentId);
      }
      return newSet;
    });

    setComments(prev => prev.map(comment =>
      comment.id === commentId
        ? { ...comment, likeCount: prevCount + (wasLiked ? -1 : 1) }
        : comment
    ));

    try {
      const result = await submissionService.toggleCommentLike(commentId);

      // Update with server response
      setComments(prev => prev.map(comment =>
        comment.id === commentId
          ? { ...comment, likeCount: result.likeCount }
          : comment
      ));

      setLikedComments(prev => {
        const newSet = new Set(prev);
        if (result.liked) {
          newSet.add(commentId);
        } else {
          newSet.delete(commentId);
        }
        return newSet;
      });

    } catch (error) {
      console.error('Comment like error:', error);
      // Revert optimistic updates
      setLikedComments(prev => {
        const newSet = new Set(prev);
        if (!wasLiked) {
          newSet.delete(commentId);
        } else {
          newSet.add(commentId);
        }
        return newSet;
      });

      setComments(prev => prev.map(comment =>
        comment.id === commentId
          ? { ...comment, likeCount: prevCount }
          : comment
      ));
    } finally {
      setCommentLikeLoading(prev => {
        const newSet = new Set(prev);
        newSet.delete(commentId);
        return newSet;
      });
    }
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('vi-VN', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 dark:bg-opacity-70 flex items-center justify-center z-50 p-4">
      <Card className="bg-white dark:bg-gray-800 w-full max-w-4xl max-h-[90vh] overflow-y-auto">
        <div className="p-6">
          {/* Header */}
          <div className="flex items-center justify-between mb-6">
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
              Submission Details
            </h3>
            <button
              onClick={onClose}
              className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-300"
            >
              ✕
            </button>
          </div>

          {/* Facebook-like Post Layout */}
          <div className="border border-gray-200 dark:border-gray-700 rounded-lg overflow-hidden">
            {/* Post Header */}
            <div className="flex items-center justify-between p-4 border-b border-gray-200 dark:border-gray-700">
              <div className="flex items-center gap-3">
                {submission.participant.user?.avatarUrl ? (
                  <img
                    src={submission.participant.user.avatarUrl}
                    alt={submission.participant.user.username}
                    className="w-10 h-10 rounded-full object-cover"
                  />
                ) : (
                  <div className="w-10 h-10 bg-gradient-to-br from-blue-500 to-purple-600 rounded-full flex items-center justify-center">
                    <User className="w-5 h-5 text-white" />
                  </div>
                )}
                <div>
                  <div className="font-semibold text-gray-900 dark:text-white text-sm">
                    {submission.participant.user?.username || 'Unknown User'}
                  </div>
                  <div className="text-xs text-gray-500 dark:text-gray-400">
                    {formatDate(submission.submittedAt)}
                    {submission.round && (
                      <>
                        <span className="mx-1">•</span>
                        {submission.round.name}
                      </>
                    )}
                  </div>
                </div>
              </div>
              <div className="flex items-center gap-2">
                {submission.totalScore && (
                  <div className="flex items-center gap-1 text-xs text-yellow-600 dark:text-yellow-400">
                    <Trophy className="w-4 h-4" />
                    <span className="font-medium">{submission.totalScore} điểm</span>
                  </div>
                )}
                {submission.status === 'APPROVED' && (
                  <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200">
                    Đã duyệt
                  </span>
                )}
              </div>
            </div>

            {/* Post Content */}
            <div className="p-4">
              {/* Title */}
              <h4 className="text-lg font-semibold text-gray-900 dark:text-white mb-2">
                {submission.title}
              </h4>

              {/* Description */}
              <p className="text-gray-600 dark:text-gray-300 mb-3">
                {submission.description}
              </p>

              {/* Submission Content */}
              {submission.submissionData?.content && (
                <div className="mb-4">
                  <p className="text-gray-900 dark:text-white text-sm leading-relaxed whitespace-pre-wrap">
                    {submission.submissionData.content}
                  </p>
                </div>
              )}

              {/* Media Grid */}
              {submission.submissionData?.files && submission.submissionData.files.length > 0 && (
                <div className="mb-4">
                  <SubmissionMediaGrid files={submission.submissionData.files} />
                </div>
              )}

              {/* Post Stats */}
              <div className="flex items-center justify-between text-xs text-gray-500 dark:text-gray-400 border-t border-gray-200 dark:border-gray-700 pt-3 mt-3">
                <div className="flex items-center gap-4">
                  {submission.likeCount > 0 && (
                    <span>{submission.likeCount} lượt thích</span>
                  )}
                  {submission.commentCount > 0 && (
                    <span>{submission.commentCount} bình luận</span>
                  )}
                </div>
                <div>
                  <span>{submission.viewCount || 0} lượt xem</span>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="flex items-center justify-between border-t border-gray-200 dark:border-gray-700 pt-3 mt-3">
                <button
                  onClick={handleLike}
                  disabled={!canInteract}
                  className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                    isLiked
                      ? 'text-blue-600 bg-blue-50 dark:bg-blue-900/20'
                      : 'text-gray-600 hover:bg-gray-50 dark:text-gray-400 dark:hover:bg-gray-700'
                  } ${!canInteract ? 'opacity-50 cursor-not-allowed' : ''}`}
                >
                  <Heart className={`w-4 h-4 ${isLiked ? 'fill-current' : ''}`} />
                  {tActions('like')}
                </button>

                <ShareDropdown
                  submission={submission}
                  isOpen={isShareDropdownOpen}
                  onToggle={() => setIsShareDropdownOpen(!isShareDropdownOpen)}
                  onClose={() => setIsShareDropdownOpen(false)}
                />
              </div>
            </div>
          </div>

          {/* Comments Section */}
          <div className="mt-6 space-y-4 border-t border-gray-200 dark:border-gray-700 pt-6">
            <h5 className="font-semibold text-gray-900 dark:text-white">
              {tComments('title', { count: comments.length })}
            </h5>

            {/* Add Comment */}
            {canInteract && (
              <div className="flex gap-3">
                {user?.avatar ? (
                  <img
                    src={user.avatar}
                    alt={`${user.firstName} ${user.lastName}`}
                    className="w-8 h-8 rounded-full object-cover flex-shrink-0"
                  />
                ) : (
                  <div className="w-8 h-8 bg-gradient-to-br from-green-500 to-blue-600 rounded-full flex items-center justify-center flex-shrink-0">
                    <User className="w-4 h-4 text-white" />
                  </div>
                )}
                <div className="flex-1 flex gap-2">
                  <input
                    type="text"
                    value={newComment}
                    onChange={(e) => setNewComment(e.target.value)}
                    placeholder={tComments('writeComment')}
                    className="flex-1 px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white text-sm"
                    onKeyPress={(e) => {
                      if (e.key === 'Enter') {
                        handleSubmitComment();
                      }
                    }}
                  />
                  <Button
                    size="sm"
                    onClick={handleSubmitComment}
                    disabled={!newComment.trim() || isSubmitting}
                  >
                    {isSubmitting ? (
                      <div className="w-4 h-4 border border-current border-t-transparent rounded-full animate-spin" />
                    ) : (
                      <Send className="w-4 h-4" />
                    )}
                  </Button>
                </div>
              </div>
            )}

            {/* Comments List */}
            <div className="space-y-3 max-h-60 overflow-y-auto">
              {comments.map((comment) => {
                const isCommentLiked = likedComments.has(comment.id);
                const isCommentLikeLoading = commentLikeLoading.has(comment.id);

                return (
                  <div key={comment.id} className="flex gap-3">
                    {comment.user?.avatarUrl ? (
                      <img
                        src={comment.user.avatarUrl}
                        alt={comment.user.username}
                        className="w-8 h-8 rounded-full object-cover flex-shrink-0"
                      />
                    ) : (
                      <div className="w-8 h-8 bg-gradient-to-br from-gray-500 to-gray-600 rounded-full flex items-center justify-center flex-shrink-0">
                        <User className="w-4 h-4 text-white" />
                      </div>
                    )}
                    <div className="flex-1">
                      <div className="bg-gray-50 dark:bg-gray-700 rounded-lg p-3">
                        <div className="flex items-center gap-2 mb-1">
                          <span className="font-medium text-gray-900 dark:text-white text-sm">
                            {comment.user?.username || 'Unknown User'}
                          </span>
                          <span className="text-xs text-gray-500 dark:text-gray-400">
                            {formatDate(comment.createdAt)}
                          </span>
                        </div>
                        <p className="text-gray-800 dark:text-gray-200 text-sm mb-2">
                          {comment.content}
                        </p>

                        {/* Comment Actions */}
                        <div className="flex items-center gap-3">
                          <button
                            onClick={() => handleCommentLike(comment.id)}
                            disabled={!canInteract || isCommentLikeLoading}
                            className={`flex items-center gap-1 px-2 py-1 rounded-md text-xs font-medium transition-colors ${
                              isCommentLiked
                                ? 'text-blue-600 bg-blue-50 dark:bg-blue-900/20'
                                : 'text-gray-600 hover:bg-gray-100 dark:text-gray-400 dark:hover:bg-gray-600'
                            } ${!canInteract ? 'opacity-50 cursor-not-allowed' : ''}`}
                          >
                            <Heart
                              className={`w-3 h-3 ${isCommentLiked ? 'fill-current' : ''}`}
                            />
                            <span>
                              {isCommentLikeLoading ? '...' : (isCommentLiked ? 'Liked' : 'Like')}
                            </span>
                          </button>

                          {comment.likeCount > 0 && (
                            <span className="text-xs text-gray-500 dark:text-gray-400 flex items-center gap-1">
                              <Heart className="w-3 h-3" />
                              {comment.likeCount}
                            </span>
                          )}

                          {comment.repliesCount > 0 && (
                            <span className="text-xs text-gray-500 dark:text-gray-400">
                              {comment.repliesCount} phản hồi
                            </span>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </Card>
    </div>
  );
}

// Facebook-like Media Grid Component
function SubmissionMediaGrid({ files }: { files: string[] }) {
  const [selectedImage, setSelectedImage] = useState<string | null>(null);

  if (!files || files.length === 0) return null;

  const getGridLayout = (count: number) => {
    if (count === 1) return 'grid-cols-1';
    if (count === 2) return 'grid-cols-2';
    if (count === 3) return 'grid-cols-2 grid-rows-2';
    return 'grid-cols-2 grid-rows-2';
  };

  const getItemClass = (index: number, total: number) => {
    if (total === 1) return 'col-span-1 row-span-1';
    if (total === 2) return 'col-span-1 row-span-1';
    if (total === 3) {
      if (index === 0) return 'col-span-2 row-span-1';
      return 'col-span-1 row-span-1';
    }
    // For 4+ images, show first 4 in grid
    if (index >= 4) return 'hidden';
    return 'col-span-1 row-span-1';
  };

  return (
    <>
      <div className={`grid ${getGridLayout(Math.min(files.length, 4))} gap-1 rounded-lg overflow-hidden`}>
        {files.slice(0, 4).map((file, index) => (
          <div
            key={index}
            className={`relative ${getItemClass(index, Math.min(files.length, 4))} cursor-pointer group`}
            onClick={() => setSelectedImage(file)}
          >
            <img
              src={file}
              alt={`Submission media ${index + 1}`}
              className="w-full h-full object-cover min-h-[200px]"
            />
            {/* Overlay for additional images indicator */}
            {index === 3 && files.length > 4 && (
              <div className="absolute inset-0 bg-black bg-opacity-50 flex items-center justify-center">
                <span className="text-white font-semibold text-lg">+{files.length - 4}</span>
              </div>
            )}
            {/* Hover overlay */}
            <div className="absolute inset-0 bg-black bg-opacity-0 group-hover:bg-opacity-20 transition-opacity duration-200" />
          </div>
        ))}
      </div>

      {/* Image Modal */}
      {selectedImage && (
        <div className="fixed inset-0 bg-black bg-opacity-90 flex items-center justify-center z-50 p-4">
          <div className="relative max-w-4xl max-h-full">
            <img
              src={selectedImage}
              alt="Full size media"
              className="max-w-full max-h-full object-contain"
            />
            <button
              onClick={() => setSelectedImage(null)}
              className="absolute top-4 right-4 text-white bg-black bg-opacity-50 rounded-full p-2 hover:bg-opacity-70 transition-colors"
            >
              <X className="w-6 h-6" />
            </button>
          </div>
        </div>
      )}
    </>
  );
}

// Share Dropdown Component
interface ShareDropdownProps {
  submission: Submission;
  isOpen: boolean;
  onToggle: () => void;
  onClose: () => void;
}

function ShareDropdown({ submission, isOpen, onToggle, onClose }: ShareDropdownProps) {
  const t = useTranslations('SubmissionGallery.share');

  // Generate share URLs
  const currentUrl = typeof window !== 'undefined' ? window.location.href : '';
  const shareUrl = `${currentUrl}#submission-${submission.id}`;
  const shareText = `Check out this amazing submission: "${submission.title}" in the ${submission.round?.name || 'challenge'}`;

  const shareLinks = {
    facebook: `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(shareUrl)}&quote=${encodeURIComponent(shareText)}`,
    twitter: `https://twitter.com/intent/tweet?url=${encodeURIComponent(shareUrl)}&text=${encodeURIComponent(shareText)}&hashtags=EggymonChallenge`,
    instagram: null // Instagram doesn't support web sharing, will show copy link option
  };

  const handleShare = async (platform: string) => {
    if (platform === 'facebook') {
      // Try Web Share API first (better content support)
      if (navigator.share && navigator.canShare) {
        try {
          const shareData = {
            title: `Eggymon Challenge - ${submission.title}`,
            text: shareText,
            url: shareUrl
          };

          if (navigator.canShare(shareData)) {
            await navigator.share(shareData);
            onClose();
            return;
          }
        } catch (error) {
          console.log('Web Share API not supported or failed, falling back to Facebook sharer');
        }
      }

      // Fallback to Facebook sharer
      // Note: Facebook sharer only supports URL, content comes from Open Graph meta tags
      const facebookUrl = `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(shareUrl)}`;
      window.open(facebookUrl, '_blank', 'width=600,height=600');
    } else if (platform === 'twitter') {
      const url = shareLinks[platform as keyof typeof shareLinks];
      if (url) {
        window.open(url, '_blank', 'width=600,height=400');
      }
    } else if (platform === 'instagram') {
      // For Instagram, copy link to clipboard and show instruction
      try {
        await navigator.clipboard.writeText(shareUrl);
        alert('Link copied to clipboard! Open Instagram and paste the link.');
      } catch (error) {
        alert('Failed to copy link. Please copy manually: ' + shareUrl);
      }
    }

    onClose();
  };

  return (
    <div className="relative">
      <button
        onClick={onToggle}
        className="flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium text-gray-600 hover:bg-gray-50 dark:text-gray-400 dark:hover:bg-gray-700 transition-colors"
      >
        <Share className="w-4 h-4" />
        <span>Share</span>
        <ChevronDown className={`w-4 h-4 transition-transform ${isOpen ? 'rotate-180' : ''}`} />
      </button>

      {isOpen && (
        <>
          {/* Overlay to close dropdown when clicking outside */}
          <div
            className="fixed inset-0 z-10"
            onClick={onClose}
          />

          {/* Dropdown Menu */}
          <div className="absolute bottom-full left-0 mb-2 w-48 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg shadow-lg z-20">
            <div className="py-2">
              {/* Facebook Share */}
              <button
                onClick={() => handleShare('facebook')}
                className="flex items-center gap-3 w-full px-4 py-2 text-sm text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors"
              >
                <div className="w-5 h-5 bg-blue-600 rounded flex items-center justify-center">
                  <span className="text-white text-xs font-bold">f</span>
                </div>
                <span>Facebook</span>
              </button>

              {/* Twitter/X Share */}
              <button
                onClick={() => handleShare('twitter')}
                className="flex items-center gap-3 w-full px-4 py-2 text-sm text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors"
              >
                <div className="w-5 h-5 bg-black rounded flex items-center justify-center">
                  <span className="text-white text-xs font-bold">𝕏</span>
                </div>
                <span>Twitter/X</span>
              </button>

              {/* Instagram Share (Copy Link) */}
              <button
                onClick={() => handleShare('instagram')}
                className="flex items-center gap-3 w-full px-4 py-2 text-sm text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors"
              >
                <div className="w-5 h-5 bg-gradient-to-r from-purple-500 via-pink-500 to-orange-500 rounded flex items-center justify-center">
                  <span className="text-white text-xs font-bold">📷</span>
                </div>
                <span>Instagram</span>
                <span className="text-xs text-gray-500 ml-auto">(Copy Link)</span>
              </button>
            </div>
          </div>
        </>
      )}
    </div>
  );
}

export default SubmissionGallery;
