"use client";

import { useState, useEffect } from "react";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Submission } from "@/lib/submission.service";
import { Eye, FileText, Heart, MessageSquare, Trophy, Calendar, User, Mail, Clock, Phone, MapPin, Globe, Info, Award } from "lucide-react";
import userService, { UserProfile } from "@/lib/user.service";
import challengeService from "@/lib/challenge.service";
import { useTranslations } from 'next-intl';

interface SubmissionPreviewModalProps {
  submission: Submission;
  isOpen: boolean;
  onClose: () => void;
}

export default function SubmissionPreviewModal({
  submission,
  isOpen,
  onClose
}: SubmissionPreviewModalProps) {
  const t = useTranslations('AdminSubmissions.preview');
  const tStatus = useTranslations('AdminSubmissions.preview.status');
  const tStats = useTranslations('AdminSubmissions.preview.stats');
  const tParticipant = useTranslations('AdminSubmissions.preview.participant');
  const tRound = useTranslations('AdminSubmissions.preview.round');
  const tSubmission = useTranslations('AdminSubmissions.preview.submission');
  const tTimeline = useTranslations('AdminSubmissions.preview.timeline');

  const [detailedParticipant, setDetailedParticipant] = useState<UserProfile | null>(null);
  const [detailedRound, setDetailedRound] = useState<any>(null);
  const [loadingDetails, setLoadingDetails] = useState(false);

  useEffect(() => {
    if (isOpen && submission) {
      fetchDetailedInfo();
    }
  }, [isOpen, submission]);

  const fetchDetailedInfo = async () => {
    setLoadingDetails(true);
    try {
      // Fetch detailed participant info
      if (submission.participant.userId) {
        try {
          console.log('Fetching participant info for userId:', submission.participant.userId);
          const participantData = await userService.getUserProfile(submission.participant.userId);
          console.log('Participant data received:', participantData);
          setDetailedParticipant(participantData);
        } catch (error) {
          console.error('Failed to fetch detailed participant info:', error);
        }
      }

      // Fetch detailed round info
      if (submission.roundId) {
        try {
          const roundResponse = await challengeService.getRoundById(submission.challengeId, submission.roundId);
          console.log('Round API response:', roundResponse);
          if (roundResponse.success && roundResponse.data) {
            setDetailedRound(roundResponse.data);
          }
        } catch (error) {
          console.error('Failed to fetch detailed round info:', error);
        }
      }
    } catch (error) {
      console.error('Error fetching detailed info:', error);
    } finally {
      setLoadingDetails(false);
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

  const getStatusBadge = (status: string, isPublic: boolean) => {
    const statusColors = {
      DRAFT: 'bg-gray-100 dark:bg-gray-900/50 text-gray-800 dark:text-gray-200',
      SUBMITTED: 'bg-blue-100 dark:bg-blue-900/50 text-blue-800 dark:text-blue-200',
      UNDER_REVIEW: 'bg-yellow-100 dark:bg-yellow-900/50 text-yellow-800 dark:text-yellow-200',
      APPROVED: 'bg-green-100 dark:bg-green-900/50 text-green-800 dark:text-green-200',
      REJECTED: 'bg-red-100 dark:bg-red-900/50 text-red-800 dark:text-red-200'
    };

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

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 dark:bg-opacity-70 flex items-center justify-center z-50 p-4">
      <Card className="bg-white dark:bg-gray-800 w-full max-w-4xl max-h-[90vh] overflow-y-auto">
        <div className="p-6">
          {/* Header */}
          <div className="flex items-center justify-between mb-6">
            <div className="flex items-center gap-3">
              <Eye className="w-6 h-6 text-blue-500" />
              <h3 className="text-xl font-semibold text-gray-900 dark:text-white">
                {t('title')}
              </h3>
            </div>
            <button
              onClick={onClose}
              className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-300 text-xl"
            >
              ✕
            </button>
          </div>

          {/* Status Badge */}
          <div className="mb-6">
            {getStatusBadge(submission.status, submission.isPublic)}
          </div>

          {/* Submission Title & Description */}
          <div className="mb-6">
            <h4 className="text-lg font-semibold text-gray-900 dark:text-white mb-3">
              {submission.title}
            </h4>
            <p className="text-gray-600 dark:text-gray-300 leading-relaxed">
              {submission.description}
            </p>
          </div>

          {/* Submission Stats */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6 p-4 bg-gray-50 dark:bg-gray-700/50 rounded-lg">
            <div className="flex items-center gap-2">
              <Trophy className="w-4 h-4 text-yellow-500" />
              <div>
                <div className="text-sm text-gray-600 dark:text-gray-400">{tStats('score')}</div>
                <div className="font-semibold text-gray-900 dark:text-white">{submission.totalScore}</div>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <Heart className="w-4 h-4 text-red-500" />
              <div>
                <div className="text-sm text-gray-600 dark:text-gray-400">{tStats('likes')}</div>
                <div className="font-semibold text-gray-900 dark:text-white">{submission.likeCount}</div>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <MessageSquare className="w-4 h-4 text-blue-500" />
              <div>
                <div className="text-sm text-gray-600 dark:text-gray-400">{tStats('comments')}</div>
                <div className="font-semibold text-gray-900 dark:text-white">{submission.commentCount}</div>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <Eye className="w-4 h-4 text-green-500" />
              <div>
                <div className="text-sm text-gray-600 dark:text-gray-400">{tStats('views')}</div>
                <div className="font-semibold text-gray-900 dark:text-white">{submission.viewCount}</div>
              </div>
            </div>
          </div>

          {/* Participant & Round Info */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
            <Card className="p-6 bg-blue-50 dark:bg-blue-900/20 border-blue-200 dark:border-blue-800">
              <div className="flex items-center gap-3 mb-4">
                <div className="w-10 h-10 bg-blue-100 dark:bg-blue-900/40 rounded-full flex items-center justify-center">
                  <User className="w-5 h-5 text-blue-600 dark:text-blue-400" />
                </div>
                <h5 className="font-semibold text-blue-900 dark:text-blue-100 text-lg">
                  {tParticipant('title')}
                </h5>
              </div>

              {loadingDetails ? (
                <div className="flex items-center justify-center py-4">
                  <div className="w-6 h-6 border-2 border-blue-500/30 border-t-blue-500 rounded-full animate-spin"></div>
                  <span className="ml-2 text-sm text-blue-600 dark:text-blue-400">{tParticipant('loading')}</span>
                </div>
              ) : detailedParticipant ? (
                <div className="space-y-4">
                  {/* Avatar and Basic Info */}
                  <div className="flex items-center gap-3 p-3 bg-white dark:bg-gray-800 rounded-lg">
                    {detailedParticipant.avatarUrl ? (
                      <img
                        src={detailedParticipant.avatarUrl}
                        alt={detailedParticipant.firstName + ' ' + detailedParticipant.lastName}
                        className="w-12 h-12 rounded-full object-cover border-2 border-blue-200"
                      />
                    ) : (
                      <div className="w-12 h-12 bg-gradient-to-br from-blue-500 to-purple-600 rounded-full flex items-center justify-center">
                        <User className="w-6 h-6 text-white" />
                      </div>
                    )}
                    <div>
                      <div className="font-semibold text-gray-900 dark:text-white">
                        {detailedParticipant.firstName} {detailedParticipant.lastName}
                      </div>
                      <div className="text-sm text-gray-600 dark:text-gray-400">
                        @{detailedParticipant.displayName || detailedParticipant.email.split('@')[0]}
                      </div>
                    </div>
                  </div>

                  {/* Contact Information */}
                  <div className="space-y-3">
                    <div className="flex items-center gap-3">
                      <Mail className="w-4 h-4 text-blue-600 flex-shrink-0" />
                      <span className="text-sm text-gray-700 dark:text-gray-300">{detailedParticipant.email}</span>
                    </div>

                    {detailedParticipant.phone && (
                      <div className="flex items-center gap-3">
                        <Phone className="w-4 h-4 text-blue-600 flex-shrink-0" />
                        <span className="text-sm text-gray-700 dark:text-gray-300">{detailedParticipant.phone}</span>
                      </div>
                    )}

                    {(detailedParticipant.city || detailedParticipant.country) && (
                      <div className="flex items-center gap-3">
                        <MapPin className="w-4 h-4 text-blue-600 flex-shrink-0" />
                        <span className="text-sm text-gray-700 dark:text-gray-300">
                          {tParticipant('location', { location: [detailedParticipant.city, detailedParticipant.country].filter(Boolean).join(', ') })}
                        </span>
                      </div>
                    )}

                    {detailedParticipant.bio && (
                      <div className="flex items-start gap-3">
                        <Info className="w-4 h-4 text-blue-600 flex-shrink-0 mt-0.5" />
                        <span className="text-sm text-gray-700 dark:text-gray-300 leading-relaxed">{detailedParticipant.bio}</span>
                      </div>
                    )}
                  </div>

                  {/* Account Stats */}
                  <div className="grid grid-cols-2 gap-3 pt-3 border-t border-blue-200 dark:border-blue-700">
                    <div className="text-center">
                      <div className="text-lg font-semibold text-blue-900 dark:text-blue-100">
                        {detailedParticipant.profileCompleteness}%
                      </div>
                      <div className="text-xs text-blue-700 dark:text-blue-300">{tParticipant('profileCompleteness')}</div>
                    </div>
                    <div className="text-center">
                      <div className={`text-sm font-medium px-2 py-1 rounded-full ${
                        detailedParticipant.status === 'ACTIVE'
                          ? 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200'
                          : 'bg-gray-100 text-gray-800 dark:bg-gray-900 dark:text-gray-200'
                      }`}>
                        {detailedParticipant.status === 'ACTIVE' ? tParticipant('active') : detailedParticipant.status}
                      </div>
                      <div className="text-xs text-blue-700 dark:text-blue-300 mt-1">{tParticipant('status')}</div>
                    </div>
                  </div>

                  {/* Registration Date */}
                  <div className="flex items-center gap-3 text-sm text-gray-600 dark:text-gray-400">
                    <Calendar className="w-4 h-4" />
                    <span>{tParticipant('joined', { date: formatDate(detailedParticipant.createdAt) })}</span>
                  </div>
                </div>
              ) : (
                <div className="text-center py-4">
                  <div className="text-gray-500 dark:text-gray-400 mb-2">{tParticipant('error')}</div>
                  <div className="text-sm text-gray-400 dark:text-gray-500">
                    {tParticipant('username')} {submission.participant.user?.username || 'Unknown'}<br/>
                    {tParticipant('emailLabel')} {submission.participant.user?.email || 'N/A'}
                  </div>
                </div>
              )}
            </Card>

            {submission.round && (
              <Card className="p-6 bg-green-50 dark:bg-green-900/20 border-green-200 dark:border-green-800">
                <div className="flex items-center gap-3 mb-4">
                  <div className="w-10 h-10 bg-green-100 dark:bg-green-900/40 rounded-full flex items-center justify-center">
                    <Award className="w-5 h-5 text-green-600 dark:text-green-400" />
                  </div>
                  <h5 className="font-semibold text-green-900 dark:text-green-100 text-lg">
                    {tRound('title')}
                  </h5>
                </div>

                {loadingDetails ? (
                  <div className="flex items-center justify-center py-4">
                    <div className="w-6 h-6 border-2 border-green-500/30 border-t-green-500 rounded-full animate-spin"></div>
                    <span className="ml-2 text-sm text-green-600 dark:text-green-400">{tRound('loading')}</span>
                  </div>
                ) : detailedRound ? (
                  <div className="space-y-4">
                    {/* Round Header */}
                    <div className="p-3 bg-white dark:bg-gray-800 rounded-lg">
                      <div className="flex items-center justify-between mb-2">
                        <span className="font-semibold text-gray-900 dark:text-white">{detailedRound.name}</span>
                        <span className="text-sm font-medium text-green-600 dark:text-green-400">{tRound('roundNumber', { number: detailedRound.roundNumber })}</span>
                      </div>
                      {detailedRound.description && (
                        <p className="text-sm text-gray-600 dark:text-gray-400 leading-relaxed">{detailedRound.description}</p>
                      )}
                    </div>

                    {/* Round Status */}
                    <div className="flex items-center justify-between">
                      <span className="text-sm text-green-800 dark:text-green-200">{tRound('status')}:</span>
                      <span className={`px-3 py-1 text-xs font-medium rounded-full ${
                        detailedRound.status === 'ACTIVE'
                          ? 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200'
                          : detailedRound.status === 'UPCOMING'
                          ? 'bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200'
                          : 'bg-gray-100 text-gray-800 dark:bg-gray-900 dark:text-gray-200'
                      }`}>
                        {detailedRound.status === 'ACTIVE' ? tRound('active') :
                         detailedRound.status === 'UPCOMING' ? tRound('upcoming') :
                         detailedRound.status === 'COMPLETED' ? tRound('completed') : detailedRound.status}
                      </span>
                    </div>

                    {/* Timeline */}
                    <div className="space-y-3">
                      <div className="flex justify-between items-center text-sm">
                        <div className="flex items-center gap-2 text-green-800 dark:text-green-200">
                          <Clock className="w-4 h-4" />
                          <span>{tRound('startDate')}</span>
                        </div>
                        <span className="font-medium text-green-900 dark:text-green-100">
                          {formatDate(detailedRound.startDate)}
                        </span>
                      </div>
                      <div className="flex justify-between items-center text-sm">
                        <div className="flex items-center gap-2 text-green-800 dark:text-green-200">
                          <Clock className="w-4 h-4" />
                          <span>{tRound('endDate')}</span>
                        </div>
                        <span className="font-medium text-green-900 dark:text-green-100">
                          {formatDate(detailedRound.endDate)}
                        </span>
                      </div>
                    </div>

                    {/* Additional Round Info */}
                    {detailedRound.maxSubmissions && (
                      <div className="flex justify-between items-center text-sm">
                        <span className="text-green-800 dark:text-green-200">{tRound('maxSubmissions')}</span>
                        <span className="font-medium text-green-900 dark:text-green-100">{detailedRound.maxSubmissions}</span>
                      </div>
                    )}

                    {detailedRound.judgingCriteria && detailedRound.judgingCriteria.length > 0 && (
                      <div className="pt-3 border-t border-green-200 dark:border-green-700">
                        <div className="text-sm font-medium text-green-800 dark:text-green-200 mb-2">{tRound('judgingCriteria')}</div>
                        <div className="space-y-2">
                          {detailedRound.judgingCriteria.slice(0, 3).map((criteria: any, index: number) => (
                            <div key={index} className="flex justify-between items-center text-xs bg-white dark:bg-gray-800 p-2 rounded">
                              <span className="text-gray-700 dark:text-gray-300">{criteria.name}</span>
                              <span className="font-medium text-green-600">{criteria.maxScore}đ</span>
                            </div>
                          ))}
                          {detailedRound.judgingCriteria.length > 3 && (
                            <div className="text-xs text-green-700 dark:text-green-300 text-center">
                              {tRound('otherCriteria', { count: detailedRound.judgingCriteria.length - 3 })}
                            </div>
                          )}
                        </div>
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="text-center py-4">
                    <div className="text-gray-500 dark:text-gray-400 mb-2">{tRound('error')}</div>
                    <div className="text-sm text-gray-400 dark:text-gray-500">
                      {tRound('name')} {submission.round.name}<br/>
                      {tRound('roundNumber', { number: submission.round.roundNumber })}<br/>
                      {tRound('status')}: {submission.round.status}
                    </div>
                  </div>
                )}
              </Card>
            )}
          </div>

          {/* Submission Data */}
          {submission.submissionData && (
            <Card className="p-4 mb-6 bg-gray-50 dark:bg-gray-700/50 border-gray-200 dark:border-gray-600">
              <h5 className="font-semibold text-gray-900 dark:text-white mb-3 flex items-center gap-2">
                <FileText className="w-4 h-4" />
                {tSubmission('content')}
              </h5>
              <div className="bg-white dark:bg-gray-800 p-4 rounded-lg border">
                <pre className="whitespace-pre-wrap text-gray-800 dark:text-gray-200 text-sm font-mono">
                  {JSON.stringify(submission.submissionData, null, 2)}
                </pre>
              </div>
            </Card>
          )}

          {/* Files Info */}
          {submission.submissionData && typeof submission.submissionData === 'object' && 'files' in submission.submissionData && Array.isArray(submission.submissionData.files) && submission.submissionData.files.length > 0 && (
            <Card className="p-4 mb-6 bg-purple-50 dark:bg-purple-900/20 border-purple-200 dark:border-purple-800">
              <h5 className="font-semibold text-purple-900 dark:text-purple-100 mb-3 flex items-center gap-2">
                <FileText className="w-4 h-4" />
                {tSubmission('files', { count: submission.submissionData.files.filter((fileUrl: string) => fileUrl && typeof fileUrl === 'string').length })}
              </h5>
              <div className="space-y-2">
                {submission.submissionData.files
                  .filter((fileUrl: string) => fileUrl && typeof fileUrl === 'string')
                  .map((fileUrl: string, index: number) => {
                    const fileName = fileUrl.split('/').pop() || `File ${index + 1}`;
                    const fileExtension = fileName.split('.').pop()?.toLowerCase() || '';

                    const getFileIcon = (ext: string) => {
                      if (['jpg', 'jpeg', 'png', 'gif', 'webp'].includes(ext)) return '🖼️';
                      if (['mp4', 'avi', 'mov', 'wmv'].includes(ext)) return '🎥';
                      if (['mp3', 'wav', 'ogg', 'aac'].includes(ext)) return '🎵';
                      if (['pdf'].includes(ext)) return '📄';
                      if (['doc', 'docx'].includes(ext)) return '📝';
                      if (['xls', 'xlsx'].includes(ext)) return '📊';
                      if (['zip', 'rar', '7z'].includes(ext)) return '📦';
                      return '📄';
                    };

                    return (
                      <div key={`${fileUrl}-${index}`} className="flex items-center justify-between p-3 bg-white dark:bg-gray-800 rounded-lg border">
                        <div className="flex items-center gap-3">
                          <span className="text-lg">{getFileIcon(fileExtension)}</span>
                          <div>
                            <div className="font-medium text-purple-900 dark:text-purple-100">{fileName}</div>
                            <div className="text-sm text-purple-700 dark:text-purple-300">
                              {tSubmission('fromStorage')}
                            </div>
                          </div>
                        </div>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => window.open(fileUrl, '_blank')}
                          className="text-purple-600 border-purple-600 hover:bg-purple-50"
                        >
                          {tSubmission('view')}
                        </Button>
                      </div>
                    );
                  })}
              </div>
            </Card>
          )}

          {/* Timestamps */}
          <Card className="p-4 bg-slate-50 dark:bg-slate-800/50 border-slate-200 dark:border-slate-600">
            <h5 className="font-semibold text-slate-900 dark:text-slate-100 mb-3 flex items-center gap-2">
              <Clock className="w-4 h-4" />
              {tTimeline('title')}
            </h5>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm">
              <div className="flex items-center gap-2">
                <Calendar className="w-4 h-4 text-slate-600" />
                <div>
                  <div className="text-slate-600 dark:text-slate-400">{tTimeline('submitted')}</div>
                  <div className="font-medium text-slate-900 dark:text-slate-100">
                    {formatDate(submission.submittedAt)}
                  </div>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <Clock className="w-4 h-4 text-slate-600" />
                <div>
                  <div className="text-slate-600 dark:text-slate-400">{tTimeline('created')}</div>
                  <div className="font-medium text-slate-900 dark:text-slate-100">
                    {formatDate(submission.createdAt)}
                  </div>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <Clock className="w-4 h-4 text-slate-600" />
                <div>
                  <div className="text-slate-600 dark:text-slate-400">{tTimeline('updated')}</div>
                  <div className="font-medium text-slate-900 dark:text-slate-100">
                    {formatDate(submission.updatedAt)}
                  </div>
                </div>
              </div>
            </div>
          </Card>

          {/* Close Button */}
          <div className="flex justify-end mt-6">
            <Button
              variant="outline"
              onClick={onClose}
            >
              {t('close')}
            </Button>
          </div>
        </div>
      </Card>
    </div>
  );
}
