'use client';

import { useEffect, useState } from 'react';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import submissionService, { Submission } from '@/lib/submission.service';
import {
  Eye,
  CheckCircle,
  XCircle,
  Clock,
  FileText,
  Heart,
  MessageSquare,
  Trophy,
  Trash2
} from 'lucide-react';
import SubmissionReviewModal from './SubmissionReviewModal';
import SubmissionPreviewModal from './SubmissionPreviewModal';
import { useTranslations } from 'next-intl';

interface SubmissionListProps {
  challengeId: string;
}

const statusColors = {
  DRAFT: 'bg-gray-100 dark:bg-gray-900/50 text-gray-800 dark:text-gray-200',
  SUBMITTED: 'bg-blue-100 dark:bg-blue-900/50 text-blue-800 dark:text-blue-200',
  UNDER_REVIEW: 'bg-yellow-100 dark:bg-yellow-900/50 text-yellow-800 dark:text-yellow-200',
  APPROVED: 'bg-green-100 dark:bg-green-900/50 text-green-800 dark:text-green-200',
  REJECTED: 'bg-red-100 dark:bg-red-900/50 text-red-800 dark:text-red-200'
};

const statusLabels = {
  DRAFT: 'Nháp',
  SUBMITTED: 'Đã nộp',
  UNDER_REVIEW: 'Đang xem xét',
  APPROVED: 'Đã duyệt',
  REJECTED: 'Từ chối'
};

