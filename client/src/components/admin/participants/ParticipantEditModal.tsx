"use client";

import { useState, useEffect } from "react";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import challengeService from "@/lib/challenge.service";

interface ParticipantEditModalProps {
  challengeId: string;
  participantId: string;
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
}

interface ParticipantFormData {
  submissionStatus: string;
  entryFeePaid: boolean;
  paymentRequired: boolean;
  totalScore: string;
  currentRound: string;
  isEliminated: boolean;
  notes: string;
}

const statusOptions = [
  { value: 'REGISTERED', label: 'Đã đăng ký' },
  { value: 'PAYMENT_PENDING', label: 'Chờ thanh toán' },
  { value: 'QUALIFIED', label: 'Đã đủ điều kiện' },
  { value: 'SUBMITTED', label: 'Đã nộp bài' },
  { value: 'ELIMINATED', label: 'Bị loại' },
  { value: 'WINNER', label: 'Chiến thắng' },
  { value: 'DISQUALIFIED', label: 'Bị disqualified' },
];

export default function ParticipantEditModal({
  challengeId,
  participantId,
  isOpen,
  onClose,
  onSuccess
}: ParticipantEditModalProps) {
  const t = useTranslations('AdminParticipants.editModal');
  const tFields = useTranslations('AdminParticipants.editModal.fields');
  const tSections = useTranslations('AdminParticipants.editModal.sections');
  const tInfo = useTranslations('AdminParticipants.editModal.info');
  const tPlaceholders = useTranslations('AdminParticipants.editModal.placeholders');

  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [participant, setParticipant] = useState<any>(null);
  const [formData, setFormData] = useState<ParticipantFormData>({
    submissionStatus: 'REGISTERED',
    entryFeePaid: false,
    paymentRequired: false,
    totalScore: '',
    currentRound: '1',
    isEliminated: false,
    notes: '',
  });

  useEffect(() => {
    if (isOpen && participantId) {
      fetchParticipant();
    }
  }, [isOpen, participantId, challengeId]);

  const fetchParticipant = async () => {
    try {
      setLoading(true);
      setError(null);

      const result = await challengeService.getParticipantById(challengeId, participantId);
      
      if (result.success && result.data) {
        const p = result.data;
        setParticipant(p);
        setFormData({
          submissionStatus: p.submissionStatus || 'REGISTERED',
          entryFeePaid: p.entryFeePaid || false,
          paymentRequired: p.paymentRequired || false,
          totalScore: p.totalScore ? p.totalScore.toString() : '',
          currentRound: p.currentRound ? p.currentRound.toString() : '1',
          isEliminated: p.isEliminated || false,
          notes: p.notes || '',
        });
      } else {
        setError(result.message || 'Failed to load participant');
      }
    } catch (error: any) {
      setError(error.message || 'Failed to load participant');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    try {
      setSaving(true);
      setError(null);

      const updateData = {
        submissionStatus: formData.submissionStatus,
        entryFeePaid: formData.entryFeePaid,
        paymentRequired: formData.paymentRequired,
        totalScore: formData.totalScore ? parseFloat(formData.totalScore) : null,
        currentRound: parseInt(formData.currentRound),
        isEliminated: formData.isEliminated,
        notes: formData.notes.trim() || null,
      };

      const result = await challengeService.updateParticipant(challengeId, participantId, updateData);
      
      if (result.success) {
        onSuccess();
        onClose();
      } else {
        setError(result.message || 'Failed to update participant');
      }
    } catch (error: any) {
      setError(error.message || 'Failed to update participant');
    } finally {
      setSaving(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black/60 dark:bg-black/80 backdrop-blur-sm flex items-center justify-center z-50 p-4">
      <Card className="w-full max-w-2xl max-h-[90vh] overflow-y-auto bg-white/95 dark:bg-gray-800/95 backdrop-blur-xl border border-gray-200/50 dark:border-gray-700/50 shadow-2xl">
        <div className="p-6">
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-xl font-bold bg-gradient-to-r from-gray-900 via-blue-900 to-indigo-900 dark:from-white dark:via-blue-100 dark:to-indigo-100 bg-clip-text text-transparent">
              {t('title')}
            </h2>
            <button
              onClick={onClose}
              className="p-2 text-gray-400 dark:text-gray-500 hover:text-gray-600 dark:hover:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg transition-all duration-300"
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>

          {loading ? (
            <div className="text-center py-12">
              <div className="w-10 h-10 border-4 border-blue-500/30 border-t-blue-500 rounded-full animate-spin mx-auto mb-4"></div>
              <p className="text-gray-600 dark:text-gray-300 font-medium">{t('loading')}</p>
            </div>
          ) : error ? (
            <div className="text-center py-12">
              <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-xl p-6 mb-6">
                <div className="text-red-800 dark:text-red-300 mb-4 flex items-center gap-2 justify-center">
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.732-.833-2.5 0L4.268 16.5c-.77.833.192 2.5 1.732 2.5z" />
                  </svg>
                  {error}
                </div>
              </div>
              <Button
                onClick={fetchParticipant}
                variant="secondary"
                size="sm"
                className="bg-gray-100/80 dark:bg-gray-700/80 hover:bg-gray-200 dark:hover:bg-gray-600 text-gray-700 dark:text-gray-200 border border-gray-300/50 dark:border-gray-600/50 rounded-lg transition-all duration-300"
              >
                {t('retry')}
              </Button>
            </div>
          ) : participant ? (
            <form onSubmit={handleSubmit} className="space-y-6">
              {/* Participant Info */}
              <div className="bg-gradient-to-r from-blue-50 to-indigo-50 dark:from-blue-900/20 dark:to-indigo-900/20 p-6 rounded-xl border border-blue-200/50 dark:border-blue-700/50">
                <h3 className="font-bold text-blue-900 dark:text-blue-100 mb-4 flex items-center gap-2">
                  <div className="w-2 h-2 bg-blue-500 rounded-full"></div>
                  {tSections('participantInfo')}
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
                  <div className="bg-white/50 dark:bg-gray-800/50 p-3 rounded-lg">
                    <span className="text-gray-600 dark:text-gray-400 font-medium">{tInfo('id')} </span>
                    <span className="font-semibold text-gray-900 dark:text-gray-100">{participant.userId}</span>
                  </div>
                  <div className="bg-white/50 dark:bg-gray-800/50 p-3 rounded-lg">
                    <span className="text-gray-600 dark:text-gray-400 font-medium">{tInfo('registrationDate')} </span>
                    <span className="font-semibold text-gray-900 dark:text-gray-100">
                      {new Date(participant.registrationDate).toLocaleDateString('vi-VN')}
                    </span>
                  </div>
                  <div className="bg-white/50 dark:bg-gray-800/50 p-3 rounded-lg">
                    <span className="text-gray-600 dark:text-gray-400 font-medium">{tInfo('submissions')}: </span>
                    <span className="font-semibold text-gray-900 dark:text-gray-100">{participant.submissions?.length || 0}</span>
                  </div>
                  <div className="bg-white/50 dark:bg-gray-800/50 p-3 rounded-lg">
                    <span className="text-gray-600 dark:text-gray-400 font-medium">{tInfo('results')}: </span>
                    <span className="font-semibold text-gray-900 dark:text-gray-100">{participant.results?.length || 0}</span>
                  </div>
                </div>
              </div>

              {/* Form Fields */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {/* Status */}
                <div>
                  <label className="block text-sm font-semibold text-gray-700 dark:text-gray-200 mb-3">
                    {tFields('status')}
                  </label>
                  <select
                    value={formData.submissionStatus}
                    onChange={(e) => setFormData(prev => ({ ...prev, submissionStatus: e.target.value }))}
                    className="w-full px-4 py-3 border border-gray-300/50 dark:border-gray-600/50 rounded-xl bg-white/50 dark:bg-gray-700/50 backdrop-blur-sm text-gray-900 dark:text-gray-100 focus:ring-2 focus:ring-blue-500/50 dark:focus:ring-blue-400/50 focus:border-transparent transition-all duration-300 shadow-sm hover:shadow-md"
                    required
                  >
                    {statusOptions.map(option => (
                      <option key={option.value} value={option.value}>
                        {option.label}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Current Round */}
                <div>
                  <label className="block text-sm font-semibold text-gray-700 dark:text-gray-200 mb-3">
                    {tFields('currentRound')}
                  </label>
                  <input
                    type="number"
                    min="1"
                    max="10"
                    value={formData.currentRound}
                    onChange={(e) => setFormData(prev => ({ ...prev, currentRound: e.target.value }))}
                    className="w-full px-4 py-3 border border-gray-300/50 dark:border-gray-600/50 rounded-xl bg-white/50 dark:bg-gray-700/50 backdrop-blur-sm text-gray-900 dark:text-gray-100 placeholder-gray-500 dark:placeholder-gray-400 focus:ring-2 focus:ring-blue-500/50 dark:focus:ring-blue-400/50 focus:border-transparent transition-all duration-300 shadow-sm hover:shadow-md"
                    required
                  />
                </div>

                {/* Total Score */}
                <div>
                  <label className="block text-sm font-semibold text-gray-700 dark:text-gray-200 mb-3">
                    {tFields('totalScore')}
                  </label>
                  <input
                    type="number"
                    min="0"
                    max="100"
                    step="0.1"
                    value={formData.totalScore}
                    onChange={(e) => setFormData(prev => ({ ...prev, totalScore: e.target.value }))}
                    className="w-full px-4 py-3 border border-gray-300/50 dark:border-gray-600/50 rounded-xl bg-white/50 dark:bg-gray-700/50 backdrop-blur-sm text-gray-900 dark:text-gray-100 placeholder-gray-500 dark:placeholder-gray-400 focus:ring-2 focus:ring-blue-500/50 dark:focus:ring-blue-400/50 focus:border-transparent transition-all duration-300 shadow-sm hover:shadow-md"
                    placeholder={tPlaceholders('score')}
                  />
                </div>

                {/* Payment Required */}
                <div>
                  <label className="block text-sm font-semibold text-gray-700 dark:text-gray-200 mb-3">
                    {tFields('payment')}
                  </label>
                  <div className="space-y-3">
                    <label className="flex items-center p-3 bg-white/50 dark:bg-gray-700/50 rounded-lg border border-gray-200/50 dark:border-gray-600/50 cursor-pointer hover:bg-white/70 dark:hover:bg-gray-600/70 transition-all duration-300">
                      <input
                        type="checkbox"
                        checked={formData.paymentRequired}
                        onChange={(e) => setFormData(prev => ({ ...prev, paymentRequired: e.target.checked }))}
                        className="rounded border-gray-300/50 dark:border-gray-600 text-blue-600 dark:text-blue-400 focus:ring-blue-500/50 dark:focus:ring-blue-400/50"
                      />
                      <span className="ml-3 text-sm font-medium text-gray-700 dark:text-gray-200">{tFields('paymentRequired')}</span>
                    </label>
                    {formData.paymentRequired && (
                      <label className="flex items-center p-3 bg-white/50 dark:bg-gray-700/50 rounded-lg border border-gray-200/50 dark:border-gray-600/50 ml-6 cursor-pointer hover:bg-white/70 dark:hover:bg-gray-600/70 transition-all duration-300">
                        <input
                          type="checkbox"
                          checked={formData.entryFeePaid}
                          onChange={(e) => setFormData(prev => ({ ...prev, entryFeePaid: e.target.checked }))}
                          className="rounded border-gray-300/50 dark:border-gray-600 text-green-600 dark:text-green-400 focus:ring-green-500/50 dark:focus:ring-green-400/50"
                        />
                        <span className="ml-3 text-sm font-medium text-gray-700 dark:text-gray-200">{tFields('entryFeePaid')}</span>
                      </label>
                    )}
                  </div>
                </div>
              </div>

              {/* Elimination Status */}
              <div className="bg-gradient-to-r from-red-50 to-orange-50 dark:from-red-900/20 dark:to-orange-900/20 p-4 rounded-xl border border-red-200/50 dark:border-red-700/50">
                <label className="flex items-center cursor-pointer">
                  <input
                    type="checkbox"
                    checked={formData.isEliminated}
                    onChange={(e) => setFormData(prev => ({ ...prev, isEliminated: e.target.checked }))}
                    className="rounded border-red-300/50 dark:border-red-600 text-red-600 dark:text-red-400 focus:ring-red-500/50 dark:focus:ring-red-400/50"
                  />
                  <span className="ml-3 text-sm font-semibold text-red-700 dark:text-red-300">{tFields('elimination')}</span>
                </label>
              </div>

              {/* Notes */}
              <div>
                <label className="block text-sm font-semibold text-gray-700 dark:text-gray-200 mb-3">
                  {tFields('notes')}
                </label>
                <textarea
                  value={formData.notes}
                  onChange={(e) => setFormData(prev => ({ ...prev, notes: e.target.value }))}
                  rows={4}
                  className="w-full px-4 py-3 border border-gray-300/50 dark:border-gray-600/50 rounded-xl bg-white/50 dark:bg-gray-700/50 backdrop-blur-sm text-gray-900 dark:text-gray-100 placeholder-gray-500 dark:placeholder-gray-400 focus:ring-2 focus:ring-blue-500/50 dark:focus:ring-blue-400/50 focus:border-transparent transition-all duration-300 shadow-sm hover:shadow-md resize-none"
                  placeholder={tPlaceholders('notes')}
                />
              </div>

              {/* Action Buttons */}
              <div className="flex justify-end gap-3 pt-6 border-t border-gray-200/50 dark:border-gray-700/50">
                <Button
                  type="button"
                  onClick={onClose}
                  variant="secondary"
                  className="bg-gray-100/80 dark:bg-gray-700/80 hover:bg-gray-200 dark:hover:bg-gray-600 text-gray-700 dark:text-gray-200 border border-gray-300/50 dark:border-gray-600/50 rounded-lg px-6 py-2 transition-all duration-300 hover:shadow-md"
                  disabled={saving}
                >
                  {t('cancel')}
                </Button>
                <Button
                  type="submit"
                  className="bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 dark:from-blue-500 dark:to-indigo-500 dark:hover:from-blue-600 dark:hover:to-indigo-600 text-white font-medium px-6 py-2 rounded-lg shadow-lg hover:shadow-xl transition-all duration-300 disabled:opacity-50 disabled:cursor-not-allowed"
                  disabled={saving}
                >
                  {saving ? (
                    <div className="flex items-center gap-2">
                      <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
                      {t('saving')}
                    </div>
                  ) : (
                    t('save')
                  )}
                </Button>
              </div>
            </form>
          ) : null}
        </div>
      </Card>
    </div>
  );
}
