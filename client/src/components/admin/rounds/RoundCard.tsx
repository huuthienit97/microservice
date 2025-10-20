"use client";

import { useState } from "react";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { useTranslations } from 'next-intl';

interface RoundCardProps {
  round: {
    id: string;
    roundNumber: number;
    name?: string;
    title?: string;
    description?: string;
    startDate: string;
    endDate: string;
    evaluationDeadline?: string;
    status: string;
    submissionCount?: number;
    participantCount?: number;
    evaluationCount?: number;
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
  };
  onEdit?: (roundId: string) => void;
  onDelete?: (roundId: string) => void;
  onStatusChange?: (roundId: string, status: string) => void;
}

const statusColors: Record<string, string> = {
  UPCOMING: 'bg-gray-100 dark:bg-gray-700 text-gray-800 dark:text-gray-200',
  ACTIVE: 'bg-green-100 dark:bg-green-900/30 text-green-800 dark:text-green-300',
  EVALUATION: 'bg-blue-100 dark:bg-blue-900/30 text-blue-800 dark:text-blue-300',
  BREAK: 'bg-yellow-100 dark:bg-yellow-900/30 text-yellow-800 dark:text-yellow-300',
  COMPLETED: 'bg-purple-100 dark:bg-purple-900/30 text-purple-800 dark:text-purple-300',
};

