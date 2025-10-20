"use client";

import { useState, useEffect } from "react";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { challengeService } from "@/lib/challenge.service";
import { useTranslations } from 'next-intl';

interface RoundFormProps {
  challengeId: string;
  round?: {
    id: string;
    roundNumber: number;
    name?: string;
    title?: string;
    description?: string;
    startDate: string;
    endDate: string;
    evaluationDeadline?: string;
    status?: 'UPCOMING' | 'ACTIVE' | 'EVALUATION' | 'BREAK' | 'COMPLETED';
    judgingCriteria?: Array<{
      name: string;
      description: string;
      weight: number;
      maxScore: number;
    }>;
    advancementRules?: {
      advancementType: 'PERCENTAGE' | 'TOP_N' | 'SCORE_THRESHOLD';
      advancementValue: number;
      minParticipants?: number;
    };
    submissionRequirements?: {
      allowedFileTypes: string[];
      maxFileSize: number;
      maxFiles: number;
      requiredFields: string[];
    };
  };
  onSave: (data: any) => Promise<void>;
  onCancel: () => void;
  loading?: boolean;
}

export default function RoundForm({ challengeId, round, onSave, onCancel, loading }: RoundFormProps) {
  const t = useTranslations('AdminRounds.form');
  const tTitle = useTranslations('AdminRounds.form.title');
  const tFields = useTranslations('AdminRounds.form.fields');
  const tValidation = useTranslations('AdminRounds.form.validation');
  const tButtons = useTranslations('AdminRounds.form.buttons');
  const tCriteria = useTranslations('AdminRounds.form.criteria');
  const tAdvancement = useTranslations('AdminRounds.form.advancement');
  const tRequirements = useTranslations('AdminRounds.form.requirements');
  const tInfo = useTranslations('AdminRounds.form.info');

  const [formData, setFormData] = useState<{
    roundNumber: number;
    name: string;
    description: string;
    startDate: string;
    endDate: string;
    evaluationDeadline: string;
  }>({
    roundNumber: round?.roundNumber || 1,
    name: round?.name || round?.title || '',
    description: round?.description || '',
    startDate: round?.startDate ? new Date(round.startDate).toISOString().slice(0, 16) : '',
    endDate: round?.endDate ? new Date(round.endDate).toISOString().slice(0, 16) : '',
    evaluationDeadline: round?.evaluationDeadline ? new Date(round.evaluationDeadline).toISOString().slice(0, 16) : '',
  });

  const [challengeData, setChallengeData] = useState<{
    submissionStartDate: string;
    submissionEndDate: string;
    rounds: Array<{ id: string; startDate: string; endDate: string; roundNumber: number }>;
  } | null>(null);

  // Fetch challenge data and existing rounds
  useEffect(() => {
    const fetchChallengeData = async () => {
      try {
        const challengeResult = await challengeService.getChallengeById(challengeId);
        if (challengeResult.success && challengeResult.data) {
          const challenge = challengeResult.data;

          // Get existing rounds
          const roundsResult = await challengeService.getRounds(challengeId);
          const rounds = roundsResult.success && roundsResult.data
            ? roundsResult.data.map(r => ({
                id: r.id,
                startDate: r.startDate,
                endDate: r.endDate,
                roundNumber: r.roundNumber
              }))
            : [];

          setChallengeData({
            submissionStartDate: challenge.submissionStartDate,
            submissionEndDate: challenge.submissionEndDate,
            rounds: rounds
          });

          // Set default values if creating new round
          if (!round) {
            const nextRoundNumber = rounds.length > 0 ? Math.max(...rounds.map(r => r.roundNumber)) + 1 : 1;

            // Set start date to beginning of submission start date (00:00)
            const defaultStartDate = new Date(challenge.submissionStartDate);
            defaultStartDate.setHours(0, 0, 0, 0);

            setFormData(prev => ({
              ...prev,
              roundNumber: nextRoundNumber,
              startDate: prev.startDate || defaultStartDate.toISOString().slice(0, 16)
            }));
          }
        }
      } catch (error) {
        console.error('Failed to fetch challenge data:', error);
      }
    };

    fetchChallengeData();
  }, [challengeId, round]);

  // Calculate available time slots between existing rounds
  const getAvailableTimeSlots = (excludeRoundId?: string) => {
    if (!challengeData) return [];

    const { submissionStartDate, submissionEndDate, rounds } = challengeData;
    const submissionStart = new Date(submissionStartDate);
    const submissionEnd = new Date(submissionEndDate);

    // Filter out the round being edited (if any)
    const filteredRounds = excludeRoundId
      ? rounds.filter(r => r.id !== excludeRoundId)
      : rounds;

    // Sort rounds by start date
    const sortedRounds = [...filteredRounds].sort((a, b) =>
      new Date(a.startDate).getTime() - new Date(b.startDate).getTime()
    );

    const availableSlots = [];

    // Start from the beginning of submission start date (00:00)
    let currentStart = new Date(submissionStart);
    currentStart.setHours(0, 0, 0, 0); // Set to 00:00 of the same day

    for (const round of sortedRounds) {
      const roundStart = new Date(round.startDate);
      const roundEnd = new Date(round.endDate);

      // If there's a gap before this round, add it as available slot
      if (currentStart < roundStart) {
        availableSlots.push({
          start: currentStart.toISOString(),
          end: roundStart.toISOString(),
          label: `Trước vòng ${round.roundNumber}`
        });
      }

      // Move current start to after this round
      if (roundEnd > currentStart) {
        currentStart = roundEnd;
      }
    }

    // Add remaining time after last round, but not beyond submission end
    if (currentStart < submissionEnd) {
      availableSlots.push({
        start: currentStart.toISOString(),
        end: submissionEnd.toISOString(),
        label: sortedRounds.length > 0 ? 'Sau vòng cuối' : 'Toàn bộ thời gian nộp bài'
      });
    }

    return availableSlots;
  };

  const [judgingCriteria, setJudgingCriteria] = useState(
    round?.judgingCriteria || [
      { name: 'Tính sáng tạo', description: 'Ý tưởng độc đáo và sáng tạo', weight: 30, maxScore: 100 },
      { name: 'Kỹ thuật', description: 'Chất lượng thực hiện và kỹ thuật', weight: 40, maxScore: 100 },
      { name: 'Tính thực tiễn', description: 'Khả năng ứng dụng thực tế', weight: 30, maxScore: 100 },
    ]
  );

  const [advancementRules, setAdvancementRules] = useState(
    round?.advancementRules || {
      advancementType: 'PERCENTAGE' as const,
      advancementValue: 50,
      minParticipants: 1,
    }
  );

  const [submissionRequirements, setSubmissionRequirements] = useState(
    round?.submissionRequirements || {
      allowedFileTypes: ['image/jpeg', 'image/png', 'application/pdf'],
      maxFileSize: 10485760, // 10MB
      maxFiles: 3,
      requiredFields: ['title', 'description'],
    }
  );

  const [errors, setErrors] = useState<Record<string, string>>({});

  // Validation
  const validateForm = () => {
    const newErrors: Record<string, string> = {};

    if (!formData.name.trim()) {
      newErrors.name = tValidation('titleRequired');
    }

    if (!formData.startDate) {
      newErrors.startDate = tValidation('startDateRequired');
    }

    if (!formData.endDate) {
      newErrors.endDate = tValidation('endDateRequired');
    }

    if (!formData.evaluationDeadline) {
      newErrors.evaluationDeadline = tValidation('evaluationDeadlineRequired');
    }

    if (formData.startDate && formData.endDate && new Date(formData.startDate) >= new Date(formData.endDate)) {
      newErrors.endDate = tValidation('endAfterStart');
    }

    if (formData.endDate && formData.evaluationDeadline && new Date(formData.endDate) >= new Date(formData.evaluationDeadline)) {
      newErrors.evaluationDeadline = tValidation('evaluationAfterEnd');
    }

    // Validate dates are within challenge submission period
    if (challengeData) {
      const startDate = new Date(formData.startDate);
      const endDate = new Date(formData.endDate);
      const submissionStart = new Date(challengeData.submissionStartDate);
      const submissionEnd = new Date(challengeData.submissionEndDate);

      // Allow dates from 00:00 of submission start date
      const minAllowedStart = new Date(submissionStart);
      minAllowedStart.setHours(0, 0, 0, 0);

      if (startDate < minAllowedStart || endDate > submissionEnd) {
        const startStr = minAllowedStart.toLocaleDateString();
        const endStr = submissionEnd.toLocaleDateString();
        newErrors.startDate = tValidation('dateRange', { start: startStr, end: endStr });
        newErrors.endDate = tValidation('dateRange', { start: startStr, end: endStr });
      }
    }

    // Validate judging criteria weights
    const totalWeight = judgingCriteria.reduce((sum, criteria) => sum + criteria.weight, 0);
    if (totalWeight !== 100) {
      newErrors.judgingCriteria = tValidation('weightsTotal', { total: totalWeight });
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!validateForm()) {
      return;
    }

    const data = {
      ...formData,
    };

    await onSave(data);
  };

  const addJudgingCriteria = () => {
    setJudgingCriteria([
      ...judgingCriteria,
      { name: '', description: '', weight: 0, maxScore: 100 }
    ]);
  };

  const removeJudgingCriteria = (index: number) => {
    setJudgingCriteria(judgingCriteria.filter((_, i) => i !== index));
  };

  const updateJudgingCriteria = (index: number, field: string, value: any) => {
    const updated = [...judgingCriteria];
    updated[index] = { ...updated[index], [field]: value };
    setJudgingCriteria(updated);
  };

  return (
    <Card className="bg-white/80 dark:bg-gray-800/80 backdrop-blur-xl border border-gray-200/50 dark:border-gray-700/50 shadow-xl">
      <form onSubmit={handleSubmit} className="p-6 space-y-6">
        <div className="flex items-center justify-between">
          <h2 className="text-xl font-bold bg-gradient-to-r from-gray-900 via-blue-900 to-indigo-900 dark:from-white dark:via-blue-100 dark:to-indigo-100 bg-clip-text text-transparent">
            {round ? tTitle('edit') : tTitle('create')}
          </h2>
          <div className="flex items-center gap-2">
            <Button
              type="button"
              variant="secondary"
              onClick={onCancel}
              disabled={loading}
              className="bg-gray-100/80 dark:bg-gray-700/80 hover:bg-gray-200 dark:hover:bg-gray-600 text-gray-700 dark:text-gray-200 border border-gray-300/50 dark:border-gray-600/50 rounded-lg transition-all duration-300"
            >
              {tButtons('cancel')}
            </Button>
            <Button
              type="submit"
              disabled={loading}
              className="bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 dark:from-blue-500 dark:to-indigo-500 dark:hover:from-blue-600 dark:hover:to-indigo-600 text-white font-medium px-6 py-2 rounded-lg shadow-lg hover:shadow-xl transition-all duration-300 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {loading ? tButtons('saving') : tButtons('save')}
            </Button>
          </div>
        </div>

        {/* Basic Information */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-semibold text-gray-700 dark:text-gray-200 mb-2">
              {tFields('roundNumber')}
            </label>
            <input
              type="number"
              min="1"
              value={formData.roundNumber}
              onChange={(e) => setFormData({ ...formData, roundNumber: parseInt(e.target.value) || 1 })}
              className="w-full px-4 py-3 border border-gray-300/50 dark:border-gray-600/50 rounded-xl bg-white/50 dark:bg-gray-700/50 backdrop-blur-sm text-gray-900 dark:text-gray-100 placeholder-gray-500 dark:placeholder-gray-400 focus:ring-2 focus:ring-blue-500/50 dark:focus:ring-blue-400/50 focus:border-transparent transition-all duration-300 shadow-sm hover:shadow-md"
              disabled={!!round} // Cannot change round number when editing
            />
          </div>
        </div>

        <div>
          <label className="block text-sm font-semibold text-gray-700 dark:text-gray-200 mb-2">
            {tFields('title')}
          </label>
          <input
            type="text"
            value={formData.name}
            onChange={(e) => setFormData({ ...formData, name: e.target.value })}
            className={`w-full px-4 py-3 border rounded-xl focus:outline-none focus:ring-2 transition-all duration-300 shadow-sm hover:shadow-md ${
              errors.name
                ? 'border-red-400 dark:border-red-500 bg-red-50/50 dark:bg-red-900/20 focus:ring-red-500/50 dark:focus:ring-red-400/50'
                : 'border-gray-300/50 dark:border-gray-600/50 bg-white/50 dark:bg-gray-700/50 backdrop-blur-sm focus:ring-blue-500/50 dark:focus:ring-blue-400/50 focus:border-transparent'
            } text-gray-900 dark:text-gray-100 placeholder-gray-500 dark:placeholder-gray-400`}
            placeholder={tFields('placeholders.title')}
          />
          {errors.name && (
            <p className="text-red-600 dark:text-red-400 text-sm mt-2 flex items-center gap-1">
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.732-.833-2.5 0L4.268 16.5c-.77.833.192 2.5 1.732 2.5z" />
              </svg>
              {errors.name}
            </p>
          )}
        </div>

        <div>
          <label className="block text-sm font-semibold text-gray-700 dark:text-gray-200 mb-2">
            {tFields('description')}
          </label>
          <textarea
            value={formData.description}
            onChange={(e) => setFormData({ ...formData, description: e.target.value })}
            rows={3}
            className="w-full px-4 py-3 border border-gray-300/50 dark:border-gray-600/50 rounded-xl bg-white/50 dark:bg-gray-700/50 backdrop-blur-sm text-gray-900 dark:text-gray-100 placeholder-gray-500 dark:placeholder-gray-400 focus:ring-2 focus:ring-blue-500/50 dark:focus:ring-blue-400/50 focus:border-transparent transition-all duration-300 shadow-sm hover:shadow-md resize-none"
            placeholder={tFields('placeholders.description')}
          />
        </div>

        {/* Timeline */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-semibold text-gray-700 dark:text-gray-200 mb-2">
              {tFields('startDate')}
            </label>
            <input
              type="datetime-local"
              value={formData.startDate}
              onChange={(e) => setFormData({ ...formData, startDate: e.target.value })}
              min={challengeData ? (() => {
                const minDate = new Date(challengeData.submissionStartDate);
                minDate.setHours(0, 0, 0, 0);
                return minDate.toISOString().slice(0, 16);
              })() : undefined}
              max={challengeData ? new Date(challengeData.submissionEndDate).toISOString().slice(0, 16) : undefined}
              className={`w-full px-4 py-3 border rounded-xl focus:outline-none focus:ring-2 transition-all duration-300 shadow-sm hover:shadow-md ${
                errors.startDate
                  ? 'border-red-400 dark:border-red-500 bg-red-50/50 dark:bg-red-900/20 focus:ring-red-500/50 dark:focus:ring-red-400/50'
                  : 'border-gray-300/50 dark:border-gray-600/50 bg-white/50 dark:bg-gray-700/50 backdrop-blur-sm focus:ring-blue-500/50 dark:focus:ring-blue-400/50 focus:border-transparent'
              } text-gray-900 dark:text-gray-100`}
            />
            {errors.startDate && (
              <p className="text-red-600 dark:text-red-400 text-sm mt-2 flex items-center gap-1">
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.732-.833-2.5 0L4.268 16.5c-.77.833.192 2.5 1.732 2.5z" />
                </svg>
                {errors.startDate}
              </p>
            )}
          </div>
          <div>
            <label className="block text-sm font-semibold text-gray-700 dark:text-gray-200 mb-2">
              {tFields('endDate')}
            </label>
            <input
              type="datetime-local"
              value={formData.endDate}
              onChange={(e) => setFormData({ ...formData, endDate: e.target.value })}
              min={challengeData ? (() => {
                const minDate = new Date(challengeData.submissionStartDate);
                minDate.setHours(0, 0, 0, 0);
                return minDate.toISOString().slice(0, 16);
              })() : undefined}
              max={challengeData ? new Date(challengeData.submissionEndDate).toISOString().slice(0, 16) : undefined}
              className={`w-full px-4 py-3 border rounded-xl focus:outline-none focus:ring-2 transition-all duration-300 shadow-sm hover:shadow-md ${
                errors.endDate
                  ? 'border-red-400 dark:border-red-500 bg-red-50/50 dark:bg-red-900/20 focus:ring-red-500/50 dark:focus:ring-red-400/50'
                  : 'border-gray-300/50 dark:border-gray-600/50 bg-white/50 dark:bg-gray-700/50 backdrop-blur-sm focus:ring-blue-500/50 dark:focus:ring-blue-400/50 focus:border-transparent'
              } text-gray-900 dark:text-gray-100`}
            />
            {errors.endDate && (
              <p className="text-red-600 dark:text-red-400 text-sm mt-2 flex items-center gap-1">
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.732-.833-2.5 0L4.268 16.5c-.77.833.192 2.5 1.732 2.5z" />
                </svg>
                {errors.endDate}
              </p>
            )}
          </div>
        </div>

        {/* Challenge Period Info */}
        {challengeData && (
        <div className="bg-gradient-to-r from-blue-50 to-indigo-50 dark:from-blue-900/20 dark:to-indigo-900/20 rounded-xl p-4 border border-blue-200/50 dark:border-blue-700/50">
          <h4 className="text-sm font-semibold text-blue-900 dark:text-blue-100 mb-2 flex items-center gap-2">
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
            {tInfo('submissionPeriod')}
          </h4>
          <div className="text-xs text-blue-700 dark:text-blue-300">
            <p><strong>Thời gian:</strong> {new Date(challengeData.submissionStartDate).toLocaleString()} - {new Date(challengeData.submissionEndDate).toLocaleString()}</p>
            <p className="mt-1">{tInfo('periodDescription')}</p>
          </div>
        </div>
        )}

        {/* Evaluation Deadline */}
        <div>
          <label className="block text-sm font-semibold text-gray-700 dark:text-gray-200 mb-2">
            {tFields('evaluationDeadline')}
          </label>
          <input
            type="datetime-local"
            value={formData.evaluationDeadline}
            onChange={(e) => setFormData({ ...formData, evaluationDeadline: e.target.value })}
            min={formData.endDate || (challengeData ? (() => {
              const minDate = new Date(challengeData.submissionStartDate);
              minDate.setHours(0, 0, 0, 0);
              return minDate.toISOString().slice(0, 16);
            })() : undefined)}
            max={challengeData ? new Date(challengeData.submissionEndDate).toISOString().slice(0, 16) : undefined}
            className={`w-full px-4 py-3 border rounded-xl focus:outline-none focus:ring-2 transition-all duration-300 shadow-sm hover:shadow-md ${
              errors.evaluationDeadline
                ? 'border-red-400 dark:border-red-500 bg-red-50/50 dark:bg-red-900/20 focus:ring-red-500/50 dark:focus:ring-red-400/50'
                : 'border-gray-300/50 dark:border-gray-600/50 bg-white/50 dark:bg-gray-700/50 backdrop-blur-sm focus:ring-blue-500/50 dark:focus:ring-blue-400/50 focus:border-transparent'
            } text-gray-900 dark:text-gray-100`}
          />
          {errors.evaluationDeadline && (
            <p className="text-red-600 dark:text-red-400 text-sm mt-2 flex items-center gap-1">
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.732-.833-2.5 0L4.268 16.5c-.77.833.192 2.5 1.732 2.5z" />
              </svg>
              {errors.evaluationDeadline}
            </p>
          )}
        </div>

        {/* Judging Criteria */}
        <div className="bg-gradient-to-r from-indigo-50 to-purple-50 dark:from-indigo-900/20 dark:to-purple-900/20 rounded-xl p-6 border border-indigo-200/50 dark:border-indigo-700/50">
          <div className="flex items-center justify-between mb-4">
            <label className="flex items-center gap-2 text-lg font-bold text-indigo-900 dark:text-indigo-100">
              <div className="w-2 h-2 bg-indigo-500 rounded-full"></div>
              {t('sections.judgingCriteria')}
            </label>
            <Button
              type="button"
              variant="secondary"
              size="sm"
              onClick={addJudgingCriteria}
              className="bg-indigo-100/80 dark:bg-indigo-900/50 hover:bg-indigo-200 dark:hover:bg-indigo-800 text-indigo-700 dark:text-indigo-300 border border-indigo-300/50 dark:border-indigo-600/50 rounded-lg transition-all duration-300"
            >
              {tButtons('addCriteria')}
            </Button>
          </div>
          {errors.judgingCriteria && (
            <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg p-3 mb-4">
              <p className="text-red-800 dark:text-red-300 text-sm flex items-center gap-2">
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.732-.833-2.5 0L4.268 16.5c-.77.833.192 2.5 1.732 2.5z" />
                </svg>
                {errors.judgingCriteria}
              </p>
            </div>
          )}
          <div className="space-y-4">
            {judgingCriteria.map((criteria, index) => (
              <div key={index} className="bg-white/50 dark:bg-gray-800/50 backdrop-blur-sm rounded-lg p-4 border border-indigo-100/50 dark:border-indigo-800/50">
                <div className="grid grid-cols-12 gap-3 items-end">
                  <div className="col-span-4">
                    <label className="block text-xs font-semibold text-indigo-600 dark:text-indigo-400 mb-1">{tCriteria('name')}</label>
                    <input
                      type="text"
                      placeholder={tFields('placeholders.title')}
                      value={criteria.name}
                      onChange={(e) => updateJudgingCriteria(index, 'name', e.target.value)}
                      className="w-full px-3 py-2 border border-gray-300/50 dark:border-gray-600/50 rounded-lg bg-white/80 dark:bg-gray-700/80 text-gray-900 dark:text-gray-100 placeholder-gray-500 dark:placeholder-gray-400 focus:ring-2 focus:ring-indigo-500/50 dark:focus:ring-indigo-400/50 focus:border-transparent transition-all duration-300 text-sm"
                    />
                  </div>
                  <div className="col-span-4">
                    <label className="block text-xs font-semibold text-indigo-600 dark:text-indigo-400 mb-1">{tCriteria('description')}</label>
                    <input
                      type="text"
                      placeholder={tFields('placeholders.description')}
                      value={criteria.description}
                      onChange={(e) => updateJudgingCriteria(index, 'description', e.target.value)}
                      className="w-full px-3 py-2 border border-gray-300/50 dark:border-gray-600/50 rounded-lg bg-white/80 dark:bg-gray-700/80 text-gray-900 dark:text-gray-100 placeholder-gray-500 dark:placeholder-gray-400 focus:ring-2 focus:ring-indigo-500/50 dark:focus:ring-indigo-400/50 focus:border-transparent transition-all duration-300 text-sm"
                    />
                  </div>
                  <div className="col-span-2">
                    <label className="block text-xs font-semibold text-indigo-600 dark:text-indigo-400 mb-1">{tCriteria('weight')}</label>
                    <input
                      type="number"
                      placeholder={tAdvancement('placeholders.percentage')}
                      min="0"
                      max="100"
                      value={criteria.weight}
                      onChange={(e) => updateJudgingCriteria(index, 'weight', parseInt(e.target.value) || 0)}
                      className="w-full px-3 py-2 border border-gray-300/50 dark:border-gray-600/50 rounded-lg bg-white/80 dark:bg-gray-700/80 text-gray-900 dark:text-gray-100 placeholder-gray-500 dark:placeholder-gray-400 focus:ring-2 focus:ring-indigo-500/50 dark:focus:ring-indigo-400/50 focus:border-transparent transition-all duration-300 text-sm"
                    />
                  </div>
                  <div className="col-span-1">
                    <label className="block text-xs font-semibold text-indigo-600 dark:text-indigo-400 mb-1">{tCriteria('maxScore')}</label>
                    <input
                      type="number"
                      placeholder={tAdvancement('placeholders.score')}
                      min="1"
                      value={criteria.maxScore}
                      onChange={(e) => updateJudgingCriteria(index, 'maxScore', parseInt(e.target.value) || 100)}
                      className="w-full px-3 py-2 border border-gray-300/50 dark:border-gray-600/50 rounded-lg bg-white/80 dark:bg-gray-700/80 text-gray-900 dark:text-gray-100 placeholder-gray-500 dark:placeholder-gray-400 focus:ring-2 focus:ring-indigo-500/50 dark:focus:ring-indigo-400/50 focus:border-transparent transition-all duration-300 text-sm"
                    />
                  </div>
                  <div className="col-span-1 flex items-end">
                    <Button
                      type="button"
                      variant="destructive"
                      size="sm"
                      onClick={() => removeJudgingCriteria(index)}
                      disabled={judgingCriteria.length <= 1}
                      className="w-full bg-red-500 hover:bg-red-600 dark:bg-red-600 dark:hover:bg-red-700 text-white rounded-lg transition-all duration-300 disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      {tCriteria('remove')}
                    </Button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Advancement Rules */}
        <div className="bg-gradient-to-r from-emerald-50 to-teal-50 dark:from-emerald-900/20 dark:to-teal-900/20 rounded-xl p-6 border border-emerald-200/50 dark:border-emerald-700/50">
          <label className="flex items-center gap-2 text-lg font-bold text-emerald-900 dark:text-emerald-100 mb-4">
            <div className="w-2 h-2 bg-emerald-500 rounded-full"></div>
            {t('sections.advancementRules')}
          </label>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="block text-sm font-semibold text-emerald-700 dark:text-emerald-300 mb-2">{tAdvancement('type')}</label>
              <select
                value={advancementRules.advancementType}
                onChange={(e) => setAdvancementRules({
                  ...advancementRules,
                  advancementType: e.target.value as any
                })}
                className="w-full px-4 py-3 border border-gray-300/50 dark:border-gray-600/50 rounded-xl bg-white/50 dark:bg-gray-700/50 backdrop-blur-sm text-gray-900 dark:text-gray-100 focus:ring-2 focus:ring-emerald-500/50 dark:focus:ring-emerald-400/50 focus:border-transparent transition-all duration-300 shadow-sm hover:shadow-md"
              >
                <option value="PERCENTAGE">{tAdvancement('types.percentage')}</option>
                <option value="TOP_N">{tAdvancement('types.topN')}</option>
                <option value="SCORE_THRESHOLD">{tAdvancement('types.scoreThreshold')}</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-semibold text-emerald-700 dark:text-emerald-300 mb-2">{tAdvancement('value')}</label>
              <input
                type="number"
                min="1"
                placeholder={tAdvancement('placeholders.percentage')}
                value={advancementRules.advancementValue}
                onChange={(e) => setAdvancementRules({
                  ...advancementRules,
                  advancementValue: parseInt(e.target.value) || 1
                })}
                className="w-full px-4 py-3 border border-gray-300/50 dark:border-gray-600/50 rounded-xl bg-white/50 dark:bg-gray-700/50 backdrop-blur-sm text-gray-900 dark:text-gray-100 placeholder-gray-500 dark:placeholder-gray-400 focus:ring-2 focus:ring-emerald-500/50 dark:focus:ring-emerald-400/50 focus:border-transparent transition-all duration-300 shadow-sm hover:shadow-md"
              />
            </div>
            <div>
              <label className="block text-sm font-semibold text-emerald-700 dark:text-emerald-300 mb-2">{tAdvancement('minParticipants')}</label>
              <input
                type="number"
                min="1"
                placeholder={tAdvancement('placeholders.minParticipants')}
                value={advancementRules.minParticipants || 1}
                onChange={(e) => setAdvancementRules({
                  ...advancementRules,
                  minParticipants: parseInt(e.target.value) || 1
                })}
                className="w-full px-4 py-3 border border-gray-300/50 dark:border-gray-600/50 rounded-xl bg-white/50 dark:bg-gray-700/50 backdrop-blur-sm text-gray-900 dark:text-gray-100 placeholder-gray-500 dark:placeholder-gray-400 focus:ring-2 focus:ring-emerald-500/50 dark:focus:ring-emerald-400/50 focus:border-transparent transition-all duration-300 shadow-sm hover:shadow-md"
              />
            </div>
          </div>
        </div>

        {/* Submission Requirements */}
        <div className="bg-gradient-to-r from-amber-50 to-orange-50 dark:from-amber-900/20 dark:to-orange-900/20 rounded-xl p-6 border border-amber-200/50 dark:border-amber-700/50">
          <label className="flex items-center gap-2 text-lg font-bold text-amber-900 dark:text-amber-100 mb-4">
            <div className="w-2 h-2 bg-amber-500 rounded-full"></div>
            {t('sections.submissionRequirements')}
          </label>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="block text-sm font-semibold text-amber-700 dark:text-amber-300 mb-2">{tRequirements('maxFileSize')}</label>
              <input
                type="number"
                min="1"
                placeholder="10"
                value={Math.round(submissionRequirements.maxFileSize / 1048576)}
                onChange={(e) => setSubmissionRequirements({
                  ...submissionRequirements,
                  maxFileSize: (parseInt(e.target.value) || 1) * 1048576
                })}
                className="w-full px-4 py-3 border border-gray-300/50 dark:border-gray-600/50 rounded-xl bg-white/50 dark:bg-gray-700/50 backdrop-blur-sm text-gray-900 dark:text-gray-100 placeholder-gray-500 dark:placeholder-gray-400 focus:ring-2 focus:ring-amber-500/50 dark:focus:ring-amber-400/50 focus:border-transparent transition-all duration-300 shadow-sm hover:shadow-md"
              />
            </div>
            <div>
              <label className="block text-sm font-semibold text-amber-700 dark:text-amber-300 mb-2">{tRequirements('maxFiles')}</label>
              <input
                type="number"
                min="1"
                placeholder="3"
                value={submissionRequirements.maxFiles}
                onChange={(e) => setSubmissionRequirements({
                  ...submissionRequirements,
                  maxFiles: parseInt(e.target.value) || 1
                })}
                className="w-full px-4 py-3 border border-gray-300/50 dark:border-gray-600/50 rounded-xl bg-white/50 dark:bg-gray-700/50 backdrop-blur-sm text-gray-900 dark:text-gray-100 placeholder-gray-500 dark:placeholder-gray-400 focus:ring-2 focus:ring-amber-500/50 dark:focus:ring-amber-400/50 focus:border-transparent transition-all duration-300 shadow-sm hover:shadow-md"
              />
            </div>
            <div>
              <label className="block text-sm font-semibold text-amber-700 dark:text-amber-300 mb-2">{tRequirements('allowedFileTypes')}</label>
              <select
                multiple
                value={submissionRequirements.allowedFileTypes}
                onChange={(e) => {
                  const selected = Array.from(e.target.selectedOptions, option => option.value);
                  setSubmissionRequirements({
                    ...submissionRequirements,
                    allowedFileTypes: selected
                  });
                }}
                className="w-full px-4 py-3 border border-gray-300/50 dark:border-gray-600/50 rounded-xl bg-white/50 dark:bg-gray-700/50 backdrop-blur-sm text-gray-900 dark:text-gray-100 focus:ring-2 focus:ring-amber-500/50 dark:focus:ring-amber-400/50 focus:border-transparent transition-all duration-300 shadow-sm hover:shadow-md min-h-[120px]"
              >
                <option value="image/jpeg">{tRequirements('fileTypeOptions.jpeg')}</option>
                <option value="image/png">{tRequirements('fileTypeOptions.png')}</option>
                <option value="application/pdf">{tRequirements('fileTypeOptions.pdf')}</option>
                <option value="video/mp4">{tRequirements('fileTypeOptions.mp4')}</option>
                <option value="application/zip">{tRequirements('fileTypeOptions.zip')}</option>
                <option value="text/plain">{tRequirements('fileTypeOptions.txt')}</option>
                <option value="application/msword">{tRequirements('fileTypeOptions.doc')}</option>
                <option value="application/vnd.openxmlformats-officedocument.wordprocessingml.document">{tRequirements('fileTypeOptions.docx')}</option>
              </select>
            </div>
          </div>
        </div>
      </form>
    </Card>
  );
}