export default function SubmissionList({ challengeId }: SubmissionListProps) {
  const t = useTranslations('AdminSubmissions.list');
  const tStatus = useTranslations('AdminSubmissions.list.status');
  const tStatusFilter = useTranslations('AdminSubmissions.list.statusFilter');
  const tPagination = useTranslations('AdminSubmissions.list.pagination');
  const tSubmission = useTranslations('AdminSubmissions.list.submission');
  const tActions = useTranslations('AdminSubmissions.list.actions');
  const tDelete = useTranslations('AdminSubmissions.list.delete');

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [submissions, setSubmissions] = useState<Submission[]>([]);
  const [total, setTotal] = useState(0);

  // Filters and pagination
  const [page, setPage] = useState(1);
  const [limit] = useState(20);
  const [statusFilter, setStatusFilter] = useState('');
  const [roundId, setRoundId] = useState('');

  // Review modal state
  const [reviewModalOpen, setReviewModalOpen] = useState(false);
  const [reviewingSubmission, setReviewingSubmission] = useState<Submission | null>(null);

  // Preview modal state
  const [previewModalOpen, setPreviewModalOpen] = useState(false);
  const [previewingSubmission, setPreviewingSubmission] = useState<Submission | null>(null);

  // Delete state
  const [deletingSubmission, setDeletingSubmission] = useState<Submission | null>(null);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);

  useEffect(() => {
    fetchSubmissions();
  }, [challengeId, page, statusFilter, roundId]);

  const fetchSubmissions = async () => {
    try {
      setLoading(true);
      setError(null);

      const response = await submissionService.getSubmissions(challengeId, {
        page,
        limit,
        status: statusFilter || undefined,
        roundId: roundId || undefined,
        sortBy: 'submittedAt',
        sortOrder: 'desc'
      });

      setSubmissions(response.submissions || []);
      setTotal(response.pagination?.totalItems || 0);
    } catch (err: any) {
      setError(err.message || 'Failed to load submissions');
    } finally {
      setLoading(false);
    }
  };

  const handleReview = (submission: Submission) => {
    setReviewingSubmission(submission);
    setReviewModalOpen(true);
  };

  const handleReviewComplete = () => {
    setReviewModalOpen(false);
    setReviewingSubmission(null);
    fetchSubmissions(); // Refresh list
  };

  const handlePreview = (submission: Submission) => {
    setPreviewingSubmission(submission);
    setPreviewModalOpen(true);
  };

  const handlePreviewClose = () => {
    setPreviewModalOpen(false);
    setPreviewingSubmission(null);
  };

  const handleDeleteClick = (submission: Submission) => {
    setDeletingSubmission(submission);
    setShowDeleteConfirm(true);
  };

  const handleDeleteConfirm = async () => {
    if (!deletingSubmission) return;

    try {
      await submissionService.deleteSubmission(deletingSubmission.id);
      fetchSubmissions(); // Refresh list
    } catch (error: any) {
      console.error('Delete submission error:', error);
      alert(`Lỗi: ${error.message || 'Không thể xóa submission'}`);
    } finally {
      setShowDeleteConfirm(false);
      setDeletingSubmission(null);
    }
  };

  const handleDeleteCancel = () => {
    setShowDeleteConfirm(false);
    setDeletingSubmission(null);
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

  const getStatusBadge = (status: string, isPublic: boolean) => {
    const colorClass = statusColors[status as keyof typeof statusColors] || statusColors.DRAFT;
    const label = tStatus(status.toLowerCase()) || status;

    return (
      <div className='flex items-center gap-2'>
        <span className={`px-2 py-1 text-xs font-medium rounded-full ${colorClass}`}>{label}</span>
        {isPublic && (
          <span className='px-2 py-1 text-xs font-medium rounded-full bg-green-100 dark:bg-green-900/50 text-green-800 dark:text-green-200'>
            {tStatus('public')}
          </span>
        )}
      </div>
    );
  };

  if (loading) {
    return (
      <Card className='bg-white/80 dark:bg-gray-800/80 backdrop-blur-xl border border-gray-200/50 dark:border-gray-700/50 shadow-xl'>
        <div className='p-6'>
          <div className='flex items-center justify-center py-8'>
            <div className='text-center'>
              <div className='w-8 h-8 border-4 border-blue-500/30 border-t-blue-500 rounded-full animate-spin mx-auto mb-4'></div>
              <div className='text-gray-600 dark:text-gray-300'>{t('loading')}</div>
            </div>
          </div>
        </div>
      </Card>
    );
  }

  if (error) {
    return (
      <Card className='bg-white/80 dark:bg-gray-800/80 backdrop-blur-xl border border-gray-200/50 dark:border-gray-700/50 shadow-xl'>
        <div className='p-6'>
          <div className='bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-xl p-6'>
            <div className='text-red-800 dark:text-red-300'>
              <div className='font-semibold mb-2'>Lỗi tải submissions</div>
              <div>{error}</div>
            </div>
          </div>
        </div>
      </Card>
    );
  }

  return (
    <>
      <Card className='bg-white/80 dark:bg-gray-800/80 backdrop-blur-xl border border-gray-200/50 dark:border-gray-700/50 shadow-xl'>
        <div className='p-6'>
          {/* Header */}
          <div className='flex items-center justify-between mb-6'>
            <div>
              <h3 className='text-lg font-semibold text-gray-900 dark:text-white'>
                {t('title')}
              </h3>
              <p className='text-sm text-gray-600 dark:text-gray-300'>
                {t('description', { total })}
              </p>
            </div>
            <div className='flex items-center gap-4'>
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className='px-3 py-2 text-sm border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white'
              >
                <option value=''>{tStatusFilter('all')}</option>
                <option value='SUBMITTED'>{tStatusFilter('submitted')}</option>
                <option value='UNDER_REVIEW'>{tStatusFilter('underReview')}</option>
                <option value='APPROVED'>{tStatusFilter('approved')}</option>
                <option value='REJECTED'>{tStatusFilter('rejected')}</option>
              </select>
              <Button onClick={fetchSubmissions} variant='outline' size='sm'>
                {t('refresh')}
              </Button>
            </div>
          </div>

          {/* Submissions List */}
          {!submissions || submissions.length === 0 ? (
            <div className='text-center py-12'>
              <FileText className='w-12 h-12 text-gray-400 mx-auto mb-4' />
              <h3 className='text-lg font-semibold text-gray-900 dark:text-white mb-2'>
                {t('noSubmissions')}
              </h3>
              <p className='text-gray-600 dark:text-gray-300'>{t('noSubmissionsDesc')}</p>
            </div>
          ) : (
            <div className='space-y-4'>
              {(submissions || []).map((submission) => (
                <div
                  key={submission.id}
                  className='border border-gray-200 dark:border-gray-700 rounded-lg p-4 hover:bg-gray-50 dark:hover:bg-gray-700/50 transition-colors'
                >
                  <div className='flex items-start justify-between'>
                    <div className='flex-1'>
                      <div className='flex items-center gap-3 mb-2'>
                        <h4 className='font-semibold text-gray-900 dark:text-white'>
                          {submission.title}
                        </h4>
                        {getStatusBadge(submission.status, submission.isPublic)}
                      </div>

                      <p className='text-sm text-gray-600 dark:text-gray-300 mb-3 line-clamp-2'>
                        {submission.description}
                      </p>

                      <div className='flex items-center gap-4 text-sm text-gray-500 dark:text-gray-400'>
                        <div className='flex items-center gap-1'>
                          <Trophy className='w-4 h-4' />
                          <span>{submission.totalScore} {tSubmission('score')}</span>
                        </div>
                        <div className='flex items-center gap-1'>
                          <Heart className='w-4 h-4' />
                          <span>{submission.likeCount}</span>
                        </div>
                        <div className='flex items-center gap-1'>
                          <MessageSquare className='w-4 h-4' />
                          <span>{submission.commentCount}</span>
                        </div>
                        <div className='flex items-center gap-1'>
                          <Eye className='w-4 h-4' />
                          <span>{submission.viewCount}</span>
                        </div>
                      </div>

                      <div className='flex items-center gap-4 mt-3 text-sm text-gray-500 dark:text-gray-400'>
                        <span>
                          <strong>{tSubmission('participant')}</strong> {submission.participant.user?.username || 'Unknown User'}
                        </span>
                        {submission.round && (
                          <span>
                            <strong>{tSubmission('round')}</strong> {submission.round.name}
                          </span>
                        )}
                        <span>
                          <strong>{tSubmission('submittedAt')}</strong> {formatDate(submission.submittedAt)}
                        </span>
                        <span>
                          <strong>{tSubmission('files')}</strong> {tSubmission('filesCount', { count: submission.fileCount, size: submission.totalFileSize })}
                        </span>
                      </div>
                    </div>

                    <div className='flex items-center gap-2 ml-4'>
                      <Button
                        variant='outline'
                        size='sm'
                        onClick={() => handlePreview(submission)}
                        title={tActions('deleteTitle')}
                      >
                        <Eye className='w-4 h-4' />
                      </Button>
                      {submission.status === 'SUBMITTED' && (
                        <Button
                          variant='default'
                          size='sm'
                          onClick={() => handleReview(submission)}
                        >
                          <CheckCircle className='w-4 h-4' />
                          {tActions('approve')}
                        </Button>
                      )}
                      {submission.status === 'APPROVED' && (
                        <Button
                          variant='outline'
                          size='sm'
                          onClick={() => handleReview(submission)}
                          className="text-red-600 border-red-600 hover:bg-red-50 dark:hover:bg-red-900/20"
                        >
                          <XCircle className='w-4 h-4' />
                          {tActions('reject')}
                        </Button>
                      )}
                      {submission.status === 'REJECTED' && (
                        <Button
                          variant='default'
                          size='sm'
                          onClick={() => handleReview(submission)}
                          className="bg-green-600 hover:bg-green-700 text-white"
                        >
                          <CheckCircle className='w-4 h-4' />
                          {tActions('approveAgain')}
                        </Button>
                      )}
                      <Button
                        variant='outline'
                        size='sm'
                        onClick={() => handleDeleteClick(submission)}
                        className="text-red-600 border-red-600 hover:bg-red-50 dark:hover:bg-red-900/20"
                        title={tActions('deleteTitle')}
                      >
                        <Trash2 className='w-4 h-4' />
                      </Button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Pagination */}
          {total > limit && (
            <div className='flex items-center justify-between mt-6'>
              <div className='text-sm text-gray-600 dark:text-gray-300'>
                {tPagination('showing', {
                  start: (page - 1) * limit + 1,
                  end: Math.min(page * limit, total),
                  total
                })}
              </div>
              <div className='flex items-center gap-2'>
                <Button
                  variant='outline'
                  size='sm'
                  onClick={() => setPage(Math.max(1, page - 1))}
                  disabled={page === 1}
                >
                  {tPagination('previous')}
                </Button>
                <span className='px-3 py-1 text-sm text-gray-600 dark:text-gray-300'>
                  Trang {page}
                </span>
                <Button
                  variant='outline'
                  size='sm'
                  onClick={() => setPage(page + 1)}
                  disabled={page * limit >= total}
                >
                  {tPagination('next')}
                </Button>
              </div>
            </div>
          )}
        </div>
      </Card>

      {/* Review Modal */}
      {reviewModalOpen && reviewingSubmission && (
        <SubmissionReviewModal
          submission={reviewingSubmission}
          isOpen={reviewModalOpen}
          onClose={handleReviewComplete}
        />
      )}

      {/* Preview Modal */}
      {previewModalOpen && previewingSubmission && (
        <SubmissionPreviewModal
          submission={previewingSubmission}
          isOpen={previewModalOpen}
          onClose={handlePreviewClose}
        />
      )}

      {/* Delete Confirmation Modal */}
      {showDeleteConfirm && deletingSubmission && (
        <div className="fixed inset-0 bg-black bg-opacity-50 dark:bg-opacity-70 flex items-center justify-center z-50 p-4">
          <Card className="bg-white dark:bg-gray-800 w-full max-w-md">
            <div className="p-6">
              <div className="flex items-center gap-3 mb-4">
                <div className="w-12 h-12 bg-red-100 dark:bg-red-900/20 rounded-full flex items-center justify-center">
                  <Trash2 className="w-6 h-6 text-red-600 dark:text-red-400" />
                </div>
                <div>
                  <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
                    {tDelete('title')}
                  </h3>
                  <p className="text-sm text-gray-600 dark:text-gray-300">
                    {tDelete('description')}
                  </p>
                </div>
              </div>

              <div className="mb-6">
                <p className="text-gray-700 dark:text-gray-300">
                  {tDelete('confirm', { title: deletingSubmission.title })}
                </p>
                <p className="text-sm text-gray-500 dark:text-gray-400 mt-2">
                  {tDelete('warning')}
                </p>
              </div>

              <div className="flex items-center justify-end gap-3">
                <Button
                  variant="outline"
                  onClick={handleDeleteCancel}
                >
                  {tActions('cancel')}
                </Button>
                <Button
                  variant="default"
                  onClick={handleDeleteConfirm}
                  className="bg-red-600 hover:bg-red-700 text-white"
                >
                  {tActions('delete')}
                </Button>
              </div>
            </div>
          </Card>
        </div>
      )}
    </>
  );
}