export default function RoundCard({ round, onEdit, onDelete, onStatusChange }: RoundCardProps) {
  const t = useTranslations('AdminRounds.card');
  const tStatus = useTranslations('AdminRounds.card.status');
  const tActions = useTranslations('AdminRounds.card.actions');
  const tTimeline = useTranslations('AdminRounds.card.timeline');
  const tStats = useTranslations('AdminRounds.card.stats');
  const tSections = useTranslations('AdminRounds.card.sections');

  const [showActions, setShowActions] = useState(false);
  const [showDetails, setShowDetails] = useState(false);

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('vi-VN', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const isActive = round.status === 'ACTIVE';
  const isEvaluation = round.status === 'EVALUATION';
  const isCompleted = round.status === 'COMPLETED';

  return (
    <Card className={`bg-white/80 dark:bg-gray-800/80 backdrop-blur-xl border border-gray-200/50 dark:border-gray-700/50 shadow-xl hover:shadow-2xl transition-all duration-300 hover:scale-[1.01] ${isActive ? 'ring-2 ring-green-500 dark:ring-green-400' : ''}`}>
      <div className="p-6">
        {/* Header */}
        <div className="flex items-start justify-between mb-4">
          <div className="flex items-center gap-3">
            <div className="flex items-center justify-center w-12 h-12 bg-gradient-to-br from-blue-500 to-blue-600 dark:from-blue-600 dark:to-blue-700 text-white rounded-xl font-bold shadow-lg">
              {round.roundNumber}
            </div>
            <div>
              <h3 className="text-lg font-bold text-gray-900 dark:text-gray-100">{round.name || round.title || t('roundNumber', { number: round.roundNumber })}</h3>
              <span className={`inline-block px-3 py-1 text-xs font-semibold rounded-full mt-1 ${statusColors[round.status]}`}>
                {tStatus(round.status.toLowerCase())}
              </span>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Button
              variant="secondary"
              size="sm"
              onClick={() => setShowDetails(!showDetails)}
              className="bg-gray-100/80 dark:bg-gray-700/80 hover:bg-gray-200 dark:hover:bg-gray-600 text-gray-700 dark:text-gray-200 border border-gray-300/50 dark:border-gray-600/50 rounded-lg transition-all duration-300"
            >
              {showDetails ? tActions('hide') : tActions('showDetails')}
            </Button>
            <div className="relative">
              <Button
                variant="secondary"
                size="sm"
                onClick={() => setShowActions(!showActions)}
                className="bg-gray-100/80 dark:bg-gray-700/80 hover:bg-gray-200 dark:hover:bg-gray-600 text-gray-700 dark:text-gray-200 border border-gray-300/50 dark:border-gray-600/50 rounded-lg w-8 h-8 p-0 flex items-center justify-center transition-all duration-300"
              >
                ⋯
              </Button>
              {showActions && (
                <div className="absolute right-0 top-full mt-2 bg-white/95 dark:bg-gray-800/95 backdrop-blur-xl border border-gray-200/50 dark:border-gray-700/50 rounded-xl shadow-xl z-10 min-w-[140px] overflow-hidden">
                  <button
                    className="w-full px-4 py-3 text-left text-sm text-gray-700 dark:text-gray-200 hover:bg-blue-50 dark:hover:bg-blue-900/20 transition-colors duration-200 flex items-center gap-2"
                    onClick={() => {
                      onEdit?.(round.id);
                      setShowActions(false);
                    }}
                  >
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                    </svg>
                    {tActions('edit')}
                  </button>
                  <div className="space-y-1">
                    {isActive ? (
                      // For ACTIVE rounds: show Start Evaluation and Deactivate options
                      <>
                        <button
                          className="w-full px-4 py-3 text-left text-sm text-gray-700 dark:text-gray-200 hover:bg-blue-50 dark:hover:bg-blue-900/20 transition-colors duration-200 flex items-center gap-2"
                          onClick={() => {
                            onStatusChange?.(round.id, 'EVALUATION');
                            setShowActions(false);
                          }}
                        >
                          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                          </svg>
                          {tActions('startEvaluation')}
                        </button>
                        <button
                          className="w-full px-4 py-3 text-left text-sm text-orange-600 dark:text-orange-400 hover:bg-orange-50 dark:hover:bg-orange-900/20 transition-colors duration-200 flex items-center gap-2"
                          onClick={() => {
                            if (confirm(tActions('confirmDeactivate'))) {
                              onStatusChange?.(round.id, 'UPCOMING');
                              setShowActions(false);
                            }
                          }}
                        >
                          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 9v6m4-6v6m7-3a2 2 0 11-4 0 2 2 0 014 0zM4 5a2 2 0 012-2h4.586a1 1 0 01.707.293l4.414 4.414a1 1 0 01.293.707V19a2 2 0 01-2 2H6a2 2 0 01-2-2V5z" />
                          </svg>
                          {tActions('deactivate')}
                        </button>
                      </>
                    ) : isEvaluation && !isCompleted ? (
                      // For EVALUATION rounds (not completed): show Complete Evaluation option
                      <button
                        className="w-full px-4 py-3 text-left text-sm text-purple-600 dark:text-purple-400 hover:bg-purple-50 dark:hover:bg-purple-900/20 transition-colors duration-200 flex items-center gap-2"
                        onClick={() => {
                          if (confirm(tActions('confirmCompleteEvaluation'))) {
                            onStatusChange?.(round.id, 'COMPLETED');
                            setShowActions(false);
                          }
                        }}
                      >
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                        </svg>
                        {tActions('completeEvaluation')}
                      </button>
                    ) : (
                      // For all other rounds (UPCOMING/BREAK/COMPLETED): show Activate and Deactivate options
                      <>
                        <button
                          className="w-full px-4 py-3 text-left text-sm text-gray-700 dark:text-gray-200 hover:bg-green-50 dark:hover:bg-green-900/20 transition-colors duration-200 flex items-center gap-2"
                          onClick={() => {
                            onStatusChange?.(round.id, 'ACTIVE');
                            setShowActions(false);
                          }}
                        >
                          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M14.828 14.828a4 4 0 01-5.656 0M9 10h1.586a1 1 0 01.707.293l.707.707A1 1 0 0012.414 11H15m2 0h1.586a1 1 0 01.707.293l.707.707A1 1 0 0021 12.414V15m0 2a2 2 0 01-2 2H5a2 2 0 01-2-2v-2.586a1 1 0 01.293-.707l.707-.707A1 1 0 015 12.414V10a2 2 0 012-2h1.586a1 1 0 01.707-.293L9 7.414A1 1 0 0110 7h4a1 1 0 011 1v2.586a1 1 0 01-.293.707l-.707.707z" />
                          </svg>
                          {tActions('activate')}
                        </button>
                        <button
                          className="w-full px-4 py-3 text-left text-sm text-orange-600 dark:text-orange-400 hover:bg-orange-50 dark:hover:bg-orange-900/20 transition-colors duration-200 flex items-center gap-2"
                          onClick={() => {
                            if (confirm(tActions('confirmDeactivate'))) {
                              onStatusChange?.(round.id, 'UPCOMING');
                              setShowActions(false);
                            }
                          }}
                        >
                          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 9v6m4-6v6m7-3a2 2 0 11-4 0 2 2 0 014 0zM4 5a2 2 0 012-2h4.586a1 1 0 01.707.293l4.414 4.414a1 1 0 01.293.707V19a2 2 0 01-2 2H6a2 2 0 01-2-2V5z" />
                          </svg>
                          {tActions('deactivate')}
                        </button>
                      </>
                    )}
                  </div>
                  <div className="border-t border-gray-200/50 dark:border-gray-700/50"></div>
                  <button
                    className="w-full px-4 py-3 text-left text-sm text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-900/20 transition-colors duration-200 flex items-center gap-2"
                    onClick={() => {
                      onDelete?.(round.id);
                      setShowActions(false);
                    }}
                  >
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                    </svg>
                    {tActions('delete')}
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Description */}
        {round.description && (
          <p className="text-gray-600 dark:text-gray-400 text-sm mb-4 leading-relaxed">{round.description}</p>
        )}

        {/* Timeline */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4 text-sm">
          <div className="bg-gradient-to-r from-green-50 to-emerald-50 dark:from-green-900/20 dark:to-emerald-900/20 rounded-lg p-3 border border-green-200/50 dark:border-green-700/50">
            <span className="text-green-600 dark:text-green-400 font-semibold">{tTimeline('start')}</span>
            <div className="text-gray-900 dark:text-gray-100 font-medium mt-1">{formatDate(round.startDate)}</div>
          </div>
          <div className="bg-gradient-to-r from-red-50 to-orange-50 dark:from-red-900/20 dark:to-orange-900/20 rounded-lg p-3 border border-red-200/50 dark:border-red-700/50">
            <span className="text-red-600 dark:text-red-400 font-semibold">{tTimeline('end')}</span>
            <div className="text-gray-900 dark:text-gray-100 font-medium mt-1">{formatDate(round.endDate)}</div>
          </div>
          {round.evaluationDeadline && (
            <div className="bg-gradient-to-r from-blue-50 to-indigo-50 dark:from-blue-900/20 dark:to-indigo-900/20 rounded-lg p-3 border border-blue-200/50 dark:border-blue-700/50">
              <span className="text-blue-600 dark:text-blue-400 font-semibold">{tTimeline('deadline')}</span>
              <div className="text-gray-900 dark:text-gray-100 font-medium mt-1">{formatDate(round.evaluationDeadline)}</div>
            </div>
          )}
        </div>

        {/* Stats */}
        <div className="flex items-center gap-6 text-sm">
          <div className="flex items-center gap-2 bg-gradient-to-r from-blue-50 to-indigo-50 dark:from-blue-900/20 dark:to-indigo-900/20 rounded-lg px-3 py-2 border border-blue-200/50 dark:border-blue-700/50">
            <svg className="w-4 h-4 text-blue-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />
            </svg>
            <span className="text-blue-700 dark:text-blue-300 font-medium">{round.submissionCount || 0} {tStats('participants')}</span>
          </div>
          <div className="flex items-center gap-2 bg-gradient-to-r from-purple-50 to-pink-50 dark:from-purple-900/20 dark:to-pink-900/20 rounded-lg px-3 py-2 border border-purple-200/50 dark:border-purple-700/50">
            <svg className="w-4 h-4 text-purple-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
            </svg>
            <span className="text-purple-700 dark:text-purple-300 font-medium">{round.evaluationCount || 0} {tStats('evaluations')}</span>
          </div>
        </div>

        {/* Detailed Information */}
        {showDetails && (
          <div className="mt-6 pt-6 border-t border-gray-200/50 dark:border-gray-700/50 space-y-4">
            {/* Judging Criteria */}
            {round.judgingCriteria && round.judgingCriteria.length > 0 && (
              <div className="bg-gradient-to-r from-indigo-50 to-purple-50 dark:from-indigo-900/20 dark:to-purple-900/20 rounded-lg p-4 border border-indigo-200/50 dark:border-indigo-700/50">
                <h4 className="font-semibold text-indigo-900 dark:text-indigo-100 mb-3 flex items-center gap-2">
                  <div className="w-2 h-2 bg-indigo-500 rounded-full"></div>
                  {tSections('judgingCriteria')}
                </h4>
                <div className="space-y-3">
                  {round.judgingCriteria.map((criteria, index) => (
                    <div key={index} className="bg-white/50 dark:bg-gray-800/50 rounded-lg p-3 border border-indigo-100/50 dark:border-indigo-800/50">
                      <div className="flex items-center justify-between">
                        <div className="flex-1">
                          <span className="font-semibold text-gray-900 dark:text-gray-100">{criteria.name}</span>
                          <span className="text-gray-600 dark:text-gray-400 ml-2 text-sm">({criteria.description})</span>
                        </div>
                        <div className="text-right">
                          <div className="bg-indigo-500 text-white px-2 py-1 rounded-full text-xs font-bold">
                            {criteria.weight}%
                          </div>
                          <div className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                            Max: {criteria.maxScore} điểm
                          </div>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Advancement Rules */}
            {round.advancementRules && (
              <div className="bg-gradient-to-r from-emerald-50 to-teal-50 dark:from-emerald-900/20 dark:to-teal-900/20 rounded-lg p-4 border border-emerald-200/50 dark:border-emerald-700/50">
                <h4 className="font-semibold text-emerald-900 dark:text-emerald-100 mb-3 flex items-center gap-2">
                  <div className="w-2 h-2 bg-emerald-500 rounded-full"></div>
                  {tSections('advancementRules')}
                </h4>
                <div className="bg-white/50 dark:bg-gray-800/50 rounded-lg p-3 border border-emerald-100/50 dark:border-emerald-800/50">
                  <div className="text-sm text-gray-700 dark:text-gray-300 font-medium">
                    {round.advancementRules.advancementType === 'PERCENTAGE' && (
                      <span className="flex items-center gap-2">
                        <svg className="w-4 h-4 text-emerald-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 7h8m0 0v8m0-8l-8 8-4-4-6 6" />
                        </svg>
                        Top {round.advancementRules.advancementValue}% thí sinh
                      </span>
                    )}
                    {round.advancementRules.advancementType === 'TOP_N' && (
                      <span className="flex items-center gap-2">
                        <svg className="w-4 h-4 text-emerald-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                        </svg>
                        Top {round.advancementRules.advancementValue} thí sinh
                      </span>
                    )}
                    {round.advancementRules.advancementType === 'SCORE_THRESHOLD' && (
                      <span className="flex items-center gap-2">
                        <svg className="w-4 h-4 text-emerald-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
                        </svg>
                        Điểm tối thiểu: {round.advancementRules.advancementValue}
                      </span>
                    )}
                    {round.advancementRules.minParticipants && (
                      <span className="ml-4 text-xs text-emerald-600 dark:text-emerald-400 bg-emerald-100 dark:bg-emerald-900/30 px-2 py-1 rounded-full">
                        Tối thiểu {round.advancementRules.minParticipants} người
                      </span>
                    )}
                  </div>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </Card>
  );
}
