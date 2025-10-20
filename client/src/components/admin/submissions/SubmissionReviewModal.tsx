"use client";

import { useState } from "react";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import submissionService, { Submission } from "@/lib/submission.service";
import { CheckCircle, XCircle, Clock, AlertTriangle } from "lucide-react";
import { useTranslations } from 'next-intl';

interface SubmissionReviewModalProps {
  submission: Submission;
  isOpen: boolean;
  onClose: () => void;
}

export default function SubmissionReviewModal({
  submission,
  isOpen,
  onClose
}: SubmissionReviewModalProps) {
  const t = useTranslations('AdminSubmissions.review');
  const tTitle = useTranslations('AdminSubmissions.review.title');
  const tActions = useTranslations('AdminSubmissions.review.actions');
  const tNotes = useTranslations('AdminSubmissions.review.notes');
  const tWarning = useTranslations('AdminSubmissions.review.warning');

  const [loading, setLoading] = useState(false);
  const [action, setAction] = useState<'APPROVED' | 'REJECTED' | null>(null);
  const [notes, setNotes] = useState("");

  const handleReview = async (reviewAction: 'APPROVED' | 'REJECTED') => {
    try {
      setLoading(true);

      await submissionService.reviewSubmission(submission.id, {
        status: reviewAction,
        moderationNotes: notes.trim() || undefined,
      });

      onClose();
    } catch (error: any) {
      console.error('Review submission error:', error);
      alert(`Lỗi: ${error.message || 'Không thể duyệt submission'}`);
    } finally {
      setLoading(false);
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
      <Card className="bg-white dark:bg-gray-800 w-full max-w-2xl max-h-[90vh] overflow-y-auto">
        <div className="p-6">
          {/* Header */}
          <div className="flex items-center justify-between mb-6">
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
              {submission.status === 'APPROVED' ? tTitle('manage') :
               submission.status === 'REJECTED' ? tTitle('reviewAgain') :
               tTitle('review')}
            </h3>
            <button
              onClick={onClose}
              className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-300"
            >
              ✕
            </button>
          </div>

          {/* Submission Details */}
          <div className="space-y-4 mb-6">
            <div>
              <h4 className="font-semibold text-gray-900 dark:text-white mb-2">
                {submission.title}
              </h4>
              <p className="text-gray-600 dark:text-gray-300 text-sm">
                {submission.description}
              </p>
            </div>

            <div className="grid grid-cols-2 gap-4 text-sm">
              <div>
                <span className="font-medium text-gray-900 dark:text-white">{t('participant')}</span>
                <div className="text-gray-600 dark:text-gray-300">
                  {submission.participant.user?.username || 'Unknown User'}
                </div>
              </div>
              <div>
                <span className="font-medium text-gray-900 dark:text-white">{t('email')}</span>
                <div className="text-gray-600 dark:text-gray-300">
                  {submission.participant.user?.email || 'N/A'}
                </div>
              </div>
              {submission.round && (
                <>
                  <div>
                    <span className="font-medium text-gray-900 dark:text-white">{t('round')}</span>
                    <div className="text-gray-600 dark:text-gray-300">
                      {submission.round.name} (Round {submission.round.roundNumber})
                    </div>
                  </div>
                  <div>
                    <span className="font-medium text-gray-900 dark:text-white">{t('roundStatus')}</span>
                    <div className="text-gray-600 dark:text-gray-300">
                      {submission.round.status}
                    </div>
                  </div>
                </>
              )}
              <div>
                <span className="font-medium text-gray-900 dark:text-white">{t('submittedAt')}</span>
                <div className="text-gray-600 dark:text-gray-300">
                  {formatDate(submission.submittedAt)}
                </div>
              </div>
              <div>
                <span className="font-medium text-gray-900 dark:text-white">{t('files')}</span>
                <div className="text-gray-600 dark:text-gray-300">
                  {submission.fileCount} files ({submission.totalFileSize}MB)
                </div>
              </div>
            </div>

            {/* Submission Data */}
            {submission.submissionData && (
              <div>
                <span className="font-medium text-gray-900 dark:text-white block mb-2">
                  {t('submissionData')}
                </span>
                <div className="bg-gray-50 dark:bg-gray-700 p-3 rounded-lg text-sm">
                  <pre className="whitespace-pre-wrap text-gray-800 dark:text-gray-200">
                    {JSON.stringify(submission.submissionData, null, 2)}
                  </pre>
                </div>
              </div>
            )}
          </div>

          {/* Notes Input */}
          <div className="mb-6">
            <label className="block text-sm font-medium text-gray-900 dark:text-white mb-2">
              {tNotes('label')}
            </label>
            <textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder={tNotes('placeholder')}
              className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white text-sm resize-none"
              rows={3}
            />
          </div>

          {/* Action Buttons */}
          <div className="flex items-center justify-end gap-3">
            <Button
              variant="outline"
              onClick={onClose}
              disabled={loading}
            >
              {tActions('cancel')}
            </Button>

            {submission.status === 'APPROVED' ? (
              // For approved submissions, only show reject option
              <Button
                variant="outline"
                onClick={() => handleReview('REJECTED')}
                disabled={loading}
                className="text-red-600 border-red-600 hover:bg-red-50 dark:hover:bg-red-900/20"
              >
                {loading && action === 'REJECTED' ? (
                  <Clock className="w-4 h-4 animate-spin mr-2" />
                ) : (
                  <XCircle className="w-4 h-4 mr-2" />
                )}
                {tActions('reject')}
              </Button>
            ) : submission.status === 'REJECTED' ? (
              // For rejected submissions, only show approve option
              <Button
                variant="default"
                onClick={() => handleReview('APPROVED')}
                disabled={loading}
                className="bg-green-600 hover:bg-green-700 text-white"
              >
                {loading && action === 'APPROVED' ? (
                  <Clock className="w-4 h-4 animate-spin mr-2" />
                ) : (
                  <CheckCircle className="w-4 h-4 mr-2" />
                )}
                {tActions('approveAgain')}
              </Button>
            ) : (
              // For submitted submissions, show both approve and reject
              <>
                <Button
                  variant="outline"
                  onClick={() => handleReview('REJECTED')}
                  disabled={loading}
                  className="text-red-600 border-red-600 hover:bg-red-50 dark:hover:bg-red-900/20"
                >
                  {loading && action === 'REJECTED' ? (
                    <Clock className="w-4 h-4 animate-spin mr-2" />
                  ) : (
                    <XCircle className="w-4 h-4 mr-2" />
                  )}
                  {tActions('rejectShort')}
                </Button>

                <Button
                  variant="default"
                  onClick={() => handleReview('APPROVED')}
                  disabled={loading}
                  className="bg-green-600 hover:bg-green-700 text-white"
                >
                  {loading && action === 'APPROVED' ? (
                    <Clock className="w-4 h-4 animate-spin mr-2" />
                  ) : (
                    <CheckCircle className="w-4 h-4 mr-2" />
                  )}
                  {tActions('approve')}
                </Button>
              </>
            )}
          </div>

          {/* Warning */}
          <div className="mt-4 p-3 bg-yellow-50 dark:bg-yellow-900/20 border border-yellow-200 dark:border-yellow-800 rounded-lg">
            <div className="flex items-start gap-2">
              <AlertTriangle className="w-5 h-5 text-yellow-600 dark:text-yellow-400 mt-0.5 flex-shrink-0" />
              <div className="text-sm text-yellow-800 dark:text-yellow-200">
                {submission.status === 'APPROVED' ? (
                  tWarning('approved')
                ) : submission.status === 'REJECTED' ? (
                  tWarning('rejected')
                ) : (
                  tWarning('submitted')
                )}
              </div>
            </div>
          </div>
        </div>
      </Card>
    </div>
  );
}
