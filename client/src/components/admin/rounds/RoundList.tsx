"use client";

import { useState, useEffect } from "react";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import RoundCard from "./RoundCard";
import RoundForm from "./RoundForm";
import challengeService from "@/lib/challenge.service";
import { useTranslations } from 'next-intl';

interface RoundListProps {
  challengeId: string;
}

export default function RoundList({ challengeId }: RoundListProps) {
  const t = useTranslations('AdminRounds.list');
  const tEmpty = useTranslations('AdminRounds.list.empty');
  const tStats = useTranslations('AdminRounds.list.stats');
  const tTimeline = useTranslations('AdminRounds.list.timeline');
  const tErrors = useTranslations('AdminRounds.list.errors');
  const tConfirm = useTranslations('AdminRounds.list.confirm');

  const [rounds, setRounds] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [editingRound, setEditingRound] = useState<any>(null);
  const [formLoading, setFormLoading] = useState(false);

  // Load rounds
  const loadRounds = async () => {
    try {
      setLoading(true);
      setError(null);
      const response = await challengeService.getRounds(challengeId, { includeStats: true });
      setRounds(response.data || []);
    } catch (err: any) {
      setError(err.message || tErrors('loadFailed'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadRounds();
  }, [challengeId]);

  // Handle create/edit round
  const handleSaveRound = async (data: any) => {
    try {
      setFormLoading(true);
      if (editingRound) {
        await challengeService.updateRound(challengeId, editingRound.id, data);
      } else {
        await challengeService.createRound(challengeId, data);
      }
      await loadRounds();
      setShowForm(false);
      setEditingRound(null);
    } catch (err: any) {
      setError(err.message || tErrors('saveFailed'));
    } finally {
      setFormLoading(false);
    }
  };

  // Handle edit round
  const handleEditRound = async (roundId: string) => {
    try {
      const response = await challengeService.getRoundById(challengeId, roundId);
      setEditingRound(response.data);
      setShowForm(true);
    } catch (err: any) {
      setError(err.message || tErrors('loadRoundFailed'));
    }
  };

  // Handle delete round
  const handleDeleteRound = async (roundId: string) => {
    if (!confirm(tConfirm('delete'))) {
      return;
    }

    try {
      await challengeService.deleteRound(challengeId, roundId);
      await loadRounds();
    } catch (err: any) {
      setError(err.message || tErrors('deleteFailed'));
    }
  };

  // Handle status change
  const handleStatusChange = async (roundId: string, status: string) => {
    try {
      await challengeService.updateRoundStatus(challengeId, roundId, status as any);
      await loadRounds();
    } catch (err: any) {
      setError(err.message || tErrors('statusUpdateFailed'));
    }
  };

  // Handle cancel form
  const handleCancelForm = () => {
    setShowForm(false);
    setEditingRound(null);
  };

  if (loading) {
    return (
      <Card className="bg-white/80 dark:bg-gray-800/80 backdrop-blur-xl border border-gray-200/50 dark:border-gray-700/50 shadow-xl">
        <div className="p-6 text-center">
          <div className="w-8 h-8 border-4 border-blue-500/30 border-t-blue-500 rounded-full animate-spin mx-auto mb-4"></div>
          <div className="text-gray-600 dark:text-gray-300">
            {t('loading')}
          </div>
        </div>
      </Card>
    );
  }

  if (showForm) {
    return (
      <RoundForm
        challengeId={challengeId}
        round={editingRound}
        onSave={handleSaveRound}
        onCancel={handleCancelForm}
        loading={formLoading}
      />
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <Card className="bg-white/80 dark:bg-gray-800/80 backdrop-blur-xl border border-gray-200/50 dark:border-gray-700/50 shadow-xl">
        <div className="p-6">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-xl font-bold bg-gradient-to-r from-gray-900 via-blue-900 to-indigo-900 dark:from-white dark:via-blue-100 dark:to-indigo-100 bg-clip-text text-transparent">
                {t('title')}
              </h2>
              <p className="text-gray-600 dark:text-gray-300 mt-2">
                {t('description')}
              </p>
            </div>
            <Button
              onClick={() => setShowForm(true)}
              disabled={loading}
              className="bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 dark:from-blue-500 dark:to-indigo-500 dark:hover:from-blue-600 dark:hover:to-indigo-600 text-white font-medium px-6 py-2 rounded-xl shadow-lg hover:shadow-xl transition-all duration-300"
            >
              {t('addRound')}
            </Button>
          </div>

          {error && (
            <div className="mt-6 p-4 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-xl">
              <div className="flex items-start gap-3">
                <div className="w-5 h-5 bg-red-500 rounded-full flex items-center justify-center flex-shrink-0 mt-0.5">
                  <div className="w-2 h-2 bg-white rounded-full"></div>
                </div>
                <div className="flex-1">
                  <p className="text-red-800 dark:text-red-300 text-sm font-medium">{error}</p>
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => setError(null)}
                    className="mt-3 bg-white/80 dark:bg-gray-700/80 hover:bg-white dark:hover:bg-gray-700 text-red-600 dark:text-red-400 border border-red-200/50 dark:border-red-800/50 rounded-lg transition-all duration-300"
                  >
                    Đóng
                  </Button>
                </div>
              </div>
            </div>
          )}

          {/* Round Statistics */}
          {rounds.length > 0 && (
            <div className="mt-6 grid grid-cols-1 md:grid-cols-4 gap-4">
              <div className="group bg-gradient-to-r from-blue-50 to-blue-100 dark:from-blue-900/20 dark:to-blue-800/20 p-5 rounded-xl border border-blue-200/50 dark:border-blue-700/50 hover:shadow-lg transition-all duration-300 hover:scale-105">
                <div className="flex items-center gap-3">
                  <div className="w-3 h-3 bg-blue-500 rounded-full"></div>
                  <div>
                    <div className="text-2xl font-bold text-blue-700 dark:text-blue-300">{rounds.length}</div>
                    <div className="text-blue-600 dark:text-blue-400 text-sm font-medium">{tStats('totalRounds')}</div>
                  </div>
                </div>
              </div>
              <div className="group bg-gradient-to-r from-green-50 to-emerald-50 dark:from-green-900/20 dark:to-emerald-800/20 p-5 rounded-xl border border-green-200/50 dark:border-green-700/50 hover:shadow-lg transition-all duration-300 hover:scale-105">
                <div className="flex items-center gap-3">
                  <div className="w-3 h-3 bg-green-500 rounded-full"></div>
                  <div>
                    <div className="text-2xl font-bold text-green-700 dark:text-green-300">
                      {rounds.filter(r => r.status === 'ACTIVE').length}
                    </div>
                    <div className="text-green-600 dark:text-green-400 text-sm font-medium">{tStats('active')}</div>
                  </div>
                </div>
              </div>
              <div className="group bg-gradient-to-r from-yellow-50 to-orange-50 dark:from-yellow-900/20 dark:to-orange-800/20 p-5 rounded-xl border border-yellow-200/50 dark:border-yellow-700/50 hover:shadow-lg transition-all duration-300 hover:scale-105">
                <div className="flex items-center gap-3">
                  <div className="w-3 h-3 bg-yellow-500 rounded-full"></div>
                  <div>
                    <div className="text-2xl font-bold text-yellow-700 dark:text-yellow-300">
                      {rounds.filter(r => r.status === 'UPCOMING').length}
                    </div>
                    <div className="text-yellow-600 dark:text-yellow-400 text-sm font-medium">{tStats('upcoming')}</div>
                  </div>
                </div>
              </div>
              <div className="group bg-gradient-to-r from-purple-50 to-indigo-50 dark:from-purple-900/20 dark:to-indigo-800/20 p-5 rounded-xl border border-purple-200/50 dark:border-purple-700/50 hover:shadow-lg transition-all duration-300 hover:scale-105">
                <div className="flex items-center gap-3">
                  <div className="w-3 h-3 bg-purple-500 rounded-full"></div>
                  <div>
                    <div className="text-2xl font-bold text-purple-700 dark:text-purple-300">
                      {rounds.filter(r => r.status === 'COMPLETED').length}
                    </div>
                    <div className="text-purple-600 dark:text-purple-400 text-sm font-medium">{tStats('completed')}</div>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </Card>

      {/* Rounds List */}
      {rounds.length === 0 ? (
        <Card className="bg-white/80 dark:bg-gray-800/80 backdrop-blur-xl border border-gray-200/50 dark:border-gray-700/50 shadow-xl">
          <div className="p-12 text-center">
            <div className="w-20 h-20 bg-gradient-to-br from-yellow-400 to-orange-500 rounded-full flex items-center justify-center mx-auto mb-6 shadow-lg">
              <svg className="w-12 h-12 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 3v4M3 5h4M6 17v4m-2-2h4m5-16l2.286 6.857L21 12l-5.714 2.143L13 21l-2.286-6.857L5 12l5.714-2.143L13 3z" />
              </svg>
            </div>
            <h3 className="text-xl font-bold text-gray-900 dark:text-gray-100 mb-3">
              {tEmpty('title')}
            </h3>
            <p className="text-gray-600 dark:text-gray-300 mb-8 max-w-md mx-auto">
              {tEmpty('description')}
            </p>
            <Button
              onClick={() => setShowForm(true)}
              className="bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 dark:from-blue-500 dark:to-indigo-500 dark:hover:from-blue-600 dark:hover:to-indigo-600 text-white font-semibold px-8 py-3 rounded-xl shadow-lg hover:shadow-xl transition-all duration-300 hover:scale-105"
            >
              {tEmpty('createFirst')}
            </Button>
          </div>
        </Card>
      ) : (
        <div className="space-y-4">
          {rounds
            .sort((a, b) => a.roundNumber - b.roundNumber)
            .map((round) => (
              <RoundCard
                key={round.id}
                round={round}
                onEdit={handleEditRound}
                onDelete={handleDeleteRound}
                onStatusChange={handleStatusChange}
              />
            ))}
        </div>
      )}

      {/* Round Timeline */}
      {rounds.length > 1 && (
        <Card className="bg-white/80 dark:bg-gray-800/80 backdrop-blur-xl border border-gray-200/50 dark:border-gray-700/50">
          <div className="p-6">
            <h3 className="text-lg font-semibold mb-4 text-gray-900 dark:text-gray-100">{tTimeline('title')}</h3>
            <div className="space-y-3">
              {rounds
                .sort((a, b) => a.roundNumber - b.roundNumber)
                .map((round, index) => (
                  <div key={round.id} className="flex items-center gap-4">
                    <div className="flex items-center justify-center w-8 h-8 bg-blue-100 dark:bg-blue-900/30 text-blue-800 dark:text-blue-200 rounded-full text-sm font-medium">
                      {round.roundNumber}
                    </div>
                    <div className="flex-1">
                      <div className="flex items-center justify-between">
                        <span className="font-medium text-gray-900 dark:text-gray-100">{round.name || round.title || `Vòng ${round.roundNumber}`}</span>
                        <span className={`px-2 py-1 text-xs rounded-full ${
                          round.status === 'ACTIVE' ? 'bg-green-100 dark:bg-green-900/30 text-green-800 dark:text-green-300' :
                          round.status === 'COMPLETED' ? 'bg-purple-100 dark:bg-purple-900/30 text-purple-800 dark:text-purple-300' :
                          round.status === 'UPCOMING' ? 'bg-gray-100 dark:bg-gray-700 text-gray-800 dark:text-gray-200' :
                          'bg-blue-100 dark:bg-blue-900/30 text-blue-800 dark:text-blue-200'
                        }`}>
                          {round.status === 'ACTIVE' ? 'Đang diễn ra' :
                           round.status === 'COMPLETED' ? 'Hoàn thành' :
                           round.status === 'UPCOMING' ? 'Sắp diễn ra' :
                           round.status === 'EVALUATION' ? 'Đánh giá' : 'Nghỉ giải lao'}
                        </span>
                      </div>
                      <div className="text-sm text-gray-600 dark:text-gray-400">
                        {new Date(round.startDate).toLocaleDateString('vi-VN')} - {new Date(round.endDate).toLocaleDateString('vi-VN')}
                      </div>
                    </div>
                    {index < rounds.length - 1 && (
                      <div className="w-px h-12 bg-gray-200 dark:bg-gray-700 ml-4"></div>
                    )}
                  </div>
                ))}
            </div>
          </div>
        </Card>
      )}
    </div>
  );
}
